import {Router,type Request} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {asyncHandler,HttpError} from "../lib/http.js";
import {authenticate,requireInstitutionMembership,requirePermission} from "../middleware/auth.js";
import {StudentModel} from "../models/Student.js";
import {AcademicGradeResultModel} from "../models/AcademicGradeResult.js";
import {AcademicExamModel} from "../models/AcademicExam.js";
import {CourseOfferingModel} from "../models/CourseOffering.js";
import {GradeAppealModel} from "../models/GradeAppeal.js";
import {StudentAuditEventModel} from "../models/StudentAuditEvent.js";
import {AcademicOperationsAuditEventModel} from "../models/AcademicOperationsAuditEvent.js";
export const gradeAppealsRouter=Router();gradeAppealsRouter.use(authenticate);gradeAppealsRouter.use("/:institutionId",requireInstitutionMembership);
const validId=(v:string)=>mongoose.isValidObjectId(v),org=(req:Request)=>req.params.institutionId,actor=(req:Request)=>req.authUser!._id;
const global=(req:Request)=>["owner","institution_administrator"].includes(req.membership!.role);
const assertScope=(req:Request,campus:string,department:string)=>{if(global(req))return;const m=req.membership!;if(!m.campusScopes.some(x=>String(x)===campus)||!m.departmentScopes.some(x=>String(x)===department))throw new HttpError(404,"GRADE_APPEAL_NOT_FOUND","The grade appeal was not found.");};
const appealReason=z.string().trim().min(20).max(2000);
gradeAppealsRouter.post("/:institutionId/student-portal/grade-appeals",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"PERMISSION_DENIED","Student portal access is required.");
 const input=z.object({gradeResultId:z.string().refine(validId),reason:appealReason}).parse(req.body);
 const student=await StudentModel.findOne({institution:org(req),portalUser:actor(req)}).select("_id");
 if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","No student record is linked to this account.");
 const grade=await AcademicGradeResultModel.findOne({_id:input.gradeResultId,institution:org(req),student:student._id,status:"published"}).select("_id exam offering publishedAt");
 if(!grade)throw new HttpError(404,"PUBLISHED_GRADE_NOT_FOUND","The published grade was not found.");
 const [exam,offering]=await Promise.all([AcademicExamModel.findOne({_id:grade.exam,institution:org(req)}).select("_id campus department"),CourseOfferingModel.findOne({_id:grade.offering,institution:org(req)}).select("_id campus department")]);
 if(!exam||!offering||String(exam.campus)!==String(offering.campus)||String(exam.department)!==String(offering.department))throw new HttpError(409,"ACADEMIC_RECORD_MISMATCH","The grade is not linked to a valid academic offering.");
 let appeal;
 try{appeal=await GradeAppealModel.create({institution:org(req),student:student._id,gradeResult:grade._id,exam:grade.exam,offering:grade.offering,campus:exam.campus,department:exam.department,reason:input.reason,status:"submitted"});}
 catch(e){if((e as {code?:number})?.code===11000)throw new HttpError(409,"GRADE_APPEAL_ALREADY_EXISTS","A grade appeal has already been submitted for this published result.");throw e;}
 await Promise.all([StudentAuditEventModel.create({institution:org(req),student:student._id,actor:actor(req),action:"grade_appeal_submitted",summary:"Student submitted a formal review request for a published grade"}),AcademicOperationsAuditEventModel.create({institution:org(req),actor:actor(req),entityType:"grade_appeal",entity:appeal._id,action:"grade_appeal_submitted",summary:"A student submitted a published-grade review request"})]);
 res.status(201).json({appeal:{id:String(appeal._id),status:appeal.status,reason:appeal.reason,submittedAt:appeal.submittedAt}});
}));
gradeAppealsRouter.get("/:institutionId/student-portal/grade-appeals",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"PERMISSION_DENIED","Student portal access is required.");
 const student=await StudentModel.findOne({institution:org(req),portalUser:actor(req)}).select("_id");
 if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","No student record is linked to this account.");
 const rows=await GradeAppealModel.find({institution:org(req),student:student._id}).populate("exam","title examType startsAt").populate("gradeResult","marksObtained maxMarks publishedAt").sort({submittedAt:-1}).limit(50).lean();
 res.json({appeals:rows.map(a=>({id:String(a._id),status:a.status,reason:a.reason,reviewerNote:a.reviewerNote??null,submittedAt:a.submittedAt,reviewedAt:a.reviewedAt??null,exam:a.exam,grade:a.gradeResult}))});
}));
gradeAppealsRouter.post("/:institutionId/student-portal/grade-appeals/:appealId/withdraw",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"PERMISSION_DENIED","Student portal access is required.");
 if(!validId(req.params.appealId))throw new HttpError(404,"GRADE_APPEAL_NOT_FOUND","The grade appeal was not found.");
 const student=await StudentModel.findOne({institution:org(req),portalUser:actor(req)}).select("_id");
 if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","No student record is linked to this account.");
 const appeal=await GradeAppealModel.findOne({_id:req.params.appealId,institution:org(req),student:student._id});
 if(!appeal)throw new HttpError(404,"GRADE_APPEAL_NOT_FOUND","The grade appeal was not found.");
 if(appeal.status!=="submitted")throw new HttpError(409,"GRADE_APPEAL_NOT_WITHDRAWABLE","Only a newly submitted appeal can be withdrawn.");
 appeal.status="withdrawn";await appeal.save();
 await Promise.all([StudentAuditEventModel.create({institution:org(req),student:student._id,actor:actor(req),action:"grade_appeal_withdrawn",summary:"Student withdrew a grade review request"}),AcademicOperationsAuditEventModel.create({institution:org(req),actor:actor(req),entityType:"grade_appeal",entity:appeal._id,action:"grade_appeal_withdrawn",summary:"Student withdrew a grade review request"})]);
 res.json({appeal:{id:String(appeal._id),status:appeal.status}});
}));
gradeAppealsRouter.get("/:institutionId/grade-appeals",requirePermission("grade-appeals:read"),asyncHandler(async(req,res)=>{
 const page=z.coerce.number().int().min(1).default(1).parse(req.query.page),limit=z.coerce.number().int().min(1).max(100).default(20).parse(req.query.limit);
 const status=z.enum(["submitted","under_review","resolved_no_change","correction_recommended","referred_to_examiner","withdrawn"]).optional().parse(req.query.status);
 const filter:Record<string,unknown>={institution:org(req)};if(status)filter.status=status;
 if(!global(req)){const m=req.membership!;if(!m.campusScopes.length||!m.departmentScopes.length)throw new HttpError(403,"GRADE_APPEAL_SCOPE_REQUIRED","Explicit campus and department scopes are required.");filter.campus={$in:m.campusScopes};filter.department={$in:m.departmentScopes};}
 const [rows,total]=await Promise.all([GradeAppealModel.find(filter).populate("student","studentNumber displayName").populate("exam","title examType startsAt").populate("gradeResult","marksObtained maxMarks publishedAt").sort({submittedAt:-1}).skip((page-1)*limit).limit(limit).lean(),GradeAppealModel.countDocuments(filter)]);
 res.json({appeals:rows.map(a=>({id:String(a._id),status:a.status,reason:a.reason,reviewerNote:a.reviewerNote??null,submittedAt:a.submittedAt,reviewedAt:a.reviewedAt??null,student:a.student,exam:a.exam,grade:a.gradeResult})),pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
}));
gradeAppealsRouter.patch("/:institutionId/grade-appeals/:appealId/review",requirePermission("grade-appeals:manage"),asyncHandler(async(req,res)=>{
 if(!validId(req.params.appealId))throw new HttpError(404,"GRADE_APPEAL_NOT_FOUND","The grade appeal was not found.");
 const input=z.discriminatedUnion("action",[z.object({action:z.literal("start_review")}),z.object({action:z.literal("resolve"),decision:z.enum(["no_change","correction_recommended","referred_to_examiner"]),reviewerNote:z.string().trim().min(10).max(2000)})]).parse(req.body);
 const appeal=await GradeAppealModel.findOne({_id:req.params.appealId,institution:org(req)});
 if(!appeal)throw new HttpError(404,"GRADE_APPEAL_NOT_FOUND","The grade appeal was not found.");
 assertScope(req,String(appeal.campus),String(appeal.department));
 if(input.action==="start_review"){if(appeal.status!=="submitted")throw new HttpError(409,"INVALID_GRADE_APPEAL_TRANSITION","Only submitted appeals can enter review.");appeal.status="under_review";appeal.reviewer=actor(req);}
 else{if(appeal.status!=="under_review")throw new HttpError(409,"INVALID_GRADE_APPEAL_TRANSITION","Only appeals under review can be resolved.");appeal.status=input.decision==="no_change"?"resolved_no_change":input.decision==="correction_recommended"?"correction_recommended":"referred_to_examiner";appeal.reviewer=actor(req);appeal.reviewerNote=input.reviewerNote;appeal.reviewedAt=new Date();}
 await appeal.save();
 const action=input.action==="start_review"?"grade_appeal_review_started":"grade_appeal_resolved";
 await AcademicOperationsAuditEventModel.create({institution:org(req),actor:actor(req),entityType:"grade_appeal",entity:appeal._id,action,summary:input.action==="start_review"?"Academic staff started a grade appeal review":"Academic staff recorded a grade appeal decision: "+appeal.status});
 res.json({appeal:{id:String(appeal._id),status:appeal.status,reviewerNote:appeal.reviewerNote??null,reviewedAt:appeal.reviewedAt??null}});
}));
