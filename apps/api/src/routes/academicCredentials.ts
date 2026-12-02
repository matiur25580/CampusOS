import {Router,type Request} from "express";
import mongoose from "mongoose";
import {createHash,randomBytes} from "node:crypto";
import {z} from "zod";
import {asyncHandler,HttpError} from "../lib/http.js";
import {authenticate,requireInstitutionMembership,requirePermission} from "../middleware/auth.js";
import {AcademicRecordRequestModel} from "../models/AcademicRecordRequest.js";
import {AcademicCredentialModel} from "../models/AcademicCredential.js";
import {StudentModel} from "../models/Student.js";
import {AcademicOperationsAuditEventModel} from "../models/AcademicOperationsAuditEvent.js";
export const academicCredentialsRouter=Router();
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
const validId=(v:string)=>mongoose.isValidObjectId(v),org=(req:Request)=>req.params.institutionId,actor=(req:Request)=>req.authUser!._id;
const global=(req:Request)=>["owner","institution_administrator"].includes(req.membership!.role);
const assertScope=(req:Request,campus:string,department:string)=>{if(global(req))return;const m=req.membership!;if(!m.campusScopes.some(x=>String(x)===campus)||!m.departmentScopes.some(x=>String(x)===department))throw new HttpError(404,"ACADEMIC_CREDENTIAL_NOT_FOUND","The academic credential was not found.");};
const audit=async(req:Request,id:mongoose.Types.ObjectId,action:"academic_credential_issued"|"academic_credential_revoked",summary:string)=>AcademicOperationsAuditEventModel.create({institution:org(req),actor:actor(req),entityType:"academic_credential",entity:id,action,summary});
const safe=(c:InstanceType<typeof AcademicCredentialModel>)=>({id:String(c._id),requestId:String(c.request),credentialType:c.credentialType,copyNumber:c.copyNumber,serialNumber:c.serialNumber,status:c.status,issuedAt:c.issuedAt,revokedAt:c.revokedAt??null,revocationReason:c.revocationReason??null});
const issueInput=z.object({requestId:z.string().refine(validId),copyNumber:z.coerce.number().int().min(1).max(5),serialNumber:z.string().trim().min(4).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9._/-]*$/)});
const revokeInput=z.object({reason:z.string().trim().min(10).max(1000)});
const page=z.object({page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(20),status:z.enum(["active","revoked"]).optional()});
// Public verification reveals only minimal document metadata; raw tokens are never stored.
academicCredentialsRouter.get("/academic-credentials/verify/:verificationCode",asyncHandler(async(req,res)=>{
 const code=z.string().regex(/^[a-f0-9]{64}$/i).parse(req.params.verificationCode);
 const credential=await AcademicCredentialModel.findOne({verificationTokenHash:hash(code)}).select("+verificationTokenHash").lean();
 if(!credential){res.status(404).json({valid:false,status:"not_found"});return;}
 res.json({valid:credential.status==="active",status:credential.status,credentialType:credential.credentialType,serialNumber:credential.serialNumber,issuedAt:credential.issuedAt});
}));
academicCredentialsRouter.use("/institutions/:institutionId",authenticate,requireInstitutionMembership);
academicCredentialsRouter.post("/institutions/:institutionId/academic-credentials",requirePermission("academic-credentials:manage"),asyncHandler(async(req,res)=>{
 const input=issueInput.parse(req.body);
 const request=await AcademicRecordRequestModel.findOne({_id:input.requestId,institution:org(req)});
 if(!request)throw new HttpError(404,"ACADEMIC_RECORD_REQUEST_NOT_FOUND","The fulfilled academic record request was not found.");
 assertScope(req,String(request.campus),String(request.department));
 if(request.status!=="fulfilled")throw new HttpError(409,"ACADEMIC_RECORD_REQUEST_NOT_FULFILLED","Only fulfilled academic record requests can receive a credential register entry.");
 if(input.copyNumber>request.copies)throw new HttpError(400,"INVALID_CREDENTIAL_COPY","The copy number exceeds the approved request quantity.");
 const rawCode=randomBytes(32).toString("hex");
 try{
  const credential=await AcademicCredentialModel.create({institution:request.institution,request:request._id,student:request.student,campus:request.campus,department:request.department,credentialType:request.requestType,copyNumber:input.copyNumber,serialNumber:input.serialNumber,verificationTokenHash:hash(rawCode),issuedBy:actor(req),issuedAt:new Date(),status:"active"});
  await audit(req,credential._id,"academic_credential_issued","Registrar registered an issued academic credential.");
  res.status(201).json({credential:safe(credential),verificationCode:rawCode,verificationPath:"/api/v1/academic-credentials/verify/"+rawCode,codeDisclosure:"This verification code is shown once. Store or deliver it securely; CampusOS stores only its SHA-256 digest."});
 }catch(error){if(typeof error==="object"&&error!==null&&"code" in error&&(error as {code?:number}).code===11000)throw new HttpError(409,"CREDENTIAL_ALREADY_REGISTERED","That serial number or request copy already has a credential record.");throw error;}
}));
academicCredentialsRouter.get("/institutions/:institutionId/academic-credentials",requirePermission("academic-credentials:read"),asyncHandler(async(req,res)=>{
 const q=page.parse(req.query),filter:Record<string,unknown>={institution:org(req)};if(q.status)filter.status=q.status;
 if(!global(req)){const m=req.membership!;if(!m.campusScopes.length||!m.departmentScopes.length)throw new HttpError(403,"ACADEMIC_CREDENTIAL_SCOPE_REQUIRED","Explicit campus and department scopes are required.");filter.campus={$in:m.campusScopes};filter.department={$in:m.departmentScopes};}
 const [rows,total]=await Promise.all([AcademicCredentialModel.find(filter).select("-verificationTokenHash").populate("student","studentNumber displayName").sort({issuedAt:-1}).skip((q.page-1)*q.limit).limit(q.limit).lean(),AcademicCredentialModel.countDocuments(filter)]);
 res.json({credentials:rows.map(c=>({id:String(c._id),requestId:String(c.request),credentialType:c.credentialType,copyNumber:c.copyNumber,serialNumber:c.serialNumber,status:c.status,issuedAt:c.issuedAt,revokedAt:c.revokedAt??null,revocationReason:c.revocationReason??null,student:c.student})),pagination:{page:q.page,limit:q.limit,total,pages:Math.ceil(total/q.limit)}});
}));
academicCredentialsRouter.get("/institutions/:institutionId/student-portal/academic-credentials",requirePermission("student:portal:read"),asyncHandler(async(req,res)=>{
 if(req.membership!.role!=="student")throw new HttpError(403,"PERMISSION_DENIED","Student portal access is required.");
 const student=await StudentModel.findOne({institution:org(req),portalUser:actor(req)}).select("_id");
 if(!student)throw new HttpError(404,"STUDENT_PORTAL_NOT_LINKED","No student record is linked to this account.");
 const rows=await AcademicCredentialModel.find({institution:org(req),student:student._id}).select("-verificationTokenHash").sort({issuedAt:-1}).limit(50).lean();
 res.json({credentials:rows.map(c=>({id:String(c._id),credentialType:c.credentialType,copyNumber:c.copyNumber,serialNumber:c.serialNumber,status:c.status,issuedAt:c.issuedAt,revokedAt:c.revokedAt??null,revocationReason:c.revocationReason??null}))});
}));
academicCredentialsRouter.patch("/institutions/:institutionId/academic-credentials/:credentialId/revoke",requirePermission("academic-credentials:manage"),asyncHandler(async(req,res)=>{
 if(!validId(req.params.credentialId))throw new HttpError(404,"ACADEMIC_CREDENTIAL_NOT_FOUND","The credential was not found.");
 const input=revokeInput.parse(req.body),credential=await AcademicCredentialModel.findOne({_id:req.params.credentialId,institution:org(req)});
 if(!credential)throw new HttpError(404,"ACADEMIC_CREDENTIAL_NOT_FOUND","The credential was not found.");
 assertScope(req,String(credential.campus),String(credential.department));
 if(credential.status!=="active")throw new HttpError(409,"ACADEMIC_CREDENTIAL_NOT_ACTIVE","Only active credentials can be revoked.");
 credential.status="revoked";credential.revokedBy=actor(req);credential.revokedAt=new Date();credential.revocationReason=input.reason;await credential.save();
 await audit(req,credential._id,"academic_credential_revoked","Registrar revoked an academic credential with a recorded reason.");
 res.json({credential:safe(credential)});
}));
