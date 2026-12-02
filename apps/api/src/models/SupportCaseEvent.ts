import mongoose,{Schema} from "mongoose";
const schema=new Schema({institution:{type:Schema.Types.ObjectId,ref:"Institution",required:true,immutable:true},supportCase:{type:Schema.Types.ObjectId,ref:"SupportCase",required:true,immutable:true},actor:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},eventType:{type:String,enum:["case_opened","case_assigned","status_changed","note_added"],required:true,immutable:true},summary:{type:String,required:true,trim:true,maxlength:600,immutable:true},occurredAt:{type:Date,default:Date.now,required:true,immutable:true}},{versionKey:false,timestamps:false});
schema.index({institution:1,supportCase:1,occurredAt:1});
schema.pre("save",function(){if(!this.isNew)throw new Error("Support case events are append-only.");});
for(const op of ["findOneAndUpdate","updateOne","updateMany","deleteOne","deleteMany","findOneAndDelete","replaceOne"] as const)schema.pre(op,function(){throw new Error("Support case events are append-only.");});
export const SupportCaseEventModel=mongoose.model("SupportCaseEvent",schema);
