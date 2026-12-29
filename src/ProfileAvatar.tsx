import {useEffect,useRef,useState} from 'react';
import type {Person} from './ramadanModel';
import {getPortrait} from './profilePhotos';
export default function ProfileAvatar({p}:{p?:Person}){
 const ref=useRef<HTMLImageElement>(null),[resolved,setResolved]=useState<string>(''),[failed,setFailed]=useState(false);
 const photo=p?.photo??'',avatar=p?.avatarPhoto??'';
 useEffect(()=>{setResolved('');setFailed(false);if(!p||!photo||avatar)return;let alive=true,started=false;const load=()=>{if(started)return;started=true;void getPortrait(p).then(result=>{if(alive)setResolved(result.avatar)}).catch(()=>{});};
  const observer=typeof IntersectionObserver!=='undefined'&&ref.current?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){load();observer&&observer.disconnect();}},{rootMargin:'100px'}):null;if(observer&&ref.current)observer.observe(ref.current);else load();return()=>{alive=false;observer?.disconnect();};},[photo,avatar,p?.photoProcessed]);
 const src=avatar||resolved||photo;
 return src&&!failed?<img ref={ref} className={'avatar '+(avatar||resolved?'avatar-face':'avatar-legacy')} src={src} alt="" loading="lazy" onError={()=>setFailed(true)}/>:<span className="avatar initials" aria-hidden="true">{p?.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'—'}</span>;
}
