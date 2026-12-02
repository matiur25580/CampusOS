import {Router,type Request} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {asyncHandler,HttpError} from "../lib/http.js";
import {authenticate,requireInstitutionMembership,requirePermission} from "../middleware/auth.js";
import {StudentModel} from "../models/Student.js";
import {AcademicRecordRequestModel} from "../models/AcademicRecordRequest.js";
import {StudentAuditEventModel} from "../models/StudentAuditEvent.js";
import {AcademicOperationsAuditEventModel} from "../models/AcademicOperationsAuditEvent.js";
export const academicRecordsRouter=Router();academicRecordsRouter.use(authenticate);academicRecordsRouter.use("/:institutionId",requireInstitutionMembership);
const validId=(v:string)=>mongoose.isValidObjectId(v),org=(req:Request)=>req.params.institutionId,actor=(req:Request)=>req.authUser!._id;
const global=(req:Request)=>["owner","institution_administrator"].includes(req.membership!.role);
const assertScope=(req:Request,campus:string,department:string)=>{if(global(req))return;const m=req.membership!;if(!m.campusScopes.some(x=>String(x)===campus)||!m.departmentScopes.some(x=>String(x)===department))throw new HttpError(404,"ACADEMIC_RECORD_REQUEST_NOT_FOUND","The academic record request was not found.");};
const studentFilter=(req:Request)=>StudentModel.findOne({institution:org(req),portalUser:actor(req)}).select("_id campus department");
const studentRequest=z.object({requestType:z.enum(["official_transcript","enrollment_verification"]),purpose:z.enum(["further_study","employment","personal","other"]),copies:z.coerce.number().int().min(1).max(5).default(1),studentNote:z.string().trim().max(500).optional()});
const page=z.object({page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(20),status:z.enum(["submitted","under_review","approved","rejected","fulfilled","cancelled"]).optional(),requestType:z.enum(["official_transcript","enrollment_verification"]).optional()});
const auditStudent=(req:Request,student:mongoose.Types.ObjectId,action:"academic_record_request_submitted"|"academic_record_request_cancelled",summary:string)=>StudentAuditEventModel.create({institution:org(req),student,actor:actor(req),action,summary});
const auditStaff=(req:Request,request:mongoose.Types.ObjectId,action:"academic_record_request_review_started"|"academic_record_request_approved"|"academic_record_request_rejected"|"academic_record_request_fulfilled",summary:string)=>AcademicOperationsAuditEventModel.create({institution:org(req),actor:actor(req),entityType:"academic_record_request",entity:request,action,summary});
const safe=(r:InstanceType<typeof AcademicRecordRequestModel>)=>({id:String(r._id),requestType:r.requestType,purpose:r.purpose,copies:r.copies,studentNote:r.studentNote??null,status:r.status,submittedAt:r.submittedAt,reviewerNote:r.reviewerNote??null,reviewedAt:r.reviewedAt??null,fulfillmentReference:r.fulfillmentReference??null,fulfilledAt:r.fulfilledAt??null});
academicRecordsRouter.post("/:institutionId/student-portal/academic-record-requests",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"PERMISSION_DENIED","Student portal access is required.");
 const input=studentRequest.parse(req.body),student=await studentFilter(req);
 if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","No student record is linked to this account.");
 const record=await AcademicRecordRequestModel.create({institution:org(req),student:student._id,campus:student.campus,department:student.department,...input,status:"submitted"});
 await auditStudent(req,student._id,"academic_record_request_submitted","Student submitted an official academic record request");
 res.status(201).json({request:safe(record)});
}));
academicRecordsRouter.get("/:institutionId/student-portal/academic-record-requests",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"PERMISSION_DENIED","Student portal access is required.");
 const student=await studentFilter(req);if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","No student record is linked to this account.");
 const rows=await AcademicRecordRequestModel.find({institution:org(req),student:student._id}).sort({submittedAt:-1}).limit(50).lean();
 res.json({requests:rows.map(r=>({id:String(r._id),requestType:r.requestType,purpose:r.purpose,copies:r.copies,studentNote:r.studentNote??null,status:r.status,submittedAt:r.submittedAt,reviewerNote:r.reviewerNote??null,reviewedAt:r.reviewedAt??null,fulfillmentReference:r.fulfillmentReference??null,fulfilledAt:r.fulfilledAt??null}))});
}));
academicRecordsRouter.post("/:institutionId/student-portal/academic-record-requests/:requestId/cancel",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"PERMISSION_DENIED","Student portal access is required.");
 if(!validId(req.params.requestId))throw new HttpError(404,"ACADEMIC_RECORD_REQUEST_NOT_FOUND","The request was not found.");
 const student=await studentFilter(req);if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","No student record is linked to this account.");
 const record=await AcademicRecordRequestModel.findOne({_id:req.params.requestId,institution:org(req),student:student._id});
 if(!record)throw new HttpError(404,"ACADEMIC_RECORD_REQUEST_NOT_FOUND","The request was not found.");
 if(record.status!=="submitted")throw new HttpError(409,"ACADEMIC_RECORD_REQUEST_NOT_CANCELLABLE","Only a newly submitted request can be cancelled.");
 record.status="cancelled";await record.save();await auditStudent(req,student._id,"academic_record_request_cancelled","Student cancelled an unreviewed academic record request.");
 res.json({request:{id:String(record._id),status:record.status}});
}));
academicRecordsRouter.get("/:institutionId/academic-record-requests",requirePermission("academic-records:read"),asyncHandler(async(req,res)=>{
 const q=page.parse(req.query),filter:Record<string,unknown>={institution:org(req)};
 if(q.status)filter.status=q.status;if(q.requestType)filter.requestType=q.requestType;
 if(!global(req)){const m=req.membership!;if(!m.campusScopes.length||!m.departmentScopes.length)throw new HttpError(403,"ACADEMIC_RECORD_SCOPE_REQUIRED","Explicit campus and department scopes are required.");filter.campus={$in:m.campusScopes};filter.department={$in:m.departmentScopes};}
 const [rows,total]=await Promise.all([AcademicRecordRequestModel.find(filter).populate("student","studentNumber displayName program enrollmentStatus").sort({submittedAt:-1}).skip((q.page-1)*q.limit).limit(q.limit).lean(),AcademicRecordRequestModel.countDocuments(filter)]);
 res.json({requests:rows.map(r=>({id:String(r._id),requestType:r.requestType,purpose:r.purpose,copies:r.copies,studentNote:r.studentNote??null,status:r.status,submittedAt:r.submittedAt,reviewerNote:r.reviewerNote??null,reviewedAt:r.reviewedAt??null,fulfillmentReference:r.fulfillmentReference??null,fulfilledAt:r.fulfilledAt??null,student:r.student})),pagination:{page:q.page,limit:q.limit,total,pages:Math.ceil(total/q.limit)}});
}));
academicRecordsRouter.patch("/:institutionId/academic-record-requests/:requestId",requirePermission("academic-records:manage"),asyncHandler(async(req,res)=>{
 if(!validId(req.params.requestId))throw new HttpError(404,"ACADEMIC_RECORD_REQUEST_NOT_FOUND","The request was not found.");
 const input=z.discriminatedUnion("action",[
  z.object({action:z.literal("start_review")}),
  z.object({action:z.literal("approve"),reviewerNote:z.string().trim().min(5).max(2000)}),
  z.object({action:z.literal("reject"),reviewerNote:z.string().trim().min(10).max(2000)}),
  z.object({action:z.literal("fulfill"),fulfillmentReference:z.string().trim().min(3).max(100)})
 ]).parse(req.body);
 const record=await AcademicRecordRequestModel.findOne({_id:req.params.requestId,institution:org(req)});
 if(!record)throw new HttpError(404,"ACADEMIC_RECORD_REQUEST_NOT_FOUND","The request was not found.");
 assertScope(req,String(record.campus),String(record.department));
 let action:"academic_record_request_review_started"|"academic_record_request_approved"|"academic_record_request_rejected"|"academic_record_request_fulfilled",summary:string;
 if(input.action==="start_review"){if(record.status!=="submitted")throw new HttpError(409,"INVALID_ACADEMIC_RECORD_TRANSITION","Only submitted requests can enter review.");record.status="under_review";action="academic_record_request_review_started";summary="Registrar started review of an academic record request";}
 else if(input.action==="approve"){if(record.status!=="under_review")throw new HttpError(409,"INVALID_ACADEMIC_RECORD_TRANSITION","Only requests under review can be approved.");record.status="approved";record.reviewer=actor(req);record.reviewerNote=input.reviewerNote;record.reviewedAt=new Date();action="academic_record_request_approved";summary="Registrar approved an academic record request";}
 else if(input.action==="reject"){if(record.status!=="under_review")throw new HttpError(409,"INVALID_ACADEMIC_RECORD_TRANSITION","Only requests under review can be rejected.");record.status="rejected";record.reviewer=actor(req);record.reviewerNote=input.reviewerNote;record.reviewedAt=new Date();action="academic_record_request_rejected";summary="Registrar rejected an academic record request";}
 else{if(record.status!=="approved")throw new HttpError(409,"INVALID_ACADEMIC_RECORD_TRANSITION","Only approved requests can be marked fulfilled.");record.status="fulfilled";record.reviewer=record.reviewer||actor(req);record.reviewedAt=record.reviewedAt||new Date();record.fulfillmentReference=input.fulfillmentReference;record.fulfilledAt=new Date();action="academic_record_request_fulfilled";summary="Registrar recorded fulfillment of an approved academic record request";}
 await record.save();await auditStaff(req,record._id,action,summary);
 res.json({request:safe(record)});
}));
