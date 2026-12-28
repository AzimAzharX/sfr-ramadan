import test from 'node:test';
import assert from 'node:assert/strict';
import {backupName,validClientId,verifyAccount,listBackups,uploadBackup,downloadBackup,DriveError} from '../src/driveBackup.ts';
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
test('backup name unique by timestamp and public OAuth Client ID validation',()=>{
 assert.equal(backupName(new Date('2026-12-28T08:00:00.100Z')),'SFR-Ramadan-Backup-2026-12-28T08-00-00-100Z.json');
 assert.ok(validClientId('123-abc.apps.googleusercontent.com'));
 assert.ok(!validClientId('secret'));
});
test('checks verified account, rejects wrong email and auth failure',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(url,opts)=>{assert.equal(new Headers(opts.headers).get('Authorization'),'Bearer test-token');return json({email:'surau@example.com',email_verified:true})};
  assert.equal(await verifyAccount('test-token','surau@example.com'),'surau@example.com');
  await assert.rejects(verifyAccount('test-token','other@example.com'),/bukan Gmail/);
  globalThis.fetch=async()=>json({email:'surau@example.com',email_verified:false});await assert.rejects(verifyAccount('test-token','surau@example.com'),/tidak dapat disahkan/);
  globalThis.fetch=async()=>json({},401);await assert.rejects(verifyAccount('test-token','surau@example.com'),e=>e instanceof DriveError&&e.status===401);
 }finally{globalThis.fetch=original}
});
test('lists only app-tagged backups, supports pagination and retrieves selected backup',async()=>{
 const old=globalThis.fetch;let calls=0;
 try{
  globalThis.fetch=async(url)=>{const u=new URL(url);calls++;assert.match(u.searchParams.get('q'),/appProperties.*sfrBackup/);return calls===1?json({files:[{id:'1',name:'A'}],nextPageToken:'next'}):(assert.equal(u.searchParams.get('pageToken'),'next'),json({files:[{id:'2',name:'B'}]}))};
  assert.equal((await listBackups('token')).length,2);
  globalThis.fetch=async(url)=>{assert.equal(url,'https://www.googleapis.com/drive/v3/files/abc%2Fxyz?alt=media');return new Response('{"test":1}')};
  assert.deepEqual(JSON.parse(await downloadBackup('token','abc/xyz')),{test:1});
 }finally{globalThis.fetch=old}
});
test('uploads new tagged JSON using multipart; verifies created file response',async()=>{
 const old=globalThis.fetch;
 try{
  globalThis.fetch=async(url,opts)=>{
   assert.match(url,/uploadType=multipart/);assert.equal(opts.method,'POST');
   assert.match(new Headers(opts.headers).get('content-type'),/multipart\/related/);
   const body=await opts.body.text();assert.match(body,/"sfrBackup":"v1"/);assert.match(body,/"test":true/);
   return json({id:'new',name:'backup.json'});
  };
  assert.equal((await uploadBackup('token','{"test":true}')).id,'new');
 }finally{globalThis.fetch=old}
});
test('resumable upload larger than 5MB sends data only to Google API',async()=>{
 const old=globalThis.fetch;let called=0;
 try{
  globalThis.fetch=async(url,opts)=>{called++;if(called===1){assert.match(url,/uploadType=resumable/);return new Response(null,{headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?upload_id=test'}})}
   assert.equal(opts.method,'PUT');assert.ok(opts.body.size>5*1024*1024);return json({id:'large',name:'big.json'});
  };
  assert.equal((await uploadBackup('token','x'.repeat(5*1024*1024+1))).id,'large');
  globalThis.fetch=async()=>new Response(null,{headers:{Location:'https://example.com/unsafe'}});
  await assert.rejects(uploadBackup('token','x'.repeat(5*1024*1024+1)),/tidak sah/);
 }finally{globalThis.fetch=old}
});
