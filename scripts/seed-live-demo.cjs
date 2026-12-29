const assert=require('node:assert/strict');
const base='https://collabx-dharmateja.onrender.com/api';
const profiles=[
 ['leader','Demo Asha — Team Lead',['React','JavaScript','Product Management'],['Education','Sustainability']],
 ['teammate','Demo Rohan — Backend Developer',['Node.js','Express','MongoDB','REST APIs'],['Education','Open Source']],
 ['python','Demo Meera — AI Developer',['Python','Machine Learning','FastAPI'],['AI','Education']],
 ['design','Demo Kavya — UI/UX Designer',['Figma','UI/UX','CSS'],['Education','Design']],
 ['data','Demo Arjun — Data Engineer',['Python','SQL','Data Analytics'],['Sustainability','AI']],
 ['cloud','Demo Nisha — DevOps Engineer',['Docker','GitHub Actions','AWS'],['Open Source','Sustainability']]
];
const dates=d=>new Date(Date.now()+d*86400000).toISOString();
async function call(path,{method='GET',body,token,expect=[200]}={}){
 const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
 let data;try{data=await res.json()}catch{throw Error(method+' '+path+' returned HTTP '+res.status+' with non-JSON response')}
 if(!expect.includes(res.status))throw Error(method+' '+path+' HTTP '+res.status+' '+String(data.message||'').slice(0,140));
 return {data,status:res.status};
}
async function main(){
 await call('/health'); console.log('LIVE HEALTH PASS');
 const users=[];
 for(const [key,name,skills,interests] of profiles){
  const email='collabx-demo-'+key+'@example.net';
  // Deliberately public demo credentials; never use these for real accounts.
  const password='CollabX-Demo-'+key+'-2027!';
  let a=await call('/auth/register',{method:'POST',body:{name,email,password,college:'CollabX Demo Campus (fictional)'},expect:[201,400]});
  if(a.status===400){assert.equal(a.data.message,'Email already registered');a=await call('/auth/login',{method:'POST',body:{email,password}})}
  const u=a.data;assert.ok(u.token&&u._id);
  await call('/users/profile',{method:'PUT',token:u.token,body:{name,skills,interests,availability:'available',bio:'Fictional CollabX demo persona for exploring team formation and collaboration. Not a real student.'}});
  users.push({...u,key});console.log('DEMO PROFILE '+name);
 }
 const lead=users[0],peer=users[1],design=users[3];
 const definitions=[
  ['[DEMO] Campus Innovate 2027','Build a prototype for an education or campus problem. Fictional practice event; no real registration, prize or organizer.',['Education','Web Development','AI'],2,32],
  ['[DEMO] GreenTech Challenge','Design an accessible prototype for sustainable living. Fictional practice event; no real prizes or organizer.',['Sustainability','Data Analytics','IoT'],8,38],
  ['[DEMO] AI for Everyone','Prototype a responsible AI tool for everyday needs. Fictional practice event; no real prizes or organizer.',['AI','Machine Learning','Open Source'],14,44]
 ];
 const events=[];
 for(const [title,description,themes,start,end] of definitions){
  const all=(await call('/hackathons',{token:lead.token})).data;
  let h=all.find(x=>x.title===title&&String(x.createdBy?._id)===String(lead._id));
  if(!h)h=(await call('/hackathons',{method:'POST',token:lead.token,body:{title,description,themes,startDate:dates(start),endDate:dates(end),teamSize:{min:1,max:5},location:'Online (demo)',prizePool:'No real prize — demo only'},expect:[201]})).data;
  for(const u of users.slice(1)){
   const info=(await call('/hackathons/'+h._id,{token:u.token})).data;
   if(!info.participants.some(p=>String(p._id||p)===String(u._id)))await call('/hackathons/'+h._id+'/join',{method:'POST',token:u.token,body:{}});
  }
  events.push(h);console.log('DEMO EVENT '+title);
 }
 async function team(u,h,name,skills){
  const list=(await call('/teams?hackathonId='+h._id,{token:u.token})).data;
  let t=list.find(x=>x.name===name&&String(x.leader?._id)===String(u._id));
  if(!t)t=(await call('/teams',{method:'POST',token:u.token,body:{name,hackathonId:h._id,requiredSkills:skills,description:'Fictional open team for exploring CollabX. No real commitments.'},expect:[201]})).data;
  console.log('DEMO TEAM '+name);return t;
 }
 const t=await team(lead,events[0],'[DEMO] Campus Builders',['React','Node.js','Python','Figma','MongoDB']);
 await team(design,events[1],'[DEMO] GreenSpark',['Figma','Python','SQL','Docker']);
 let detail=(await call('/teams/'+t._id,{token:lead.token})).data;
 if(!detail.members.some(m=>String(m._id)===String(peer._id))){
  let invitations=(await call('/teams/invitations',{token:peer.token})).data;
  let invite=invitations.find(i=>String(i.teamId)===String(t._id));
  if(!invite){await call('/teams/'+t._id+'/invite',{method:'POST',token:lead.token,body:{userId:peer._id}});invitations=(await call('/teams/invitations',{token:peer.token})).data;invite=invitations.find(i=>String(i.teamId)===String(t._id))}
  assert.ok(invite);await call('/teams/'+t._id+'/invitations/'+invite.id,{method:'PUT',token:peer.token,body:{action:'accept'}});
 }
 const tasks=[
  ['demo-campus-1','Interview sample users','done','high',lead._id],
  ['demo-campus-2','Design dashboard wireframes','inprogress','medium',lead._id],
  ['demo-campus-3','Build prototype API','review','high',peer._id],
  ['demo-campus-4','Prepare demo presentation','todo','medium',peer._id]
 ].map(([legacyId,title,status,priority,assignee])=>({legacyId,title,status,priority,assignee,description:'Illustrative practice task for the fictional Campus Builders team.'}));
 await call('/tasks/'+t._id+'/import',{method:'POST',token:lead.token,body:{tasks}});
 const p=(await call('/projects?author='+lead._id,{token:lead.token})).data;
 if(!p.some(x=>x.title==='[DEMO] CampusConnect Prototype'))await call('/projects',{method:'POST',token:lead.token,body:{title:'[DEMO] CampusConnect Prototype',description:'Fictional portfolio project illustrating how a campus collaboration prototype could be presented. Not a deployed product.',techStack:['React','Node.js','MongoDB'],tags:['Demo','Education'],teamId:t._id},expect:[201]});
 const login=await call('/auth/login',{method:'POST',body:{email:'collabx-demo-leader@example.net',password:'CollabX-Demo-leader-2027!'}});
 const a=login.data.token;
 const visible=(await call('/hackathons',{token:a})).data;
 const actual=(await call('/tasks/'+t._id,{token:peer.token})).data;
 const match=(await call('/users/matchmaking?hackathonId='+events[0]._id+'&teamId='+t._id+'&skills=React,Node.js,Python,Figma,MongoDB',{token:a})).data;
 assert.ok(events.every(e=>visible.some(v=>v._id===e._id)));
 assert.ok(tasks.every(x=>actual.some(v=>v.title===x.title)));
 assert.ok(match.ranked?.length||match.candidates?.length||match.rankedCandidates?.length||match.suggested?.length||match.suggestedIds?.length||match.recommendations?.length);
 console.log('LIVE DEMO VERIFIED: 6 profiles, 3 hackathons, 2 teams, shared workspace tasks and matchmaking');
 for(const u of [...users,{token:a}])await call('/auth/logout',{method:'POST',token:u.token,body:{}});
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
