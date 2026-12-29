export const JAKIM_URL='https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=month&zone=WLY01';
export const JAKIM_PORTAL='https://www.e-solat.gov.my/';
const months:Record<string,number>={jan:1,feb:2,mac:3,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,ogo:8,aug:8,ogos:8,sep:9,okt:10,oct:10,nov:11,dis:12,dec:12};
const hijriMonths=['Muharam','Safar','Rabiulawal','Rabiulakhir','Jamadilawal','Jamadilakhir','Rejab','Syaaban','Ramadan','Syawal','Zulkaedah','Zulhijah'];
export type JakimDates=Record<string,string>;
export function malaysiaDate(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value??'').join('-');
}
export function parseJakimDates(payload:unknown):JakimDates{
 if(!payload||typeof payload!=='object')throw Error('Respons JAKIM tidak sah.');const p=payload as {zone?:string;status?:string;prayerTime?:unknown[]};
 if(p.zone!=='WLY01'||!Array.isArray(p.prayerTime)||!/ok/i.test(p.status??''))throw Error('Tiada takwim JAKIM WLY01.');
 const result:JakimDates={};for(const row of p.prayerTime){if(!row||typeof row!=='object')continue;const x=row as {date?:string;hijri?:string};if(typeof x.date!=='string'||typeof x.hijri!=='string')continue;const match=x.date.match(/^(\d{1,2})-([a-zA-Z]+)-(\d{4})$/);if(!match)continue;const m=months[match[2].toLowerCase()];if(!m||!formatHijri(x.hijri))continue;const date=`${match[3]}-${String(m).padStart(2,'0')}-${match[1].padStart(2,'0')}`;const t=new Date(date+'T12:00:00Z');if(!Number.isFinite(+t)||t.toISOString().slice(0,10)!==date)continue;result[date]=x.hijri;}
 if(!Object.keys(result).length)throw Error('Takwim JAKIM kosong.');return result;
}
export function formatHijri(date:string):string|null{const h=date.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!h)return null;const month=+h[2],day=+h[3];return month>=1&&month<=12&&day>=1&&day<=30?`${day} ${hijriMonths[month-1]} ${h[1]}H`:null;}
