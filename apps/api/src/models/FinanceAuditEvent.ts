import mongoose,{Schema} from "mongoose";
const schema=new Schema({institution:{type:Schema.Types.ObjectId,ref:"Institution",required:true,immutable:true},actor:{type:Schema.Types.ObjectId,ref:"User",required:true,immutable:true},entityType:{type:String,enum:["invoice","payment"],required:true,immutable:true},entity:{type:Schema.Types.ObjectId,required:true,immutable:true},action:{type:String,enum:["invoice_issued","invoice_waived","payment_received","invoice_voided"],required:true,immutable:true},summary:{type:String,required:true,trim:true,maxlength:300,immutable:true},occurredAt:{type:Date,default:Date.now,required:true,immutable:true}},{versionKey:false,timestamps:false});
schema.index({institution:1,occurredAt:-1});
schema.pre("save",function(){if(!this.isNew)throw new Error("Finance audit events are append-only.");});
for(const op of ["findOneAndUpdate","updateOne","updateMany","deleteOne","deleteMany","findOneAndDelete","replaceOne"] as const)schema.pre(op,function(){throw new Error("Finance audit events are append-only.");});
export const FinanceAuditEventModel=mongoose.model("FinanceAuditEvent",schema);
