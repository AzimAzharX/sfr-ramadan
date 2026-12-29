import {useState} from 'react';
import {dateFor,dayLabel,dayStatus,days,displayDate,shortDate,terawihNight,type RamadanData,type Role} from './ramadanModel';
import ProfileAvatar from './ProfileAvatar';

const roleOrder:Role[]=['Imam Terawih','Bilal Terawih','Penceramah Tazkirah Terawih','Penceramah Kuliah Subuh','Imam Qiamullail','Penceramah Kuliah Lain'];
const roleLabel:Record<Role,string>={
 'Imam Terawih':'Imam Terawih','Bilal Terawih':'Bilal Terawih','Penceramah Tazkirah Terawih':'Tazkirah Terawih',
 'Penceramah Kuliah Subuh':'Kuliah Subuh','Imam Qiamullail':'Imam Qiamullail','Penceramah Kuliah Lain':'Kuliah lain',
};
export default function RamadanCalendar({data:r,selected,chooseDay}:{data:RamadanData;selected:number;chooseDay:(day:number)=>void}){
 const [layout,setLayout]=useState<'calendar'|'list'>(()=>typeof window!=='undefined'&&window.matchMedia('(max-width: 760px)').matches?'list':'calendar');
 const all=days(r), offset=(new Date(dateFor(r.start,0)+'T12:00:00Z').getUTCDay()+6)%7;
 const cell=(d:number)=>{
  const state=dayStatus(r,d), date=dateFor(r.start,d), night=terawihNight(d,r.length);
  const assigned=roleOrder.flatMap(role=>r.assignments.filter(a=>a.day===d&&a.role===role).map(a=>({a,person:r.people.find(p=>p.id===a.personId)})));
  const nameSummary=assigned.map(({a,person})=>roleLabel[a.role]+': '+(person?.name||'Belum ditetapkan')).join('; ');
  return <button type="button" key={d} className={'calendar-day calendar-roster-day '+state.status+(d===0?' first-night':'')+(state.lastTen?' last-ten':'')+(selected===d?' active-day':'')}
    aria-label={dayLabel(d,r.length)+', '+displayDate(date)+', '+state.label+(nameSummary?', '+nameSummary:'')+(state.tazkirah?', Tazkirah Terawih':'')+(state.lastTen?', 10 malam terakhir':'')}
    aria-pressed={selected===d} onClick={()=>chooseDay(d)}>
   <span className="roster-date-head"><span className="calendar-number">{d===0?30:d}</span><span className="roster-date-text"><span className="calendar-hijri-month">{d===0?'Syaaban':'Ramadan'}</span><span className="calendar-date">{shortDate(date)}</span></span>{layout==='list'&&<span className="roster-weekday">{displayDate(date).split(',')[0]}</span>}</span>
   <span className="calendar-night">{night!==null?'Malam '+night+' Ramadan':'Akhir Ramadan'}</span>
   <span className="roster-status" aria-hidden="true"><span className="status-point"/>{state.label}</span>
   {assigned.length>0?<span className="calendar-assignments">{assigned.map(({a,person})=><span className="calendar-assignment" key={a.id}><ProfileAvatar p={person}/><span className="roster-person-text"><span className="roster-role">{roleLabel[a.role]}</span><strong className="roster-name">{person?.name||'Belum ditetapkan'}</strong></span></span>)}</span>:<span className="roster-empty">Belum ada petugas</span>}
   {(state.tazkirah||r.notes[d]?.trim())&&<span className="roster-remarks">{state.tazkirah&&<span className="calendar-remark">Tazkirah</span>}{r.notes[d]?.trim()&&<span className="calendar-program">{r.notes[d].trim()}</span>}</span>}
  </button>
 };
 return <>
  <div className="calendar-toolbar"><div><h3>Pilih hari</h3><p className="muted">Nama dan gambar petugas mengikut peranan</p></div><div className="calendar-view-switch" role="group" aria-label="Paparan jadual"><button type="button" aria-pressed={layout==='calendar'} onClick={()=>setLayout('calendar')}><span aria-hidden="true">▦</span> Kalendar</button><button type="button" aria-pressed={layout==='list'} onClick={()=>setLayout('list')}><span aria-hidden="true">☰</span> Senarai</button></div></div>
  {layout==='calendar'&&<p className="calendar-scroll-hint muted">Leret ke kiri atau kanan untuk melihat seluruh kalendar.</p>}
  <div className={layout==='calendar'?'calendar-scroll':''}>
   <div className={layout==='calendar'?'ramadan-calendar full-roster-calendar':'roster-list-calendar'} aria-label="Pilih hari Ramadan">
    {layout==='calendar'&&<>{['Isn','Sel','Rab','Kha','Jum','Sab','Ahd'].map(d=><div className="weekday" key={d}>{d}</div>)}{Array.from({length:offset},(_,i)=><div aria-hidden="true" key={'spacer'+i}/>)}</>}
    {all.map(cell)}
   </div>
  </div>
 </>;
}
