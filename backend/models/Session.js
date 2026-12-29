const mongoose=require('mongoose');
const schema=new mongoose.Schema({
 _id:{type:String,required:true},
 user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
 demoWrites:{type:Number,default:0},
 expiresAt:{type:Date,required:true,index:{expires:0}}
},{timestamps:true});
module.exports=mongoose.model('Session',schema);
