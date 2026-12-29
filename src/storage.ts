// Deduplicate portraits appearing in multiple monthly snapshots while preserving V1 backup compatibility.
export function pack(value:unknown):string {
  const images:string[]=[];const index=new Map<string,number>();
  const payload=JSON.stringify(value,(key,val)=>{
    if((key!=='photo'&&key!=='avatarPhoto')||typeof val!=='string'||!val.startsWith('data:image/'))return val;
    let i=index.get(val);if(i===undefined){i=images.length;images.push(val);index.set(val,i);}
    return {__sfrPhoto:i};
  });
  return JSON.stringify({format:'sfr-local-2',images,payload:JSON.parse(payload)});
}
export function unpack(raw:string):unknown {
  const value=JSON.parse(raw);
  if(value?.format!=='sfr-local-2')return value;
  if(!Array.isArray(value.images)||!value.payload)throw Error('Invalid storage');
  return JSON.parse(JSON.stringify(value.payload),(k,v)=>{
    if((k==='photo'||k==='avatarPhoto')&&v&&typeof v==='object'&&Number.isInteger(v.__sfrPhoto)){
      const image=value.images[v.__sfrPhoto];if(typeof image!=='string')throw Error('Missing picture');return image;
    }
    return v;
  });
}
