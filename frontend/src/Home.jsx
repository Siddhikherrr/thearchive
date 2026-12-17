import {useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {API} from './api'
import {fmt} from './ui'
export default function Home({all}){
  const [now,setNow]=useState(new Date())
  useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t)},[])
  const of=t=>all.filter(e=>e.type===t),bucket=of('bucket'),done=bucket.filter(e=>e.data.status==='Completed').length
  const pics=all.flatMap(e=>e.photos.map(p=>({p,t:e.title,f:e.favourite}))),hero=pics.find(x=>x.f)||pics[0],reminder=of('reminder')[0]
  const hr=now.getHours(),greet=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening'
  const today=now.toLocaleDateString('en-CA')
  const list=(title,path,items,empty)=><section className="page"><h3><Link to={path}>{title}</Link></h3>{items.slice(0,4).map(e=><p key={e.id}>{e.title}{e.entry_date&&<small>{fmt(e.entry_date)}</small>}</p>)}{!items.length&&<p className="empty">{empty}</p>}</section>
  return <>
    <section className="hero">
      <div><p className="issue">{now.toLocaleDateString('en-IN',{dateStyle:'full'})}<span>{now.toLocaleTimeString('en-IN')}</span></p>
        <h1 className="hello">Hello, {of('setting')[0]?.title||'Dhruval'}.</h1>
        <p className="lede">Your life is made of little moments, big dreams and places yet to be explored.</p>
        <p className="hand">{greet}. Today is a good day to write something down.</p></div>
      <figure className="polaroid big">{hero?<img src={API+hero.p} alt={hero.t}/>:<div className="blank">Add a photo to a memory or journal entry and your favourite will be framed here.</div>}<figcaption>{hero?.t||'Your featured photograph'}</figcaption></figure>
    </section>
    <section className="note"><h2 className="hand">A little reminder for today.</h2>
      <blockquote>{reminder?reminder.data.text||reminder.title:<Link to="/reminder">Write a quote or reminder to see it here.</Link>}</blockquote></section>
    <section><h2 className="sec">Your life, in little moments.</h2>
      {pics.length?<div className="strip">{pics.slice(0,10).map(x=><figure key={x.p} className="polaroid"><img src={API+x.p} alt={x.t}/><figcaption>{x.t}</figcaption></figure>)}</div>:<p className="empty">Photographs from your memories, trips and journal will appear here.</p>}</section>
    <section className="dreams"><h2 className="sec">Dream it. Plan it. Live it.</h2><p><b>{done}</b> of {bucket.length} bucket list dreams lived</p><div className="bar"><i style={{width:(bucket.length?done/bucket.length*100:0)+'%'}}/></div></section>
    <div className="pages">{list('Journal','/journal',of('journal'),'No entries yet.')}{list('Goals ahead','/goal',of('goal').filter(e=>e.data.status!=='Completed'),'No active goals.')}{list('Memories','/memory',of('memory'),'No memories saved.')}{list('Places explored','/travel',of('travel'),'No trips saved.')}{list('Waiting to be seen','/place',of('place').filter(e=>e.data.status!=='Visited'),'Drop a pin on the map.')}{list('Songs','/music',of('music'),'No songs yet.')}{list('Coming up','/calendar',all.filter(e=>['person','date','letter'].includes(e.type)&&e.entry_date>=today).sort((a,b)=>a.entry_date.localeCompare(b.entry_date)),'Nothing coming up.')}</div>
  </>
}
