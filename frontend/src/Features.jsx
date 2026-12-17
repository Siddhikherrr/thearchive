import {useState,useEffect} from 'react'
import {api,API} from './api'
const moods={Great:'😄',Good:'🙂',Okay:'😐',Low:'😔',Stressed:'😣'}
const day=(d=new Date())=>d.toLocaleDateString('en-CA')
const until=d=>Math.ceil((new Date(d+'T00:00')-new Date())/864e5)
export const nextDate=d=>{const n=new Date(d+'T00:00');n.setFullYear(new Date().getFullYear());if(day(n)<day())n.setFullYear(n.getFullYear()+1);return day(n)}
const save=(name,v,method)=>api(`/api/${name}${v.id?'/'+v.id:''}`,{method:method||(v.id?'PUT':'POST'),headers:{'Content-Type':'application/json'},body:JSON.stringify(v)})

function useTable(name,reload){
  const [list,setList]=useState([]),[error,setError]=useState('')
  const load=()=>api('/api/'+name).then(setList)
  useEffect(()=>{load().catch(e=>setError(e.message))},[name])
  const run=async f=>{try{setError('');await f();await load();await reload();return true}catch(e){setError(e.message);return false}}
  return {list,run,error}
}
function Form({fields,value,onSave,label='Save'}){
  const [v,set]=useState(value),put=(k,x)=>set(o=>({...o,[k]:x}))
  const upload=async file=>{const body=new FormData();body.append('photo',file);try{put('photo_path',(await api('/api/upload',{method:'POST',body})).url)}catch(e){alert(e.message)}}
  return <form onSubmit={async e=>{e.preventDefault();if(await onSave(v)!==false&&!v.id)set(value)}}>
    {fields.map(([k,l,t])=><label key={k}>{l}{Array.isArray(t)?<select required={k!=="entry_id"} value={v[k]||''} onChange={e=>put(k,e.target.value)}><option value="">Choose</option>{t.map(o=>{const [val,text]=[].concat(o);return <option key={val} value={val}>{text||val}</option>})}</select>
      :t==='long'?<textarea rows="3" value={v[k]||''} onChange={e=>put(k,e.target.value)}/>
      :t==='photo'?<><input type="file" accept="image/*" onChange={e=>e.target.files[0]&&upload(e.target.files[0])}/>{v[k]&&<img className="thumb" src={API+v[k]} alt="Attached"/>}</>
      :<input type={t||'text'} value={v[k]||''} onChange={e=>put(k,e.target.value)}/>}</label>)}
    <div><button>{label}</button></div></form>
}
const Actions=({edit,remove})=><div>{edit&&<button onClick={edit}>Edit</button>}<button onClick={()=>confirm('Delete this for good?')&&remove()}>Delete</button></div>

