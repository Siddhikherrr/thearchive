import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route,NavLink,useLocation} from 'react-router-dom'
import {api,API} from './api'
import {sections} from './sections'
import Section from './Section'
import Home from './Home'
import {Calendar,Settings} from './Extra'
import {Letters,Checkins,People,Vision,nextDate} from './Features'
import {Mast} from './ui'
import './style.css'
function App(){
  const [all,setAll]=useState([]),[error,setError]=useState('')
  const reload=()=>Promise.all(['entries','letters','checkins','people','dates','vision'].map(n=>api('/api/'+n))).then(([e,l,c,p,d,v])=>{
    const item=(type,x,title,entry_date,photo)=>({id:type+x.id,type,title,entry_date,photos:photo?[photo]:[],data:{}})
    setAll([...e,...l.map(x=>item('letter',x,'Letter opens: '+x.title,x.unlock_date)),...c.map(x=>item('checkin',x,'Daily check-in',x.checkin_date,x.photo_path)),
      ...p.map(x=>item('person',x,x.name+(x.birthday?' (birthday)':''),x.birthday&&nextDate(x.birthday),x.photo_path)),
      ...d.map(x=>item('date',x,x.title,nextDate(x.event_date))),...v.map(x=>item('vision',x,x.title,null,x.photo_path))]);setError('')}).catch(e=>setError(e.message))
  useEffect(()=>{reload()},[])
  return <BrowserRouter><Shell all={all} error={error} reload={reload}/></BrowserRouter>
}
const groups=[['Every day',[['/','Home'],['/journal','My Journal'],['/checkins','Daily Check-in'],['/calendar','Calendar']]],
['Remember',[['/memory','Memories'],['/gallery','My Gallery'],['/people','People Who Matter'],['/letters','Future Letters']]],
['Explore',[['/travel','Travel Diary'],['/place','Places to Explore'],['/bucket','My Bucket List']]],
['Grow',[['/goal','My Goals'],['/life','My Life'],['/vision','Vision Board']]],
['Collect',[['/favourite','Favourites'],['/cricket','My Cricket World'],['/music','My Music'],['/food','My Food Journal'],['/reminder','Reminders']]]]
function Shell({all,error,reload}){
  const [open,setOpen]=useState(false),{pathname}=useLocation()
  useEffect(()=>{setOpen(false);scrollTo(0,0)},[pathname])
  return <><div className="topbar"><b>The Life Archive</b><button onClick={()=>setOpen(!open)} aria-expanded={open}>{open?'Close':'Menu'}</button></div>
    <nav className={open?'open':''}><div className="brand"><b>The Life Archive</b><span>A little place for everything that makes you, you.</span></div>
      {groups.map(([g,ls])=><div key={g} className="grp"><h4>{g}</h4>{ls.map(([to,n])=><NavLink key={to} to={to} end={to==='/'}>{n}</NavLink>)}</div>)}
      <div className="grp"><NavLink to="/settings">Settings</NavLink></div></nav>
    <main key={pathname}>{error&&<p className="error">{error}</p>}<Routes>
      <Route path="/" element={<Home all={all}/>}/>
      {Object.keys(sections).map(k=><Route key={k} path={'/'+k} element={<Section key={k} type={k} all={all} reload={reload}/>}/>)}
      <Route path="/gallery" element={<><Mast title="My Gallery" tag="Every photograph you have saved, in one place."/>{!all.some(e=>e.photos.length)&&<p className="empty">Photos you add anywhere will be collected here.</p>}<div className="photos">{all.flatMap(e=>e.photos.map(p=><figure key={e.id+p} className="polaroid"><img src={API+p} alt={e.title}/><figcaption>{e.title}</figcaption></figure>))}</div></>}/>
      <Route path="/letters" element={<Letters all={all} reload={reload}/>}/>
      <Route path="/checkins" element={<Checkins all={all} reload={reload}/>}/>
      <Route path="/people" element={<People all={all} reload={reload}/>}/>
      <Route path="/vision" element={<Vision all={all} reload={reload}/>}/>
      <Route path="/calendar" element={<Calendar all={all}/>}/>
      <Route path="/settings" element={<Settings all={all} reload={reload}/>}/>
    </Routes></main></>
}
createRoot(document.getElementById('root')).render(<App/>)
