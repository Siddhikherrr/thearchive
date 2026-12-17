import {useState,useEffect} from 'react'
import {Heart,Pencil,Trash2,Check,X,Plus} from 'lucide-react'
import {api,API} from './api'
import {sections} from './sections'
import {Mast,fmt} from './ui'
import Places from './Places'

export default function Section({type,all,reload}){
  const s=sections[type],blank={type,title:'',entry_date:'',data:{},photos:[],favourite:false}
  const [form,setForm]=useState(null),[q,setQ]=useState(''),[chip,setChip]=useState(''),[favs,setFavs]=useState(false),[error,setError]=useState('')
  const cf=!s.map&&s.fields.find(f=>Array.isArray(f[2]))
  const items=all.filter(e=>e.type===type&&(!chip||e.data[cf[0]]===chip)&&(!favs||e.favourite)&&JSON.stringify(e).toLowerCase().includes(q.toLowerCase()))
  const run=async f=>{try{setError('');await f();await reload()}catch(e){setError(e.message)}}
  const send=(e,method)=>api('/api/entries'+(e.id?'/'+e.id:''),{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(e)})
  const set=(k,v)=>setForm(f=>({...f,data:{...f.data,[k]:v}}))
  const upload=async files=>{try{for(const file of files){const body=new FormData();body.append('photo',file)
    const {url}=await api('/api/upload',{method:'POST',body});setForm(f=>({...f,photos:[...f.photos,url]}))}}catch(e){setError(e.message)}}
  useEffect(()=>{if(!form)return;const k=e=>e.key==='Escape'&&setForm(null);addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[form])

  const card=e=>{
    const tags=[e.data.mood,e.data.category,e.data.status,e.data.kind,e.data.area,[e.data.city,e.data.country].filter(Boolean).join(', ')].filter(Boolean)
    const done=e.data.status==='Completed',ms=(e.data.milestones||'').split('\n').filter(Boolean)
    return <article key={e.id} data-id={e.id} className={`entry ${s.layout}${e.photos[0]?' has':''}`}>
      {s.layout==='timeline'&&<time>{e.entry_date?<><b>{new Date(e.entry_date+'T00:00').getDate()}</b>{new Date(e.entry_date+'T00:00').toLocaleDateString('en-IN',{month:'short',year:'numeric'})}</>:null}</time>}
      {s.layout==='check'&&<button className={done?'tick on':'tick'} aria-label={done?'Mark as not done':'Mark as done'} onClick={()=>run(()=>send({...e,data:{...e.data,status:done?'Not Started':'Completed'}},'PUT'))}><Check size={16}/></button>}
      {e.photos[0]&&<img src={API+e.photos[0]} alt={e.title}/>}
      <div className="body">
        {tags.length>0&&<div className="tags">{tags.map(t=><span key={t}>{t}</span>)}</div>}
        <h3>{e.title}</h3>
        {e.entry_date&&s.layout!=='timeline'&&<small>{fmt(e.entry_date)}</small>}
        {e.data.text&&<p>{e.data.text}</p>}
        {type==='goal'&&<div className="bar" role="progressbar" aria-valuenow={+e.data.progress||0}><i style={{width:Math.min(100,+e.data.progress||0)+'%'}}/><span>{+e.data.progress||0}%</span></div>}
        {ms.length>0&&<ul className="miles">{ms.slice(0,5).map((m,i)=><li key={i}>{m}</li>)}</ul>}
        {e.data.link&&<a href={e.data.link} target="_blank" rel="noreferrer">Open link</a>}
        <div className="acts">
          <button className="ico" aria-label="Favourite" onClick={()=>run(()=>send({...e,favourite:!e.favourite},'PUT'))}><Heart size={16} fill={e.favourite?'currentColor':'none'}/></button>
          <button className="ico" aria-label="Edit" onClick={()=>setForm(e)}><Pencil size={16}/></button>
          <button className="ico" aria-label="Delete" onClick={()=>confirm('Delete this for good?')&&run(()=>api('/api/entries/'+e.id,{method:'DELETE'}))}><Trash2 size={16}/></button>
          {type==='place'&&e.data.status!=='Visited'&&<button className="mini" onClick={()=>run(async()=>{await send({...e,id:undefined,type:'travel',entry_date:''},'POST');await send({...e,data:{...e.data,status:'Visited'}},'PUT')})}>Visited it? Move to Travel Diary</button>}
        </div></div></article>}
  const list=its=><>{!its.length&&<p className="empty">Nothing here yet. Press “Add new” to save the first one.</p>}<div className={'list '+s.layout}>{its.map(card)}</div></>

  return <>
    <Mast title={s.head||s.name} tag={s.tag}><button className="primary" onClick={()=>setForm(blank)}><Plus size={16}/> Add new</button></Mast>
    {error&&<p className="error" role="alert">{error}</p>}
    {s.map?<Places items={items} onPick={p=>setForm({...blank,title:p.title,data:{lat:(+p.lat).toFixed(5),lng:(+p.lng).toFixed(5),status:'Dream',country:p.country,city:p.city}})}>{list}</Places>
    :<><div className="toolbar"><input className="search" aria-label="Search" placeholder="Search" value={q} onChange={e=>setQ(e.target.value)}/>
      {cf&&<div className="chips">{['',...cf[2]].map(o=><button key={o} className={chip===o?'chip on':'chip'} onClick={()=>setChip(o)}>{o||'All'}</button>)}</div>}
      <button className={favs?'chip on':'chip'} onClick={()=>setFavs(!favs)}><Heart size={13}/> Favourites</button></div>{list(items)}</>}
    {form&&<div className="veil" onClick={()=>setForm(null)}><form className="drawer" role="dialog" aria-label={form.id?'Edit':'Add new'} onClick={e=>e.stopPropagation()} onSubmit={e=>{e.preventDefault();run(async()=>{await send(form,form.id?'PUT':'POST');setForm(null)})}}>
      <div className="dh"><h2>{form.id?'Edit':'Add to '+(s.head||s.name)}</h2><button type="button" className="ico" aria-label="Close" onClick={()=>setForm(null)}><X size={18}/></button></div>
      <input required placeholder="Title" aria-label="Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
      <label>{s.dateLabel||'Date'}<input type="date" value={form.entry_date||''} onChange={e=>setForm({...form,entry_date:e.target.value})}/></label>
      {s.fields.map(([k,label,t])=><label key={k}>{label}
        {Array.isArray(t)?<select value={form.data[k]||''} onChange={e=>set(k,e.target.value)}><option value="">Choose</option>{t.map(o=><option key={o}>{o}</option>)}</select>
        :t==='long'?<textarea rows="5" value={form.data[k]||''} onChange={e=>set(k,e.target.value)}/>
        :<input type={t||'text'} step="any" value={form.data[k]||''} onChange={e=>set(k,e.target.value)}/>}</label>)}
      <label>Photos<input type="file" accept="image/*" multiple onChange={e=>upload([...e.target.files])}/></label>
      <div className="thumbs">{form.photos.map(p=><span key={p}><img src={API+p} alt="Attached"/><button type="button" aria-label="Remove photo" onClick={()=>setForm(f=>({...f,photos:f.photos.filter(x=>x!==p)}))}><X size={12}/></button></span>)}</div>
      <div className="dfoot"><button className="primary">Save</button><button type="button" onClick={()=>setForm(null)}>Cancel</button></div>
    </form></div>}
  </>
}
