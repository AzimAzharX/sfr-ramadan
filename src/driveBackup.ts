export const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';
export const AUTH_SCOPE='openid email '+DRIVE_SCOPE;
const FILES='https://www.googleapis.com/drive/v3/files';
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
export const backupName=(now=new Date())=>'SFR-Ramadan-Backup-'+now.toISOString().replace(/[:.]/g,'-')+'.json';
export const validClientId=(v:string)=>/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(v);
export type DriveFile={id:string;name:string;createdTime?:string;size?:string;webViewLink?:string};
export type DriveSession={token:string;email:string;expiresAt:number};
export class DriveError extends Error {
 status:number;
 constructor(message:string,status:number){super(message);this.status=status}
}
async function checked(url:string,token:string,options:RequestInit={}){
 const headers=new Headers(options.headers);headers.set('Authorization','Bearer '+token);
 const res=await fetch(url,{...options,headers});
 if(!res.ok)throw new DriveError(res.status===401?'Sesi Google tamat. Sambungkan semula akaun.':res.status===403?'Akses Google Drive ditolak. Semak API, akses dan kebenaran akaun.':'Google Drive tidak dapat diakses (HTTP '+res.status+').',res.status);
 return res;
}
export async function verifyAccount(token:string,expected:string):Promise<string>{
 const data=await (await checked('https://openidconnect.googleapis.com/v1/userinfo',token)).json();
 if(typeof data.email!=='string'||data.email_verified!==true)throw Error('Alamat e-mel akaun Google tidak dapat disahkan.');
 if(expected&&data.email.toLowerCase()!==expected.toLowerCase())throw Error('Akaun yang dipilih bukan Gmail surau yang ditetapkan. Pilih akaun yang betul.');
 return data.email;
}
export async function listBackups(token:string):Promise<DriveFile[]>{
 const all:DriveFile[]=[];let next:string|undefined;
 do{
  const q=new URLSearchParams({q:"trashed = false and appProperties has { key='sfrBackup' and value='v1' }",fields:'nextPageToken,files(id,name,createdTime,size,webViewLink)',orderBy:'createdTime desc',pageSize:'100',spaces:'drive'});
  if(next)q.set('pageToken',next);
  const data=await (await checked(FILES+'?'+q,token)).json();
  if(!Array.isArray(data.files))throw Error('Respons senarai backup tidak sah.');
  all.push(...data.files.filter((f:DriveFile)=>typeof f.id==='string'&&typeof f.name==='string'));
  next=data.nextPageToken;
 }while(next);
 return all;
}
export async function uploadBackup(token:string,raw:string,now=new Date()):Promise<DriveFile>{
 const meta={name:backupName(now),mimeType:'application/json',appProperties:{sfrBackup:'v1'}};
 const payload=new Blob([raw],{type:'application/json'});
 // HTTPS Drive API; multipart for <=5MB, resumable for larger complete snapshots.
 const fields='fields=id,name,createdTime,size,webViewLink';
 let res:Response;
 if(payload.size<=5*1024*1024){
  const boundary='sfr_'+crypto.randomUUID().replace(/-/g,'');
  const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(meta),'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',payload,'\r\n--'+boundary+'--\r\n']);
  res=await checked(UPLOAD+'?uploadType=multipart&'+fields,token,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
 }else{
  const start=await checked(UPLOAD+'?uploadType=resumable&'+fields,token,{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/json','X-Upload-Content-Length':String(payload.size)},body:JSON.stringify(meta)});
  const location=start.headers.get('Location');
  if(!location||new URL(location).origin!=='https://www.googleapis.com')throw Error('URL sambungan upload tidak sah. Gunakan eksport JSON lokal.');
  res=await checked(location,token,{method:'PUT',headers:{'Content-Type':'application/json'},body:payload});
 }
 const file=await res.json();if(typeof file.id!=='string'||typeof file.name!=='string')throw Error('Upload belum dapat disahkan. Semak senarai backup sebelum mencuba semula.');
 return file;
}
export async function downloadBackup(token:string,id:string):Promise<string>{
 return (await checked(FILES+'/'+encodeURIComponent(id)+'?alt=media',token)).text();
}
type TokenResponse={access_token?:string;expires_in?:string|number;scope?:string;error?:string};
type TokenClient={requestAccessToken:(config:{prompt:string;login_hint?:string})=>void};
type Identity={accounts:{oauth2:{initTokenClient:(config:{client_id:string;scope:string;callback:(response:TokenResponse)=>void;error_callback:()=>void})=>TokenClient;hasGrantedAllScopes:(token:TokenResponse,...scopes:string[])=>boolean}}};
const identity=()=> (window as Window&{google?:Identity}).google;
let scriptPromise:Promise<Identity>|undefined;
export function loadIdentity():Promise<Identity>{
 const existing=identity();if(existing)return Promise.resolve(existing);
 if(scriptPromise)return scriptPromise;
 scriptPromise=new Promise<Identity>((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
  const failed=()=>{clearTimeout(timer);script.remove();scriptPromise=undefined;reject(Error('Tidak dapat memuatkan Google Sign-In. Pastikan Internet tersedia.'))};
  const timer=setTimeout(failed,16000);
  script.onload=()=>{clearTimeout(timer);const google=identity();if(google)resolve(google);else failed()};
  script.onerror=failed;document.head.appendChild(script);
 });
 return scriptPromise;
}
export function requestSession(google:Identity,clientId:string,expected:string):Promise<DriveSession>{
 return new Promise((resolve,reject)=>{
  const client=google.accounts.oauth2.initTokenClient({client_id:clientId,scope:AUTH_SCOPE,error_callback:()=>reject(Error('Tetingkap log masuk ditutup atau disekat. Cuba di browser biasa.')),callback:async response=>{
   try{
    if(response.error||!response.access_token||!google.accounts.oauth2.hasGrantedAllScopes(response,DRIVE_SCOPE))throw Error('Kebenaran Google Drive belum diberikan.');
    const email=await verifyAccount(response.access_token,expected);
    const expires=Number(response.expires_in);if(!Number.isFinite(expires)||expires<=0)throw Error('Tempoh sesi Google tidak sah.');
    resolve({token:response.access_token,email,expiresAt:Date.now()+expires*1000-15000});
   }catch(e){reject(e)}
  }});
  client.requestAccessToken({prompt:'select_account',...(expected?{login_hint:expected}:{})});
 });
}
