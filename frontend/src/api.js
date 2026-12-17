export const API='http://localhost:8001'
export async function api(path,options){
  const r=await fetch(API+path,options).catch(()=>{throw new Error('Cannot reach the PHP server on port 8001.')})
  const d=await r.json(); if(!r.ok) throw new Error(d.error); return d
}
