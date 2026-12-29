const assert=require('node:assert/strict');
const mongoose=require('mongoose');
const jwt=require('jsonwebtoken');
const {io}=require('../../frontend/node_modules/socket.io-client');
const base='http://127.0.0.1:6053';
const uri=process.env.MONGO_URI;
if(uri!=='mongodb://127.0.0.1:27017/collabx_demo_ci')throw Error('Refusing demo tests outside isolated CI database');
async function req(path,token,method='GET',body,expected=200){
 const r=await fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 const d=await r.json();assert.ok((Array.isArray(expected)?expected:[expected]).includes(r.status),method+' '+path+' '+r.status+' '+JSON.stringify(d).slice(0,300));return d;
}
async function connect(token){return new Promise((resolve,reject)=>{const s=io(base,{auth:{token},transports:['websocket'],reconnection:false,timeout:5000});s.once('connect',()=>resolve(s));s.once('connect_error',e=>{s.disconnect();reject(e)})})}
async function ack(s,event,data){return new Promise((resolve,reject)=>s.timeout(5000).emit(event,data,(e,result)=>e?reject(e):resolve(result)))}
(async()=>{
 const real=await req('/auth/register',null,'POST',{name:'Real CI User',email:'real-ci@collabx.dev',password:'CI-only-password-2027!'},201);
 const event=await req('/hackathons',real.token,'POST',{title:'Real private fixture',description:'Normal account regression',startDate:'2027-02-01',endDate:'2027-02-03'},201);
 const realTeam=await req('/teams',real.token,'POST',{name:'Real fixture team',hackathonId:event._id},201);
 const a=await req('/auth/demo',null,'POST',{},201),b=await req('/auth/demo',null,'POST',{},201);
 assert.ok(a.isDemo&&b.isDemo&&a._id!==b._id);
 assert.ok((await req('/auth/me',a.token)).isDemo);
 assert.equal((await req('/auth/me',real.token)).isDemo,false);
 const ah=await req('/hackathons',a.token),bh=await req('/hackathons',b.token),rh=await req('/hackathons',real.token);
 assert.equal(ah.length,2);assert.equal(bh.length,2);assert.deepEqual(rh.map(h=>h._id),[event._id]);
 assert.ok(!ah.some(h=>bh.some(x=>x._id===h._id)));
 const at=(await req('/teams',a.token)).find(t=>t.name.includes('Campus Builders'));
 const bt=(await req('/teams',b.token)).find(t=>t.name.includes('Campus Builders'));
 assert.notEqual(at._id,bt._id);
 await req('/hackathons/'+event._id,a.token,'GET',undefined,404);
 await req('/hackathons/'+ah[0]._id,real.token,'GET',undefined,404);
 await req('/hackathons/'+bh[0]._id+'/join',a.token,'POST',{},404);
 await req('/teams/'+bt._id,a.token,'GET',undefined,404);
 await req('/users/'+b._id,a.token,'GET',undefined,404);
 await req('/users/'+real._id,a.token,'GET',undefined,404);
 await req('/users/'+a._id,real.token,'GET',undefined,404);
 const aUsers=await req('/users',a.token);assert.equal(aUsers.length,5);
 assert.equal((await req('/users',real.token)).length,1);
 const tasks=await req('/tasks/'+at._id,a.token);assert.equal(tasks.length,4);
 await req('/tasks/'+bt._id,a.token,'GET',undefined,403);
 await req('/tasks/'+at._id,real.token,'GET',undefined,403);
 const task=await req('/tasks/'+at._id,a.token,'POST',{title:'Isolation marker'},201);
 await req('/tasks/'+at._id+'/'+task._id,b.token,'DELETE',undefined,403);
 await req('/tasks/'+at._id+'/'+task._id,a.token,'PATCH',{status:'done'});
 await req('/tasks/'+at._id+'/import',a.token,'POST',{tasks:[{legacyId:'demo-import',title:'Imported scoped task'}]});
 assert.ok((await req('/tasks/'+at._id,a.token)).some(t=>t.title==='Imported scoped task'));
 assert.ok(!(await req('/tasks/'+bt._id,b.token)).some(t=>t.title==='Isolation marker'));
 const match=await req('/users/matchmaking?hackathonId='+at.hackathonId._id+'&teamId='+at._id,a.token);
 assert.ok(match.ranked.length>=2);assert.ok(match.ranked.every(u=>aUsers.some(v=>v._id===u._id)));
 for(const candidate of match.ranked){
  const profile=await req('/users/'+candidate._id,a.token);
  assert.ok(profile.bio&&profile.skills.length&&profile.interests.length&&profile.achievements.length);
  assert.ok(profile.hackathonsParticipated.some(h=>h.title==='[DEMO] Open Campus Sprint'&&new Date(h.endDate)<new Date()&&h.themes.length));
  assert.ok(profile.teams.some(t=>t.name==='[DEMO] Open Campus Collective'&&t.archivedAt&&t.hackathonId?.title==='[DEMO] Open Campus Sprint'));
  assert.ok(!Object.hasOwn(profile,'email')&&!Object.hasOwn(profile,'password')&&!Object.hasOwn(profile,'demoScope'));
  const work=await req('/projects?author='+candidate._id,a.token);
  assert.ok(work.length&&work.every(p=>p.createdBy._id===candidate._id&&p.techStack.length));
  assert.equal((await req('/projects?author='+candidate._id,b.token)).length,0);
  await req('/users/'+candidate._id,b.token,'GET',undefined,404);
 }
 console.log('FULL TEAMMATE PROFILE API PASS');
 const burstStart=performance.now(),readTimes=[];
 const targets=match.ranked.map(u=>u._id);
 await Promise.all(Array.from({length:20},async(_,i)=>{
  for(let j=0;j<10;j++){
   const target=targets[(i+j)%targets.length],start=performance.now();
   const [profile,work]=await Promise.all([req('/users/'+target,a.token),req('/projects?author='+target,a.token)]);
   assert.equal(profile._id,target);assert.ok(work.every(p=>p.createdBy._id===target));readTimes.push(performance.now()-start);
  }
 }));
 readTimes.sort((x,y)=>x-y);
 console.log('PROFILE LOAD '+JSON.stringify({requests:400,concurrentClients:20,elapsedSeconds:+((performance.now()-burstStart)/1000).toFixed(2),pairP95Ms:Math.round(readTimes[Math.ceil(readTimes.length*.95)-1]),errors:0}));
 assert.ok(readTimes[Math.ceil(readTimes.length*.95)-1]<5000);
 const invites=await req('/teams/invitations',a.token);assert.equal(invites.length,1);
 await req('/teams/'+invites[0].teamId+'/invitations/'+invites[0].id,a.token,'PUT',{action:'accept'});
 assert.equal((await req('/teams/invitations',a.token)).length,0);
 assert.equal((await req('/teams/invitations',b.token)).length,1);
 const p=(await req('/projects',a.token))[0];
 await req('/projects/'+p._id,b.token,'GET',undefined,404);
 await req('/projects/'+p._id,real.token,'DELETE',undefined,404);
 await req('/projects/'+p._id+'/like',a.token,'PUT',{});
 const socket=await connect(a.token),other=await connect(b.token);
 try{
  assert.ok((await ack(socket,'join_team',at._id)).ok);
  assert.ok((await ack(socket,'join_team',bt._id)).error);
  assert.ok((await ack(other,'send_message',{teamId:at._id,message:'cross scope'})).error);
  assert.ok((await ack(socket,'send_message',{teamId:at._id,message:'Private demo message'})).ok);
  assert.ok((await req('/teams/'+at._id+'/chat',a.token)).some(m=>m.message==='Private demo message'));
 }finally{socket.disconnect();other.disconnect()}
 await mongoose.connect(uri);
 try{
  const db=mongoose.connection.db,scope=jwt.decode(a.token).demo;
  for(const name of ['users','hackathons','teams','tasks','projects','sessions']){
   const rows=await db.collection(name).find({demoScope:scope}).toArray();assert.ok(rows.length>0,name);
   assert.ok(rows.every(x=>x.demoExpiresAt instanceof Date&&x.demoExpiresAt>Date.now()),'Missing TTL on '+name);
   assert.ok((await db.collection(name).indexes()).some(i=>i.key.demoExpiresAt===1&&i.expireAfterSeconds===0),'Missing TTL index '+name);
  }
  await db.collection('sessions').updateOne({_id:jwt.decode(a.token).jti},{$set:{demoWrites:100}});
  await req('/tasks/'+at._id,a.token,'POST',{title:'Over limit'},429);
 }finally{await mongoose.disconnect()}
 await req('/auth/logout',a.token,'POST',{});
 await req('/auth/me',a.token,'GET',undefined,401);
 await req('/auth/me',b.token);
 await req('/auth/me',real.token);
 console.log('DEMO ISOLATION PASS: scoped reads, writes, import, matchmaking, invitations, portfolio, sockets, TTL, write cap, logout and normal accounts');
})().catch(e=>{console.error(e);process.exitCode=1});
