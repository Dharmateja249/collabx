const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const origin='http://localhost:6050';
const password='Browser-test-password-123!';
async function api(path,method='GET',body,token,expected=200){
 const r=await fetch(origin+'/api'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json();assert.equal(r.status,expected,method+' '+path+' '+JSON.stringify(data));return data;
}
(async()=>{
 fs.mkdirSync('browser-artifacts',{recursive:true});
 const browser=await chromium.launch({headless:true});
 const desktop=await browser.newContext({viewport:{width:1440,height:900}});
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await desktop.newPage(), peer=await mobile.newPage();
 const errors=[];for(const p of [page,peer])p.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(origin+'/tasks');await page.waitForURL('**/login');
  await page.getByRole('link',{name:'Create account'}).click();
  await page.getByLabel('Full Name').fill('Browser Leader');
  await page.getByLabel('Email').fill('browser-leader@collabx.dev');
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button',{name:/Create Account/}).click();await page.waitForURL('**/portfolio');
  const token=await page.evaluate(()=>localStorage.getItem('collabx_token'));assert.ok(token);
  const h=await api('/hackathons','POST',{title:'Browser Hackathon',description:'Browser verification',startDate:'2027-02-01',endDate:'2027-02-03'},token,201);
  const t=await api('/teams','POST',{name:'Browser Team',hackathonId:h._id},token,201);
  await page.goto(origin+'/tasks');await page.getByRole('button',{name:/New Task/}).click();
  await page.getByPlaceholder('What needs to be done?').fill('Shared browser task');
  await page.getByRole('button',{name:'Add Task',exact:true}).click();
  await page.getByText('Shared browser task',{exact:true}).waitFor();
  await page.reload();await page.getByText('Shared browser task',{exact:true}).waitFor();
  await page.screenshot({path:'browser-artifacts/tasks-desktop.png'});
  await page.goto(origin+'/workspace');await page.getByText('Shared browser task',{exact:true}).waitFor();
  const b=await api('/auth/register','POST',{name:'Browser Peer',email:'browser-peer@collabx.dev',password},null,201);
  await api('/hackathons/'+h._id+'/join','POST',{},b.token);
  await api('/teams/'+t._id+'/invite','POST',{userId:b._id},token);
  await peer.goto(origin+'/login');await peer.getByLabel('Email').fill(b.email);await peer.getByLabel('Password').fill(password);
  await peer.getByRole('button',{name:/Sign In/}).click();await peer.waitForURL('**/dashboard');
  await peer.getByRole('button',{name:'Toggle navigation'}).click();
  await peer.getByRole('link',{name:'Invitations'}).click();
  await peer.getByRole('heading',{name:'Invitations'}).waitFor();
  await peer.getByRole('link',{name:'View team'}).click();
  await peer.getByText('Join the team to access team chat.').waitFor();
  await peer.goto(origin+'/invitations');await peer.getByRole('button',{name:'Accept',exact:true}).click();
  await peer.getByText(/No pending invitations/).waitFor();
  await peer.goto(origin+'/workspace');await peer.getByText('Shared browser task',{exact:true}).waitFor();
  await peer.screenshot({path:'browser-artifacts/workspace-mobile.png'});
  await page.goto(origin+'/teams/'+t._id);await peer.goto(origin+'/teams/'+t._id);
  await page.getByPlaceholder('Message your team...').waitFor();await peer.getByPlaceholder('Message your team...').waitFor();
  for(const p of [page,peer])await p.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.trim()==='Send'&&!b.disabled));
  await page.getByPlaceholder('Message your team...').fill('Verified live chat');
  await page.getByRole('button',{name:'Send',exact:true}).click();
  await page.getByText('Verified live chat',{exact:true}).waitFor();
  await peer.getByText('Verified live chat',{exact:true}).waitFor();
  await peer.reload();await peer.getByText('Verified live chat',{exact:true}).waitFor();
  await peer.getByRole('button',{name:'Toggle navigation'}).click();
  await peer.getByRole('button',{name:/Sign out/}).click();await peer.waitForURL('**/login');
  await peer.goto(origin+'/dashboard');await peer.waitForURL('**/login');
  assert.deepEqual(errors,[]);
  console.log('Browser E2E passed: protected routes, registration, login, task creation and persistence, responsive navigation, invitations, nonmember team view, two-user real-time chat, logout.');
 }catch(e){
  await page.screenshot({path:'browser-artifacts/failure-desktop.png'}).catch(()=>{});
  await peer.screenshot({path:'browser-artifacts/failure-mobile.png'}).catch(()=>{});
  throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
