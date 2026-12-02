import {Router,type Request} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {asyncHandler,HttpError} from "../lib/http.js";
import {authenticate,requireInstitutionMembership,requirePermission} from "../middleware/auth.js";
import {StudentModel} from "../models/Student.js";
import {AdmissionApplicationModel} from "../models/AdmissionApplication.js";
import {CourseOfferingModel} from "../models/CourseOffering.js";
import {CourseRegistrationModel} from "../models/CourseRegistration.js";
import {AttendanceRecordModel} from "../models/AttendanceRecord.js";
import {AcademicGradeResultModel} from "../models/AcademicGradeResult.js";
import {AcademicOperationsAuditEventModel} from "../models/AcademicOperationsAuditEvent.js";

export const analyticsRouter=Router();
analyticsRouter.use(authenticate);
analyticsRouter.use("/:institutionId",requireInstitutionMembership);
const globalScope=(req:Request)=>["owner","institution_administrator"].includes(req.membership!.role);
const safeMetric=(value:number)=>({value:value>=5?value:null,suppressed:value<5});
const safeBreakdown=(rows:Array<{_id:string;count:number}>)=>rows.map(row=>({key:row._id,value:row.count>=5?row.count:null,suppressed:row.count<5}));

const rangeSchema=z.object({from:z.coerce.date().optional(),to:z.coerce.date().optional()});
analyticsRouter.get("/:institutionId/analytics/academic-overview",requirePermission("analytics:read"),asyncHandler(async(req,res)=>{
 const parsed=rangeSchema.safeParse(req.query);
 if(!parsed.success)throw new HttpError(400,"INVALID_ANALYTICS_RANGE","Provide valid ISO dates for the reporting range.");
 const now=new Date(),to=parsed.data.to??now,from=parsed.data.from??new Date(now.getTime()-90*86400000);
 if(from>to||to.getTime()-from.getTime()>366*86400000)throw new HttpError(400,"INVALID_ANALYTICS_RANGE","The reporting range must be ordered and no longer than 366 days.");
 const institutionId=new mongoose.Types.ObjectId(req.params.institutionId);
 const scope=globalScope(req)?{}:(()=>{
  const membership=req.membership!;
  if(!membership.campusScopes.length||!membership.departmentScopes.length)throw new HttpError(403,"ANALYTICS_SCOPE_REQUIRED","Explicit campus and department scopes are required.");
  return {campus:{$in:membership.campusScopes},department:{$in:membership.departmentScopes}};
 })();
 const scopeMatch=globalScope(req)?{}:{"offering.campus":{$in:req.membership!.campusScopes},"offering.department":{$in:req.membership!.departmentScopes}};
 const sessionScopeMatch=globalScope(req)?{}:{"session.campus":{$in:req.membership!.campusScopes},"session.department":{$in:req.membership!.departmentScopes}};
 const [enrolledStudents,applicationRows,activeSections,registrationRows,attendanceRows,gradeRows]=await Promise.all([
  StudentModel.countDocuments({institution:institutionId,...scope,enrollmentStatus:"enrolled"}),
  AdmissionApplicationModel.aggregate([{ $match:{institution:institutionId,submittedAt:{$gte:from,$lte:to},...scope}},{ $group:{_id:"$status",count:{$sum:1}}},{ $sort:{_id:1}}]),
  CourseOfferingModel.countDocuments({institution:institutionId,...scope,status:"open"}),
  CourseRegistrationModel.aggregate([
   {$match:{institution:institutionId,registeredAt:{$gte:from,$lte:to}}},
   {$lookup:{from:"courseofferings",localField:"offering",foreignField:"_id",as:"offering"}},
   {$unwind:"$offering"},{$match:scopeMatch},{$group:{_id:"$status",count:{$sum:1}}},{$sort:{_id:1}}
  ]),
  AttendanceRecordModel.aggregate([
   {$match:{institution:institutionId,recordedAt:{$gte:from,$lte:to}}},
   {$lookup:{from:"classsessions",localField:"session",foreignField:"_id",as:"session"}},
   {$unwind:"$session"},{$match:sessionScopeMatch},{$group:{_id:"$status",count:{$sum:1}}},{$sort:{_id:1}}
  ]),
  AcademicGradeResultModel.aggregate([
   {$match:{institution:institutionId,status:"published",publishedAt:{$gte:from,$lte:to}}},
   {$lookup:{from:"courseofferings",localField:"offering",foreignField:"_id",as:"offering"}},
   {$unwind:"$offering"},{$match:scopeMatch},
   {$lookup:{from:"academicexams",localField:"exam",foreignField:"_id",as:"exam"}},
   {$unwind:"$exam"},
   {$group:{_id:null,count:{$sum:1},passed:{$sum:{$cond:[{$gte:["$marksObtained","$exam.passingMarks"]},1,0]}}}}
  ])
 ]);
 const grade=gradeRows[0]??{count:0,passed:0};
 await AcademicOperationsAuditEventModel.create({institution:institutionId,actor:req.authUser!._id,entityType:"analytics",entity:institutionId,action:"analytics_viewed",summary:"Academic operations analytics viewed for "+from.toISOString()+" to "+to.toISOString()});
 res.json({
  range:{from:from.toISOString(),to:to.toISOString()},
  privacy:{minimumGroupSize:5,suppressedValues:"Groups smaller than five are withheld."},
  studentsEnrolled:safeMetric(enrolledStudents),
  applications:{total:safeMetric(applicationRows.reduce((n,r)=>n+r.count,0)),byStatus:safeBreakdown(applicationRows)},
  activeSections:safeMetric(activeSections),
  registrations:{total:safeMetric(registrationRows.reduce((n,r)=>n+r.count,0)),byStatus:safeBreakdown(registrationRows)},
  attendance:{total:safeMetric(attendanceRows.reduce((n,r)=>n+r.count,0)),byOutcome:safeBreakdown(attendanceRows)},
  publishedGrades:{total:safeMetric(grade.count),passRate:grade.count>=5?Math.round((grade.passed/grade.count)*1000)/10:null,suppressed:grade.count<5}
 });
}));
