import {useState,useEffect,useRef} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {Search} from 'lucide-react'
const COLORS={Dream:'#B8A99A','Want to visit':'#794B52',Planned:'#382D2A',Visited:'#6d7452'}
const pin=c=>L.divIcon({className:'pin',html:`<span style="--c:${c}"></span>`,iconSize:[26,26],iconAnchor:[13,26],popupAnchor:[0,-26]})
const place=r=>{const a=r.address||{};return{lat:+r.lat,lng:+r.lon,title:(r.name||r.display_name.split(',')[0]),city:a.city||a.town||a.village||a.state||'',country:a.country||''}}

export default function Places({items,onPick,children}){
  const el=useRef(),map=useRef(),layer=useRef(),marks=useRef({}),pick=useRef(onPick);pick.current=onPick
  const [status,setStatus]=useState(''),[prio,setPrio]=useState(''),[country,setCountry]=useState('')
  const [q,setQ]=useState(''),[res,setRes]=useState([]),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false)
  const shown=items.filter(i=>(!status||i.data.status===status)&&(!prio||i.data.priority===prio)&&(!country||i.data.country===country))
  const countries=[...new Set(items.map(i=>i.data.country).filter(Boolean))].sort()
  const count=s=>items.filter(i=>i.data.status===s).length

  useEffect(()=>{
    const m=L.map(el.current,{minZoom:2,worldCopyJump:true}).setView([22,30],2)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(m)
    layer.current=L.layerGroup().addTo(m);map.current=m
    m.on('click',async e=>{const {lat,lng}=e.latlng.wrap(),base={lat,lng,title:'',city:'',country:''}
      try{const c=new AbortController(),t=setTimeout(()=>c.abort(),2500)
        const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&lat=${lat}&lon=${lng}`,{signal:c.signal});clearTimeout(t)
        const d=await r.json();pick.current({...base,...place({...d,lat,lon:lng,name:''}),title:''})}catch{pick.current(base)}})
    const ro=new ResizeObserver(()=>m.invalidateSize());ro.observe(el.current)
    return()=>{ro.disconnect();m.remove()}},[])

  useEffect(()=>{layer.current.clearLayers();marks.current={}
    const pts=[]
    shown.filter(i=>i.data.lat!==''&&i.data.lat!=null&&i.data.lng!==''&&!isNaN(+i.data.lat)).forEach(i=>{
      const box=document.createElement('div'),b=document.createElement('b');b.textContent=i.title
      const s=document.createElement('span');s.textContent=[i.data.city,i.data.country].filter(Boolean).join(', ')+(i.data.status?` (${i.data.status})`:'')
      box.append(b,document.createElement('br'),s)
      const mk=L.marker([+i.data.lat,+i.data.lng],{icon:pin(COLORS[i.data.status]||COLORS.Dream),title:i.title}).bindPopup(box).addTo(layer.current)
      marks.current[i.id]=mk;pts.push([+i.data.lat,+i.data.lng])})
    if(pts.length&&!map.current._fitted){map.current.fitBounds(pts,{padding:[50,50],maxZoom:5});map.current._fitted=true}},[items,status,prio,country])

  const find=async e=>{e.preventDefault();if(!q.trim())return;setBusy(true);setMsg('');setRes([])
    try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q='+encodeURIComponent(q));const d=await r.json()
      setRes(d);if(!d.length)setMsg('No match. Try the city and country, like "Kyoto, Japan".')}
    catch{setMsg('Search needs an internet connection.')}setBusy(false)}
  const fly=r=>map.current.flyTo([+r.lat,+r.lon],11,{duration:1.2})
  const click=e=>{if(e.target.closest('button'))return;const a=e.target.closest('[data-id]');const mk=a&&marks.current[a.dataset.id]
    if(mk){el.current.scrollIntoView({behavior:'smooth',block:'center'});map.current.flyTo(mk.getLatLng(),8,{duration:1});mk.openPopup()}}

  return <>
    <div className="stats"><span><b>{count('Dream')}</b> dreams</span><span><b>{count('Want to visit')}</b> to visit</span><span><b>{count('Planned')}</b> planned</span><span><b>{count('Visited')}</b> visited</span></div>
    <form className="finder" onSubmit={find}><Search size={18}/><input aria-label="Search for a place" placeholder="Search a city, landmark or country" value={q} onChange={e=>setQ(e.target.value)}/><button disabled={busy}>{busy?'Searching':'Search'}</button></form>
    {msg&&<p className="error">{msg}</p>}
    {res.length>0&&<ul className="results">{res.map(r=><li key={r.place_id}><span>{r.display_name}</span><button type="button" onClick={()=>fly(r)}>View</button><button type="button" onClick={()=>{fly(r);pick.current(place(r))}}>Save it</button></li>)}</ul>}
    <div className="mapwrap"><div className="map" ref={el}/><p className="maphint">Click anywhere on the map to save a place there.</p></div>
    <div className="legend">{Object.entries(COLORS).map(([k,c])=><span key={k}><i style={{background:c}}/>{k}</span>)}</div>
    <div className="filters"><div className="chips">{['','Dream','Want to visit','Planned','Visited'].map(s=><button type="button" key={s} className={status===s?'chip on':'chip'} onClick={()=>setStatus(s)}>{s||'All'}</button>)}</div>
      <select aria-label="Priority" value={prio} onChange={e=>setPrio(e.target.value)}><option value="">Any priority</option>{['High','Medium','Low'].map(p=><option key={p}>{p}</option>)}</select>
      <select aria-label="Country" value={country} onChange={e=>setCountry(e.target.value)}><option value="">All countries</option>{countries.map(c=><option key={c}>{c}</option>)}</select></div>
    <div onClick={click}>{children(shown)}</div>
  </>
}
