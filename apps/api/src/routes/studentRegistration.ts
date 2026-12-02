import {Router} from "express";
import {z} from "zod";
import mongoose from "mongoose";
import {asyncHandler,HttpError} from "../lib/http.js";
import {authenticate,requireInstitutionMembership,requirePermission} from "../middleware/auth.js";
import {StudentModel} from "../models/Student.js";
import {CourseOfferingModel} from "../models/CourseOffering.js";
import {AcademicTermModel} from "../models/AcademicTerm.js";
import {CourseRegistrationModel} from "../models/CourseRegistration.js";
import {AcademicAuditEventModel} from "../models/AcademicAuditEvent.js";
import {AcademicCourseModel} from "../models/AcademicCourse.js";

export const studentRegistrationRouter=Router();
studentRegistrationRouter.use(authenticate);
studentRegistrationRouter.use("/:institutionId",requireInstitutionMembership);
const org=(req:import("express").Request)=>req.params.institutionId;
const selfStudent=async(req:import("express").Request)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"STUDENT_PORTAL_REQUIRED","Student portal access is required.");
 const student=await StudentModel.findOne({institution:org(req),portalUser:req.authUser!._id,enrollmentStatus:"enrolled"}).select("_id campus department studentNumber");
 if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","An active enrolled student record is required.");
 return student;
};
const audit=async(req:import("express").Request,entity:mongoose.Types.ObjectId,action:"registration_created"|"registration_dropped"|"waitlist_promoted",summary:string)=>AcademicAuditEventModel.create({institution:org(req),actor:req.authUser!._id,entityType:"registration",entity,action,summary});

studentRegistrationRouter.get("/:institutionId/student-portal/registration-options",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 const student=await selfStudent(req),now=new Date();
 const offerings=await CourseOfferingModel.find({institution:org(req),campus:student.campus,department:student.department,status:"open"}).populate({path:"course",match:{status:"active"},select:"code title credits"}).populate({path:"term",match:{institution:org(req),status:"open",registrationOpensAt:{$lte:now},registrationClosesAt:{$gte:now}},select:"code name registrationOpensAt registrationClosesAt startsAt endsAt"}).sort({createdAt:1}).limit(200).lean();
 const eligible=offerings.filter(o=>o.course&&o.term);
 const registrations=await CourseRegistrationModel.find({institution:org(req),student:student._id,status:{$in:["enrolled","waitlisted"]}}).populate({path:"offering",select:"course term"}).lean();
 const activeByOffering=new Map(registrations.map(r=>[String(r.offering&&typeof r.offering==="object"?(r.offering as any)._id:r.offering),{id:String(r._id),status:r.status}]));
 const courseIds=new Set(registrations.map(r=>{const offering=r.offering as any;return offering?.course?String(offering.course):""}).filter(Boolean));
 res.json({offerings:eligible.map(o=>({id:String(o._id),section:o.section,capacity:o.capacity,enrollmentCount:o.enrollmentCount,remainingSeats:Math.max(0,o.capacity-o.enrollmentCount),course:o.course,term:o.term,alreadyRegistered:activeByOffering.has(String(o._id)),registrationId:activeByOffering.get(String(o._id))?.id??null,registrationStatus:activeByOffering.get(String(o._id))?.status??null,courseAlreadyRegistered:courseIds.has(String((o.course as any)._id))}))});
}));

