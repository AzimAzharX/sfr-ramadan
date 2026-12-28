import {useState,useMemo,useRef} from 'react';
import {type RamadanData,roles,hijri,dateFor} from './ramadanModel';
import {replaceSchedule,parseDelimited,parseSchedule,type ParsedSchedule} from './importModel';
import {readXlsx,type Sheet} from './xlsx';
type Props={data:RamadanData;update:(f:(r:RamadanData)=>RamadanData)=>void;close:()=>void};
export default function ScheduleImport({data,update,close}:Props){
 const [mode,setMode]=useState<'file'|'google'|'paste'>('file');
 const [sheets,setSheets]=useState<Sheet[]>([]);
 const [active,setActive]=useState(0);
 const [source,setSource]=useState('');
 const [link,setLink]=useState('');
 const [pasted,setPasted]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [done,setDone]=useState('');
 const parsed:ParsedSchedule|null=useMemo(()=>sheets[active]?parseSchedule(sheets[active].rows,data):null,[sheets,active,data]);
 const plan=useMemo(()=>parsed?replaceSchedule(data,parsed):null,[parsed,data]);
 const latest=useRef(data);latest.current=data;
 const [sheetChoice,setSheetChoice]=useState(false);
 const [approved,setApproved]=useState(false);
 const commit=(p:ReturnType<typeof replaceSchedule>)=>{
  update(()=>p.data);
  setDone('Jadual ditukar: '+p.data.assignments.length+' tugasan aktif, '+p.newAssignments+' baharu, '+p.retained+' dikekalkan, '+p.removed+' dikeluarkan.');setSheets([]);setApproved(false);setSheetChoice(false);
 };
 const changeMode=(m:typeof mode)=>{setMode(m);setSheets([]);setError('');setDone('');setSource('');setApproved(false);setSheetChoice(false)};
 const useSheets=(s:Sheet[],name:string)=>{
  const current=latest.current;
  const preferred=s.findIndex(sh=>/jadual\s*ramadan/i.test(sh.name));
  const recognized=s.map((sh,i)=>({i,parsed:parseSchedule(sh.rows,current)})).filter(x=>x.parsed.headerRow>0);
  const idx=preferred>=0?preferred:recognized[0]?.i??0;
  const selected=replaceSchedule(current,parseSchedule(s[idx].rows,current));
  const ambiguous=preferred<0&&recognized.length>1;
  setSheets(s);setActive(idx);setSource(name);setError('');setDone('');setApproved(false);setSheetChoice(ambiguous);
  if(!ambiguous&&!selected.blocked&&!selected.issues.length)commit(selected);
 };
 const loadFile=async(file?:File)=>{
  if(!file)return;
  setBusy(true);setError('');setDone('');setSheets([]);
  try{
   if(file.size>10*1024*1024)throw Error('Fail melebihi had 10 MB.');
   if(/\.xlsx$/i.test(file.name))useSheets(readXlsx(await file.arrayBuffer()),file.name);
   else if(/\.(csv|tsv|txt)$/i.test(file.name))useSheets([{name:'Jadual',rows:parseDelimited(await file.text())}],file.name);
   else throw Error('Gunakan fail Excel .xlsx atau CSV. Fail .xls lama perlu disimpan semula sebagai .xlsx.');
  }catch(e){setError(e instanceof Error?e.message:'Fail tidak dapat dibaca.')}finally{setBusy(false)}
 };
 const googleExport=()=>{
  try{
   const u=new URL(link.trim());const match=u.pathname.match(/^\/spreadsheets\/d\/([\w-]+)(?:\/|$)/);
   if(u.protocol!=='https:'||u.hostname!=='docs.google.com'||!match)return null;
   const gid=u.searchParams.get('gid')??new URLSearchParams(u.hash.slice(1)).get('gid')??'0';
   if(!/^\d+$/.test(gid))return null;
   return 'https://docs.google.com/spreadsheets/d/'+match[1]+'/export?format=csv&gid='+gid;
  }catch{return null}
 };
 const loadGoogle=async()=>{
  const url=googleExport();if(!url){setError('Masukkan pautan Google Sheets yang sah.');return}
  setBusy(true);setError('');setSheets([]);setDone('');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const res=await fetch(url,{signal:controller.signal,credentials:'omit'});
   if(!res.ok)throw Error();
   const text=await res.text();if(/^\s*<(?:!doctype|html)/i.test(text)||text.length>10*1024*1024)throw Error();
   useSheets([{name:'Google Sheets',rows:parseDelimited(text)}],'Google Sheets');
  }catch{setError('Pautan tidak dapat dibaca secara terus (akses terhad, CORS atau tiada internet). Kekalkan dokumen peribadi: buka Google Sheets dan muat turun Excel/CSV, atau salin sel jadual dan tampal di sini.')}finally{clearTimeout(timer);setBusy(false)}
 };
 const confirmImport=()=>{
  if(!parsed||!plan||plan.blocked||(!approved&&(plan.issues.length>0||sheetChoice)))return;
  commit(plan);
 };
 return <div className="import-panel" role="region" aria-label="Import jadual Ramadan">
  <div className="heading"><div><h3>Import jadual Ramadan</h3><p className="muted">Fail sah terus menggantikan jadual. Masalah validasi atau pendua memerlukan kelulusan.</p></div><button className="secondary" onClick={close}>Tutup</button></div>
  {data.previousImport&&<div className="notice"><p>Snapshot sebelum import terakhir tersedia.</p><button className="secondary" disabled={busy} onClick={()=>{if(confirm('Pulihkan keadaan sebelum import terakhir? Perubahan selepas import tersebut (termasuk saguhati dan petugas) akan digantikan. Eksport backup dahulu jika perlu.')){update(old=>old.previousImport?{...old.previousImport}:old);setSheets([]);setDone('Snapshot sebelum import telah dipulihkan.')}}}>Pulihkan jadual sebelum import</button></div>}
  <div className="import-tabs">{([['file','Excel / CSV'],['google','Google Sheets'],['paste','Tampal data']] as const).map(([id,label])=><button key={id} type="button" disabled={busy} className={mode===id?'selected':'secondary'} onClick={()=>changeMode(id)}>{label}</button>)}</div>
  {mode==='file'&&<label className="field"><span>Fail jadual (.xlsx, .csv atau .tsv)</span><input disabled={busy} type="file" accept=".xlsx,.csv,.tsv,.txt" onChange={e=>{void loadFile(e.currentTarget.files?.[0]);e.currentTarget.value=''}}/></label>}
  {mode==='google'&&<><label className="field"><span>Pautan Google Sheets (tab jadual)</span><input type="url" placeholder="https://docs.google.com/spreadsheets/d/..." value={link} onChange={e=>setLink(e.target.value)}/></label><p className="muted">Import terus memerlukan pautan yang boleh dibaca tanpa log masuk serta sambungan internet. Untuk dokumen peribadi, gunakan Excel/CSV atau tampal data tanpa menukar akses perkongsian.</p><div className="button-row"><button disabled={busy||!link.trim()} onClick={loadGoogle}>Ambil jadual</button>{googleExport()&&<a className="export-link" href={googleExport()!} target="_blank" rel="noreferrer">Buka eksport CSV ↗</a>}</div></>}
  {mode==='paste'&&<><label className="field"><span>Salin sel jadual Google Sheets / Excel termasuk tajuk lajur</span><textarea value={pasted} onChange={e=>setPasted(e.target.value)} placeholder={'Bil. Ramadan\tImam\tBilal\n1\tNama Imam\tNama Bilal'}/></label><button disabled={busy||!pasted.trim()} onClick={()=>{try{useSheets([{name:'Data ditampal',rows:parseDelimited(pasted)}],'Data ditampal')}catch(e){setError(String(e))}}}>Semak data</button></>}
  <p className="muted">Disokong: Bil. Ramadan / Tarikh Hijrah / Tarikh Masihi, Imam, Bilal, Qiamullail, Kuliah Subuh, Tazkirah Terawih, Kuliah Lain dan Catatan. Asingkan beberapa nama dengan / atau baris baharu. Lajur “Program Tazkirah & Kuliah” disimpan sebagai catatan, bukan nama petugas.</p>
  {busy&&<p role="status">Membaca jadual…</p>}
  {error&&<p className="warning" role="alert">{error}</p>}
  {done&&<p className="import-success" role="status">{done}</p>}
  {!!sheets.length&&parsed&&<div className="import-result">
   <div className="heading"><div><h3>Pratonton import</h3><p className="muted">{source}</p></div></div>
   {sheets.length>1&&<label className="field"><span>Lembaran Excel</span><select value={active} onChange={e=>{setActive(Number(e.target.value));setApproved(false);setSheetChoice(true)}}>{sheets.map((s,i)=><option key={i} value={i}>{s.name}</option>)}</select></label>}
   {sheetChoice&&<p className="notice">Sahkan lembaran Excel yang dipilih.</p>}
   {plan?.blocked&&<p className="warning" role="alert">Import disekat: tiada tajuk / hari Ramadan sah. Betulkan fail; jadual tidak ditukar.</p>}
   {plan&&plan.issues.length>0&&<div className="notice"><strong>Semakan diperlukan sebelum perubahan</strong><ul className="import-issues">{plan.issues.map((s,i)=><li key={i}>{s}</li>)}</ul></div>}
   {plan&&<><div className="import-counts"><div><strong>{plan.data.assignments.length}</strong><small>Tugasan akhir</small></div><div><strong>{plan.newAssignments}</strong><small>Baharu</small></div><div><strong>{plan.retained}</strong><small>Dikekalkan</small></div><div><strong>{plan.removed}</strong><small>Dikeluarkan</small></div></div><p className="muted">{plan.newPeople} profil baharu · {plan.duplicate} pendua. Sel dan hari kosong akan mengosongkan jadual lama. Gambar dan kadar profil sedia ada dikekalkan; tugasan yang sama mengekalkan bayaran. Snapshot tersedia untuk pemulihan.</p></>}
   {parsed.rows.length>0&&<div className="preview-list">{parsed.rows.map((row,i)=><div className="preview-row" key={i}><strong>{hijri(row.day)} <small>{dateFor(data.start,row.day)}</small></strong><div>{roles.filter(role=>row.people[role]?.length).map(role=><p key={role}><b>{role}:</b> {row.people[role]!.join(' / ')}</p>)}{row.note&&<p><b>Catatan:</b> {row.note}</p>}{row.remark&&<p className="tazkirah-text"><b>Tazkirah:</b> {row.remark}</p>}</div></div>)}</div>}
   {plan&&!plan.blocked&&(plan.issues.length>0||sheetChoice)&&<label className="check-row"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> Saya telah semak dan luluskan perubahan, termasuk pengosongan jadual dan baris tidak sah yang dilangkau.</label>}
   <button disabled={!plan||plan.blocked||((plan.issues.length>0||sheetChoice)&&!approved)} onClick={confirmImport}>Lulus &amp; ganti jadual</button>
  </div>}
 </div>
}
