import {useState,useRef,useEffect} from 'react';
import {useNavigate} from 'react-router-dom';
import {useNotifications} from '../../context/NotificationContext';
import Icon from './Icon';
export default function NotificationBell(){
 const {notifications,unreadCount,markAllRead,clearAll}=useNotifications(),[open,setOpen]=useState(false),ref=useRef(null),navigate=useNavigate();
 useEffect(()=>{const click=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};const key=e=>{if(e.key==='Escape')setOpen(false)};document.addEventListener('mousedown',click);document.addEventListener('keydown',key);return()=>{document.removeEventListener('mousedown',click);document.removeEventListener('keydown',key)}},[]);
 function toggle(){if(!open)markAllRead();setOpen(v=>!v)}
 function select(n){setOpen(false);if(n.type==='team_invite')navigate('/invitations');else if(n.teamId)navigate('/teams/'+n.teamId)}
 const ago=d=>{const n=Math.max(0,Math.floor((Date.now()-new Date(d))/60000));return n<1?'Just now':n<60?n+'m ago':n<1440?Math.floor(n/60)+'h ago':Math.floor(n/1440)+'d ago'};
 return <div className="cx-notifications" ref={ref}><button className="cx-icon-button cx-notification-button" aria-label="Notifications" aria-expanded={open} onClick={toggle}><Icon name="bell"/>{unreadCount>0&&<span className="cx-unread">{unreadCount>9?'9+':unreadCount}</span>}</button>{open&&<section className="cx-notification-popover" aria-label="Notifications panel"><header><div><strong>Notifications</strong><small>Updates from your teams</small></div>{notifications.length>0&&<button className="cx-text-link" onClick={clearAll}>Clear all</button>}</header><div className="cx-notification-list">{notifications.length?notifications.map(n=><button key={n.id} onClick={()=>select(n)}><span className="cx-notification-type"><Icon name={n.type==='team_invite'?'mail':n.type==='message'?'users':'check'} size={18}/></span><span><strong>{n.title}</strong><small>{n.body}</small><small>{ago(n.time)}</small></span><Icon name="chevron" size={15}/></button>):<div className="cx-dash-empty"><span><Icon name="bell" size={24}/></span><strong>You're all caught up</strong><p>New team updates will appear here.</p></div>}</div></section>}</div>
}
