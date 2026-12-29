import { NavLink, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../common';
import Icon,{Brand} from '../common/Icon';
import NotificationBell from '../common/NotificationBell';

const GROUPS=[
 {label:'Overview',items:[['/dashboard','dashboard','Dashboard']]},
 {label:'Discover',items:[['/hackathons','calendar','Hackathons'],['/matchmaking','spark','Smart Matchmaking']]},
 {label:'Collaborate',items:[['/teams','users','Teams'],['/workspace','board','Workspace'],['/invitations','mail','Invitations']]},
 {label:'Personal',items:[['/portfolio','profile','Portfolio']]}
];
const NAV=GROUPS.flatMap(g=>g.items.map(([to,icon,label])=>({to,icon,label,group:g.label})));
function CommandPalette({close,navigate}){
 const [query,setQuery]=useState(''),[active,setActive]=useState(0);
 const input=useRef(null),dialog=useRef(null);
 const matches=NAV.filter(i=>(i.label+' '+i.group).toLowerCase().includes(query.toLowerCase().trim()));
 useEffect(()=>{const before=document.activeElement;input.current?.focus();return()=>before?.focus()},[]);
 const choose=i=>{if(i){close();navigate(i.to)}};
 function keys(e){
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(e.key==='ArrowDown'){e.preventDefault();setActive(i=>Math.min(i+1,Math.max(0,matches.length-1)))}
  else if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,i-1))}
  else if(e.key==='Enter'&&e.target===input.current){e.preventDefault();choose(matches[active])}
  else if(e.key==='Tab'){const all=Array.from(dialog.current.querySelectorAll('button,input'));const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
 }
 return <div className="cx-command-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section ref={dialog} className="cx-command" role="dialog" aria-modal="true" aria-label="Quick navigation" onKeyDown={keys}>
 <div className="cx-command-input"><Icon name="search"/><input ref={input} value={query} onChange={e=>{setQuery(e.target.value);setActive(0)}} placeholder="Search pages and tools…" aria-label="Search pages and tools"/><button onClick={close} aria-label="Close quick navigation"><kbd>Esc</kbd></button></div>
 <div className="cx-command-results"><small>GO TO</small>{matches.length?matches.map((i,j)=><button key={i.to} className={j===active?'selected':''} onMouseEnter={()=>setActive(j)} onClick={()=>choose(i)}><Icon name={i.icon}/><span>{i.label}<small>{i.group}</small></span><Icon name="chevron" size={16}/></button>):<p>No matching pages. Try another search.</p>}</div>
 <footer><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Open</span><span>CollabX shortcuts</span></footer>
 </section></div>
}
export default function Layout(){
 const {user,logout}=useAuth(),navigate=useNavigate(),location=useLocation();
 const [menuOpen,setMenuOpen]=useState(false),[palette,setPalette]=useState(false),[dark,setDark]=useState(()=>localStorage.getItem('collabx_theme')!=='light'),[signingOut,setSigningOut]=useState(false),[error,setError]=useState('');
 const contentRef=useRef(null),sidebarRef=useRef(null);
 useEffect(()=>{if(contentRef.current)contentRef.current.inert=menuOpen||palette;if(sidebarRef.current)sidebarRef.current.inert=palette},[menuOpen,palette]);
 const current=NAV.find(n=>location.pathname===n.to)||NAV.find(n=>location.pathname.startsWith(n.to+'/'))||NAV[0];
 useEffect(()=>{setMenuOpen(false);setPalette(false)},[location.pathname]);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('collabx_theme',dark?'dark':'light')},[dark]);
 useEffect(()=>{const fn=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPalette(v=>!v)}else if(e.key==='Escape')setMenuOpen(false)};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn)},[]);
 async function signOut(){setSigningOut(true);setError('');try{await logout();navigate('/login')}catch{setError('Could not sign out. Try again.')}finally{setSigningOut(false)}}
 return <div className="app-shell cx-shell">
  <a className="cx-skip" href="#main-content">Skip to content</a>
  {menuOpen&&<button className="nav-backdrop" aria-label="Close navigation" onClick={()=>setMenuOpen(false)}/>}
  <aside ref={sidebarRef} id="app-navigation" className={'app-sidebar cx-sidebar '+(menuOpen?'is-open':'')}>
   <NavLink to="/dashboard" className="cx-brand-link"><Brand subtitle/></NavLink>
   <button className="cx-workspace-switch" onClick={()=>navigate('/workspace')}><span className="cx-workspace-avatar"><Icon name="board" size={20}/></span><span><strong>Personal workspace</strong><small>Collaboration hub</small></span><Icon name="chevron" size={14}/></button>
   <nav aria-label="Main navigation" className="cx-navigation">{GROUPS.map(g=><div className="cx-nav-group" key={g.label}><div className="cx-nav-caption">{g.label}</div>{g.items.map(([to,icon,label])=><NavLink key={to} to={to} className={({isActive})=>'nav-link cx-nav-link'+(isActive?' active':'')}><Icon name={icon} size={18}/><span>{label}</span></NavLink>)}</div>)}</nav>
   <div className="cx-sidebar-footer">{user&&<><NavLink className="cx-user-link" to="/portfolio"><Avatar name={user.name} size="sm"/><span><strong>{user.name}</strong><small>{user.email}</small></span><Icon name="chevron" size={15}/></NavLink><button className="cx-signout" onClick={signOut} disabled={signingOut}><Icon name="logout" size={17}/>{signingOut?'Signing out…':'Sign out'}</button>{error&&<p role="alert">{error}</p>}</>}</div>
  </aside>
  <div ref={contentRef} className="app-content cx-content">
   <header className="cx-topbar"><button className="mobile-menu cx-icon-button" aria-label="Toggle navigation" aria-controls="app-navigation" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}><Icon name="menu"/></button><div className="cx-breadcrumb"><span>{current.group}</span><Icon name="chevron" size={14}/><strong>{current.label}</strong></div><div className="cx-top-actions"><button className="cx-search-trigger" onClick={()=>setPalette(true)} aria-label="Open quick navigation"><Icon name="search" size={18}/><span>Search anything</span><kbd>Ctrl K</kbd></button><button className="cx-icon-button" onClick={()=>setDark(v=>!v)} aria-label="Toggle color theme" title={dark?'Light mode':'Dark mode'}><Icon name={dark?'sun':'moon'}/></button><NotificationBell/>{user&&<NavLink to="/portfolio" className="cx-top-profile" aria-label="Your portfolio"><Avatar name={user.name} size="sm"/></NavLink>}</div></header>
   <main id="main-content" className="app-main cx-main" tabIndex={-1}>{user?.isDemo&&<div className="cx-demo-banner" role="status"><Icon name="spark" size={18}/><span><strong>Private demo workspace</strong> — Fictional data. Changes expire after one hour.</span><button className="btn-secondary" onClick={signOut} disabled={signingOut}>Exit demo</button></div>}<Outlet/></main>
  </div>{palette&&<CommandPalette close={()=>setPalette(false)} navigate={navigate}/>}
 </div>
}
