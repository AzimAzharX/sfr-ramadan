import {dateFor,hijri,displayDate,type RamadanData,type Role,type Person,dayStatus,terawihNight} from './ramadanModel.ts';
export const POSTER_WIDTH=1485,POSTER_HEIGHT=1050;
export const programOptions=[
 {id:'terawih',label:'Solat Terawih',roles:['Imam Terawih','Bilal Terawih']},
 {id:'subuh',label:'Kuliah Subuh',roles:['Penceramah Kuliah Subuh']},
 {id:'qiam',label:'Qiamullail',roles:['Imam Qiamullail']},
 {id:'tazkirah',label:'Tazkirah Terawih',roles:['Penceramah Tazkirah Terawih']},
 {id:'kuliah',label:'Kuliah Lain',roles:['Penceramah Kuliah Lain']},
 {id:'khas',label:'Program Khas / Lain',roles:[]},
] as const;
export type ProgramId=typeof programOptions[number]['id'];
export type PosterConfig={mode:'daily';day:number;programs:ProgramId[];theme?:'blue'|'classic'}|{mode:'schedule';days:number[];detail:boolean};
export type Entry={name:string;role:Role;person?:Person};
export const dayEntries=(r:RamadanData,day:number):Entry[]=>{
 const order:Role[]=['Imam Terawih','Bilal Terawih','Penceramah Kuliah Subuh','Imam Qiamullail','Penceramah Tazkirah Terawih','Penceramah Kuliah Lain'];
 return order.flatMap(role=>r.assignments.filter(a=>a.day===day&&a.role===role).flatMap(a=>{const p=r.people.find(p=>p.id===a.personId);return p?[{name:p.name.trim()||'Nama belum diisi',role,person:p}]:[]}));
};
export function availablePrograms(r:RamadanData,day:number):ProgramId[]{
 const entries=dayEntries(r,day);
 return programOptions.filter(p=>p.id==='terawih'&&terawihNight(day,r.length)!==null||p.id==='khas'&&!!r.notes[day]?.trim()||p.id==='tazkirah'&&dayStatus(r,day).tazkirah||entries.some(e=>(p.roles as readonly Role[]).includes(e.role))).map(p=>p.id);
}
// Only process people who actually appear on this poster, including old profiles.
export function posterPhotoTargets(r:RamadanData,c:PosterConfig):Person[]{
 const rolesForDay=c.mode==='daily'?new Set<Role>(programOptions.filter(p=>c.programs.includes(p.id)).flatMap(p=>p.roles as readonly Role[])):undefined;
 const selectedDays=new Set(c.mode==='daily'?[c.day]:c.days);
 const ids=new Set(r.assignments.filter(a=>selectedDays.has(a.day)&&(!rolesForDay||rolesForDay.has(a.role))).map(a=>a.personId));
 return r.people.filter(p=>ids.has(p.id)&&!!p.photo);
}
const colors={dark:'#0a322a',deep:'#08261f',green:'#125342',gold:'#dfbd71',cream:'#f7f2e8',ink:'#163b31',muted:'#536c61',line:'#d6cdb7',white:'#fffdf8',pale:'#e6eee8'};
const font=(size:number,weight=500)=>(weight>=600?'bold':'normal')+' '+size+'px Arial, Helvetica, sans-serif';
function rr(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}
}
function text(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,size:number,color:string,weight=500,align:CanvasTextAlign='left'){
 ctx.font=font(size,weight);ctx.textBaseline='top';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(value,x,y);
}
function lines(ctx:CanvasRenderingContext2D,value:string,maxWidth:number,size:number,weight=500){
 ctx.font=font(size,weight);const out:string[]=[];
 for(const paragraph of value.split(/\n/)){
  let line='';
  for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
   const candidate=line?line+' '+word:word;
   if(ctx.measureText(candidate).width<=maxWidth){line=candidate;continue}
   if(line){out.push(line);line=''}
   if(ctx.measureText(word).width<=maxWidth){line=word;continue}
   let chunk='';for(const ch of word){if(chunk&&ctx.measureText(chunk+ch).width>maxWidth){out.push(chunk);chunk=''}chunk+=ch}line=chunk;
  }
  if(line)out.push(line);
 }
 return out.length?out:[''];
}
function block(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,width:number,size:number,color:string,weight=500,maxLines=2,align:CanvasTextAlign='left'){
 const arr=lines(ctx,value,width,size,weight),overflow=arr.length>maxLines;
 const visible=arr.slice(0,maxLines);if(overflow){let tail=visible[visible.length-1];ctx.font=font(size,weight);while(tail.length&&ctx.measureText(tail+'…').width>width)tail=tail.slice(0,-1);visible[visible.length-1]=tail+'…'}
 visible.forEach((v,i)=>text(ctx,v,x,y+i*size*1.22,size,color,weight,align));
 return {height:visible.length*size*1.22,overflow};
}
function cover(ctx:CanvasRenderingContext2D,image:CanvasImageSource,x:number,y:number,w:number,h:number){
 const img=image as HTMLImageElement;const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw||!ih)return;
 const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(image,(iw-sw)/2,Math.max(0,(ih-sh)*.08),sw,sh,x,y,w,h);ctx.restore();
}
function portrait(ctx:CanvasRenderingContext2D,e:Entry,x:number,y:number,w:number,h:number,images:Map<string,CanvasImageSource>){
 const source=e.person?.photo?images.get(e.person.photo):undefined;
 rr(ctx,x,y,w,h,Math.min(12,w/8),colors.pale);
 if(source){ctx.save();ctx.beginPath();ctx.moveTo(x,y);ctx.rect(x,y,w,h);ctx.clip();cover(ctx,source,x,y,w,h);ctx.restore()}
 else {const initials=e.name==='Belum ditetapkan'?'—':e.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();text(ctx,initials,x+w/2,y+h/2-Math.min(w,h)*.22,Math.min(w,h)*.38,colors.green,700,'center')}
}
const shortRole:Record<Role,string>={'Imam Terawih':'Imam Terawih','Bilal Terawih':'Bilal','Imam Qiamullail':'Imam Qiam','Penceramah Tazkirah Terawih':'Tazkirah','Penceramah Kuliah Subuh':'Kuliah Subuh','Penceramah Kuliah Lain':'Kuliah Lain'};
function base(ctx:CanvasRenderingContext2D,logo:CanvasImageSource|undefined,title:string,subtitle:string){
 ctx.fillStyle=colors.cream;ctx.fillRect(0,0,POSTER_WIDTH,POSTER_HEIGHT);
 ctx.fillStyle=colors.deep;ctx.fillRect(0,0,POSTER_WIDTH,170);
 ctx.fillStyle=colors.gold;ctx.fillRect(0,165,POSTER_WIDTH,5);
 // Identical decorative border and crescent on all posters; no invented logo.
 ctx.fillStyle=colors.gold;ctx.beginPath();ctx.arc(1390,65,39,0,Math.PI*2);ctx.fill();ctx.fillStyle=colors.deep;ctx.beginPath();ctx.arc(1407,54,35,0,Math.PI*2);ctx.fill();
 if(logo){rr(ctx,35,23,95,95,10,colors.white);const img=logo as HTMLImageElement;const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;if(w&&h){const scale=Math.min(83/w,83/h);ctx.drawImage(logo,82.5-w*scale/2,70.5-h*scale/2,w*scale,h*scale)}}
 text(ctx,'SURAU FLORA ROSA  •  PRESINT 11 PUTRAJAYA',POSTER_WIDTH/2,22,22,colors.gold,700,'center');
 const titleSize=title.length>48?36:title.length>34?42:49;
 block(ctx,title,POSTER_WIDTH/2,61,1170,titleSize,colors.white,750,1,'center');
 text(ctx,subtitle,POSTER_WIDTH/2,125,22,colors.gold,600,'center');
}
function footer(ctx:CanvasRenderingContext2D,caption:string){
 ctx.fillStyle=colors.deep;ctx.fillRect(0,1012,POSTER_WIDTH,38);text(ctx,caption,POSTER_WIDTH/2,1021,16,colors.gold,600,'center');
}
function dayTitle(day:number){return day===0?'30 Syaaban':day+' Ramadan'}
function terawihTitle(day:number,length:29|30){const n=terawihNight(day,length);return n===null?'Solat Terawih · Semak Akhir Ramadan':'Solat Terawih Malam Ke-'+n}
function dailyClassic(ctx:CanvasRenderingContext2D,r:RamadanData,c:Extract<PosterConfig,{mode:'daily'}>,images:Map<string,CanvasImageSource>,logo?:CanvasImageSource){
 const selected=programOptions.filter(p=>c.programs.includes(p.id));const included=selected.flatMap(p=>p.roles as readonly Role[]);
 const actual=dayEntries(r,c.day);const entries:Entry[]=included.flatMap(role=>{const group=actual.filter(e=>e.role===role);return group.length?group:[{role,name:'Belum ditetapkan'}]});
 const terawih=c.programs.includes('terawih');
 const headline=selected.length===1?(selected[0].id==='terawih'?terawihTitle(c.day,r.length).toUpperCase():selected[0].id==='khas'?'PROGRAM KHAS RAMADAN':selected[0].label.toUpperCase()):'PROGRAM IHYA RAMADAN';
 base(ctx,logo,headline,dayTitle(c.day)+' 1448H  •  '+displayDate(dateFor(r.start,c.day)).toUpperCase());
 let overflow=false;
 const intro=selected.map(p=>p.id==='terawih'?terawihTitle(c.day,r.length):p.label).join('   •   ');
 const introBlock=block(ctx,intro,POSTER_WIDTH/2,188,1360,25,colors.green,700,2,'center');overflow ||=introBlock.overflow;
 const notes=[c.programs.includes('khas')?r.notes[c.day]?.trim():'',c.programs.includes('tazkirah')?r.tazkirah?.[c.day]?.trim():''].filter(Boolean).join('\n');
 const top=Math.max(238,188+introBlock.height+10);
 const bottom=notes?815:977;
 if(entries.length){
  const columns=Math.min(4,entries.length),rows=Math.ceil(entries.length/columns);
  const gap=18,cardW=Math.min(460,(1395-(columns-1)*gap)/columns),cardH=Math.min(660,(bottom-top-(rows-1)*gap)/rows);
  if(cardH<150)overflow=true;
  for(let i=0;i<entries.length;i++){
   if(cardH<150)break;
   const row=Math.floor(i/columns),col=i%columns,num=Math.min(columns,entries.length-row*columns);
   const x=(POSTER_WIDTH-num*cardW-(num-1)*gap)/2+col*(cardW+gap),y=top+row*(cardH+gap);
   rr(ctx,x,y,cardW,cardH,18,colors.white,colors.line);
   const roleSize=cardH<250?18:24,nameSize=cardH<250?21:31;
   const roleBlock=block(ctx,entries[i].role.toUpperCase(),x+cardW/2,y+12,cardW-24,roleSize,colors.green,700,2,'center');overflow ||=roleBlock.overflow;
   const ph=Math.min(cardH-roleBlock.height-nameSize*2.44-37,cardW-76,cardH*.62);
   if(ph<25){overflow=true;continue}
   const py=y+roleBlock.height+20;portrait(ctx,entries[i],x+(cardW-ph)/2,py,ph,ph,images);
   const nb=block(ctx,entries[i].name,x+cardW/2,py+ph+12,cardW-24,nameSize,colors.ink,750,2,'center');overflow ||=nb.overflow;
  }
 }else{
  rr(ctx,110,top,1265,Math.max(170,bottom-top),22,colors.white,colors.line);
  const value=notes||'Program belum ditetapkan';
  const lineCount=Math.min(6,lines(ctx,value,1150,54,700).length);const b=block(ctx,value,POSTER_WIDTH/2,top+Math.max(25,(bottom-top-lineCount*54*1.22)/2),1150,54,colors.green,700,6,'center');overflow ||=b.overflow;
 }
 if(notes&&entries.length){rr(ctx,45,830,1395,160,16,colors.white,colors.line);const noteLines=Math.min(4,lines(ctx,notes,1320,29,650).length);const b=block(ctx,notes,POSTER_WIDTH/2,830+(160-noteLines*29*1.22)/2,1320,29,colors.green,650,4,'center');overflow ||=b.overflow}
 footer(ctx,'SEMUA DIJEMPUT HADIR  •  Tertakluk kepada perubahan / pengesahan AJK');
 return {overflow,missing:entries.filter(e=>!e.person).length,missingPhotos:entries.filter(e=>e.person&&!images.has(e.person.photo)).length,terawih};
}
// A new, original navy-and-gold SFR template inspired by the supplied poster.
const navy={night:'#07132f',blue:'#173b80',gold:'#ebcc88',white:'#fffdf6',pale:'#bbcde9'};
function heroText(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,w:number,size:number,color:string,style='bold',family='Arial, Helvetica, sans-serif',align:CanvasTextAlign='left'){
 ctx.font=style+' '+size+'px '+family;
 while(ctx.measureText(value).width>w&&size>14){size-=1;ctx.font=style+' '+size+'px '+family}
 ctx.textBaseline='top';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(value,x,y);
 return size;
}
function glow(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function nightSky(ctx:CanvasRenderingContext2D){
 const g=ctx.createLinearGradient(0,0,1350,1050);g.addColorStop(0,'#102c69');g.addColorStop(.42,'#07132f');g.addColorStop(1,'#102b5a');ctx.fillStyle=g;ctx.fillRect(0,0,POSTER_WIDTH,POSTER_HEIGHT);
 glow(ctx,380,700,650,'rgba(42,102,222,.54)');glow(ctx,1350,1050,550,'rgba(76,94,174,.34)');
 let seed=1627;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 // Wispy painted light in the sky, and subtle deterministic stars.
 for(let i=0;i<55;i++){
  const x=rand()*POSTER_WIDTH,y=rand()*POSTER_HEIGHT,r=90+rand()*240;
  ctx.save();ctx.translate(x,y);ctx.rotate(-.24);ctx.scale(1,.22+rand()*.3);glow(ctx,0,0,r,i%3===0?'rgba(116,142,217,.13)':'rgba(34,75,156,.20)');ctx.restore();
 }
 for(let i=0;i<96;i++){
  const x=rand()*POSTER_WIDTH,y=rand()*POSTER_HEIGHT;if(y>780)continue;
  ctx.globalAlpha=.2+rand()*.5;ctx.fillStyle=navy.gold;ctx.beginPath();ctx.arc(x,y,.6+rand()*1.6,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(235,204,136,.45)';ctx.lineWidth=2;ctx.strokeRect(18,18,POSTER_WIDTH-36,POSTER_HEIGHT-36);
}
function crest(ctx:CanvasRenderingContext2D,logo:CanvasImageSource|undefined){
 const x=1164,y=36,w=275,h=250;
 ctx.save();ctx.beginPath();ctx.moveTo(x,y+70);ctx.quadraticCurveTo(x+w*.2,y+35,x+w/2,y);ctx.quadraticCurveTo(x+w*.8,y+35,x+w,y+70);ctx.lineTo(x+w,y+h-22);ctx.quadraticCurveTo(x+w/2,y+h+16,x,y+h-22);ctx.closePath();
 const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#163e73');g.addColorStop(1,'#071632');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=navy.gold;ctx.lineWidth=3;ctx.stroke();
 const cx=x+w/2,cy=y+51;ctx.beginPath();ctx.moveTo(cx+5,cy-23);ctx.bezierCurveTo(cx-32,cy-21,cx-30,cy+27,cx+14,cy+19);ctx.bezierCurveTo(cx-8,cy+16,cx-14,cy-6,cx+5,cy-23);ctx.closePath();ctx.fillStyle=navy.gold;ctx.fill();
 if(logo){
  const img=logo as HTMLImageElement,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  if(iw&&ih){const scale=Math.min(61/iw,61/ih);rr(ctx,x+w/2-35,y+76,70,70,10,'#fffdf6');ctx.drawImage(logo,x+w/2-iw*scale/2,y+111-ih*scale/2,iw*scale,ih*scale)}
 }else{
  heroText(ctx,"Ihya’",x+w/2,y+77,w-20,33,navy.gold,'italic','Georgia, serif','center');
 }
 heroText(ctx,'RAMADAN',x+w/2,y+(logo?153:124),w-22,39,navy.gold,'bold','Georgia, serif','center');
 heroText(ctx,'1448H  /  2027M',x+w/2,y+204,w-22,20,navy.white,'bold','Arial, sans-serif','center');
 ctx.restore();
}
function heroPortrait(ctx:CanvasRenderingContext2D,e:Entry,x:number,y:number,w:number,h:number,images:Map<string,CanvasImageSource>){
 const source=e.person?.photo?images.get(e.person.photo):undefined;
 ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,18);ctx.clip();
 if(source){
  // Use the same solid white as the processed portrait, not a blue empty strip.
  ctx.fillStyle='#ffffff';ctx.fillRect(x,y,w,h);
  const img=source as HTMLImageElement,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  if(iw&&ih){
   // Preserve the whole portrait. White-background portraits generated in the directory are used unchanged.
   const scale=Math.min(w/iw,h/ih);const dw=iw*scale,dh=ih*scale;
   ctx.drawImage(source,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
  }
 }else{
  const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#1f4691');g.addColorStop(1,'#081834');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
  glow(ctx,x+w/2,y+h*.52,Math.max(w,h)*.65,'rgba(133,171,255,.53)');
  const initials=e.person?e.name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase():'—';
  text(ctx,initials,x+w/2,y+h*.35,Math.min(w,h)*.29,navy.pale,700,'center');
 }
 ctx.restore();
}
function dailyBlue(ctx:CanvasRenderingContext2D,r:RamadanData,c:Extract<PosterConfig,{mode:'daily'}>,images:Map<string,CanvasImageSource>,logo?:CanvasImageSource){
 const selected=programOptions.filter(p=>c.programs.includes(p.id)),included=selected.flatMap(p=>p.roles as readonly Role[]);
 const actual=dayEntries(r,c.day),entries:Entry[]=included.flatMap(role=>{const group=actual.filter(e=>e.role===role);return group.length?group:[{role,name:'Belum ditetapkan'}]});
 const terawih=c.programs.includes('terawih');
 const headline=selected.length===1?(terawih?'Solat Tarawih':selected[0].id==='khas'?'Program Khas Ramadan':selected[0].label):'Program Ihya Ramadan';
 const date=new Date(dateFor(r.start,c.day)+'T12:00:00Z');
 const gregorian=date.toLocaleDateString('ms-MY',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).toUpperCase();
 const weekday=date.toLocaleDateString('ms-MY',{weekday:'long',timeZone:'UTC'}).toUpperCase();
 const notes=[c.programs.includes('khas')?r.notes[c.day]?.trim():'',c.programs.includes('tazkirah')?r.tazkirah?.[c.day]?.trim():''].filter(Boolean).join('\n');
 // Dense multi-role days retain the compact classic layout, to avoid hiding people.
 if(entries.length>6)return dailyClassic(ctx,r,c,images,logo);
 nightSky(ctx);crest(ctx,logo);
 heroText(ctx,headline,60,70,1070,headline.length>22?88:116,navy.white,'italic','Georgia, Times New Roman, serif');
 heroText(ctx,'SURAU FLORA ROSA  •  PRESINT 11 PUTRAJAYA',66,212,1050,32,navy.white);
 ctx.fillStyle=navy.gold;ctx.fillRect(66,264,135,4);
 // Date column and programme information.
 const rightX=entries.length?914:160,rightW=entries.length?515:1140;
 const center=rightX+rightW/2;
 const rightY=entries.length?326:316;
 let overflow=false;
 heroText(ctx,gregorian,center,rightY,rightW,60,navy.white,'bold','Arial, sans-serif','center');
 heroText(ctx,weekday,center,rightY+77,rightW,36,navy.gold,'bold','Arial, sans-serif','center');
 ctx.fillStyle='rgba(235,204,136,.7)';ctx.fillRect(rightX+20,rightY+135,rightW-40,2);
 heroText(ctx,c.day===0?'30 SYAABAN 1448H':c.day+' RAMADAN 1448H',center,rightY+170,rightW,54,navy.white,'bold','Arial, sans-serif','center');
 if(terawih)heroText(ctx,terawihTitle(c.day,r.length).toUpperCase(),center,rightY+244,rightW,34,navy.gold,'bold','Arial, sans-serif','center');
 let cursor=rightY+(terawih?304:249);
 const other=selected.filter(p=>p.id!=='terawih'&&p.id!=='khas');
 if(other.length){
  const b=block(ctx,other.map(p=>p.label).join('  •  '),center,cursor,rightW-16,26,navy.pale,700,3,'center');
  overflow ||=b.overflow;cursor+=b.height+25;
 }
 if(notes){
  const maxLines=Math.max(1,Math.min(7,Math.floor((944-cursor)/32)));
  const b=block(ctx,notes,center,cursor,rightW-16,26,navy.white,700,maxLines,'center');overflow ||=b.overflow||cursor+b.height>946;
  cursor+=b.height+12;
 }else if(!entries.length){
  const b=block(ctx,'Program belum ditetapkan',center,cursor,rightW-16,30,navy.pale,700,2,'center');overflow ||=b.overflow;
 }
 // Portraits are given most of the left-hand space; no example names or faces are embedded.
 if(entries.length){
  const cols=entries.length<=2?entries.length:entries.length===3?3:3;
  const rows=Math.ceil(entries.length/cols),gap=14,areaX=44,areaY=305,areaW=838,areaH=647;
  const w=(areaW-(cols-1)*gap)/cols,h=(areaH-(rows-1)*gap)/rows;
  for(let i=0;i<entries.length;i++){
   const row=Math.floor(i/cols),col=i%cols,count=Math.min(cols,entries.length-row*cols);
   const x=areaX+(areaW-count*w-(count-1)*gap)/2+col*(w+gap),y=areaY+row*(h+gap);
   const band=rows>1?105:145,ph=h-band;
   heroPortrait(ctx,entries[i],x,y,w,ph+12,images);
   rr(ctx,x,y+ph,w,band,10,'#142b51');ctx.fillStyle=navy.gold;ctx.fillRect(x+8,y+ph,w-16,3);
   const roleSize=rows>1?16:cols===3?19:24,nameSize=rows>1?20:cols===3?24:34;
   const rb=block(ctx,entries[i].role.toUpperCase(),x+w/2,y+ph+11,w-18,roleSize,navy.gold,700,2,'center');
   const nb=block(ctx,entries[i].name.toUpperCase(),x+w/2,y+ph+18+rb.height,w-18,nameSize,navy.white,700,2,'center');
   overflow ||=rb.overflow||nb.overflow||18+rb.height+nb.height>band-3;
  }
 }
 ctx.fillStyle='#06132c';ctx.fillRect(20,977,POSTER_WIDTH-40,53);
 heroText(ctx,'SEMUA DIJEMPUT HADIR',POSTER_WIDTH/2,990,POSTER_WIDTH-100,23,navy.gold,'bold','Arial, sans-serif','center');
 return {overflow,missing:entries.filter(e=>!e.person).length,missingPhotos:entries.filter(e=>e.person&&!images.has(e.person.photo)).length,terawih};
}
// Calendar follows the real Gregorian weekdays even when the start date or length changes.
export function schedulePositions(r:RamadanData,selected:number[]){
 const ordered=[...new Set(selected)].sort((a,b)=>a-b);
 if(!ordered.length)return {rows:0,cells:[] as {day:number;column:number;row:number}[]};
 const first=ordered[0],offset=new Date(dateFor(r.start,first)+'T12:00:00Z').getUTCDay();
 const cells=ordered.map(day=>{const i=offset+day-first;return {day,column:i%7,row:Math.floor(i/7)}});
 return {rows:cells[cells.length-1].row+1,cells};
}
const weekdays=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const calendarColors={white:'#ffffff',green:'#143c32',gold:'#b0862d',goldLine:'#d4c3a0',complete:'#f5f8f1',partial:'#fff8e4',active:'#fcf9ef',red:'#a52436',purple:'#8061a9',muted:'#75857d'};
function calendarPortrait(ctx:CanvasRenderingContext2D,e:Entry,x:number,y:number,size:number,images:Map<string,CanvasImageSource>){
 const source=e.person?.photo?images.get(e.person.photo):undefined;
 ctx.save();ctx.beginPath();ctx.arc(x+size/2,y+size/2,size/2-1,0,Math.PI*2);ctx.clip();ctx.fillStyle=colors.pale;ctx.fillRect(x,y,size,size);
 if(source)cover(ctx,source,x,y,size,size);
 else text(ctx,e.name.split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase(),x+size/2,y+size*.28,size*.37,calendarColors.green,700,'center');
 ctx.restore();ctx.beginPath();ctx.arc(x+size/2,y+size/2,size/2-1,0,Math.PI*2);ctx.strokeStyle=calendarColors.gold;ctx.lineWidth=1.5;ctx.stroke();
}
function calendarHeading(ctx:CanvasRenderingContext2D,r:RamadanData,days:number[],logo?:CanvasImageSource){
 ctx.fillStyle='#fff';ctx.fillRect(0,0,POSTER_WIDTH,POSTER_HEIGHT);
 ctx.fillStyle=calendarColors.green;ctx.fillRect(0,0,POSTER_WIDTH,3);
 if(logo){const img=logo as HTMLImageElement,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(iw&&ih){const scale=Math.min(125/iw,108/ih);ctx.drawImage(logo,34+(125-iw*scale)/2,20+(108-ih*scale)/2,iw*scale,ih*scale)}}
 const x=logo?182:40;
 const titleSize=heroText(ctx,'Jadual Ramadan',x,28,680,64,calendarColors.green,'normal','Georgia, serif');
 ctx.font='normal '+titleSize+'px Georgia, serif';const tw=ctx.measureText('Jadual Ramadan').width;
 heroText(ctx,'1448H',x+tw+19,28,Math.max(145,1130-x-tw-19),64,calendarColors.gold,'normal','Georgia, serif');
 const short=(day:number)=>new Date(dateFor(r.start,day)+'T12:00:00Z').toLocaleDateString('ms-MY',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
 const start=days[0]??1,end=days[days.length-1]??r.length;
 heroText(ctx,short(start)+'  –  '+short(end),x,104,1000,21,colors.muted,'normal','Arial, sans-serif');
 heroText(ctx,'Surau Flora Rosa',1447,37,280,25,calendarColors.green,'bold','Arial, sans-serif','right');
 heroText(ctx,'Presint 11, Putrajaya',1447,71,280,20,calendarColors.green,'normal','Arial, sans-serif','right');
}
function legend(ctx:CanvasRenderingContext2D){
 const list=[{c:colors.green,label:'Imam & bilal lengkap'},{c:'#dfb850',label:'Seorang diisi'},{c:'#ffffff',label:'Kosong'},{c:calendarColors.red,label:'Tazkirah'},{c:calendarColors.purple,label:'10 malam terakhir'}];
 let x=32;
 for(const item of list){rr(ctx,x,988,14,14,3,item.c,calendarColors.goldLine);text(ctx,item.label,x+20,985,13,colors.ink,600);ctx.font=font(13,600);x+=ctx.measureText(item.label).width+42;}
 text(ctx,'Semua dijemput hadir.',1450,986,16,calendarColors.gold,700,'right');
 text(ctx,'Tertakluk kepada tarikh rasmi Ramadan dan pengesahan AJK.',32,1020,13,colors.muted);
 text(ctx,'Surau Flora Rosa  •  2027M / 1448H',1450,1020,13,colors.muted,600,'right');
}
function scheduleCell(ctx:CanvasRenderingContext2D,r:RamadanData,d:number,x:number,y:number,w:number,h:number,detail:boolean,images:Map<string,CanvasImageSource>){
 const status=dayStatus(r,d),entries=dayEntries(r,d),notes=r.notes[d]?.trim()||'',remark=r.tazkirah?.[d]?.trim()||'';
 const bg=status.status==='complete'?calendarColors.complete:status.status==='partial'?calendarColors.partial:entries.length||notes||remark?calendarColors.active:calendarColors.white;
 ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=calendarColors.goldLine;ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);
 if(status.lastTen){ctx.fillStyle=calendarColors.purple;ctx.fillRect(x+1,y+1,w-2,4)}
 const dayDate=new Date(dateFor(r.start,d)+'T12:00:00Z');
 const shortDate=dayDate.toLocaleDateString('ms-MY',{day:'numeric',month:'short',timeZone:'UTC'});
 const head=detail?65:43;
 const pad=detail?12:7;
 if(d===0){heroText(ctx,'30 Syaaban · Mlm 1',x+pad,y+8,w-2*pad-26,detail?25:16,calendarColors.green,'normal','Georgia, serif');text(ctx,shortDate,x+pad,y+(detail?34:26),detail?18:13,colors.muted,600)}
 else{
  ctx.font='normal '+(detail?38:30)+'px Georgia, serif';const numWidth=ctx.measureText(String(d)).width;
  heroText(ctx,String(d),x+pad,y+6,detail?70:50,detail?38:30,entries.length||notes?calendarColors.green:calendarColors.muted,'normal','Georgia, serif');
  text(ctx,shortDate,x+pad+numWidth+10,y+(detail?16:12),detail?20:15,colors.muted,600);
 }
 if(detail)text(ctx,weekdays[dayDate.getUTCDay()],x+w-pad,y+43,17,calendarColors.green,600,'right');
 let dotX=x+w-pad-6,dotY=y+12;
 if(status.tazkirah){ctx.beginPath();ctx.arc(dotX,dotY+5,5,0,Math.PI*2);ctx.fillStyle=calendarColors.red;ctx.fill();dotX-=15;}
 ctx.beginPath();ctx.arc(dotX,dotY+5,5,0,Math.PI*2);ctx.fillStyle=status.status==='complete'?colors.green:status.status==='partial'?'#dfb850':'#ffffff';ctx.fill();ctx.strokeStyle=calendarColors.goldLine;ctx.lineWidth=.8;ctx.stroke();
 let cursor=y+head,bottom=y+h-7;
 const actualNotes=[notes,remark].filter(Boolean);
 const missing=entries.filter(e=>!e.person?.photo||!images.has(e.person.photo)).length;
 let overflow=false;
 // Layout the rows as a unit before drawing; photos never replace the full name.
 const options=detail?[[25,16,70,15],[21,15,56,14],[18,13,43,13],[15,11,35,12]]:[[16,11.5,36,11.5],[14,10.5,31,10.5],[12.5,9.5,27,10],[11,9,23,9]];
 let chosen=options[options.length-1],fits=false;
 for(const option of options){
  const [nameSize,roleSize,ph,noteSize]=option,nameW=w-2*pad-ph-8;
  const rowHeights=entries.map(e=>Math.max(ph+3,roleSize*1.22+lines(ctx,e.name,nameW,nameSize,700).length*nameSize*1.22+4));
  const noteHeight=actualNotes.reduce((sum,n)=>sum+lines(ctx,n,w-2*pad,noteSize,600).length*noteSize*1.22+3,0);
  const total=rowHeights.reduce((sum,v)=>sum+v,0)+noteHeight;
  chosen=option;
  if(total<=bottom-cursor){fits=true;break}
 }
 const [nameSize,roleSize,ph,noteSize]=chosen,nameW=w-2*pad-ph-8;
 if(!fits)overflow=true;
 for(const e of entries){
  const nameLines=lines(ctx,e.name,nameW,nameSize,700);
  const rowH=Math.max(ph+3,roleSize*1.22+nameLines.length*nameSize*1.22+4);
  if(cursor+rowH>bottom){overflow=true;break}
  const roleColor=e.role==='Penceramah Tazkirah Terawih'?calendarColors.red:e.role==='Imam Qiamullail'||e.role==='Penceramah Kuliah Subuh'?'#87671b':calendarColors.green;
  heroText(ctx,shortRole[e.role],x+pad,cursor,nameW,roleSize,roleColor,'bold');
  block(ctx,e.name,x+pad,cursor+roleSize*1.22,nameW,nameSize,calendarColors.green,700,nameLines.length);
  calendarPortrait(ctx,e,x+w-pad-ph,cursor,ph,images);
  cursor+=rowH;
 }
 for(let k=0;k<actualNotes.length;k++){
  const n=actualNotes[k],nLines=lines(ctx,n,w-2*pad,noteSize,600),nh=nLines.length*noteSize*1.22+3;
  if(cursor+nh>bottom){overflow=true;break}
  block(ctx,n,x+pad,cursor,w-2*pad,noteSize,n===remark||(/tazkirah/i.test(n)&&status.tazkirah)?calendarColors.red:calendarColors.green,600,nLines.length);cursor+=nh;
 }
 return {overflow,missing};
}
function schedule(ctx:CanvasRenderingContext2D,r:RamadanData,c:Extract<PosterConfig,{mode:'schedule'}>,images:Map<string,CanvasImageSource>,logo?:CanvasImageSource){
 const ordered=[...new Set(c.days)].sort((a,b)=>a-b);
 calendarHeading(ctx,r,ordered,logo);
 let overflow=false,missing=0;
 const margin=32,gridW=POSTER_WIDTH-2*margin,gridBottom=974;
 if(c.detail){
  const cols=Math.min(4,Math.max(1,ordered.length)),rows=Math.max(1,Math.ceil(ordered.length/cols)),top=156,w=gridW/cols,h=(gridBottom-top)/rows;
  for(let i=0;i<rows*cols;i++){const x=margin+(i%cols)*w,y=top+Math.floor(i/cols)*h;if(i<ordered.length){const q=scheduleCell(ctx,r,ordered[i],x,y,w,h,true,images);overflow ||=q.overflow;missing+=q.missing}else{ctx.strokeStyle=calendarColors.goldLine;ctx.lineWidth=1;ctx.strokeRect(x,y,w,h)}}
 }else{
  const {rows,cells}=schedulePositions(r,ordered),cols=7,top=177,w=gridW/cols,h=(gridBottom-top)/Math.max(rows,1);
  rr(ctx,margin,137,gridW,40,5,calendarColors.green);
  weekdays.forEach((value,i)=>text(ctx,value,margin+i*w+w/2,147,19,'#f7e7b5',700,'center'));
  for(let i=0;i<Math.max(rows,1)*cols;i++){const x=margin+(i%cols)*w,y=top+Math.floor(i/cols)*h;ctx.strokeStyle=calendarColors.goldLine;ctx.lineWidth=1;ctx.strokeRect(x,y,w,h)}
  for(const cell of cells){const q=scheduleCell(ctx,r,cell.day,margin+cell.column*w,top+cell.row*h,w,h,false,images);overflow ||=q.overflow;missing+=q.missing}
 }
 legend(ctx);
 return {overflow,missing,missingPhotos:missing,terawih:false};
}
export function drawPoster(ctx:CanvasRenderingContext2D,r:RamadanData,config:PosterConfig,images:Map<string,CanvasImageSource>,logoSrc=''){
 const logo=logoSrc?images.get(logoSrc):undefined;
 return config.mode==='daily'?(config.theme==='classic'?dailyClassic(ctx,r,config,images,logo):dailyBlue(ctx,r,config,images,logo)):schedule(ctx,r,config,images,logo);
}
