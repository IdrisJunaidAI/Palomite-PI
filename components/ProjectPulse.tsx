'use client';
import {useEffect, useState} from 'react';
import {CalendarClock, ClipboardCheck, RefreshCw, FileUp, Wallet, Search} from 'lucide-react';
import styles from './ProjectPulse.module.css';

const projects = {layout:'Palomita Layout', dental:'Palomita Dental', welby:'Welby Storage'};
type Project = keyof typeof projects;
type Item = {id:string; vendor:string; reference:string; currency:string; amount:number; status:string; category:string; detail:string; source:string};
type Quote = {id:string; vendor:string; reference:string; currency:string; total:number; type:string; status:string};
type Pickup = Quote & {document_id:string; amount:number; start_utc:string; end_utc:string; time_zone:string; location:string};
const filters = ['All','Approvals','Pickups','Overdue'];

async function read<T,>(url:string, signal:AbortSignal):Promise<T>{
  const response = await fetch(url,{signal,cache:'no-store'});
  if (!response.ok) throw Error(response.status===401?'signin':'offline');
  return response.json() as Promise<T>;
}

export default function ProjectPulse({project}:{project?:Project}){
  const [selected,select] = useState<Project>(project ?? 'layout');
  const [items,setItems] = useState<Item[]>([]);
  const [filter,setFilter] = useState('All');
  const [query,setQuery] = useState('');
  const [refresh,reload] = useState(0);
  const [state,setState] = useState('loading');
  const [expanded,expand] = useState('');
  const href = (view:string)=>'/workspace?project='+selected+'&view='+view;
  useEffect(()=>{
    const controller = new AbortController();
    const {signal} = controller;
    setState('loading');
    Promise.all([
      read<{documents:Quote[]}>('/api/procurement?entity='+selected,signal),
      read<{schedules:Pickup[]}>('/api/vendor-schedules?entity='+selected,signal)
    ]).then(([docs,calendar])=>{
      if(signal.aborted)return;
      const pickups = calendar.schedules.filter(r=>['Ready','Scheduled'].includes(r.status)).map(r=>{
        const overdue = Date.parse(r.end_utc)<Date.now();
        const when = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:r.time_zone,timeZoneName:'short'}).format(new Date(r.start_utc));
        return {...r,source:r.document_id,category:overdue?'Overdue':'Pickups',detail:when+' · '+r.location};
      });
      const quotes = docs.documents.filter(d=>(d.type==='quotation'&&d.status==='Recorded')||(d.type==='order'&&d.status==='Draft')).map(d=>({...d,source:d.id,category:'Approvals',status:'Review',detail:d.type==='order'?'Purchase order':'Quotation',amount:d.total}));
      setItems([...pickups.filter(r=>r.category==='Overdue'),...quotes,...pickups.filter(r=>r.category==='Pickups')]);
      setState('ready');
    }).catch(error=>{if(!signal.aborted)setState(error.message)});
    return ()=>controller.abort();
  },[selected,refresh]);
  const matches = (i:Item,f:string)=>f==='All'||i.category===f||(f==='Pickups'&&i.category==='Overdue');
  const visible = items.filter(i=>matches(i,filter)&&[i.vendor,i.reference,i.detail].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <section className={styles.box} aria-label="Project activity">
    <header><div><h2>{project?'Needs attention':'Your workspace'}</h2>
    {!project&&<select aria-label="Switch project" value={selected} onChange={e=>{setState('loading');select(e.target.value as Project);setFilter('All');setQuery('');expand('')}}>
      {Object.entries(projects).map(([id,name])=><option value={id} key={id}>{name}</option>)}
    </select>}</div>
    <button title="Refresh activity" aria-label="Refresh activity" disabled={state==='loading'} onClick={()=>{setState('loading');reload(v=>v+1)}}><RefreshCw size={18}/></button></header>
    <nav>
      <a href={href('procurement')}><FileUp size={18}/>Upload quote</a>
      <a href={href('workflow')}><ClipboardCheck size={18}/>Approvals</a>
      <a href={href('payments')}><Wallet size={18}/>Vendor payments</a>
    </nav>
    {state==='loading'?<p role="status">Checking approvals and pickups…</p>:state==='signin'?<div className={styles.notice}><CalendarClock size={24}/><p>Sign in to see pending quotes and upcoming pickups for {projects[selected]}.</p><a href={'/signin-with-chatgpt?return_to='+encodeURIComponent(href('overview'))}>Sign in to workspace</a></div>:state!=='ready'?<p role="alert">Activity could not load. <button onClick={()=>reload(v=>v+1)}>Try again</button></p>:<>
    <div className={styles.filters}>{filters.map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f} <b>{items.filter(i=>matches(i,f)).length}</b></button>)}</div>
    {items.length>0&&<label><Search size={17}/><input type="search" value={query} placeholder="Find a vendor or reference" aria-label="Search activity" onChange={e=>setQuery(e.target.value)}/></label>}
    <div className={styles.rows}>{visible.map(i=><article key={i.id}>
      <button aria-expanded={expanded===i.id} onClick={()=>expand(expanded===i.id?'':i.id)}>
        <span><strong>{i.vendor}</strong><small>{i.reference} · {i.detail}</small></span>
        <span><strong>{new Intl.NumberFormat('en-US',{style:'currency',currency:i.currency}).format(i.amount)}</strong><small data-late={i.category==='Overdue'}>{i.category==='Overdue'?'Overdue':i.status}</small></span>
      </button>
      {expanded===i.id&&<footer><a download href={'/api/procurement?id='+encodeURIComponent(i.source)}>Original document</a><a href={href(i.category==='Approvals'?'workflow':'payments')+'&focus='+encodeURIComponent(i.id)}>{i.category==='Approvals'?'Review commitment':'Manage pickup'}</a></footer>}
    </article>)}</div>
    {!visible.length&&<p role="status">{items.length?'No matching tasks.':'You’re up to date. New quotes and pickup appointments will appear here.'}</p>}
    </>}
  </section>;
}
