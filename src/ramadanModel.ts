export const roles = [
  'Imam Terawih', 'Imam Qiamullail', 'Penceramah Tazkirah Terawih',
  'Penceramah Kuliah Subuh', 'Bilal Terawih', 'Penceramah Kuliah Lain',
] as const;
export type Role = typeof roles[number];
export type Person = { id: string; name: string; photo: string; roles: Role[]; photoProcessed?: boolean; avatarPhoto?:string; phone?:string; carPlate?:string };
export type Assignment = {
  id: string; day: number; role: Role; personId: string;
  rate: number | null; paid: number; paidDate: string; reference: string;
};
export type RamadanData = {
  start: string; length: 29 | 30; people: Person[]; assignments: Assignment[];
  rates: Partial<Record<Role, number>>; personRates?: Record<string, Partial<Record<Role, number|null>>>; previousImport?: Omit<RamadanData,'previousImport'>; notes: Record<string,string>; tazkirah?: Record<string,string>;
};
export const initialRamadan = (): RamadanData => ({
  start: '2027-02-08', length: 30, people: [], assignments: [], rates: {},
  notes: {'17':'Nuzul Al-Quran'},
});
export const uid = () => globalThis.crypto?.randomUUID?.() ?? 'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export function dateFor(start: string, day: number) {
  const date = new Date(start+'T12:00:00Z'); date.setUTCDate(date.getUTCDate()+day-1);
  return date.toISOString().slice(0,10);
}
export const days = (r: RamadanData) => Array.from({length:r.length+1},(_,day)=>day);
export const hijri = (day:number) => day===0?'30 Syaaban 1448H':day+' Ramadan 1448H';
// A calendar date is unchanged; the following Hijri night starts at Maghrib.
export const terawihNight=(day:number,length:29|30):number|null=>day>=0&&day<length?day+1:null;
export const nightLabel=(day:number,length:29|30)=>{const n=terawihNight(day,length);return n===null?'Akhir Ramadan · tertakluk pengisytiharan':'Malam '+n+' Ramadan';};
export const dayLabel=(day:number,length:29|30)=>hijri(day)+' / '+nightLabel(day,length);
export const shortDate=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('ms-MY',{day:'numeric',month:'short',timeZone:'UTC'});
export function repeatedPeople(r:RamadanData){
 return r.people.flatMap(person=>{const assignments=r.assignments.filter(a=>a.personId===person.id);const uniqueDays=[...new Set(assignments.map(a=>a.day))].sort((a,b)=>a-b);return uniqueDays.length>1?[{person,days:uniqueDays.map(day=>({day,roles:[...new Set(assignments.filter(a=>a.day===day).map(a=>a.role))]})),count:uniqueDays.length}]:[]}).sort((a,b)=>b.count-a.count||a.person.name.localeCompare(b.person.name,'ms'));
}
export function missingRepeatDays(r:RamadanData,personId:string,role:Role,selected:number[]){return [...new Set(selected)].filter(d=>Number.isInteger(d)&&d>=0&&d<=r.length&&!r.assignments.some(a=>a.day===d&&a.role===role&&a.personId===personId)).sort((a,b)=>a-b);}
export const displayDate = (date:string) => new Date(date+'T12:00:00Z').toLocaleDateString('ms-MY',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
export const money = (sen:number) => new Intl.NumberFormat('ms-MY',{style:'currency',currency:'MYR'}).format(sen/100);
export function parseAmount(s:string):number|null {
  if(s.trim()==='') return null;
  const n=Number(s);
  return Number.isFinite(n)&&n>=0&&n<=1000000?Math.round(n*100):null;
}
export function summarize(items: Assignment[]) {
  const total=items.reduce((s,a)=>s+(a.rate??0),0);
  const paid=items.reduce((s,a)=>s+a.paid,0);
  return {total,paid,balance:total-paid,unknown:items.filter(a=>a.rate===null).length,count:items.length};
}
export function paymentStatus(a:Assignment) {
  if(a.rate===null) return 'Kadar belum ditetapkan';
  if(a.rate===0) return 'Tiada saguhati';
  return a.paid===a.rate?'Selesai':a.paid>0?'Sebahagian':'Belum bayar';
}
export function groupAssignments(items:Assignment[]) {
  const map=new Map<string,Assignment[]>();
  for(const a of items) {const key=a.personId+'|'+a.role;map.set(key,[...(map.get(key)??[]),a]);}
  return Array.from(map,([key,assignments])=>({key,personId:assignments[0].personId,role:assignments[0].role,assignments,...summarize(assignments)}));
}
export function validRamadan(v:unknown, nested=false):v is RamadanData {
  if(!v||typeof v!=='object')return false;
  const r=v as RamadanData;
  const str=(x:unknown)=>typeof x==='string';
  const cash=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=100000000;
  const validRole=(x:Role)=>roles.includes(x);
  return typeof r.start==='string'&&/^2027-\d\d-\d\d$/.test(r.start)&&Number.isFinite(Date.parse(r.start+'T12:00:00Z'))&&new Date(r.start+'T12:00:00Z').toISOString().slice(0,10)===r.start&&
    (r.length===29||r.length===30)&&Array.isArray(r.people)&&Array.isArray(r.assignments)&&r.rates!==null&&typeof r.rates==='object'&&r.notes!==null&&typeof r.notes==='object'&&
    (r.tazkirah===undefined||(r.tazkirah!==null&&typeof r.tazkirah==='object'&&Object.values(r.tazkirah).every(str)))&&
    (r.previousImport===undefined||(!nested&&validRamadan(r.previousImport,true)))&&
    (r.personRates===undefined||(r.personRates!==null&&typeof r.personRates==='object'&&Object.values(r.personRates).every(x=>x&&typeof x==='object'&&Object.entries(x).every(([k,v])=>validRole(k as Role)&&(v===null||cash(v))))))&&
    Object.entries(r.rates).every(([k,x])=>validRole(k as Role)&&cash(x))&&Object.values(r.notes).every(str)&&
    r.people.every(p=>p&&str(p.id)&&str(p.name)&&str(p.photo)&&(p.photoProcessed===undefined||typeof p.photoProcessed==='boolean')&&(p.avatarPhoto===undefined||str(p.avatarPhoto))&&(p.phone===undefined||str(p.phone))&&(p.carPlate===undefined||str(p.carPlate))&&Array.isArray(p.roles)&&p.roles.every(validRole))&&new Set(r.people.map(p=>p.id)).size===r.people.length&&
    r.assignments.every(a=>a&&str(a.id)&&Number.isInteger(a.day)&&a.day>=0&&a.day<=r.length&&validRole(a.role)&&r.people.some(p=>p.id===a.personId&&p.roles.includes(a.role))&&(a.rate===null||cash(a.rate))&&cash(a.paid)&&a.paid<=(a.rate??0)&&str(a.paidDate)&&str(a.reference))&&
    new Set(r.assignments.map(a=>a.id)).size===r.assignments.length&&new Set(r.assignments.map(a=>a.day+'|'+a.role+'|'+a.personId)).size===r.assignments.length;
}

export type StaffingStatus = 'complete'|'partial'|'empty';
export function dayStatus(r:RamadanData, day:number) {
 const items=r.assignments.filter(a=>a.day===day&&r.people.some(p=>p.id===a.personId&&p.name.trim()));
 const imam=items.some(a=>a.role==='Imam Terawih');
 const bilal=items.some(a=>a.role==='Bilal Terawih');
 const note=r.notes[day]??'';
 const remark=r.tazkirah?.[day]?.trim()??'';
 const fromNote=/tazkirah\s+(?:solat\s+)?(?:tarawih|terawih)/i.test(note)&&!/(?:tiada|batal|dibatalkan|cancel)\s+(?:program\s+)?tazkirah/i.test(note);
 const tazkirah=items.some(a=>a.role==='Penceramah Tazkirah Terawih')||!!remark||fromNote;
 const status:StaffingStatus=imam&&bilal?'complete':imam||bilal?'partial':'empty';
 const night=terawihNight(day,r.length);
 return {status,imam,bilal,tazkirah,remark,lastTen:night!==null&&night>=r.length-9,label:imam&&bilal?'Lengkap':imam?'Imam sahaja':bilal?'Bilal sahaja':'Kosong'};
}

export const paymentRoles:Role[]=['Imam Terawih','Bilal Terawih','Imam Qiamullail','Penceramah Kuliah Subuh','Penceramah Tazkirah Terawih','Penceramah Kuliah Lain'];
export function rateFor(r:RamadanData,personId:string,role:Role):number|null {
 const own=r.personRates?.[personId];
 if(own&&Object.prototype.hasOwnProperty.call(own,role))return own[role]??null;
 const values=[...new Set(r.assignments.filter(a=>a.personId===personId&&a.role===role).map(a=>a.rate))];
 return values.length===1?values[0]:values.length===0?r.rates[role]??null:null;
}
export function paymentGroups(r:RamadanData){
 return paymentRoles.flatMap(role=>r.people.filter(p=>p.name.trim()&&p.roles.includes(role)).map(person=>{
  const assignments=r.assignments.filter(a=>a.personId===person.id&&a.role===role);
  const values=[...new Set(assignments.map(a=>a.rate))];
  const totals=summarize(assignments);
  const mixed=values.length>1;
  const rate=assignments.length===0?rateFor(r,person.id,role):mixed?null:values[0];
  const settled=assignments.length>0&&assignments.every(a=>a.rate!==null&&a.paid===a.rate);
  return {key:person.id+'|'+role,person,role,assignments,...totals,rate,mixed,settled,status:!assignments.length?'Tiada tugasan':settled?'Selesai':'Belum'};
 })).sort((a,b)=>paymentRoles.indexOf(a.role)-paymentRoles.indexOf(b.role)||a.person.name.localeCompare(b.person.name,'ms'));
}
export function setGroupRate(r:RamadanData,personId:string,role:Role,rate:number|null):RamadanData {
 if(rate!==null&&(!Number.isSafeInteger(rate)||rate<0||rate>100000000))throw Error('Kadar tidak sah.');
 const related=r.assignments.filter(a=>a.personId===personId&&a.role===role);
 if(related.some(a=>a.paid>(rate??0)))throw Error('Kadar baharu lebih rendah daripada bayaran yang telah direkod. Betulkan status bayaran dahulu.');
 return {...r,personRates:{...r.personRates,[personId]:{...r.personRates?.[personId],[role]:rate}},
 assignments:r.assignments.map(a=>a.personId===personId&&a.role===role?{...a,rate}:a)};
}
export function setGroupPaid(r:RamadanData,personId:string,role:Role,settled:boolean):RamadanData {
 const related=r.assignments.filter(a=>a.personId===personId&&a.role===role);
 if(!related.length||settled&&related.some(a=>a.rate===null))throw Error('Tetapkan kadar saguhati dahulu.');
 return {...r,assignments:r.assignments.map(a=>a.personId===personId&&a.role===role?{...a,paid:settled?a.rate!:0}:a)};
}
