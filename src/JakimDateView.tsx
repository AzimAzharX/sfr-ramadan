import {useEffect,useState,useRef} from 'react';
import {JAKIM_URL,JAKIM_PORTAL,malaysiaDate,parseJakimDates,formatHijri,type JakimDates} from './jakimDate';
import {displayDate} from './ramadanModel';
const CACHE='sfr-jakim-wly01-dates-v1';
function readCache():JakimDates{try{const value=JSON.parse(localStorage.getItem(CACHE)??'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch{return {}}}
export default function JakimDate(){
 const [today,setToday]=useState(malaysiaDate),[dates,setDates]=useState(readCache),[status,setStatus]=useState<'loading'|'online'|'offline'>('loading'),[retry,setRetry]=useState(0);
 const lastFetch=useRef(0);
 useEffect(()=>{const refresh=()=>{const current=malaysiaDate();setToday(old=>old===current?old:current);if(Date.now()-lastFetch.current>30*60*1000)setRetry(v=>v+1);};const timer=window.setInterval(refresh,60000);window.addEventListener('focus',refresh);window.addEventListener('online',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);}},[]);
 useEffect(()=>{let active=true;const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),12000);lastFetch.current=Date.now();setStatus('loading');
  (async()=>{try{const response=await fetch(JAKIM_URL,{signal:controller.signal,cache:'no-store',credentials:'omit'});if(!response.ok)throw Error('JAKIM unavailable');const next=parseJakimDates(await response.json());if(!next[today])throw Error('Tarikh semasa tiada dalam takwim');if(active){setDates(old=>{const combined={...old,...next};const recent=Object.fromEntries(Object.entries(combined).sort(([a],[b])=>b.localeCompare(a)).slice(0,95));try{localStorage.setItem(CACHE,JSON.stringify(recent));}catch{}return recent});setStatus('online');}}catch{if(active)setStatus('offline');}finally{clearTimeout(timeout);}})();return()=>{active=false;clearTimeout(timeout);controller.abort();};},[today,retry]);
 const raw=dates[today],label=typeof raw==='string'?formatHijri(raw):null;
 return <aside className="jakim-date" aria-label="Tarikh semasa Putrajaya"><div><div className="jakim-day">{displayDate(today)}</div><strong className="jakim-hijri">{label??(status==='loading'?'Menyemak tarikh Hijrah…':'Tarikh Hijrah belum dapat disahkan')}</strong><small>{status==='online'?'JAKIM · WLY01 Putrajaya':label?'JAKIM · data tersimpan'+(status==='loading'?' · menyemak…':' · luar talian'):'Sumber: JAKIM e-Solat · WLY01'}</small></div><div className="jakim-links"><a href={JAKIM_PORTAL} target="_blank" rel="noopener noreferrer">JAKIM ↗</a>{status==='offline'&&<button className="secondary" onClick={()=>setRetry(v=>v+1)}>Semak semula</button>}</div></aside>;
}
