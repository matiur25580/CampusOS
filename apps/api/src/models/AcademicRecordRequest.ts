import mongoose,{Schema} from "mongoose";
export const ACADEMIC_RECORD_TYPES=["official_transcript","enrollment_verification"] as const;
export const ACADEMIC_RECORD_STATUSES=["submitted","under_review","approved","rejected","fulfilled","cancelled"] as const;
export interface AcademicRecordRequestDocument extends mongoose.Document{
 institution:mongoose.Types.ObjectId;student:mongoose.Types.ObjectId;campus:mongoose.Types.ObjectId;department:mongoose.Types.ObjectId;
 requestType:typeof ACADEMIC_RECORD_TYPES[number];purpose:"further_study"|"employment"|"personal"|"other";copies:number;studentNote?:string;
 status:typeof ACADEMIC_RECORD_STATUSES[number];reviewer?:mongoose.Types.ObjectId;reviewerNote?:string;reviewedAt?:Date;
 fulfillmentReference?:string;fulfilledAt?:Date;submittedAt:Date;createdAt:Date;updatedAt:Date;
}
const schema=new Schema<AcademicRecordRequestDocument>({
 institution:{type:Schema.Types.ObjectId,ref:"Institution",required:true,immutable:true},
 student:{type:Schema.Types.ObjectId,ref:"Student",required:true,immutable:true},
 campus:{type:Schema.Types.ObjectId,ref:"Campus",required:true,immutable:true},
 department:{type:Schema.Types.ObjectId,ref:"Department",required:true,immutable:true},
 requestType:{type:String,enum:ACADEMIC_RECORD_TYPES,required:true,immutable:true},
 purpose:{type:String,enum:["further_study","employment","personal","other"],required:true,immutable:true},
 copies:{type:Number,required:true,min:1,max:5,immutable:true},
 studentNote:{type:String,trim:true,maxlength:500,immutable:true},
 status:{type:String,enum:ACADEMIC_RECORD_STATUSES,default:"submitted",required:true},
 reviewer:{type:Schema.Types.ObjectId,ref:"User"},reviewerNote:{type:String,trim:true,maxlength:2000},reviewedAt:{type:Date},
 fulfillmentReference:{type:String,trim:true,maxlength:100},fulfilledAt:{type:Date},
 submittedAt:{type:Date,default:Date.now,required:true,immutable:true}
},{timestamps:true,versionKey:false});
schema.index({institution:1,student:1,submittedAt:-1});
schema.index({institution:1,campus:1,department:1,status:1,submittedAt:-1});
schema.pre("validate",function(){
 if(["approved","rejected","fulfilled"].includes(this.status)&&(!this.reviewer||!this.reviewedAt))this.invalidate("reviewedAt","Reviewed requests require a reviewer and review timestamp.");
 if(this.status==="rejected"&&!this.reviewerNote)this.invalidate("reviewerNote","Rejected requests require a reason.");
 if(this.status==="fulfilled"&&(!this.fulfillmentReference||!this.fulfilledAt))this.invalidate("fulfilledAt","Fulfilled requests require an issuance reference and timestamp.");
});
export const AcademicRecordRequestModel=mongoose.model<AcademicRecordRequestDocument>("AcademicRecordRequest",schema);
