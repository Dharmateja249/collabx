import {useEffect,useState} from 'react';
import api from '../../services/api';
const read=teamId=>{
 const found=[];
 for(const prefix of ['collabx_tasks_','collabx_tasks_v2_']){
  try{
   const board=JSON.parse(localStorage.getItem(prefix+teamId)||'{}');
   for(const status of ['todo','inprogress','review','done'])if(Array.isArray(board[status]))board[status].forEach((t,i)=>{
    if(t&&typeof t.title==='string')found.push({title:t.title,description:t.description||'',priority:t.priority||'medium',assignee:t.assignee||null,dueDate:t.dueDate||null,createdAt:t.createdAt,status,legacyId:prefix+String(t.id??status+'-'+i)});
   });
  }catch{}
 }
 return found;
};
export default function LegacyTaskImport({teamId,onImported}){
 const [items,setItems]=useState([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{setItems(teamId?read(teamId):[]);setNotice('')},[teamId]);
 if(!items.length)return null;
 async function importTasks(){
  if(!window.confirm('Import tasks from this browser into the selected shared team board? Teammates will be able to see them.'))return;
  setBusy(true);setNotice('');
  try{
   let imported=0,skipped=0;
   for(let i=0;i<items.length;i+=20){const r=await api.post('/tasks/'+teamId+'/import',{tasks:items.slice(i,i+20)});imported+=r.data.imported;skipped+=r.data.skipped;}
   setNotice(imported+' imported, '+skipped+' invalid tasks skipped. Local copies are retained. Repeating the import will not duplicate tasks.');
   await onImported();
  }catch(e){setNotice(e.response?.data?.message||'Import failed. You may safely retry.')}finally{setBusy(false)}
 }
 return <div className="glass" style={{padding:12,borderRadius:12,marginBottom:12}}><button className="btn-ghost" disabled={busy} onClick={importTasks}>{busy?'Importing…':'Import '+items.length+' browser-local tasks'}</button>{notice&&<p role="status">{notice}</p>}</div>;
}
