import type {Person} from './ramadanModel';
type Portrait={photo:string;avatar:string};
const cache=new Map<string,Portrait>(),pending=new Map<string,Promise<Portrait>>();
let chain:Promise<unknown>=Promise.resolve();
// Sequential inference and a shared cache prevent a directory/full poster from loading dozens of models at once.
export function getPortrait(p:Person,progress:(s:string)=>void=()=>{}):Promise<Portrait>{
 if(!p.photo.startsWith('data:image/'))return Promise.reject(Error('Gambar tidak sah.'));
 if(p.photoProcessed&&p.avatarPhoto?.startsWith('data:image/'))return Promise.resolve({photo:p.photo,avatar:p.avatarPhoto});
 const key=(p.photoProcessed?'clean:':'raw:')+p.photo;const value=cache.get(key);if(value)return Promise.resolve(value);const queued=pending.get(key);if(queued)return queued;
 const job=chain.catch(()=>{}).then(async()=>{const {preparePersonPhoto,avatarFromPhoto}=await import('./personPhoto');const result=p.photoProcessed?{photo:p.photo,avatar:await avatarFromPhoto(p.photo)}:await preparePersonPhoto(p.photo,progress);const portrait={photo:result.photo,avatar:result.avatar};cache.set(key,portrait);if(cache.size>48)cache.delete(cache.keys().next().value!);return portrait;});
 pending.set(key,job);chain=job;void job.finally(()=>pending.delete(key)).catch(()=>{});return job;
}
