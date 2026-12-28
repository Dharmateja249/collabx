import { useEffect, useState, useRef, useCallback } from 'react';
import api from '../services/api';
const empty = () => ({todo:[],inprogress:[],review:[],done:[]});
export default function useTeamTasks(teamId) {
 const [tasks,setTasks]=useState(empty);
 const [error,setError]=useState('');
 const current=useRef(teamId);
 current.current=teamId;
 const sequence=useRef(0);
 const refresh=useCallback(async()=>{
   if(!teamId)return;
   const seq=++sequence.current;
   try {
     const {data}=await api.get('/tasks/'+teamId);
     if(current.current!==teamId||seq!==sequence.current)return;
     const grouped=empty();
     data.forEach(t=>grouped[t.status]?.push(t));
     setTasks(grouped);setError('');
   } catch(e){if(current.current===teamId&&seq===sequence.current)setError(e.response?.data?.message||'Unable to load tasks');}
 },[teamId]);
 useEffect(()=>{
   setTasks(empty());setError('');
   refresh();
   const timer=setInterval(refresh,10000);
   return ()=>{clearInterval(timer);sequence.current++;};
 },[refresh]);
 const mutate=async(method,id,body)=>{
   if(!teamId)return false;
   try{
     await api.request({method,url:'/tasks/'+teamId+(id?'/'+id:''),data:body});
     if(current.current===teamId)await refresh();
     return true;
   }catch(e){if(current.current===teamId)setError(e.response?.data?.message||'Unable to save task');return false;}
 };
 return {tasks,error,refresh,create:body=>mutate('post',null,body),update:(id,body)=>mutate('patch',id,body),remove:id=>mutate('delete',id)};
}
