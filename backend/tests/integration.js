const assert = require('node:assert/strict');
const base = 'http://localhost:6050/api';
async function call(path, method='GET', body, token, expected=200) {
 const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await res.json();
 assert.equal(res.status,expected,method+' '+path+' '+JSON.stringify(data));
 return data;
}
async function main(){
 const password='CI-test-password-123!';
 const a=await call('/auth/register','POST',{name:'CI Leader',email:'ci-leader@collabx.dev',password},null,201);
 const b=await call('/auth/register','POST',{name:'CI Member',email:'ci-member@collabx.dev',password},null,201);
 await call('/auth/login','POST',{email:a.email,password:'incorrect'},null,401);
 const login=await call('/auth/login','POST',{email:a.email,password});
 assert.equal(login._id,a._id);
 await call('/auth/me','GET',undefined,null,401);
 await call('/auth/me','GET',undefined,a.token);
 const h=await call('/hackathons','POST',{title:'CI Hackathon',description:'Integration test',startDate:'2027-01-01',endDate:'2027-01-03'},a.token,201);
 await call('/hackathons/'+h._id+'/join','POST',{},b.token);
 const t=await call('/teams','POST',{name:'CI Team',hackathonId:h._id},a.token,201);
 await call('/teams/'+t._id+'/chat','GET',undefined,b.token,403);
 await call('/tasks/'+t._id,'GET',undefined,b.token,403);
 await call('/teams/'+t._id+'/request','POST',{message:'Join please'},b.token);
 const detail=await call('/teams/'+t._id,'GET',undefined,a.token);
 const request=detail.joinRequests[0]._id;
 await call('/teams/'+t._id+'/requests/'+request,'PUT',{action:'accept'},a.token);
 await call('/teams/'+t._id+'/requests/'+request,'PUT',{action:'accept'},a.token,409);
 await call('/teams/'+t._id+'/chat','GET',undefined,b.token);
 const task=await call('/tasks/'+t._id,'POST',{title:'CI Task',assignee:b._id},a.token,201);
 const shared=await call('/tasks/'+t._id,'GET',undefined,b.token);
 assert.equal(shared[0].id,task.id);
 const moved=await call('/tasks/'+t._id+'/'+task.id,'PATCH',{status:'review'},b.token);
 assert.equal(moved.status,'review');
 await call('/tasks/'+t._id+'/'+task.id,'DELETE',undefined,a.token);
 assert.equal((await call('/tasks/'+t._id,'GET',undefined,b.token)).length,0);
 const p=await call('/projects','POST',{title:'CI Project',description:'Integration test',teamId:t._id},a.token,201);
 const liked=await call('/projects/'+p._id+'/like','PUT',{},b.token);
 assert.ok(liked.likes.includes(b._id));
 const unliked=await call('/projects/'+p._id+'/like','PUT',{},b.token);
 assert.ok(!unliked.likes.includes(b._id));
 await call('/projects/'+p._id,'DELETE',undefined,b.token,404);
 await call('/projects/'+p._id,'DELETE',undefined,a.token);
 await call('/projects/'+p._id,'GET',undefined,a.token,404);
 console.log('Authentication, hackathon, team membership, chat authorization and showcase integration checks passed');
}
main().catch(err=>{console.error(err);process.exitCode=1});
