import mongoose,{Schema} from "mongoose";
export const ACADEMIC_CREDENTIAL_STATUSES=["active","revoked"] as const;
export interface AcademicCredentialDocument extends mongoose.Document{
 institution:mongoose.Types.ObjectId;request:mongoose.Types.ObjectId;student:mongoose.Types.ObjectId;campus:mongoose.Types.ObjectId;department:mongoose.Types.ObjectId;
 credentialType:"official_transcript"|"enrollment_verification";copyNumber:number;serialNumber:string;verificationTokenHash:string;
 status:typeof ACADEMIC_CREDENTIAL_STATUSES[number];issuedBy:mongoose.Types.ObjectId;issuedAt:Date;revokedBy?:mongoose.Types.ObjectId;revokedAt?:Date;revocationReason?:string;
}
const schema=new Schema<AcademicCredentialDocument>({
 institution:{type:Schema.Types.ObjectId,ref:"Institution",required:true,immutable:true},
 request:{type:Schema.Types.ObjectId,ref:"AcademicRecordRequest",required:true,immutable:true},
 student:{type:Schema.Types.ObjectId,ref:"Student",required:true,immutable:true},
 campus:{type:Schema.Types.ObjectId,ref:"Campus",required:true,immutable:true},
 department:{type:Schema.Types.ObjectId,ref:"Department",required:true,immutable:true},
 credentialType:{type:String,enum:["official_transcript","enrollment_verification"],required:true,immutable:true},
 copyNumber:{type:Number,required:true,min:1,max:5,immutable:true},
 serialNumber:{type:String,required:true,trim:true,uppercase:true,minlength:4,maxlength:80,immutable:true},
 verificationTokenHash:{type:String,required:true,select:false,immutable:true},
 status:{type:String,enum:ACADEMIC_CREDENTIAL_STATUSES,default:"active",required:true},
 issuedBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},issuedAt:{type:Date,default:Date.now,required:true,immutable:true},
 revokedBy:{type:Schema.Types.ObjectId,ref:"User"},revokedAt:{type:Date},revocationReason:{type:String,trim:true,maxlength:1000}
},{timestamps:true,versionKey:false});
schema.index({institution:1,serialNumber:1},{unique:true});
schema.index({request:1,copyNumber:1},{unique:true});
schema.index({verificationTokenHash:1},{unique:true});
schema.index({institution:1,campus:1,department:1,issuedAt:-1});
schema.index({institution:1,student:1,issuedAt:-1});
schema.pre("validate",function(){
 if(this.status==="revoked"&&(!this.revokedBy||!this.revokedAt||!this.revocationReason))this.invalidate("revokedAt","Revoked credentials require actor, timestamp and reason.");
});
export const AcademicCredentialModel=mongoose.model<AcademicCredentialDocument>("AcademicCredential",schema);
