const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const fs=require('node:fs');
const net=require('node:net');
const mongoose=require('mongoose');
const jwt=require('jsonwebtoken');
const {io}=require('../../frontend/node_modules/socket.io-client');
const User=require('../models/User'),Team=require('../models/Team'),Hackathon=require('../models/Hackathon'),Session=require('../models/Session');
const base='http://127.0.0.1:6051';
const uri=process.env.MONGO_URI;
if(uri!=='mongodb://127.0.0.1:27017/collabx_extreme_ci'||process.env.NODE_ENV!=='production')throw Error('Refusing stress tests outside isolated CI database');
const secret=process.env.JWT_SECRET;
let server,sockets=[],report={scenarios:[],load:[]};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function request(path,{method='GET',token,body,raw,headers={}}={}){
 const start=performance.now();
 const response=await fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},body:raw!==undefined?raw:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 const data=await response.json();
 assert.ok(response.status<500,method+' '+path+' unexpected '+response.status+' '+JSON.stringify(data));
 assert.ok(!data?.stack, 'Stack exposed');
 return {status:response.status,data,ms:performance.now()-start,headers:response.headers};
}
async function check(path,opts,status=200){const r=await request(path,opts);assert.ok((Array.isArray(status)?status:[status]).includes(r.status),path+' '+r.status+' '+JSON.stringify(r.data).slice(0,500));return r.data}
async function scenario(name,fn){const start=performance.now();try{await fn();report.scenarios.push({name,result:'pass',ms:Math.round(performance.now()-start)});console.log('STRESS PASS '+name)}catch(e){report.scenarios.push({name,result:'fail',error:e.message});console.error('STRESS FAIL '+name,e.message)}}
async function start(mongoUri=uri){server=spawn(process.execPath,['server.js'],{cwd:require('node:path').resolve(__dirname,'..'),env:{...process.env,MONGO_URI:mongoUri,PORT:'6051',SERVE_FRONTEND:'true',CLIENT_URL:base},stdio:['ignore','inherit','inherit']});for(let i=0;i<100;i++){try{if((await fetch(base+'/api/health',{signal:AbortSignal.timeout(1000)})).ok)return}catch{}if(server.exitCode!==null)throw Error('Server exited');await wait(200)}throw Error('Server startup timeout')}
async function stop(){const child=server;server=null;if(!child||child.exitCode!==null||child.signalCode!==null)return;const done=new Promise(r=>child.once('exit',r));child.kill('SIGTERM');const timer=setTimeout(()=>child.kill('SIGKILL'),3000);try{await done}finally{clearTimeout(timer)}}
async function connect(token){const s=io(base,{auth:{token},transports:['websocket'],reconnection:false,timeout:5000,forceNew:true});sockets.push(s);await new Promise((resolve,reject)=>{s.once('connect',resolve);s.once('connect_error',reject)});return s}
function emit(s,event,payload){return new Promise((resolve,reject)=>s.timeout(10000).emit(event,payload,(err,result)=>err?reject(err):resolve(result)))}
async function pool(count,concurrency,fn){let cursor=0;const results=[];await Promise.all(Array.from({length:concurrency},async()=>{while(cursor<count){const i=cursor++;results[i]=await fn(i)}}));return results}
const percentile=(nums,p)=>[...nums].sort((a,b)=>a-b)[Math.ceil(nums.length*p)-1];
async function main(){
 await mongoose.connect(uri);await mongoose.connection.dropDatabase();await Promise.all([User.init(),Team.init(),Session.init()]);
 const ids=Array.from({length:530},()=>new mongoose.Types.ObjectId());
 await User.collection.insertMany(ids.map((id,i)=>({_id:id,name:'Stress User '+i,email:'stress-'+i+'@collabx.dev',password:'not-a-real-login-password',skills:i===0?['React']:['Skill'+(i%30),'Python'],interests:['AI'],availability:i===529?'busy':'available',teams:[],hackathonsParticipated:[]})));
 const users=ids.slice(0,120).map(id=>{const jti=randomUUID();return {id:String(id),jti,token:jwt.sign({id:String(id)},secret,{algorithm:'HS256',expiresIn:'1h',jwtid:jti})}});
 await Session.insertMany(users.map(u=>({_id:u.jti,user:u.id,expiresAt:new Date(Date.now()+3600000)})));
 const now=Date.now(), dates={startDate:new Date(now+86400000),endDate:new Date(now+172800000)};
 const h=await Hackathon.create({title:'Stress Event',description:'Synthetic data only',createdBy:ids[0],participants:ids,teamSize:{min:1,max:5},...dates});
 const h2=await Hackathon.create({title:'Chat Event',description:'Synthetic data only',createdBy:ids[0],participants:ids,teamSize:{min:1,max:50},...dates});
 const h3=await Hackathon.create({title:'Race Event',description:'Synthetic data only',createdBy:ids[0],participants:ids,teamSize:{min:1,max:5},...dates});
 const t=await Team.create({name:'Stress Capacity',hackathonId:h._id,leader:ids[0],members:[ids[0]],requiredSkills:['Python']});
 const chat=await Team.create({name:'Stress Chat',hackathonId:h2._id,leader:ids[0],members:ids.slice(0,20)});
 const a=await Team.create({name:'Race A',hackathonId:h3._id,leader:ids[0],members:[ids[0]]});
 const b=await Team.create({name:'Race B',hackathonId:h3._id,leader:ids[1],members:[ids[1]]});
 const auth=i=>({token:users[i].token}),send=(i,body)=>({...auth(i),method:'POST',body});
 const taskPath='/tasks/'+chat.id;
 await start();
 await scenario('Malformed inputs, payload limits, and protected API isolation',async()=>{
  await check('/auth/me',{},401);
  await check('/auth/me',{token:'invalid'},401);
  await check('/users/profile',{...auth(0),method:'PUT',body:{github:'javascript:alert(1)'}},400);
  await check('/users/matchmaking?hackathonId[$ne]=x',auth(0),400);
  await check('/users/matchmaking?hackathonId='+h.id+'&skills='+encodeURIComponent('a,'.repeat(31)),auth(0),400);
  await check(taskPath,auth(25),403);
  await check(taskPath,send(0,{title:'a'.repeat(201)}),400);
  await check(taskPath,send(0,{title:'x',status:'bogus'}),400);
  await check(taskPath,send(0,{title:'x',assignee:users[25].id}),400);
  await check(taskPath,{...auth(0),method:'POST',raw:'{"title":'},400);
  await check(taskPath,send(0,{title:'x'.repeat(110000)}),413);
  await check('/projects',send(0,{title:'x',description:'x',githubUrl:'javascript:alert(1)'}),400);
  await check('/teams/'+chat.id+'/chat',auth(25),403);
  const res=await request('/health');assert.equal(res.headers.get('x-content-type-options'),'nosniff');assert.equal(res.headers.get('x-powered-by'),null);
 });
 await scenario('530 profiles and bounded explainable matchmaking',async()=>{
  const r=await check('/users/matchmaking?hackathonId='+h.id+'&skills=Python,Skill1,Skill2,React',auth(0));
  assert.equal(r.ranked.length,500);assert.equal(r.candidateLimitReached,true);assert.ok(r.suggested.length<=4);assert.ok(r.ranked.every(u=>!('email'in u)&&!('password'in u)&&u.score>=0&&u.score<=100));
  assert.deepEqual(r.covered,['react']);assert.ok(r.projectedMissing.length===0);
 });
 await scenario('Concurrent duplicate join requests and final-seat contention',async()=>{
  const duplicates=await pool(20,20,()=>request('/teams/'+t.id+'/request',send(1,{message:'Concurrent request'})));
  assert.equal(duplicates.filter(r=>r.status===200).length,1);
  await pool(15,15,i=>check('/teams/'+t.id+'/request',send(i+2,{})));
  const detail=await check('/teams/'+t.id,auth(0));assert.equal(detail.joinRequests.length,16);
  const responses=await pool(16,16,i=>request('/teams/'+t.id+'/requests/'+detail.joinRequests[i]._id,{...auth(0),method:'PUT',body:{action:'accept'}}));
  assert.equal(responses.filter(r=>r.status===200).length,4);
  const current=await Team.findById(t.id);assert.equal(current.members.length,5);
  assert.equal(new Set(current.members.map(String)).size,5);
  for(const member of current.members.slice(1))assert.ok(await User.exists({_id:member,teams:t._id}));
 });
 await scenario('Simultaneous acceptance into two competing teams',async()=>{
  for(const team of [a,b])await check('/teams/'+team.id+'/request',send(22,{}));
  const ds=await Promise.all([check('/teams/'+a.id,auth(0)),check('/teams/'+b.id,auth(1))]);
  const rs=await Promise.all([a,b].map((team,i)=>request('/teams/'+team.id+'/requests/'+ds[i].joinRequests[0]._id,{...auth(i),method:'PUT',body:{action:'accept'}})));
  assert.equal(rs.filter(r=>r.status===200).length,1);
  assert.equal(await Team.countDocuments({hackathonId:h3._id,members:ids[22]}),1);
 });
 await scenario('Invitation seat reservations under 20 simultaneous requests',async()=>{
  const rs=await pool(20,20,i=>request('/teams/'+b.id+'/invite',send(1,{userId:users[i+25].id})));
  const current=await Team.findById(b.id);const pending=current.invitations.filter(i=>i.status==='pending').length;
  assert.ok(pending+current.members.length<=5,'Overbooked seats: '+pending+' pending, '+current.members.length+' members');
  assert.equal(rs.filter(r=>r.status===200).length,pending);
  assert.equal(pending+current.members.length,5);
  const reserved=current.invitations.find(i=>i.status==='pending');
  const idx=users.findIndex(u=>u.id===String(reserved.user));
  await check('/teams/'+b.id+'/request',send(23,{}));
  let d=await check('/teams/'+b.id,auth(1));
  const other=d.joinRequests.find(r=>r.user._id===users[23].id);
  await check('/teams/'+b.id+'/requests/'+other._id,{...auth(1),method:'PUT',body:{action:'accept'}},409);
  await check('/teams/'+b.id+'/request',send(idx,{}));
  d=await check('/teams/'+b.id,auth(1));
  const own=d.joinRequests.find(r=>r.user._id===users[idx].id);
  await check('/teams/'+b.id+'/requests/'+own._id,{...auth(1),method:'PUT',body:{action:'accept'}});
  const converted=await Team.findById(b.id);assert.equal(converted.invitations.id(reserved._id).status,'accepted');
  assert.equal(converted.members.length+converted.invitations.filter(i=>i.status==='pending').length,5);
  const next=converted.invitations.find(i=>i.status==='pending');const nextIdx=users.findIndex(u=>u.id===String(next.user));
  await check('/teams/'+b.id+'/invitations/'+next._id,{...auth(nextIdx),method:'PUT',body:{action:'reject'}});
  await check('/teams/'+b.id+'/requests/'+other._id,{...auth(1),method:'PUT',body:{action:'accept'}});
  const final=await Team.findById(b.id);assert.equal(final.members.length+final.invitations.filter(i=>i.status==='pending').length,5);
 });
 await scenario('100 concurrent task writes, duplicate import and cross-team access',async()=>{
  const tasks=await pool(100,40,i=>check(taskPath,send(i%20,{title:'Stress task '+i,assignee:users[i%20].id}),201));
  assert.equal(new Set(tasks.map(t=>t.id)).size,100);
  await pool(100,40,i=>check(taskPath+'/'+tasks[i].id,{...auth(i%20),method:'PATCH',body:{status:'done'}}));
  const imports=await pool(20,20,i=>check(taskPath+'/import',send(i%20,{tasks:[{title:'Legacy race',legacyId:'same-legacy-id'}]})));
  assert.equal(imports.reduce((n,r)=>n+r.imported,0),1);
  const all=await check(taskPath,auth(0));assert.equal(all.length,101);assert.equal(all.filter(t=>t.status==='done').length,100);
  await check(taskPath+'/'+tasks[0].id,{...auth(25),method:'DELETE'},403);
  await check('/tasks/'+t.id+'/'+tasks[0].id,{...auth(0),method:'PATCH',body:{status:'todo'}},404);
 });
 await scenario('20 authenticated WebSockets, 200 messages, isolation and logout',async()=>{
  const clients=await Promise.all(users.slice(0,20).map(u=>connect(u.token)));
  const outsider=await connect(users[25].token);let leaked=0;outsider.on('receive_message',()=>leaked++);
  assert.ok((await emit(outsider,'join_team',chat.id)).error);
  assert.ok((await emit(outsider,'send_message',{teamId:chat.id,message:'forbidden'})).error);
  assert.ok((await emit(clients[0],'send_message',{teamId:chat.id,message:'x'.repeat(4001)})).error);
  await Promise.all(clients.map(async s=>assert.ok((await emit(s,'join_team',chat.id)).ok)));
  const received=new Map();clients.forEach(s=>s.on('receive_message',m=>{received.set(m.message,m)}));
  await pool(200,40,async i=>assert.ok((await emit(clients[i%20],'send_message',{teamId:chat.id,message:'Stress message '+i,senderId:users[25].id,senderName:'Spoof'})).ok));
  for(let i=0;i<50&&received.size<200;i++)await wait(20);
  assert.equal(received.size,200);assert.equal(leaked,0);
  for(const [message,m] of received){const i=Number(message.split(' ').at(-1));assert.equal(m.senderId,users[i%20].id);assert.notEqual(m.senderName,'Spoof')}
  const history=await check('/teams/'+chat.id+'/chat',auth(0));assert.equal(history.length,200);
  const disconnected=new Promise(resolve=>clients[19].once('disconnect',resolve));
  await check('/auth/logout',send(19,{}));await Promise.race([disconnected,wait(3000).then(()=>{throw Error('Revoked socket not disconnected')})]);
  await check('/auth/me',auth(19),401);
  await assert.rejects(connect(users[19].token));
  sockets.forEach(s=>s.disconnect());
 });
 await scenario('Sustained mixed API load, 800 requests / 50 workers',async()=>{
  const start=performance.now();
  const results=await pool(800,50,i=>{const user=i%18;const paths=['/health','/auth/me','/teams','/hackathons',taskPath,'/teams/'+chat.id+'/chat'];return request(paths[i%paths.length],auth(user))});
  assert.ok(results.every(r=>r.status===200));
  const times=results.map(r=>r.ms),elapsed=(performance.now()-start)/1000;
  const metrics={requests:results.length,concurrency:50,elapsedSeconds:+elapsed.toFixed(2),requestsPerSecond:+(results.length/elapsed).toFixed(1),p50Ms:Math.round(percentile(times,.5)),p95Ms:Math.round(percentile(times,.95)),p99Ms:Math.round(percentile(times,.99)),maxMs:Math.round(Math.max(...times)),errors:0};
  report.load.push(metrics);console.log('STRESS METRICS '+JSON.stringify(metrics));assert.ok(metrics.p95Ms<5000,'p95 exceeded 5-second CI budget');
 });
 await scenario('Sustained 30-second mixed workload with 100 concurrent sessions',async()=>{
  const workers=100,started=performance.now(),times=[],counts={};let completed=0;
  await Promise.all(Array.from({length:workers},async(_,i)=>{
   const user=i+20;
   while(performance.now()-started<30000){
    const n=completed++;const paths=['/auth/me','/teams','/hackathons','/users?skill=Python','/health','/users/matchmaking?hackathonId='+h.id+'&skills=Python,Skill1,Skill2','/users/'+users[(i+21)%120].id,'/projects?author='+users[(i+21)%120].id];
    const path=paths[n%paths.length];
    const response=await request(path,auth(user));assert.equal(response.status,200);times.push(response.ms);counts[path.split('?')[0]]=(counts[path.split('?')[0]]||0)+1;
   }
  }));
  const seconds=(performance.now()-started)/1000;
  const metrics={requests:times.length,concurrency:workers,elapsedSeconds:+seconds.toFixed(2),requestsPerSecond:+(times.length/seconds).toFixed(1),p50Ms:Math.round(percentile(times,.5)),p95Ms:Math.round(percentile(times,.95)),p99Ms:Math.round(percentile(times,.99)),maxMs:Math.round(Math.max(...times)),errors:0,endpoints:counts};
  report.load.push(metrics);console.log('STRESS SOAK '+JSON.stringify(metrics));assert.ok(times.length>=100);assert.ok(metrics.p95Ms<5000,'Sustained workload exceeded latency budget');
 });
 await scenario('Application restart preserves data and revoked sessions',async()=>{
  sockets.forEach(s=>s.disconnect());await stop();await start();
  assert.equal((await check(taskPath,auth(0))).length,101);
  assert.equal((await check('/teams/'+chat.id+'/chat',auth(0))).length,200);
  await check('/auth/me',auth(19),401);
  assert.equal((await check('/teams/'+t.id,auth(0))).members.length,5);
 });
 await scenario('MongoDB connection interruption and automatic recovery',async()=>{
  await stop();
  let blocked=false;const connections=new Set();
  const proxy=net.createServer(client=>{
    if(blocked){client.destroy();return}
    const upstream=net.connect(27017,'127.0.0.1');
    connections.add(client);connections.add(upstream);
    client.on('error',()=>upstream.destroy());upstream.on('error',()=>client.destroy());
    client.on('close',()=>{connections.delete(client);upstream.destroy()});
    upstream.on('close',()=>{connections.delete(upstream);client.destroy()});
    client.pipe(upstream);upstream.pipe(client);
  });
  await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(27018,'127.0.0.1',resolve)});
  try{
   await start('mongodb://127.0.0.1:27018/collabx_extreme_ci?directConnection=true');
   blocked=true;connections.forEach(s=>s.destroy());
   let unhealthy=false;
   for(let i=0;i<50;i++){const health=await fetch(base+'/api/health',{signal:AbortSignal.timeout(2000)});if(health.status===503){unhealthy=true;break}await wait(200)}
   assert.ok(unhealthy,'Health endpoint did not become unavailable');
   const down=await fetch(base+'/api/auth/me',{headers:{Authorization:'Bearer '+users[0].token},signal:AbortSignal.timeout(10000)});
   assert.equal(down.status,503);assert.ok(!(await down.json()).stack);
   blocked=false;
   let recovered=false;
   for(let i=0;i<80;i++){const health=await fetch(base+'/api/health',{signal:AbortSignal.timeout(2000)});if(health.ok){recovered=true;break}await wait(250)}
   assert.ok(recovered,'MongoDB connection did not recover');
   assert.equal((await check(taskPath,auth(0))).length,101);
   assert.equal((await check('/teams/'+chat.id+'/chat',auth(0))).length,200);
   await check('/auth/me',auth(19),401);
  }finally{await stop();connections.forEach(s=>s.destroy());await new Promise(r=>proxy.close(r))}
 });
}
main().catch(e=>{report.fatal=e.message;console.error(e)}).finally(async()=>{sockets.forEach(s=>s.disconnect());await stop();await mongoose.disconnect();fs.mkdirSync('../stress-artifacts',{recursive:true});fs.writeFileSync('../stress-artifacts/extreme.json',JSON.stringify(report,null,2));console.log('STRESS REPORT '+JSON.stringify(report));if(report.fatal||report.scenarios.some(s=>s.result==='fail'))process.exitCode=1});
