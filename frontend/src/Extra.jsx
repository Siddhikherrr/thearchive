import {useState} from 'react'
import {api} from './api'
export function Calendar({all}){
  const [month,setMonth]=useState(new Date()),[day,setDay]=useState('')
  const y=month.getFullYear(),m=month.getMonth(),days=new Date(y,m+1,0).getDate()
  const key=d=>`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
  const on=k=>all.filter(e=>e.entry_date===k)
  return <><h1>Calendar</h1>
    <button onClick={()=>setMonth(new Date(y,m-1,1))}>Previous</button><button onClick={()=>setMonth(new Date(y,m+1,1))}>Next</button>
    <h2>{month.toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</h2>
    <div className="cal">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><b key={d}>{d}</b>)}
      {Array.from({length:new Date(y,m,1).getDay()},(_,i)=><span key={'x'+i}/>)}
      {Array.from({length:days},(_,i)=><button key={i} className={day===key(i+1)?'on':''} onClick={()=>setDay(key(i+1))}>{i+1}{on(key(i+1)).length>0&&' •'}</button>)}</div>
    {day&&<><h3>{day}</h3>{on(day).map(e=><p key={e.id}>{e.title}</p>)}{!on(day).length&&<p>Nothing saved on this day.</p>}</>}
  </>
}
export function Settings({all,reload}){
  const saved=all.find(e=>e.type==='setting')
  const [name,setName]=useState(null),[msg,setMsg]=useState('')
  const save=async e=>{e.preventDefault()
    try{await api('/api/entries'+(saved?'/'+saved.id:''),{method:saved?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'setting',title:(name??saved?.title??'Dhruval')})});await reload();setMsg('Saved.')}catch(x){setMsg(x.message)}}
  const backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(all,null,2)],{type:'application/json'}));a.download='life-archive-backup.json';a.click()}
  return <><h1>Settings</h1><form onSubmit={save}><label>Name on the home page<input required value={name??saved?.title??'Dhruval'} onChange={e=>setName(e.target.value)}/></label><div><button>Save</button> {msg}</div></form>
    <h2>Backup</h2><p>Downloads your written records. Copy the backend/uploads folder too, to keep your photos.</p><button onClick={backup}>Download backup</button></>
}
