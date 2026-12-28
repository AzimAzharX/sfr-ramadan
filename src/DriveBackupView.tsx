import {useEffect,useState,useRef} from 'react';
import {loadIdentity,requestSession,uploadBackup,listBackups,downloadBackup,validClientId,DriveError,type DriveSession,type DriveFile} from './driveBackup';
const KEY='sfr-drive-config-v1';
const SURAU_EMAIL='surauflorarosa@gmail.com';
type Config={clientId:string;email:string};
function getConfig():Config{
 try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return {clientId:typeof x.clientId==='string'?x.clientId:'',email:typeof x.email==='string'&&x.email.trim()?x.email:SURAU_EMAIL}}catch{return {clientId:'',email:SURAU_EMAIL}}
}
export default function DriveBackup({snapshot,restore}:{snapshot:()=>string;restore:(raw:string)=>boolean}){
 const [saved,setSaved]=useState<Config>(getConfig),[draft,setDraft]=useState<Config>(saved);
 const [google,setGoogle]=useState<Awaited<ReturnType<typeof loadIdentity>>|null>(null);
 const [session,setSession]=useState<DriveSession|null>(null),[files,setFiles]=useState<DriveFile[]>([]);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false}},[]);
 useEffect(()=>{setGoogle(null);if(!validClientId(saved.clientId))return;let cancelled=false;
  loadIdentity().then(g=>{if(!cancelled)setGoogle(g)}).catch(e=>{if(!cancelled)setError(e.message)});
  return()=>{cancelled=true};
 },[saved.clientId]);
 useEffect(()=>{if(!session)return;const id=setTimeout(()=>{setSession(null);setFiles([]);setMessage('Sesi Google tamat. Sambungkan semula untuk akses backup.')},Math.max(0,session.expiresAt-Date.now()));return()=>clearTimeout(id)},[session]);
 const fail=(e:unknown)=>{if(!active.current)return;if(e instanceof DriveError&&e.status===401){setSession(null);setFiles([])}setError(e instanceof Error?e.message:'Operasi Google Drive gagal.')};
 const task=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');setMessage('');try{await fn()}catch(e){fail(e)}finally{if(active.current)setBusy(false)}};
 const connected=()=>{if(!session||Date.now()>=session.expiresAt)throw new DriveError('Sesi tamat, sambungkan semula.',401);return session};
 const save=()=>{
  const v={clientId:draft.clientId.trim(),email:draft.email.trim().toLowerCase()};
  if(!validClientId(v.clientId)){setError('Masukkan OAuth Web Client ID yang sah (.apps.googleusercontent.com).');return}
  if(!v.email||!/^\S+@\S+\.\S+$/.test(v.email)){setError('Masukkan e-mel rasmi surau.');return}
  try{localStorage.setItem(KEY,JSON.stringify(v));setSaved(v);setDraft(v);setSession(null);setFiles([]);setMessage('Konfigurasi disimpan. Seterusnya hubungkan Gmail surau.');setError('')}catch{setError('Konfigurasi tidak dapat disimpan dalam browser.')}
 };
 const connect=()=>{if(!google){void task(async()=>{setGoogle(await loadIdentity());setMessage('Google Sign-In tersedia. Tekan Hubungkan Gmail surau sekali lagi.')});return}
  // requestSession calls the GIS popup synchronously with the direct click.
  void task(async()=>{const s=await requestSession(google,saved.clientId,saved.email);if(!active.current)return;setSession(s);setFiles(await listBackups(s.token));setMessage('Akaun disahkan. Pilih Simpan backup untuk membuat salinan.')});
 };
 const refresh=()=>void task(async()=>{setFiles(await listBackups(connected().token));setMessage('Senarai backup dikemas kini.')});
 const upload=()=>{if(!session||!confirm('Simpan salinan lengkap data termasuk gambar petugas dan saguhati ke Google Drive '+session.email+'?'))return;
  void task(async()=>{const s=connected();const file=await uploadBackup(s.token,snapshot());if(!active.current)return;setFiles(old=>[file,...old]);setMessage('Backup berjaya disimpan: '+file.name);
   try{setFiles(await listBackups(s.token))}catch{/* Upload confirmed; refresh manually if needed. */}
  });
 };
 const restoreFile=(file:DriveFile)=>void task(async()=>{const raw=await downloadBackup(connected().token,file.id);if(!active.current)return;if(restore(raw))setMessage('Backup dipulihkan.')});
 const disconnect=()=>{setSession(null);setFiles([]);setMessage('Sesi Google Drive diputuskan. Fail backup masih disimpan dalam Drive.');setError('')};
 return <div className="drive-panel">
  <div className="heading"><div><h3>Backup Google Drive</h3><p className="muted">Simpan salinan data ke akaun Gmail rasmi Surau Flora Rosa. Akses terhad kepada fail yang dibina oleh aplikasi ini.</p></div><span className={'drive-badge '+(session?'linked':'')}>{session?'Disambungkan':'Belum disambung'}</span></div>
  <details open={!saved.clientId}><summary>Konfigurasi Google OAuth (sekali sahaja)</summary><p className="muted">Gunakan OAuth Client ID jenis Web application daripada Google Cloud. Jangan masukkan client secret atau kata laluan. Ikut panduan README.</p>
   <label className="field"><span>E-mel rasmi surau</span><input type="email" value={draft.email} disabled={busy} placeholder={SURAU_EMAIL} onChange={e=>setDraft({...draft,email:e.target.value})}/></label>
   <label className="field"><span>OAuth Web Client ID</span><input value={draft.clientId} disabled={busy} placeholder="…apps.googleusercontent.com" onChange={e=>setDraft({...draft,clientId:e.target.value})}/></label>
   <button className="secondary" disabled={busy} onClick={save}>Simpan konfigurasi</button>
  </details>
  {saved.clientId&&<p className="muted">Akaun ditetapkan: <strong>{saved.email}</strong></p>}
  {session?<><p className="notice">Akaun aktif: {session.email}</p><div className="button-row"><button disabled={busy} onClick={upload}>Simpan backup ke Drive</button><button className="secondary" disabled={busy} onClick={refresh}>Muat semula senarai</button><button className="secondary" disabled={busy} onClick={disconnect}>Putuskan sesi</button></div>
   <h3>Backup tersedia</h3>{!files.length?<p className="muted">Tiada backup ditemui.</p>:<div className="drive-list">{files.map(f=><div className="drive-file" key={f.id}><div><strong>{f.name}</strong><small>{f.createdTime?new Date(f.createdTime).toLocaleString('ms-MY'):''}{f.size?' • '+(Number(f.size)/1024).toFixed(0)+' KB':''}</small></div><button className="secondary" disabled={busy} onClick={()=>restoreFile(f)}>Pulihkan</button></div>)}</div>}
   </>:<button disabled={busy||!validClientId(saved.clientId)||!saved.email} onClick={connect}>Hubungkan Gmail surau</button>}
  {busy&&<p role="status" className="muted">Sedang berhubung dengan Google Drive…</p>}{message&&<p role="status" className="notice">{message}</p>}{error&&<p role="alert" className="warning">{error}</p>}
  <p className="muted">Memerlukan Internet. Backup adalah manual dan berasingan daripada penyelarasan langsung; data lokal hanya berubah apabila anda meluluskan pemulihan.</p>
 </div>
}
