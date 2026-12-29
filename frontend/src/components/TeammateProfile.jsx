import {useEffect,useId,useRef,useState} from 'react';
import {userService,projectService} from '../services';
import {Avatar,SkillTag,Spinner,Alert} from './common';
import Icon from './common/Icon';
import './TeammateProfile.css';

const date=value=>{const d=new Date(value);return value&&Number.isFinite(d.getTime())?d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):''};
const safeLink=url=>{try{return ['https:','http:'].includes(new URL(url).protocol)}catch{return false}};
const availability={'available':'Available','busy':'Busy','open-to-offers':'Open to offers'};
const types={hackathon_win:'Hackathon award',open_source:'Open source',certification:'Certification',project:'Project',award:'Award',other:'Achievement'};
function Links({items}){const links=items.filter(([,url])=>safeLink(url));return links.length>0?<div className="cx-tp-links">{links.map(([label,url])=><a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>:null}
function Tags({items=[],empty}){return items.length?<div className="cx-profile-skills">{[...new Set(items)].map(s=><SkillTag key={s} skill={s}/>)}</div>:<p className="cx-tp-empty">{empty}</p>}
function Section({icon,title,children}){return <section className="cx-tp-section"><h3><Icon name={icon} size={18}/>{title}</h3>{children}</section>}
function eventStatus(h){const now=Date.now(),start=Date.parse(h.startDate),end=Date.parse(h.endDate);return Number.isFinite(end)&&end<now?'Past event':Number.isFinite(start)&&start>now?'Upcoming':h.isActive===false?'Closed':'Ongoing'}
export default function TeammateProfile({personId,close}){
 const dialog=useRef(null),closeButton=useRef(null),title=useId();
 const [data,setData]=useState(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const el=dialog.current;const before=document.activeElement;el.showModal();closeButton.current?.focus();return()=>{if(el.open)el.close();if(before?.isConnected)before.focus()}},[]);
 useEffect(()=>{let active=true;setData(null);setError('');Promise.all([userService.getById(personId),projectService.getAll({author:personId})]).then(([profile,projects])=>{if(active)setData({profile:profile.data,projects:projects.data})}).catch(()=>{if(active)setError('Unable to load the full profile. Please try again.')});return()=>{active=false}},[personId,attempt]);
 const p=data?.profile,projects=data?.projects||[],history=(p?.hackathonsParticipated||[]).filter(Boolean).slice().sort((a,b)=>Date.parse(b.startDate)-Date.parse(a.startDate)),teams=(p?.teams||[]).filter(Boolean),achievements=p?.achievements||[];
 return <dialog ref={dialog} className="cx-tp-dialog" aria-labelledby={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
 <div className="cx-tp-content">
 <header className="cx-tp-header"><div><div className="cx-overline">TEAMMATE PORTFOLIO</div><h2 id={title}>Full profile</h2></div><button ref={closeButton} type="button" className="cx-icon-button" aria-label="Close profile" onClick={close}><Icon name="close"/></button></header>
 <div className="cx-tp-body">
 {error?<div><Alert type="error" message={error}/><button type="button" className="btn-secondary" onClick={()=>setAttempt(v=>v+1)}>Retry profile</button></div>:!p?<div role="status" className="cx-tp-loading"><Spinner/>Loading complete profile…</div>:<>
 <div className="cx-tp-hero"><Avatar name={p.name} size="xl"/><div><h2>{p.name}</h2><p>{p.college||'Institution not provided'} · {availability[p.availability]||'Availability not provided'}</p><Links items={[["GitHub",p.github],["LinkedIn",p.linkedin],["Portfolio",p.portfolio]]}/></div></div>
 <div className="cx-tp-stats">{[['Skills',p.skills?.length||0],['Hackathons',history.length],['Projects',projects.length],['Achievements',achievements.length]].map(([label,value])=><div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
 <Section icon="profile" title="About"><p>{p.bio||'No biography provided.'}</p></Section>
 <Section icon="target" title="Technical skills"><Tags items={p.skills} empty="No skills listed."/></Section>
 <Section icon="bulb" title="Interests"><Tags items={p.interests} empty="No interests listed."/></Section>
 <Section icon="calendar" title="Hackathon participation">{history.length?<div className="cx-tp-list">{history.map(h=><article key={h._id}><div className="cx-tp-item-head"><strong>{h.title}</strong><span className="cx-tp-pill">{eventStatus(h)}</span></div><p>{[date(h.startDate),date(h.endDate)].filter(Boolean).join(' – ')}{h.location?' · '+h.location:''}</p><Tags items={h.themes} empty="No themes listed."/></article>)}</div>:<p className="cx-tp-empty">No hackathon participation recorded.</p>}</Section>
 <Section icon="users" title="Team memberships">{teams.length?<div className="cx-tp-list">{teams.map(t=><article key={t._id}><div className="cx-tp-item-head"><strong>{t.name}</strong><span className="cx-tp-pill">{t.archivedAt?'Archived':'Member'}</span></div>{t.hackathonId?.title&&<p>{t.hackathonId.title}</p>}</article>)}</div>:<p className="cx-tp-empty">No team memberships recorded.</p>}</Section>
 <Section icon="cube" title="Project evidence">{projects.length?<div className="cx-tp-list">{projects.map(project=><article key={project._id}><div className="cx-tp-item-head"><strong>{project.title}</strong>{project.createdAt&&<span>{date(project.createdAt)}</span>}</div><p>{project.description}</p>{(project.hackathon?.title||project.team?.name)&&<p>{[project.hackathon?.title,project.team?.name].filter(Boolean).join(' · ')}</p>}<Tags items={project.techStack} empty="No technology stack listed."/><Links items={[["Source code",project.githubUrl],["Live project",project.demoUrl]]}/></article>)}</div>:<p className="cx-tp-empty">No projects published yet.</p>}</Section>
 <Section icon="trophy" title="Achievements & certifications">{achievements.length?<div className="cx-tp-list">{achievements.map((a,i)=><article key={a._id||i}><div className="cx-tp-item-head"><strong>{a.title}</strong><span className="cx-tp-pill">{types[a.type]||'Achievement'}</span></div>{a.description&&<p>{a.description}</p>}{a.date&&<p>{date(a.date)}</p>}<Links items={[["Evidence",a.link]]}/></article>)}</div>:<p className="cx-tp-empty">No achievements or certifications listed.</p>}<p className="cx-tp-empty">Profile achievements are self-reported; links are optional.</p></Section>
 </>}
 </div><footer className="cx-tp-footer"><button type="button" className="btn-secondary" onClick={close}>Back to matchmaking</button></footer>
 </div></dialog>
}
