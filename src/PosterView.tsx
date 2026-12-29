import {useEffect,useState,useRef} from 'react';
import {jsPDF} from 'jspdf';
import {dateFor,days,hijri,nightLabel,displayDate,type RamadanData} from './ramadanModel';
import {availablePrograms,programOptions,drawPoster,POSTER_WIDTH,POSTER_HEIGHT,type PosterConfig,type ProgramId} from './posterModel';
import {loadPosterImages,POSTER_LOGO_KEY} from './posterPhotos';
type Props={data:RamadanData;logo:string;initialDay:number;initialMode:'daily'|'schedule';navigateBack:()=>void};
type Generated={url:string;overflow:boolean;missing:number;missingPhotos:number;filename:string;autoProcessed:number;photoFailures:{name:string;reason:string}[]};
function download(url:string,name:string){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
export default function PosterView({data,logo,initialDay,initialMode,navigateBack}:Props){
 const [mode,setMode]=useState<'daily'|'schedule'>(initialMode);
 const [day,setDay]=useState(Math.min(initialDay,data.length));
 const [programs,setPrograms]=useState<ProgramId[]>(()=>availablePrograms(data,Math.min(initialDay,data.length)));
 const [theme,setTheme]=useState<'blue'|'classic'>('blue');
 const [layout,setLayout]=useState<'month'|'week'>('month');
 const [week,setWeek]=useState(0),[result,setResult]=useState<Generated|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState('');
 const serial=useRef(0);
 const available=availablePrograms(data,day);
 const chunks=Array.from({length:Math.ceil((data.length+1)/7)},(_,i)=>days(data).slice(i*7,(i+1)*7));
 const config:PosterConfig=mode==='daily'?{mode:'daily',day,programs,theme}:{mode:'schedule',days:layout==='month'?days(data):chunks[Math.min(week,chunks.length-1)],detail:layout==='week'};
 const clear=()=>{serial.current++;setResult(null);setError('');setBusy(false);setProgress('')};
 useEffect(()=>{clear()},[data,logo]);
 useEffect(()=>()=>{serial.current++},[]);
 const chooseDay=(d:number)=>{clear();setDay(d);setPrograms(availablePrograms(data,d))};
 const generate=async()=>{
  if(mode==='daily'&&!programs.length){setError('Pilih sekurang-kurangnya satu program.');return}
  const request=++serial.current;setBusy(true);setError('');setResult(null);setProgress('Menyediakan gambar petugas…');
  try{
   const {images,failed,autoProcessed}=await loadPosterImages(data,config,logo,s=>{if(request===serial.current)setProgress(s)},()=>request===serial.current);
   if(request!==serial.current)return;
   setProgress('Menjana poster…');
   const canvas=document.createElement('canvas');canvas.width=POSTER_WIDTH*2;canvas.height=POSTER_HEIGHT*2;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas tidak tersedia.');
   ctx.scale(2,2);
   const status=drawPoster(ctx,data,config,images,POSTER_LOGO_KEY);
   const url=canvas.toDataURL('image/png');
   const filename='SFR-Ramadan-'+(config.mode==='daily'?'Hari-'+config.day:config.detail?'Jadual-'+config.days[0]+'-'+config.days[config.days.length-1]:'Jadual-Penuh');
   if(request===serial.current)setResult({url,overflow:status.overflow,missing:status.missing,missingPhotos:status.missingPhotos,filename,autoProcessed,photoFailures:failed});
  }catch(e){if(request===serial.current)setError(e instanceof Error?e.message:'Poster tidak dapat dijana.')}
  finally{if(request===serial.current){setBusy(false);setProgress('')}}
 };
 const savePdf=()=>{if(!result||result.overflow)return;try{const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});doc.addImage(result.url,'PNG',0,0,297,210);doc.save(result.filename+'.pdf')}catch{setError('PDF tidak dapat dibina. Cuba eksport PNG.')}};
 return <section className="poster-workspace"><div className="heading"><div><h2>Penjana poster</h2><p className="muted">Template gaya SFR · A4 landscape (297 × 210 mm)</p></div><button className="secondary" onClick={navigateBack}>Jadual</button></div>
 <div className="poster-tabs"><button className={mode==='daily'?'selected':'secondary'} onClick={()=>{clear();setMode('daily')}}>Poster harian</button><button className={mode==='schedule'?'selected':'secondary'} onClick={()=>{clear();setMode('schedule')}}>Poster jadual</button></div>
 {mode==='daily'?<><label className="field"><span>Template poster</span><select value={theme} onChange={e=>{clear();setTheme(e.target.value as typeof theme)}}><option value="blue">Ihya Ramadan — Biru malam &amp; emas</option><option value="classic">Hijau zamrud — Klasik</option></select></label><p className="muted">Latar gambar petugas (termasuk gambar lama) dibuang secara automatik ketika poster dijana. Untuk lebih daripada enam petugas, layout klasik digunakan supaya nama lebih mudah dibaca.</p><label className="field"><span>Pilih hari Ramadan</span><select value={day} onChange={e=>chooseDay(Number(e.target.value))}>{days(data).map(d=><option key={d} value={d}>{hijri(d)} · {nightLabel(d,data.length)} · {displayDate(dateFor(data.start,d))}</option>)}</select></label><h3>Program dipilih</h3><div className="program-grid">{programOptions.map(p=><label key={p.id} className={'program-choice '+(programs.includes(p.id)?'chosen':'')}><input type="checkbox" checked={programs.includes(p.id)} onChange={e=>{clear();setPrograms(old=>e.target.checked?[...old,p.id]:old.filter(id=>id!==p.id))}}/><div><strong>{p.label}</strong><small>{available.includes(p.id)?'Dalam pilihan hari ini':'Belum dijadualkan / pilihan manual'}</small></div></label>)}</div>{data.notes[day]&&<p className="notice">Program khas: {data.notes[day]}</p>}</>:<><label className="field"><span>Paparan poster</span><select value={layout} onChange={e=>{clear();setLayout(e.target.value as typeof layout)}}><option value="month">Seluruh Ramadan (1 poster)</option><option value="week">Jadual 7 hari (lebih besar)</option></select></label>{layout==='week'&&<label className="field"><span>Julat hari</span><select value={week} onChange={e=>{clear();setWeek(Number(e.target.value))}}>{chunks.map((c,i)=><option key={i} value={i}>{c[0]===0?'30 Syaaban':c[0]+' Ramadan'} – {c[c.length-1]} Ramadan</option>)}</select></label>}<p className="muted">Template kalendar putih, hijau zamrud dan emas dengan tajuk hari, tarikh Masihi/Hijrah, gambar bulat, nama petugas dan catatan. Jika kandungan terlalu padat, pilih julat 7 hari.</p></>}
 <div className="button-row"><button disabled={busy||mode==='daily'&&!programs.length} onClick={generate}>{busy?'Menjana poster…':'Jana pratonton poster'}</button></div>
 {busy&&<p className="photo-progress" role="status"><span className="photo-spinner" aria-hidden="true"/>{progress}</p>}
 {error&&<p className="warning" role="alert">{error}</p>}
 {result&&<div className="poster-result"><img className="poster-image" src={result.url} alt={mode==='daily'?'Pratonton poster program harian':'Pratonton poster jadual Ramadan'}/>
 {result.autoProcessed>0&&<p className="notice poster-photo-success">{result.autoProcessed} gambar sedia ada diproses secara automatik dengan latar putih untuk poster ini. Gambar asal dalam profil kekal.</p>}
 {result.photoFailures.length>0&&<div className="warning photo-error" role="alert"><strong>Gambar berikut gagal diproses; inisial digunakan, bukan gambar asal:</strong><ul>{result.photoFailures.map((f,i)=><li key={i}>{f.name}: {f.reason}</li>)}</ul><p>Cuba jana semula atau muat naik gambar lain di Direktori Petugas.</p></div>}
 {result.overflow&&<p className="warning" role="alert">Kandungan terlalu padat untuk A4. Eksport disekat bagi mengelakkan nama / catatan terpotong. {mode==='schedule'?'Pilih jadual 7 hari atau poster program harian.':'Pilih lebih sedikit program atau ringkaskan catatan.'}</p>}
 {mode==='daily'&&result.missing>0&&<p className="notice">{result.missing} peranan belum ditugaskan (dipaparkan sebagai belum ditetapkan). Semak sebelum edaran.</p>}{result.missingPhotos>0&&<p className="notice">{result.missingPhotos} tugasan tiada gambar yang boleh dibaca; inisial dipaparkan. Semak sebelum edaran.</p>}
 <div className="button-row"><button disabled={result.overflow} onClick={()=>download(result.url,result.filename+'.png')}>Muat turun PNG</button><button className="secondary" disabled={result.overflow} onClick={savePdf}>Muat turun PDF A4</button></div></div>}
 </section>
}
