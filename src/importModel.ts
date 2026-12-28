import {roles, type Role, type RamadanData, type Person, type Assignment, dateFor, uid,rateFor} from './ramadanModel.ts';
export type ImportRow={day:number;sourceRow:number;people:Partial<Record<Role,string[]>>;note:string;remark:string};
export type ParsedSchedule={rows:ImportRow[];errors:string[];warnings:string[];headerRow:number; coveredDays:number[]; duplicateCount:number};
type Column='day'|'date'|'note'|'remark'|Role;
const norm=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const aliases:Record<string,Column>={};
function alias(c:Column,values:string[]){for(const v of values)aliases[norm(v)]=c}
alias('day',['Bil. Ramadan','Bil Ramadan','Hari Ramadan','Ramadan','Tarikh Hijrah','Hijrah','Day','Bil','No Ramadan','Malam Ramadan']);
alias('date',['Tarikh Masihi','Masihi','Tarikh','Date','Gregorian Date']);
alias('note',['Program Tazkirah & Kuliah','Program / catatan','Catatan','Program','Remarks','Remark','Nota','Program Khas','Tazkirah & Kuliah']);
alias('remark',['Catatan Tazkirah Terawih','Remarks Tazkirah','Tazkirah Terawih Dirancang','Catatan Tazkirah Tarawih']);
for(const role of roles) alias(role,[role,role.replaceAll('Terawih','Tarawih')]);
alias('Imam Terawih',['Imam','Imam Tarawih','Nama Imam']);
alias('Bilal Terawih',['Bilal','Bilal Tarawih','Nama Bilal']);
alias('Imam Qiamullail',['Qiamullail','Qiam','Imam Qiam']);
alias('Penceramah Tazkirah Terawih',['Penceramah Tazkirah','Tazkirah Terawih','Tazkirah Tarawih','Penceramah Tazkirah Tarawih']);
alias('Penceramah Kuliah Subuh',['Kuliah Subuh','Penceramah Subuh','Ustaz Subuh']);
alias('Penceramah Kuliah Lain',['Kuliah Lain','Penceramah Kuliah Lain-lain','Penceramah Lain']);
const emptyValue=(v:string)=>/^(?:\s*|[-–—]+|tiada|n\/?a|kosong|belum diisi)$/i.test(v.trim());
const clean=(v:string)=>v.trim().replace(/\s+/g,' ');
const peopleNames=(v:string)=>v.split(/\r?\n|\s*\/\s*|;/).map(clean).filter(x=>!emptyValue(x));
export function parseDelimited(input:string):string[][] {
 const text=input.replace(/^\uFEFF/,'');
 const firstLines=text.split(/\r?\n/).slice(0,15);
 const delim=firstLines.some(l=>l.includes('\t'))?'\t':firstLines.some(l=>l.includes(','))?',':';';
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else if(quoted||cell==='')quoted=!quoted;else cell+=c;}
  else if(!quoted&&c===delim){row.push(cell);cell=''}
  else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}
  else cell+=c;
 }
 if(quoted)throw Error('Petikan CSV tidak lengkap.');
 if(row.length||cell){row.push(cell);rows.push(row)}
 return rows;
}
function dateValue(v:string):string|null {
 const x=v.trim();let candidate='';
 if(/^\d{4}-\d{1,2}-\d{1,2}(?:T.*)?$/.test(x)){const [y,m,d]=x.split('T')[0].split('-');candidate=[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')}
 else if(/^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}$/.test(x)){const [d,m,y]=x.split(/[\/.-]/);candidate=[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')}
 else if(/^\d{5}(?:\.\d+)?$/.test(x)){candidate=new Date(Date.UTC(1899,11,30)+Math.floor(Number(x))*86400000).toISOString().slice(0,10)}
 else return null;
 const d=new Date(candidate+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===candidate?candidate:null;
}
function dayValue(v:string):number|null{
 const t=v.trim();if(/pra[\s-]*ramadan|syaaban/i.test(t))return 0;
 const m=t.match(/^(\d{1,2})(?:\s+(?:ramadan|ramadhan).*)?$/i);return m?Number(m[1]):null;
}
export function parseSchedule(matrix:string[][],r:RamadanData):ParsedSchedule{
 const result:ParsedSchedule={rows:[],errors:[],warnings:[],headerRow:-1,coveredDays:[],duplicateCount:0};
 const headerIndex=matrix.findIndex(row=>{
  const mapped=row.map(v=>aliases[norm(v)]);
  return (mapped.includes('day')||mapped.includes('date'))&&mapped.some(v=>v&&v!=='day'&&v!=='date');
 });
 if(headerIndex<0){result.errors.push('Tajuk lajur tidak ditemui. Gunakan Bil. Ramadan atau Tarikh Masihi dan lajur Imam, Bilal, Kuliah atau Catatan.');return result}
 result.headerRow=headerIndex+1;
 const headers=matrix[headerIndex].map(v=>aliases[norm(v)]);
 for(const role of roles)if(!headers.includes(role)&&r.assignments.some(a=>a.role===role))result.warnings.push('Lajur '+role+' tiada; tugasan peranan ini akan dikosongkan.');
 if(!headers.includes('note')&&Object.values(r.notes).some(v=>v.trim()))result.warnings.push('Lajur program/catatan tiada; catatan program sedia ada akan dikosongkan.');
 if(!headers.includes('remark')&&Object.values(r.tazkirah??{}).some(v=>v.trim()))result.warnings.push('Lajur catatan tazkirah tiada; catatan tazkirah sedia ada akan dikosongkan.');
 const ambiguous=headers.filter((h,i)=>h&&h!=='day'&&h!=='date'&&headers.indexOf(h)!==i);
 if(ambiguous.length)result.warnings.push('Lajur sepadan berulang akan digabungkan.');
 const seenDays=new Set<number>();
 const dateMap=new Map(Array.from({length:r.length+1},(_,d)=>[dateFor(r.start,d),d]));
 for(let i=headerIndex+1;i<matrix.length;i++){
  const line=matrix[i];if(line.every(v=>!v.trim()))continue;
  const fields=(c:Column)=>line.filter((_,j)=>headers[j]===c).map(s=>s.trim()).filter(v=>!emptyValue(v));
  const dvals=fields('day'),dates=fields('date');
  const rawDays=dvals.map(dayValue);const ds=rawDays.filter((d):d is number=>d!==null);
  const dateMatches=dates.map(dateValue);
  const dateDays=dateMatches.map(d=>d===null?undefined:dateMap.get(d));
  const day=ds[0]??dateDays.find(d=>d!==undefined);
  const data:ImportRow={day:day??-1,sourceRow:i+1,people:{},note:fields('note').join('\n'),remark:fields('remark').join('\n')};
  for(const role of roles){const names=fields(role).flatMap(peopleNames);if(names.length){const unique=new Map(names.map(n=>[nameKey(n),n]));if(unique.size<names.length){result.duplicateCount+=names.length-unique.size;result.warnings.push('Baris '+(i+1)+': nama berulang bagi '+role+' akan disatukan.')}data.people[role]=[...unique.values()]}}
  const hasContent=Object.keys(data.people).length>0||!!data.note||!!data.remark;
  if(day===undefined||day<0||day>r.length||rawDays.some(d=>d===null)||ds.some(d=>d!==day)||dateDays.some(d=>d!==day)){
   if(hasContent||dvals.length||dates.length)result.errors.push('Baris '+(i+1)+': tarikh / hari tidak sepadan dengan tetapan Ramadan ('+r.start+', '+r.length+' hari).');
   continue;
  }
  if(dvals.length&&ds.length===0&&dateDays.length===0){result.errors.push('Baris '+(i+1)+': hari tidak sah.');continue}
  const incoming=Object.values(data.people).flat();
  const ambiguousNames=incoming.filter(name=>r.people.filter(p=>nameKey(p.name)===nameKey(name)).length>1);
  if(ambiguousNames.length){result.errors.push('Baris '+(i+1)+': profil nama sama ('+ambiguousNames.join(', ')+'). Baris ini akan dilangkau jika diluluskan.');continue}
  if(seenDays.has(day)){result.duplicateCount++;result.warnings.push('Baris '+(i+1)+': hari '+day+' berulang. Tugasan unik dan catatan akan digabungkan.')}
  seenDays.add(day);
  result.rows.push(data);
 }
 result.coveredDays=[...seenDays];
 if(!result.coveredDays.length&&!result.errors.length)result.errors.push('Tiada baris hari Ramadan yang sah untuk import.');
 const missing=Array.from({length:r.length},(_,i)=>i+1).filter(d=>!seenDays.has(d));
 if(missing.length)result.warnings.push('Hari Ramadan yang tiada dalam fail akan dikosongkan: '+missing.join(', ')+'.');
 if(!seenDays.has(0)&&(r.assignments.some(a=>a.day===0)||r.notes[0]||r.tazkirah?.[0]))result.warnings.push('Pra-Ramadan tiada dalam fail dan akan dikosongkan.');
 return result;
}
const nameKey=(s:string)=>clean(s).toLocaleLowerCase('ms-MY');
const mergeText=(a:string,b:string)=>!b?a:!a?b:('\n'+a+'\n').includes('\n'+b+'\n')?a:a+'\n'+b;
export function applySchedule(r:RamadanData,rows:ImportRow[]){
 const people:Person[]=r.people.map(p=>({...p,roles:[...p.roles]})),assignments:Assignment[]=[...r.assignments],notes={...r.notes},tazkirah={...r.tazkirah};
 let newPeople=0,newAssignments=0,newRoles=0,duplicate=0,noteChanges=0;
 for(const row of rows){
  if(row.day<0||row.day>r.length)continue;
  for(const role of roles){for(const name of row.people[role]??[]){
   let p=people.find(p=>nameKey(p.name)===nameKey(name));
   if(!p){p={id:uid(),name,photo:'',roles:[role]};people.push(p);newPeople++}
   else if(!p.roles.includes(role)){p.roles.push(role);newRoles++}
   if(assignments.some(a=>a.day===row.day&&a.role===role&&a.personId===p!.id)){duplicate++;continue}
   assignments.push({id:uid(),day:row.day,role,personId:p.id,rate:r.rates[role]??null,paid:0,paidDate:'',reference:''});newAssignments++;
  }}
  const note=mergeText(notes[row.day]??'',row.note);
  const remark=mergeText(tazkirah[row.day]??'',row.remark);
  if(note!==(notes[row.day]??'')){notes[row.day]=note;noteChanges++}
  if(remark!==(tazkirah[row.day]??'')){tazkirah[row.day]=remark;noteChanges++}
 }
 return {data:{...r,people,assignments,notes,tazkirah},newPeople,newAssignments,newRoles,duplicate,noteChanges};
}

export function replaceSchedule(r:RamadanData,parsed:ParsedSchedule){
 const people=r.people.map(p=>({...p,roles:[...p.roles]}));
 const assignments:Assignment[]=[],notes:Record<string,string>={},tazkirah:Record<string,string>={};
 const oldByKey=new Map(r.assignments.map(a=>[a.day+'|'+a.role+'|'+a.personId,a]));
 const nextKeys=new Set<string>();
 let newPeople=0,newAssignments=0,retained=0,duplicate=parsed.duplicateCount;
 for(const row of parsed.rows){
  if(row.day<0||row.day>r.length)continue;
  for(const role of roles)for(const name of row.people[role]??[]){
   let p=people.find(p=>nameKey(p.name)===nameKey(name));
   if(!p){p={id:uid(),name,photo:'',roles:[role]};people.push(p);newPeople++}
   else if(!p.roles.includes(role))p.roles.push(role);
   const key=row.day+'|'+role+'|'+p.id;
   if(nextKeys.has(key)){duplicate++;continue}nextKeys.add(key);
   const old=oldByKey.get(key);
   if(old){assignments.push(old);retained++}
   else {assignments.push({id:uid(),day:row.day,role,personId:p.id,rate:rateFor(r,p.id,role),paid:0,paidDate:'',reference:''});newAssignments++}
  }
  if(row.note)notes[row.day]=mergeText(notes[row.day]??'',row.note);
  if(row.remark)tazkirah[row.day]=mergeText(tazkirah[row.day]??'',row.remark);
 }
 const removed=r.assignments.filter(a=>!nextKeys.has(a.day+'|'+a.role+'|'+a.personId));
 const paidRemoved=removed.filter(a=>a.paid>0);
 const personRates={...r.personRates};
 for(const person of r.people)for(const role of person.roles){
  const known=[...new Set(r.assignments.filter(a=>a.personId===person.id&&a.role===role).map(a=>a.rate))];
  if(known.length===1&&!(personRates[person.id]&&Object.prototype.hasOwnProperty.call(personRates[person.id],role)))personRates[person.id]={...personRates[person.id],[role]:known[0]};
 }
 const {previousImport:_,...snapshot}=r;
 const issues=[...parsed.warnings,...parsed.errors.map(e=>e+' Baris yang tidak sah akan dilangkau.')];
 if(duplicate>parsed.duplicateCount)issues.push('Terdapat '+(duplicate-parsed.duplicateCount)+' tugasan berulang; hanya satu rekod disimpan bagi nama, hari dan peranan yang sama.');
 if(paidRemoved.length)issues.push(paidRemoved.length+' tugasan yang mempunyai bayaran akan dikeluarkan daripada jadual aktif ('+(paidRemoved.reduce((sum,a)=>sum+a.paid,0)/100).toFixed(2)+' RM). Rekod kekal dalam snapshot sebelum import.');
 const blocked=parsed.headerRow<0||parsed.coveredDays.length===0;
 return {data:{...r,people,assignments,notes,tazkirah,personRates,previousImport:snapshot},newPeople,newAssignments,retained,removed:removed.length,paidRemoved:paidRemoved.length,duplicate,issues,blocked};
}
