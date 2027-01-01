const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const assert=require('node:assert/strict');
// Browser smoke test with mocked Supabase responses only; no real cloud data or credentials.
const origin=process.env.SFR_TEST_ORIGIN||'http://127.0.0.1:4218/';
const person={id:'qa-test',name:'Petugas Ujian',photo:'',roles:['Imam Terawih']};
const local={speakers:[],months:{},logo:'',qr:'',account:'',ramadan:{start:'2027-02-08',length:30,people:[person],assignments:[{id:'qa-a',day:0,role:'Imam Terawih',personId:person.id,rate:15000,paid:0,paidDate:'',reference:''}],rates:{},notes:{}}};
let row={revision:0,updated_at:new Date().toISOString(),snapshot:null};
const payload={sub:'11111111-1111-4111-8111-111111111111',email:'admin@example.test',role:'authenticated',exp:Math.floor(Date.now()/1000)+3600};
const token=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify(payload)).toString('base64url'),'mock'].join('.');
const user={id:payload.sub,aud:'authenticated',role:'authenticated',email:payload.email,app_metadata:{provider:'email'},user_metadata:{},created_at:new Date().toISOString(),email_confirmed_at:new Date().toISOString()};
async function mock(ctx){
 await ctx.route('https://yxdwqktvortwxpjprhjo.supabase.co/**',async route=>{
 const req=route.request(),url=new URL(req.url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'};
 const respond=(json,status=200)=>route.fulfill({status,headers,body:JSON.stringify(json)});
 if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
 if(url.pathname==='/auth/v1/token')return respond({access_token:token,refresh_token:'mock-refresh',expires_in:3600,token_type:'bearer',user});
 if(url.pathname==='/auth/v1/logout')return route.fulfill({status:204,headers});
 if(url.pathname==='/rest/v1/sfr_workspace_state'){
  if(req.method()==='PATCH'){
   if(url.searchParams.get('revision')!=='eq.'+row.revision)return respond([]);
   row={revision:row.revision+1,updated_at:new Date().toISOString(),snapshot:req.postDataJSON().snapshot};
   return respond([{revision:row.revision,updated_at:row.updated_at}]);
  }
  const value=url.searchParams.get('select').includes('snapshot')?row:{revision:row.revision,updated_at:row.updated_at};
  return respond([value]);
 }
 return respond({},404);
 });
}
async function login(page){
 await page.getByRole('button',{name:'Backup',exact:true}).click();
 await page.getByLabel('E-mel admin').fill('admin@example.test');
 await page.getByLabel('Kata laluan Supabase').fill('fake-mock-password');
 await page.getByRole('button',{name:'Log masuk Supabase'}).click();
 await page.getByText('Log masuk berjaya.',{exact:false}).waitFor();
}
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const mac=await browser.newContext({viewport:{width:1200,height:900},serviceWorkers:'block'}),phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await mock(mac);await mock(phone);
 await mac.addInitScript(d=>{localStorage.setItem('sfr-kuliah-v1',JSON.stringify(d))},local);
 const p=await mac.newPage(),m=await phone.newPage();p.on('dialog',d=>d.accept());m.on('dialog',d=>d.accept());
 await p.goto(origin);await login(p);
 await p.getByRole('button',{name:'Muat naik data asal'}).click();await p.getByText('Data berjaya disimpan ke Supabase',{exact:false}).waitFor();assert.equal(row.revision,1);assert.equal(row.snapshot.payload.ramadan.people[0].name,person.name);
 await m.goto(origin);await login(m);
 assert.equal(await m.getByRole('button',{name:'Simpan perubahan ke cloud'}).isDisabled(),true);
 await m.getByRole('button',{name:'Muat turun cloud'}).click();await m.getByText(person.name,{exact:true}).first().waitFor();
 assert.equal(await m.evaluate(()=>JSON.parse(localStorage.getItem('sfr-kuliah-v1')).payload.ramadan.people[0].name),person.name);
 assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth),390);
 await m.getByRole('button',{name:'Backup',exact:true}).click();
 assert.equal(await m.getByRole('button',{name:'Simpan perubahan ke cloud'}).isDisabled(),false);
 row.revision=2;await m.getByRole('button',{name:'Simpan perubahan ke cloud'}).click();
 await m.getByText('Versi cloud berubah pada peranti lain',{exact:false}).waitFor();
 assert.equal(row.revision,2);
 assert.equal(await m.getByRole('button',{name:'Simpan perubahan ke cloud'}).isDisabled(),true);
 console.log('PASS mock Mac initial upload, phone download, protected first upload and revision conflict, mobile width');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