studentRegistrationRouter.post("/:institutionId/student-portal/registrations",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 const student=await selfStudent(req);
 const input=z.object({offeringId:z.string().refine(mongoose.isValidObjectId)}).parse(req.body);
 const now=new Date();
 const offering=await CourseOfferingModel.findOne({_id:input.offeringId,institution:org(req),campus:student.campus,department:student.department,status:"open"}).select("_id course term capacity enrollmentCount");
 if(!offering)throw new HttpError(404,"OFFERING_NOT_AVAILABLE","This course section is not available for your academic scope.");
 const [term,course]=await Promise.all([AcademicTermModel.findOne({_id:offering.term,institution:org(req),status:"open",registrationOpensAt:{$lte:now},registrationClosesAt:{$gte:now}}).select("_id"),AcademicCourseModel.findOne({_id:offering.course,institution:org(req),status:"active"}).select("_id code title")]);
 if(!term||!course)throw new HttpError(409,"REGISTRATION_WINDOW_CLOSED","Registration is not open for this course section.");
 const sameCourseOfferings=await CourseOfferingModel.find({institution:org(req),course:course._id,term:term._id}).select("_id");
 const sameCourse=await CourseRegistrationModel.exists({institution:org(req),student:student._id,offering:{$in:sameCourseOfferings.map(o=>o._id)},status:{$in:["enrolled","waitlisted"]}});
 if(sameCourse)throw new HttpError(409,"COURSE_ALREADY_REGISTERED","You already have an active registration for this course in this term.");
 let registration;
 try{registration=await CourseRegistrationModel.create({institution:org(req),student:student._id,offering:offering._id,status:"waitlisted",createdBy:req.authUser!._id});}
 catch(e){if((e as {code?:number})?.code===11000)throw new HttpError(409,"REGISTRATION_EXISTS","You already have an active or previous registration for this section.");throw e;}
 const seat=await CourseOfferingModel.findOneAndUpdate({_id:offering._id,institution:org(req),status:"open",$expr:{$lt:["$enrollmentCount","$capacity"]}},{$inc:{enrollmentCount:1}},{new:true});
 if(seat){registration.status="enrolled";await registration.save();}
 await audit(req,registration._id,"registration_created",seat?"Student self-enrolled in course section.":"Student added to course section waitlist.");
 res.status(201).json({registration:{id:String(registration._id),offeringId:String(offering._id),status:registration.status,registeredAt:registration.registeredAt},remainingSeats:seat?seat.capacity-seat.enrollmentCount:0});
}));

studentRegistrationRouter.delete("/:institutionId/student-portal/registrations/:registrationId",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 const student=await selfStudent(req);
 if(!mongoose.isValidObjectId(req.params.registrationId))throw new HttpError(404,"REGISTRATION_NOT_FOUND","Registration not found.");
 const registration=await CourseRegistrationModel.findOneAndUpdate({_id:req.params.registrationId,institution:org(req),student:student._id,status:{$in:["enrolled","waitlisted"]}},{$set:{status:"dropped"}},{new:false});
 if(!registration)throw new HttpError(404,"REGISTRATION_NOT_FOUND","Active registration not found.");
 const offering=await CourseOfferingModel.findOne({_id:registration.offering,institution:org(req)}).select("_id term capacity");
 if(!offering)throw new HttpError(404,"REGISTRATION_NOT_FOUND","Course offering not found.");
 const term=await AcademicTermModel.findOne({_id:offering.term,institution:org(req)}).select("startsAt registrationClosesAt");
 if(!term||new Date()>=term.startsAt||new Date()>term.registrationClosesAt){
  await CourseRegistrationModel.updateOne({_id:registration._id,institution:org(req),status:"dropped"},{$set:{status:registration.status}});
  throw new HttpError(409,"DROP_WINDOW_CLOSED","Course changes are closed after the term begins or registration closes.");
 }
 if(registration.status==="enrolled"){
  await CourseOfferingModel.updateOne({_id:offering._id,institution:org(req),enrollmentCount:{$gt:0}},{$inc:{enrollmentCount:-1}});
  const seat=await CourseOfferingModel.findOneAndUpdate({_id:offering._id,institution:org(req),$expr:{$lt:["$enrollmentCount","$capacity"]}},{$inc:{enrollmentCount:1}},{new:true});
  if(seat){const next=await CourseRegistrationModel.findOneAndUpdate({institution:org(req),offering:offering._id,status:"waitlisted"},{$set:{status:"enrolled"}},{sort:{registeredAt:1},new:true});if(next)await audit(req,next._id,"waitlist_promoted","Waitlisted student promoted after a student drop.");else await CourseOfferingModel.updateOne({_id:offering._id,institution:org(req),enrollmentCount:{$gt:0}},{$inc:{enrollmentCount:-1}});}
 }
 await audit(req,registration._id,"registration_dropped","Student dropped course registration through the self-service portal.");
 res.json({registration:{id:String(registration._id),status:"dropped"}});
}));
