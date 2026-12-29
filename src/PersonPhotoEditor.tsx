import {useEffect,useRef,useState} from 'react';

export default function PersonPhotoEditor({photo,avatar,processed,onSave}:{photo:string;avatar?:string;processed?:boolean;onSave:(value:string,avatar:string)=>void}){
 const [message,setMessage]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[preview,setPreview]=useState<{original:string;photo:string;avatar:string}|null>(null);
 const [source,setSource]=useState<File|string|null>(null);const request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 const cancel=()=>{request.current++;setBusy(false);setError('');setMessage('');setPreview(null);setSource(null);};
 const process=async(input:File|string)=>{
  const id=++request.current;setSource(input);setPreview(null);setError('');setBusy(true);setMessage('Menyediakan gambar…');
  try{const {preparePersonPhoto}=await import('./personPhoto');const result=await preparePersonPhoto(input,s=>{if(id===request.current)setMessage(s)});if(id===request.current){setPreview(result);setMessage('');}}
  catch(e){if(id===request.current){setError(e instanceof Error?e.message:'Gagal membuang latar belakang. Cuba gambar lain.');setMessage('');}}
  finally{if(id===request.current)setBusy(false);}
 };
 return <div className="person-photo-editor">
  <label className="field"><span>Gambar petugas · Auto buang latar</span><input type="file" accept="image/jpeg,image/png,image/webp,image/*" disabled={busy} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void process(file);}}/></label>
  <p className="muted">Gambar berlatar putih untuk poster; ikon bulat dizum pada wajah untuk direktori dan jadual. Semak kedua-dua hasil sebelum menyimpan.</p>
  {avatar&&!preview&&<div className="profile-icon-preview"><img src={avatar} alt="Ikon profil petugas"/><span>Ikon profil tersimpan</span></div>}
  {photo&&!busy&&!preview&&!error&&<p className="muted">{processed?'✓ Latar putih telah disimpan.':'Gambar sedia ada akan dibuang latar secara automatik semasa menjana poster.'}</p>}
  {busy&&<p className="photo-progress" role="status"><span className="photo-spinner" aria-hidden="true"/>{message}</p>}
  {error&&<p className="warning photo-error" role="alert">{error} Gambar sedia ada tidak diubah.</p>}
  {preview&&<><div className="photo-comparison"><figure><img src={preview.original} alt="Gambar sebelum diproses"/><figcaption>Asal</figcaption></figure><figure><img src={preview.photo} alt="Gambar dengan latar putih"/><figcaption>Poster · latar putih</figcaption></figure></div><div className="profile-icon-preview"><img src={preview.avatar} alt="Pratonton ikon profil bulat"/><span>Ikon profil · fokus wajah</span></div></>}
  <div className="button-row photo-actions">
   {preview&&<button type="button" onClick={()=>{onSave(preview.photo,preview.avatar);cancel();}}>Simpan gambar</button>}
   {error&&source&&<button type="button" className="secondary" onClick={()=>void process(source)}>Cuba semula</button>}
   {(busy||preview||error)&&<button type="button" className="secondary" onClick={cancel}>Batal</button>}
   {!busy&&!preview&&!error&&photo&&<><button type="button" className="secondary" onClick={()=>void process(photo)}>Proses semula gambar / ikon profil</button><button type="button" className="secondary" onClick={()=>{if(confirm('Buang gambar petugas ini?'))onSave('','');}}>Buang gambar</button></>}
  </div>
 </div>;
}
