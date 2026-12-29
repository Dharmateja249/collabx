const {AsyncLocalStorage}=require('node:async_hooks');
const context=new AsyncLocalStorage();
const current=()=>context.getStore()||null;
const run=(scope,fn)=>context.run(scope||null,fn);
function tokenScope(decoded){
 if(decoded.demo===undefined)return null;
 if(typeof decoded.demo!=='string'||!/^[a-f0-9]{32}$/.test(decoded.demo)||!Number.isFinite(decoded.exp))throw Error('Invalid demo session');
 return {id:decoded.demo,expiresAt:new Date(decoded.exp*1000)};
}
const sharedDemoEmail=email=>/^collabx-demo-(leader|teammate|python|design|data|cloud)@example\.net$/i.test(email||'');
function plugin(schema){
 schema.add({demoScope:{type:String,select:false,immutable:true},demoExpiresAt:{type:Date,select:false,immutable:true}});
 schema.index({demoScope:1});
 schema.index({demoExpiresAt:1},{expireAfterSeconds:0});
 const guard=function(){
  const s=current();this.where({demoScope:s?.id||null});
  if(s&&this.getOptions().upsert){
   const update=this.getUpdate();
   if(Array.isArray(update))throw Error('Demo pipeline upsert not allowed');
   this.setUpdate({...update,$setOnInsert:{...update.$setOnInsert,demoScope:s.id,demoExpiresAt:s.expiresAt}});
  }
 };
 schema.pre(['find','findOne','findOneAndUpdate','findOneAndDelete','findOneAndReplace','updateOne','updateMany','replaceOne','deleteOne','deleteMany','countDocuments','distinct'],guard);
 schema.pre('validate',function(){if(this.isNew){const s=current();if(s){this.demoScope=s.id;this.demoExpiresAt=s.expiresAt}}});
 schema.pre('save',function(){if(!this.isNew)this.$where={...this.$where,demoScope:current()?.id||null}});
 // Aggregate and estimated counts are intentionally forbidden on scoped models.
 schema.pre('aggregate',function(){throw Error('Unscoped aggregation is not allowed')});
 schema.pre('estimatedDocumentCount',function(){throw Error('Unscoped estimated count is not allowed')});
}
module.exports={current,run,tokenScope,sharedDemoEmail,plugin};
