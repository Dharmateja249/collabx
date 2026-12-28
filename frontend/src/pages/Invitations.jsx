import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {teamService} from '../services';
import {PageHeader,Spinner} from '../components/common';
export default function Invitations(){
 const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(null);
 const refresh=()=>teamService.invitations().then(r=>setItems(r.data)).catch(e=>setError(e.response?.data?.message||'Unable to load invitations')).finally(()=>setLoading(false));
 useEffect(()=>{refresh()},[]);
 async function respond(i,action){setBusy(i.id);setError('');try{await teamService.respondInvitation(i.teamId,i.id,action);await refresh()}catch(e){setError(e.response?.data?.message||'Unable to respond')}finally{setBusy(null)}}
 return <div style={{padding:'36px 40px',maxWidth:1000}}>
 <PageHeader title="Invitations" subtitle="Review invitations from hackathon teams"/>
 {error&&<p role="alert">{error}</p>}
 {loading?<Spinner/>:items.length===0?<div className="glass" style={{padding:32,borderRadius:16}}>No pending invitations. <Link to="/teams">Explore teams</Link></div>:items.map(i=><article key={i.id} className="glass" style={{padding:20,borderRadius:16,marginBottom:12}}><h3>{i.teamName}</h3><p>{i.leader} invited you to join {i.hackathon}.</p><div style={{display:'flex',gap:12,flexWrap:'wrap'}}><Link to={'/teams/'+i.teamId}>View team</Link><button className="btn-primary" disabled={busy!==null} onClick={()=>respond(i,'accept')}>Accept</button><button className="btn-ghost" disabled={busy!==null} onClick={()=>respond(i,'reject')}>Decline</button></div></article>)}
 </div>
}
