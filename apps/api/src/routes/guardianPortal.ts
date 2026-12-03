import {Router,type Request} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {asyncHandler,HttpError} from "../lib/http.js";
import {authenticate,requireInstitutionMembership,requirePermission} from "../middleware/auth.js";
import {StudentModel} from "../models/Student.js";
import {UserModel} from "../models/User.js";
import {MembershipModel} from "../models/Membership.js";
import {GuardianStudentLinkModel} from "../models/GuardianStudentLink.js";
import {StudentAuditEventModel} from "../models/StudentAuditEvent.js";
import {CourseRegistrationModel} from "../models/CourseRegistration.js";
import {ClassSessionModel} from "../models/ClassSession.js";
import {AttendanceRecordModel} from "../models/AttendanceRecord.js";
import {AcademicGradeResultModel} from "../models/AcademicGradeResult.js";
export const guardianPortalRouter=Router();
guardianPortalRouter.use(authenticate);
guardianPortalRouter.use("/:institutionId",requireInstitutionMembership);
const validId=(v:string)=>mongoose.isValidObjectId(v);
const org=(req:Request)=>req.params.institutionId;
const actor=(req:Request)=>req.authUser!._id;
const global=(req:Request)=>["owner","institution_administrator"].includes(req.membership!.role);
const assertStaffScope=(req:Request,student:InstanceType<typeof StudentModel>)=>{if(global(req))return;const m=req.membership!;if(!m.campusScopes.some(x=>String(x)===String(student.campus))||!m.departmentScopes.some(x=>String(x)===String(student.department)))throw new HttpError(404,"STUDENT_NOT_FOUND","The student record was not found.");};
const guardianOnly=(req:Request)=>{if(req.membership!.role!=="guardian")throw new HttpError(403,"GUARDIAN_PORTAL_REQUIRED","Guardian portal access is required.");};
guardianPortalRouter.get("/:institutionId/students/:studentId/guardian-access",requirePermission("students:manage"),asyncHandler(async(req,res)=>{
 if(!validId(req.params.studentId))throw new HttpError(404,"STUDENT_NOT_FOUND","The student record was not found.");
 const student=await StudentModel.findOne({_id:req.params.studentId,institution:org(req)});
 if(!student)throw new HttpError(404,"STUDENT_NOT_FOUND","The student record was not found.");
 assertStaffScope(req,student);
 const links=await GuardianStudentLinkModel.find({institution:org(req),student:student._id}).populate("guardian","name email status").sort({createdAt:-1}).lean();
 res.json({guardianAccess:links.filter(l=>l.guardian).map(l=>{const g=l.guardian as unknown as {_id:mongoose.Types.ObjectId;name:string;email:string;status:string};return{id:String(l._id),relationship:l.relationship,status:l.status,verifiedAt:l.verifiedAt,revokedAt:l.revokedAt??null,guardian:{id:String(g._id),name:g.name,email:g.email,status:g.status}};})});
}));
guardianPortalRouter.post("/:institutionId/students/:studentId/guardian-access",requirePermission("students:manage"),asyncHandler(async(req,res)=>{
 if(!validId(req.params.studentId))throw new HttpError(404,"STUDENT_NOT_FOUND","The student record was not found.");
 const input=z.object({email:z.string().trim().email().max(254),relationship:z.enum(["parent","legal_guardian","guardian","caregiver"])}).parse(req.body);
 const student=await StudentModel.findOne({_id:req.params.studentId,institution:org(req)});
 if(!student)throw new HttpError(404,"STUDENT_NOT_FOUND","The student record was not found.");
 assertStaffScope(req,student);
 const user=await UserModel.findOne({email:input.email.toLowerCase(),status:"active"}).select("_id name email");
 if(!user)throw new HttpError(404,"ACTIVE_USER_NOT_FOUND","Create the guardian's CampusOS account first, then link it.");
 let membershipCreated=false;
 const existingMembership=await MembershipModel.findOne({institution:org(req),user:user._id});
 if(existingMembership&&existingMembership.role!=="guardian")throw new HttpError(409,"INSTITUTION_MEMBERSHIP_EXISTS","This account already has a non-guardian membership in the institution.");
 if(existingMembership&&existingMembership.status!=="active")throw new HttpError(409,"GUARDIAN_MEMBERSHIP_INACTIVE","The existing guardian membership is suspended and must be reviewed before linking.");
 if(!existingMembership){await MembershipModel.create({institution:org(req),user:user._id,role:"guardian",campusScopes:[],departmentScopes:[],createdBy:actor(req)});membershipCreated=true;}
 let createdLinkId:mongoose.Types.ObjectId|undefined;
 try{
  const link=await GuardianStudentLinkModel.create({institution:org(req),guardian:user._id,student:student._id,relationship:input.relationship,verifiedBy:actor(req),status:"active"});
  createdLinkId=link._id;
  await StudentAuditEventModel.create({institution:org(req),student:student._id,actor:actor(req),action:"guardian_access_linked",summary:"Institution staff verified and linked a guardian relationship"});
  res.status(201).json({guardianAccess:{id:String(link._id),studentId:String(student._id),guardian:{id:String(user._id),name:user.name,email:user.email},relationship:link.relationship,status:link.status,verifiedAt:link.verifiedAt}});
 }catch(e){if(createdLinkId)await GuardianStudentLinkModel.deleteOne({_id:createdLinkId,institution:org(req)});if(membershipCreated)await MembershipModel.deleteOne({institution:org(req),user:user._id,role:"guardian"});if((e as {code?:number})?.code===11000)throw new HttpError(409,"GUARDIAN_LINK_EXISTS","This guardian is already linked to the student.");throw e;}
}));
guardianPortalRouter.delete("/:institutionId/guardian-access/:linkId",requirePermission("students:manage"),asyncHandler(async(req,res)=>{
 if(!validId(req.params.linkId))throw new HttpError(404,"GUARDIAN_LINK_NOT_FOUND","Guardian access was not found.");
 const link=await GuardianStudentLinkModel.findOne({_id:req.params.linkId,institution:org(req),status:"active"});
 if(!link)throw new HttpError(404,"GUARDIAN_LINK_NOT_FOUND","Guardian access was not found.");
 const student=await StudentModel.findOne({_id:link.student,institution:org(req)}).select("campus department");
 if(!student)throw new HttpError(404,"GUARDIAN_LINK_NOT_FOUND","Guardian access was not found.");
 assertStaffScope(req,student as InstanceType<typeof StudentModel>);
 link.status="revoked";link.revokedBy=actor(req);link.revokedAt=new Date();await link.save();
 await StudentAuditEventModel.create({institution:org(req),student:link.student,actor:actor(req),action:"guardian_access_revoked",summary:"Institution staff revoked a guardian relationship"});
 const remaining=await GuardianStudentLinkModel.exists({institution:org(req),guardian:link.guardian,status:"active"});
 if(!remaining)await MembershipModel.deleteOne({institution:org(req),user:link.guardian,role:"guardian"});
 res.json({guardianAccess:{id:String(link._id),status:link.status,revokedAt:link.revokedAt}});
}));
guardianPortalRouter.get("/:institutionId/guardian-portal/students",requirePermission("guardian:portal:read"),asyncHandler(async(req,res)=>{
 guardianOnly(req);
 const links=await GuardianStudentLinkModel.find({institution:org(req),guardian:actor(req),status:"active"}).populate({path:"student",select:"studentNumber displayName program cohort enrollmentStatus campus department",populate:[{path:"campus",select:"name"},{path:"department",select:"name"}]}).sort({createdAt:-1}).lean();
 const students=links.filter(l=>l.student).map(l=>{const s=l.student as unknown as {_id:mongoose.Types.ObjectId;studentNumber:string;displayName:string;program:string;cohort?:string;enrollmentStatus:string;campus?:{name:string};department?:{name:string}};return{id:String(s._id),studentNumber:s.studentNumber,displayName:s.displayName,program:s.program,cohort:s.cohort,enrollmentStatus:s.enrollmentStatus,campus:s.campus?.name??null,department:s.department?.name??null,relationship:l.relationship,linkedAt:l.createdAt};});
 await Promise.all(students.map(s=>StudentAuditEventModel.create({institution:org(req),student:s.id,actor:actor(req),action:"guardian_portal_viewed",summary:"Guardian viewed the linked student progress portal"})));
 res.json({students});
}));
guardianPortalRouter.get("/:institutionId/guardian-portal/students/:studentId/progress",requirePermission("guardian:portal:read"),asyncHandler(async(req,res)=>{
 guardianOnly(req);
 if(!validId(req.params.studentId))throw new HttpError(404,"GUARDIAN_STUDENT_NOT_FOUND","The linked student was not found.");
 const link=await GuardianStudentLinkModel.findOne({institution:org(req),guardian:actor(req),student:req.params.studentId,status:"active"}).select("_id relationship");
 if(!link)throw new HttpError(404,"GUARDIAN_STUDENT_NOT_FOUND","The linked student was not found.");
 const student=await StudentModel.findOne({_id:req.params.studentId,institution:org(req)}).select("studentNumber displayName program cohort enrollmentStatus enrollmentDate expectedCompletionDate campus department");
 if(!student)throw new HttpError(404,"GUARDIAN_STUDENT_NOT_FOUND","The linked student was not found.");
 const registrations=await CourseRegistrationModel.find({institution:org(req),student:student._id,status:{$in:["enrolled","waitlisted"]}}).populate({path:"offering",populate:[{path:"course",select:"code title credits"},{path:"term",select:"name code"}]}).sort({registeredAt:-1}).limit(100).lean();
 const offeringIds=registrations.filter(r=>r.status==="enrolled"&&r.offering).map(r=>(r.offering as unknown as {_id:mongoose.Types.ObjectId})._id);
 const [sessions,attendance,grades]=await Promise.all([
  ClassSessionModel.find({institution:org(req),offering:{$in:offeringIds},status:{$ne:"cancelled"},endsAt:{$gte:new Date(Date.now()-30*86400000)}}).populate({path:"offering",populate:{path:"course",select:"code title"}}).sort({startsAt:1}).limit(100).lean(),
  AttendanceRecordModel.find({institution:org(req),student:student._id}).populate("session","title startsAt").sort({recordedAt:-1}).limit(50).lean(),
  AcademicGradeResultModel.find({institution:org(req),student:student._id,status:"published"}).populate("exam","title examType startsAt passingMarks").populate({path:"offering",populate:[{path:"course",select:"code title"},{path:"term",select:"name code"}]}).sort({publishedAt:-1}).limit(100).lean()
 ]);
 await StudentAuditEventModel.create({institution:org(req),student:student._id,actor:actor(req),action:"guardian_portal_viewed",summary:"Guardian viewed linked student academic progress"});
 res.json({
  profile:{studentNumber:student.studentNumber,displayName:student.displayName,program:student.program,cohort:student.cohort,enrollmentStatus:student.enrollmentStatus,enrollmentDate:student.enrollmentDate,expectedCompletionDate:student.expectedCompletionDate,relationship:link.relationship},
  registrations:registrations.map(r=>{const o=r.offering as unknown as {section:string;course?:{code:string;title:string;credits:number};term?:{name:string;code:string}}|null;return{id:String(r._id),status:r.status,registeredAt:r.registeredAt,section:o?.section,course:o?.course?{code:o.course.code,title:o.course.title,credits:o.course.credits}:null,term:o?.term?{name:o.term.name,code:o.term.code}:null};}),
  timetable:sessions.map(s=>{const o=s.offering as unknown as {section:string;course?:{code:string;title:string}};return{id:String(s._id),title:s.title,startsAt:s.startsAt,endsAt:s.endsAt,status:s.status,section:o?.section,course:o?.course?{code:o.course.code,title:o.course.title}:null};}),
  attendance:attendance.map(a=>{const session=a.session as unknown as {title:string;startsAt:Date}|null;return{id:String(a._id),status:a.status,recordedAt:a.recordedAt,session:session?{title:session.title,startsAt:session.startsAt}:null};}),
  grades:grades.map(g=>{const exam=g.exam as unknown as {title:string;examType:string;startsAt:Date;passingMarks:number}|null,offering=g.offering as unknown as {course?:{code:string;title:string};term?:{name:string}};return{id:String(g._id),marksObtained:g.marksObtained,maxMarks:g.maxMarks,passed:exam?g.marksObtained>=exam.passingMarks:null,publishedAt:g.publishedAt,exam:exam?{title:exam.title,type:exam.examType,startsAt:exam.startsAt,passingMarks:exam.passingMarks}:null,course:offering?.course?{code:offering.course.code,title:offering.course.title}:null,term:offering?.term?.name??null};})
 });
}));
