import mongoose,{Schema} from "mongoose";
export const GUARDIAN_RELATIONSHIPS=["parent","legal_guardian","guardian","caregiver"] as const;
export type GuardianRelationship=typeof GUARDIAN_RELATIONSHIPS[number];
const schema=new Schema({institution:{type:Schema.Types.ObjectId,ref:"Institution",required:true,immutable:true},guardian:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},student:{type:Schema.Types.ObjectId,ref:"Student",required:true,immutable:true},relationship:{type:String,enum:GUARDIAN_RELATIONSHIPS,required:true,immutable:true},status:{type:String,enum:["active","revoked"],default:"active",required:true},verifiedBy:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},verifiedAt:{type:Date,default:Date.now,required:true,immutable:true},revokedBy:{type:Schema.Types.ObjectId,ref:"User"},revokedAt:{type:Date}},{timestamps:true,versionKey:false});
schema.index({institution:1,guardian:1,student:1},{unique:true});
schema.index({institution:1,guardian:1,status:1,createdAt:-1});
schema.index({institution:1,student:1,status:1});
export const GuardianStudentLinkModel=mongoose.model("GuardianStudentLink",schema);