export function Letters({reload}){
  const {list,run,error}=useTable('letters',reload),[edit,setEdit]=useState(null),[q,setQ]=useState('')
  const attach=(id,f)=>{const body=new FormData();body.append('file',f);run(()=>api(`/api/letters/${id}/files`,{method:'POST',body}))}
  const fields=[['title','Title'],['category','Category',['Personal Growth','Dreams','Relationships','Career','Life Advice']],['unlock_date','Open on','date'],['status','Save as',[['draft','Draft (editable)'],['sealed','Seal (no more changes)']]],['content','Dear future me','long']]
  return <><h1>Letters to My Future Self</h1>{error&&<p className="error">{error}</p>}
    <Form key={edit?.id||'new'} fields={fields} value={edit||{status:'draft'}} onSave={async v=>{const ok=await run(()=>save('letters',v));if(ok)setEdit(null);return ok}}/>
    <input className="search" placeholder="Search by title or category" value={q} onChange={e=>setQ(e.target.value)}/>
    {list.filter(l=>(l.title+l.category).toLowerCase().includes(q.toLowerCase())).map(l=><article key={l.id}><div><small>{l.category}, {l.unlock_date}</small><h3>{l.title}</h3>
      {l.locked?<p>🔒 Opens in {until(l.unlock_date)} day(s).</p>:<p>{l.content}</p>}
      {l.files.map(f=><p key={f.id}><a href={`${API}/api/attachments/${f.id}`}>{f.file_name}</a></p>)}
      {l.status==='draft'&&<label>Add a photo or file (save text edits first)<input type="file" onChange={e=>e.target.files[0]&&attach(l.id,e.target.files[0])}/></label>}
      <Actions edit={l.status==='draft'&&(()=>setEdit(l))} remove={()=>run(()=>save('letters',l,'DELETE'))}/></div></article>)}</>
}
export function Checkins({reload}){
  const {list,run,error}=useTable('checkins',reload),[edit,setEdit]=useState(null)
  const sorted=[...list].sort((a,b)=>b.checkin_date.localeCompare(a.checkin_date))
  const pattern=n=>{const from=day(new Date(Date.now()-(n-1)*864e5));return Object.entries(moods).map(([k,i])=>`${i} ${list.filter(c=>c.mood===k&&c.checkin_date>=from&&c.checkin_date<=day()).length}`).join('   ')}
  return <><h1>Daily Check-in</h1>{error&&<p className="error">{error}</p>}
    <p>Last 7 days: {pattern(7)}</p><p>Last 30 days: {pattern(30)}</p>
    <Form key={edit?.id||'new'} value={edit||{checkin_date:day()}} onSave={async v=>{const ok=await run(()=>save('checkins',v));if(ok)setEdit(null);return ok}}
      fields={[['checkin_date','Date','date'],['mood','Mood',Object.entries(moods).map(([k,i])=>[k,i+' '+k])],['highlights','Highlights','long'],['learning','Something I learned','long'],['gratitude','Grateful for','long'],['improvement','To improve','long'],['tomorrow_priority','Tomorrow’s main priority'],['photo_path','Photo (optional)','photo']]}/>
    {sorted.map(c=><article key={c.id}><div><h3>{moods[c.mood]} {c.checkin_date}</h3><p>{c.highlights}</p><Actions edit={()=>{setEdit(c);scrollTo(0,0)}} remove={()=>run(()=>save('checkins',c,'DELETE'))}/></div></article>)}</>
}
export function People({all,reload}){
  const p=useTable('people',reload),d=useTable('dates',reload),k=useTable('links',reload),[edit,setEdit]=useState(null),[q,setQ]=useState('')
  const entries=all.filter(e=>typeof e.id==='number'&&e.type!=='setting')
  return <><h1>People Who Matter</h1>{[p,d,k].map((t,i)=>t.error&&<p key={i} className="error">{t.error}</p>)}
    <Form key={edit?.id||'new'} value={edit||{}} onSave={async v=>{const ok=await p.run(()=>save('people',v));if(ok)setEdit(null);return ok}}
      fields={[['name','Name'],['relationship','Connection'],['birthday','Birthday','date'],['photo_path','Photo','photo'],['description','Moments, quotes and things to remember','long'],['personal_notes','Private notes','long']]}/>
    <input className="search" placeholder="Search name or connection" value={q} onChange={e=>setQ(e.target.value)}/>
    {p.list.filter(x=>(x.name+x.relationship).toLowerCase().includes(q.toLowerCase())).map(x=><article key={x.id}>{x.photo_path&&<img src={API+x.photo_path} alt={x.name}/>}<div><h3>{x.name}</h3><small>{x.relationship} {x.birthday&&'· birthday '+x.birthday}</small><p>{x.description}</p><p>{x.personal_notes}</p>
      {d.list.filter(a=>a.person_id===x.id).map(a=><p key={a.id}>{a.title}: {a.event_date} <button onClick={()=>d.run(()=>save('dates',a,'DELETE'))}>Remove</button></p>)}
      {k.list.filter(a=>a.person_id===x.id).map(a=><p key={a.id}>{entries.find(e=>e.id===a.memory_id)?.title} {a.notes} <button onClick={()=>k.run(()=>save('links',a,'DELETE'))}>Unlink</button></p>)}
      <details><summary>Add a date or link a memory, journal entry or song</summary>
        <Form label="Add date" value={{person_id:x.id}} fields={[['title','Occasion'],['event_date','Date','date']]} onSave={v=>d.run(()=>save('dates',v))}/>
        <Form label="Link" value={{person_id:x.id}} fields={[['memory_id','Saved item',entries.map(e=>[e.id,`${e.title} (${e.type})`])],['notes','Note']]} onSave={v=>k.run(()=>save('links',v))}/></details>
      <Actions edit={()=>{setEdit(x);scrollTo(0,0)}} remove={()=>p.run(()=>save('people',x,'DELETE'))}/></div></article>)}</>
}
export function Vision({all,reload}){
  const {list,run,error}=useTable('vision',reload),[edit,setEdit]=useState(null)
  const cards=[...list].sort((a,b)=>b.pinned-a.pinned||a.position-b.position||a.id-b.id)
  const move=(i,n)=>{const c=[...cards];if(!c[i+n])return;[c[i],c[i+n]]=[c[i+n],c[i]];run(async()=>{for(const [j,x] of c.entries())await save('vision',{id:x.id,position:j})})}
  return <><h1>Dream Life Vision Board</h1>{error&&<p className="error">{error}</p>}
    <Form key={edit?.id||'new'} value={edit||{status:'Active'}} onSave={async v=>{const ok=await run(()=>save('vision',v));if(ok)setEdit(null);return ok}}
      fields={[['title','Dream'],['category','Category',['Career','Travel','Lifestyle','Fitness','Experiences','Personal Growth','Home','Financial Goals']],['status','Status',['Active','Achieved','On Hold']],['photo_path','Image','photo'],['description','Description','long'],['motivation','Why it matters','long'],['entry_id','Linked goal or bucket item',all.filter(e=>e.type==='goal'||e.type==='bucket').map(e=>[e.id,e.title])]].map(f=>f)}/>
    <div className="cols">{cards.map((c,i)=><div key={c.id}>{c.photo_path&&<img className="vision" src={API+c.photo_path} alt={c.title}/>}<h3>{c.pinned&&'📌 '}{c.title}</h3><small>{c.category}, {c.status}</small><p>{c.motivation||c.description}</p><p>{all.find(e=>e.id===c.entry_id)?.title}</p>
      <button aria-label="Move earlier" onClick={()=>move(i,-1)}>←</button><button aria-label="Move later" onClick={()=>move(i,1)}>→</button><button onClick={()=>run(()=>save('vision',{id:c.id,pinned:!c.pinned}))}>{c.pinned?'Unpin':'Pin'}</button>
      <Actions edit={()=>{setEdit(c);scrollTo(0,0)}} remove={()=>run(()=>save('vision',c,'DELETE'))}/></div>)}</div></>
}
