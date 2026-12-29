import {posterPhotoTargets,type PosterConfig} from './posterModel';
import type {RamadanData,Person} from './ramadanModel';

export const POSTER_LOGO_KEY='sfr:poster-logo';
type Result={images:Map<string,CanvasImageSource>;failed:{name:string;reason:string}[];autoProcessed:number};
// Cache only successful results for this browser session. Existing profiles/backup are never overwritten.
const cache=new Map<string,string>();
const pending=new Map<string,Promise<string>>();
async function cleanPhoto(photo:string,progress:(message:string)=>void):Promise<string>{
 const found=cache.get(photo);if(found){cache.delete(photo);cache.set(photo,found);return found;}
 const queued=pending.get(photo);if(queued)return queued;
 const promise=(async()=>{const {preparePersonPhoto}=await import('./personPhoto');const result=await preparePersonPhoto(photo,progress);cache.set(photo,result.photo);if(cache.size>48)cache.delete(cache.keys().next().value!);return result.photo;})();
 pending.set(photo,promise);try{return await promise;}finally{pending.delete(photo);}
}
async function decode(src:string):Promise<HTMLImageElement>{
 if(!src.startsWith('data:image/'))throw Error('Gambar bukan fail tempatan yang sah.');
 const image=new Image();image.src=src;await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw Error('Gambar tidak dapat dibaca.');return image;
}
export async function loadPosterImages(data:RamadanData,config:PosterConfig,logo:string,progress:(s:string)=>void,active:()=>boolean=()=>true):Promise<Result>{
 const result:Result={images:new Map(),failed:[],autoProcessed:0};
 const people=posterPhotoTargets(data,config),groups=new Map<string,Person[]>();
 for(const p of people)groups.set(p.photo,[...(groups.get(p.photo)??[]),p]);
 let i=0;
 for(const [source,group] of groups){
  if(!active())return result;i++;
  const name=group.map(p=>p.name.trim()||'Petugas').join(', '),prefix=`Gambar ${i}/${groups.size} · ${name}: `;
  progress(prefix+'menyediakan potret…');
  try{
   // The metadata is set only when the person editor saves a confirmed white-background image.
   // Untagged older pictures (even restored backups) never go straight into the poster.
   if(!source.startsWith('data:image/'))throw Error('Gambar tidak dapat dibaca.');
   const confirmed=group.some(p=>p.photoProcessed===true);
   const clean=confirmed?source:await cleanPhoto(source,s=>progress(prefix+s));
   if(!active())return result;
   result.images.set(source,await decode(clean));if(!confirmed)result.autoProcessed+=group.length;
  }catch(e){
   // No fallback to the unprocessed picture: show initials and an explicit warning instead.
   const reason=e instanceof Error?e.message:'Gagal membuang latar belakang.';
   for(const p of group)result.failed.push({name:p.name||'Petugas',reason});
  }
 }
 if(logo&&active()){try{result.images.set(POSTER_LOGO_KEY,await decode(logo));}catch{/* Optional logo must not block portraits. */}}
 return result;
}
