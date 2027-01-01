import {useEffect,useState} from 'react';
import {supabase,SFR_WORKSPACE} from './supabaseClient';
import {unpack} from './storage';

type Meta={revision:number;updated_at:string};
type Props={snapshot:()=>string;restore:(raw:string)=>boolean;canUpload:boolean};
export default function CloudBackup({snapshot,restore,canUpload}:Props){
 const [email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [user,setUser]=useState<string|null>(null),[remote,setRemote]=useState<Meta|null>(null);
 const [base,setBase]=useState<number|null>(null),[busy,setBusy]=useState(false);
 const [message,setMessage]=useState(''),[error,setError]=useState('');
 const [pushedSnapshot,setPushedSnapshot]=useState<string|null>(null);
 // Keep the session in memory only. A reload or closing the app requires sign-in again.
 useEffect(()=>{
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   setUser(session?.user.email??null);
   if(event==='SIGNED_OUT'||!session){setRemote(null);setBase(null);setPushedSnapshot(null)}
  });
  return()=>subscription.unsubscribe();
 },[]);
 const task=async(fn:()=>Promise<void>)=>{
  if(busy)return;setBusy(true);setMessage('');setError('');
  try{await fn()}catch(e){setError(e instanceof Error?e.message:'Sambungan Supabase gagal. Cuba lagi.')}
  finally{setBusy(false)}
 };
 async function readMeta(){
  const {data,error}=await supabase.from('sfr_workspace_state').select('revision,updated_at').eq('workspace_id',SFR_WORKSPACE).maybeSingle();
  if(error)throw Error(error.message);
  if(!data)throw Error('Akaun ini tiada akses kepada database SFR. Pastikan e-mel rasmi surau telah disahkan di Supabase.');
  const m=data as Meta;setRemote(m);return m;
 }
 const signIn=()=>void task(async()=>{
  const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
  setPassword('');
  if(error)throw Error('Log masuk gagal. Semak akaun Supabase Auth dan kata laluan.');
  setBase(null);setPushedSnapshot(null);await readMeta();setMessage('Log masuk berjaya. Semak status cloud sebelum memindahkan data.');
 });
 const signOut=()=>void task(async()=>{
  const {error}=await supabase.auth.signOut({scope:'local'});if(error)throw Error(error.message);
  setRemote(null);setBase(null);setPushedSnapshot(null);setPassword('');setMessage('Sesi cloud ditamatkan. Data lokal kekal pada peranti ini.');
 });
 const pull=()=>void task(async()=>{
  const {data,error}=await supabase.from('sfr_workspace_state').select('revision,updated_at,snapshot').eq('workspace_id',SFR_WORKSPACE).maybeSingle();
  if(error)throw Error(error.message);
  if(!data||data.snapshot==null||data.revision===0)throw Error('Cloud belum mempunyai data. Muat naik dahulu daripada peranti yang mempunyai jadual asal.');
  const m={revision:Number(data.revision),updated_at:data.updated_at};setRemote(m);
  const raw=JSON.stringify(data.snapshot);
  // Validate the packed envelope and image references before the App's full restore validation.
  unpack(raw);
  if(!restore(raw)){setMessage('Pemulihan dibatalkan. Data lokal tidak ditukar.');return;}
  setBase(m.revision);setPushedSnapshot(null);setMessage('Data cloud berjaya dimuat turun. Anda boleh menyunting jadual dan menyimpan semula ke cloud.');
 });
 const upload=()=>{
  if(!remote||!canUpload)return;
  if(remote.revision!==0&&base!==remote.revision){setError('Muat turun versi cloud terkini dahulu untuk mengelakkan data peranti lain ditindih.');return;}
  const expected=remote.revision;
  const raw=snapshot();
  const local=unpack(raw) as {ramadan?:{people?:unknown[];assignments?:unknown[]}};
  const count=local.ramadan?.people?.length??0,assignments=local.ramadan?.assignments?.length??0;
  if(expected===0&&count===0&&assignments===0){setError('Data peranti ini kosong. Gunakan Mac yang menyimpan petugas dan jadual asal untuk inisialisasi cloud.');return;}
  if(!confirm((expected===0?'Jadikan data peranti ini sebagai data asal cloud?':'Simpan perubahan peranti ini ke cloud?')+'\nPetugas: '+count+' · Tugasan: '+assignments+'\nData lengkap termasuk gambar dan saguhati akan dimuat naik.'))return;
  void task(async()=>{
   const {data,error}=await supabase.from('sfr_workspace_state').update({snapshot:JSON.parse(raw)})
    .eq('workspace_id',SFR_WORKSPACE).eq('revision',expected).select('revision,updated_at').maybeSingle();
   if(error)throw Error(error.message);
   if(!data){
    setBase(null);await readMeta();throw Error('Versi cloud berubah pada peranti lain. Eksport JSON perubahan lokal dahulu, kemudian muat turun versi terkini. Tiada data cloud ditindih.');
   }
   const m=data as Meta;setRemote(m);setBase(m.revision);setPushedSnapshot(raw);
   setMessage('Data berjaya disimpan ke Supabase (versi '+m.revision+'). Pada peranti lain, log masuk dan pilih Muat turun cloud.');
  });
 };
 const blocked=!!remote&&remote.revision>0&&base!==remote.revision;
 // A changed local snapshot after upload still needs the user's deliberate save.
 const changed=pushedSnapshot!==null&&snapshot()!==pushedSnapshot;
 return <section className="drive-panel" aria-label="Database Supabase">
  <div className="heading"><div><h3>Database Supabase</h3><p className="muted">Kongsi data petugas, jadual Ramadan, gambar dan saguhati antara Mac dan telefon. Akses admin sahaja.</p></div><span className={'drive-badge '+(user?'linked':'')}>{user?'Log masuk':'Belum log masuk'}</span></div>
  {!user?<form onSubmit={e=>{e.preventDefault();signIn()}}>
   <label className="field"><span>E-mel admin</span><input type="email" autoComplete="username" value={email} required disabled={busy} onChange={e=>setEmail(e.target.value)}/></label>
   <label className="field"><span>Kata laluan Supabase</span><input type="password" autoComplete="current-password" value={password} required disabled={busy} onChange={e=>setPassword(e.target.value)}/></label>
   <button type="submit" disabled={busy}>Log masuk Supabase</button>
   <p className="muted">Akaun perlu dicipta dan disahkan di Supabase Auth dahulu. Gunakan kata laluan khusus aplikasi, bukan kata laluan Gmail.</p>
  </form>:<>
   <p className="notice">Admin: {user}{remote&&<><br/>Cloud: {remote.revision===0?'Belum ada data':('Versi '+remote.revision+' · '+new Date(remote.updated_at).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'}))}</>}</p>
   {blocked&&<p className="warning">Peranti ini belum mempunyai versi cloud terkini. Eksport JSON dahulu jika ada perubahan lokal, kemudian pilih Muat turun cloud.</p>}
   {changed&&<p className="notice">Ada perubahan selepas simpanan terakhir. Simpan ke cloud untuk berkongsi perubahan ini.</p>}
   {!canUpload&&<p className="warning">Data lokal asal gagal dimuat. Pemindahan ke cloud disekat untuk mengelakkan data hilang.</p>}
   <div className="button-row">
    <button disabled={busy||!remote||blocked||!canUpload} onClick={upload}>{remote?.revision===0?'Muat naik data asal':'Simpan perubahan ke cloud'}</button>
    <button className="secondary" disabled={busy||!remote||remote.revision===0} onClick={pull}>Muat turun cloud</button>
    <button className="secondary" disabled={busy} onClick={()=>void task(async()=>{await readMeta();setMessage('Status cloud dikemas kini.')})}>Semak status cloud</button>
    <button className="secondary" disabled={busy} onClick={signOut}>Log keluar</button>
   </div>
  </>}
  {busy&&<p role="status" className="muted">Sedang berhubung dengan Supabase…</p>}
  {message&&<p role="status" className="notice">{message}</p>}
  {error&&<p role="alert" className="warning">{error}</p>}
  <p className="muted">Penyelarasan ini manual: simpan selepas membuat perubahan, dan muat turun pada peranti lain. Backup Google Drive dan JSON kekal tersedia. Log keluar tidak memadam data lokal; jangan gunakan peranti awam.</p>
 </section>
}
