import {useState} from 'react';
import {paymentRoles,paymentGroups,money,summarize,parseAmount,setGroupRate,setGroupPaid,type RamadanData,type Role} from './ramadanModel';
type Props={data:RamadanData;update:(f:(r:RamadanData)=>RamadanData)=>void};
const csv=(rows:(string|number)[][])=>{const blob=new Blob(['\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='SFR-Ramadan-2027-Saguhati.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)};
export default function PaymentsView({data,update}:Props){
 const [search,setSearch]=useState(''),[filter,setFilter]=useState<'all'|'paid'|'due'|'none'>('all');
 const groups=paymentGroups(data),total=summarize(data.assignments),active=groups.filter(g=>g.count>0);
 const completed=active.filter(g=>g.settled).length;
 const saveRate=(personId:string,role:Role,text:string)=>{
  const rate=parseAmount(text);
  if(text.trim()&&rate===null)throw Error('Kadar saguhati mesti nilai RM yang sah.');
  const next=setGroupRate(data,personId,role,rate);update(()=>next);
 };
 const changeStatus=(g:typeof groups[number],settled:boolean)=>{
  if(!confirm(settled?'Tandakan semua '+g.count+' tugasan '+g.person.name+' untuk '+g.role+' sebagai selesai dibayar?':'Tandakan sebagai belum dibayar? Jumlah bayaran direkod untuk peranan ini akan diset semula kepada RM0.'))return;
  try{const next=setGroupPaid(data,g.person.id,g.role,settled);update(()=>next)}catch(e){alert(String(e))}
 };
 const exportCSV=()=>csv([['Petugas','Peranan','Kadar RM / sesi','Bilangan tugasan','Jumlah saguhati RM','Status'],...groups.map(g=>[g.person.name,g.role,g.mixed?'Bercampur':g.rate===null?'':(g.rate/100).toFixed(2),g.count,g.unknown?'Belum lengkap':(g.total/100).toFixed(2),g.status])]);
 return <section className="payments-dashboard">
  <div className="heading"><div><h2>Dashboard saguhati</h2><p className="muted">Kadar individu × jumlah sesi mengikut jadual.</p></div><button className="secondary" onClick={exportCSV}>Eksport CSV</button></div>
  <div className="metrics payment-metrics"><div><small>Jumlah saguhati diketahui</small><strong>{money(total.total)}</strong></div><div><small>Jumlah dibayar</small><strong>{money(total.paid)}</strong></div><div><small>Baki diketahui</small><strong>{money(total.balance)}</strong></div><div><small>Petugas/peranan selesai</small><strong>{completed}/{active.length}</strong></div></div>
  {total.unknown>0&&<p className="notice">{total.unknown} sesi belum ditetapkan kadar; jumlah sebenar belum lengkap.</p>}
  <div className="payment-filters"><label className="field"><span>Carian petugas</span><input type="search" placeholder="Nama petugas" value={search} onChange={e=>setSearch(e.target.value)}/></label><label className="field"><span>Status</span><select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">Semua</option><option value="paid">Selesai</option><option value="due">Belum</option><option value="none">Tiada tugasan</option></select></label></div>
  {paymentRoles.map(role=>{const all=groups.filter(g=>g.role===role);const shown=all.filter(g=>g.person.name.toLowerCase().includes(search.toLowerCase())&&(filter==='all'||filter==='none'&&!g.count||filter==='paid'&&g.settled||filter==='due'&&g.count>0&&!g.settled));const subtotal=summarize(all.flatMap(g=>g.assignments));return <div className="payment-role-section" key={role}>
  <div className="role-section-head"><div><h3>{role}</h3><p className="muted">{all.filter(g=>g.count>0).length} bertugas · {subtotal.count} sesi · {all.filter(g=>g.settled).length} selesai</p></div><strong>{money(subtotal.total)}</strong></div>
  {!shown.length&&<div className="empty">Tiada petugas sepadan.</div>}
  {shown.map(g=><div key={g.key} className={'pay-person '+(g.count?g.settled?'pay-settled':'pay-due':'pay-none')}>
   <div className="pay-person-head">{g.person.photo?<img className="avatar" src={g.person.photo} alt=""/>:<span className="avatar initials">{g.person.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()}</span>}<div><strong>{g.person.name}</strong><p className="muted">{g.count} kali bertugas{g.count?' · Hari '+g.assignments.map(a=>a.day===0?'Pra':a.day).sort((a,b)=>Number(a)-Number(b)).join(', '):''}</p></div><span className={'pay-badge '+(g.count?g.settled?'paid':'due':'neutral')}>{g.status}</span></div>
   <div className="pay-calculation"><label className="field"><span>Kadar setiap sesi (RM)</span><input type="number" min="0" step=".01" max="1000000" defaultValue={g.rate===null?'':(g.rate/100).toFixed(2)} key={g.key+'-'+g.rate+'-'+g.mixed} placeholder={g.mixed?'Kadar bercampur':'Belum diisi'} onBlur={e=>{const input=e.target;const v=parseAmount(input.value);if(g.mixed&&!input.value.trim())return;if(!g.mixed&&v===g.rate&&!(v===null&&input.value.trim()))return;try{saveRate(g.person.id,role,input.value)}catch(e){alert(e instanceof Error?e.message:String(e));input.value=g.rate===null?'':(g.rate/100).toFixed(2)}}}/></label><div className="pay-multiplier"><span>×</span><strong>{g.count}</strong><small>sesi</small></div><div className="pay-total"><small>Jumlah saguhati</small><strong>{g.unknown?'Belum lengkap':money(g.total)}</strong>{g.paid>0&&!g.settled&&<small>{money(g.paid)} direkod sebelum ini</small>}</div></div>
   {g.mixed&&<p className="notice">Kadar sesi lama tidak seragam. Masukkan kadar baharu untuk menyelaraskan semua sesi.</p>}
   {g.count>0&&<div className="pay-actions"><button disabled={g.settled||g.unknown>0} onClick={()=>changeStatus(g,true)}>Tanda selesai</button><button className="secondary" disabled={g.paid===0} onClick={()=>changeStatus(g,false)}>Tanda belum</button></div>}
  </div>)}</div>})}
 </section>
}
