const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='https://collabx-dharmateja.onrender.com';
async function api(path,token,method='GET',body,expected=200){
 const start=performance.now();
 const r=await fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
 assert.equal(r.status,expected,method+' '+path+' HTTP '+r.status);
 return {data:await r.json(),ms:Math.round(performance.now()-start)};
}
(async()=>{
 const health=await api('/health');assert.equal(health.data.status,'OK');console.log('LIVE HEALTH PASS',health.ms+'ms');
 const browser=await chromium.launch({headless:true});
 let token,other;
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(base+'/login',{waitUntil:'domcontentloaded',timeout:90000});
  await page.getByRole('button',{name:'Try Demo',exact:true}).click({timeout:60000});
  await page.waitForURL('**/dashboard',{timeout:90000});
  token=await page.evaluate(()=>localStorage.getItem('collabx_token'));assert.ok(token);
  await page.getByText('Private demo workspace',{exact:true}).waitFor();
  await page.goto(base+'/matchmaking');
  await page.getByLabel('1. Select a hackathon').selectOption({label:'[DEMO] Campus Innovate'});
  await page.getByLabel('2. Required project skills').fill('Python, Figma, Docker');
  await page.getByRole('button',{name:'Find compatible teammates'}).click();
  await page.getByRole('article').filter({has:page.getByRole('heading',{name:'Demo Meera',exact:true})}).getByRole('button',{name:'View profile'}).click();
  const dialog=page.getByRole('dialog');
  for(const name of ['Technical skills','Interests','Hackathon participation','Team memberships','Project evidence','Achievements & certifications'])await dialog.getByRole('heading',{name,exact:true}).waitFor();
  await dialog.getByText('[DEMO] StudyLens Learning Assistant',{exact:true}).waitFor();
  await dialog.getByText('[DEMO] Applied ML Prototype',{exact:true}).waitFor();
  await dialog.locator('section').filter({has:page.getByRole('heading',{name:'Hackathon participation',exact:true})}).getByText('[DEMO] Open Campus Sprint',{exact:true}).waitFor();
  await dialog.locator('section').filter({has:page.getByRole('heading',{name:'Team memberships',exact:true})}).getByText('[DEMO] Open Campus Collective',{exact:true}).waitFor();
  await page.screenshot({path:'live-profile.png',animations:'disabled'});
  console.log('LIVE FULL PROFILE BROWSER PASS');
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  await page.goto(base+'/workspace');await page.getByText('Prepare demo presentation',{exact:true}).waitFor();
  console.log('LIVE WORKSPACE PASS');
  const users=(await api('/users',token)).data;
  const meera=users.find(u=>u.name==='Demo Meera');assert.ok(meera);
  const another=await api('/auth/demo',null,'POST',{},201);other=another.data.token;
  await api('/users/'+meera._id,other,'GET',undefined,404);
  assert.equal((await api('/projects?author='+meera._id,other)).data.length,0);
  console.log('LIVE DEMO ISOLATION PASS');
  const times=[];
  // Small production-safe read sample, at most two in flight, no stress on free hosting.
  for(let i=0;i<10;i++){
   const [p,w]=await Promise.all([api('/users/'+meera._id,token),api('/projects?author='+meera._id,token)]);
   assert.equal(p.data._id,meera._id);assert.ok(p.data.achievements.length&&p.data.hackathonsParticipated.length&&w.data.length);
   times.push(p.ms,w.ms);await new Promise(r=>setTimeout(r,300));
  }
  times.sort((a,b)=>a-b);console.log('LIVE READ SAMPLE '+JSON.stringify({requests:20,concurrency:2,p50Ms:times[9],p95Ms:times[18],maxMs:times[19],errors:0}));
  await page.getByRole('button',{name:'Exit demo'}).click();await page.waitForURL('**/login');
  await api('/auth/me',token,'GET',undefined,401);token=null;
  console.log('LIVE LOGOUT PASS');
 }finally{if(token)await api('/auth/logout',token,'POST',{}).catch(()=>{});if(other)await api('/auth/logout',other,'POST',{}).catch(()=>{});await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
