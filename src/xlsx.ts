import {unzipSync,strFromU8} from 'fflate';
export type Sheet={name:string;rows:string[][]};
const elements=(node:Document|Element,tag:string)=>Array.from(node.getElementsByTagNameNS('*',tag));
function parseXml(src:Uint8Array|undefined){
 if(!src)throw Error('Komponen fail Excel tidak dijumpai.');
 const doc=new DOMParser().parseFromString(strFromU8(src),'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw Error('XML Excel tidak sah.');
 return doc;
}
const columnIndex=(r:string)=>{let i=0;for(const c of r.match(/^[A-Z]+/)?.[0]??'A')i=i*26+c.charCodeAt(0)-64;return i-1};
export function readXlsx(bytes:ArrayBuffer):Sheet[]{
 if(bytes.byteLength>10*1024*1024)throw Error('Fail Excel melebihi 10 MB.');
 let expanded=0;
 const files=unzipSync(new Uint8Array(bytes),{filter:f=>{
  if(!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(f.name))return false;
  expanded+=f.originalSize;if(expanded>30*1024*1024)throw Error('Kandungan Excel terlalu besar.');return true;
 }});
 const workbook=parseXml(files['xl/workbook.xml']);
 const rels=parseXml(files['xl/_rels/workbook.xml.rels']);
 const relations=new Map(elements(rels,'Relationship').map(x=>[x.getAttribute('Id'),x.getAttribute('Target')??'']));
 const shared=files['xl/sharedStrings.xml']?elements(parseXml(files['xl/sharedStrings.xml']),'si').map(si=>elements(si,'t').map(t=>t.textContent??'').join('')):[];
 const sheets:Sheet[]=[];
 for(const s of elements(workbook,'sheet')){
  const target=relations.get(s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')??s.getAttribute('r:id'));
  if(!target)continue;
  const path=target.startsWith('/')?target.slice(1):'xl/'+target;
  if(!files[path])continue;
  const doc=parseXml(files[path]),rows:string[][]=[];
  for(const row of elements(doc,'row')){
   const rowNum=Number(row.getAttribute('r'))||rows.length+1;if(rowNum>10000)throw Error('Lembaran melebihi 10,000 baris.');
   const values:string[]=[];
   for(const cell of elements(row,'c')){
    const i=columnIndex(cell.getAttribute('r')??'A');if(i>200)continue;
    const t=cell.getAttribute('t'),v=elements(cell,'v')[0]?.textContent??'';
    values[i]=t==='s'?shared[Number(v)]??'':t==='inlineStr'?elements(cell,'t').map(t=>t.textContent??'').join(''):v;
   }
   rows[rowNum-1]=Array.from(values,v=>v??'');
  }
  sheets.push({name:s.getAttribute('name')??'Sheet',rows:Array.from(rows,r=>r??[])});
 }
 if(!sheets.length)throw Error('Tiada lembaran Excel dapat dibaca.');
 return sheets;
}
