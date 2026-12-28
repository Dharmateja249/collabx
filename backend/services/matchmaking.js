const normalize=v=>String(v).trim().toLowerCase();
const unique=values=>[...new Set((values||[]).map(normalize).filter(Boolean))];
function rank({requirements,covered,interests,candidates,slots}){
 const required=unique(requirements),base=new Set(unique(covered)),wanted=new Set(unique(interests));
 const missing=required.filter(s=>!base.has(s));
 const describe=(u,coverage)=>{
  const skills=unique(u.skills),needed=missing.filter(s=>skills.includes(s)&&!coverage.has(s));
  const shared=unique(u.interests).filter(s=>wanted.has(s));
  const availability=u.availability==='available'?15:u.availability==='open-to-offers'?10:0;
  const skillPoints=missing.length?Math.round(70*needed.length/missing.length):0;
  const interestPoints=wanted.size?Math.round(15*shared.length/wanted.size):0;
  return {...u,matchedSkills:needed,sharedInterests:shared,score:skillPoints+interestPoints+availability,breakdown:{skills:skillPoints,interests:interestPoints,availability}};
 };
 const sort=(a,b)=>b.score-a.score||String(a._id).localeCompare(String(b._id));
 const ranked=candidates.map(u=>describe(u,base)).sort(sort);
 const pool=[...candidates],coverage=new Set(base),suggested=[];
 while(suggested.length<slots&&pool.length){
  const next=pool.map(u=>describe(u,coverage)).sort(sort)[0];
  if(!next.matchedSkills.length)break;
  suggested.push(next._id);next.matchedSkills.forEach(s=>coverage.add(s));
  pool.splice(pool.findIndex(u=>String(u._id)===String(next._id)),1);
 }
 return {required,covered:required.filter(s=>base.has(s)),missing,projectedMissing:required.filter(s=>!coverage.has(s)),suggested,ranked};
}
module.exports={rank,unique};
