/// <reference types="vite/client" />
import {FilesetResolver,ImageSegmenter} from '@mediapipe/tasks-vision';
import simdLoader from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url';
import simdBinary from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url';
import basicLoader from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.js?url';
import basicBinary from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.wasm?url';
import {mainForeground} from './photoMask';

let engine:Promise<ImageSegmenter>|undefined;
const absolute=(url:string)=>new URL(url,document.baseURI).href;
function getEngine(){
 return engine??=(async()=>{const simd=await FilesetResolver.isSimdSupported();return ImageSegmenter.createFromOptions({wasmLoaderPath:absolute(simd?simdLoader:basicLoader),wasmBinaryPath:absolute(simd?simdBinary:basicBinary)},{baseOptions:{modelAssetPath:absolute(import.meta.env.BASE_URL+'models/selfie_segmenter.tflite'),delegate:'CPU'},runningMode:'IMAGE',outputCategoryMask:false,outputConfidenceMasks:true});})().catch(e=>{engine=undefined;throw e;});
}
function canvas(w:number,h:number){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Browser tidak menyokong pemprosesan gambar.');return {c,ctx};}
export async function preparePersonPhoto(source:File|string,progress:(s:string)=>void=()=>{}){
 const url=typeof source==='string'?source:URL.createObjectURL(source);
 try{
  const img=new Image();img.src=url;try{await img.decode();}catch{throw Error('Gambar tidak dapat dibaca. Gunakan fail JPG, PNG atau WebP yang sah.');}
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Gambar tidak dapat dibaca.');
  const ratio=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
  const w=Math.max(1,Math.round(img.naturalWidth*ratio)),h=Math.max(1,Math.round(img.naturalHeight*ratio));const {c,ctx}=canvas(w,h);ctx.drawImage(img,0,0,w,h);
  const original=c.toDataURL('image/jpeg',.82);
  progress('Memuatkan model pengasingan latar…');
  let model:ImageSegmenter;
  try{model=await getEngine();}catch{throw Error('Model tidak dapat dimuatkan. Sambung internet pada penggunaan pertama atau cuba browser Chrome / Safari terkini.');}
  progress('Mengesan tubuh dan wajah…');await new Promise<void>(resolve=>setTimeout(resolve,30));
  const infer=(input:HTMLCanvasElement)=>{
   let output:{prob:Float32Array;width:number;height:number}|undefined;
   model.segment(input,result=>{
   const masks=result.confidenceMasks;if(!masks?.length)throw Error('Model tidak menghasilkan topeng individu.');
   const labels=model.getLabels();const person=labels.findIndex(v=>/^(person|foreground)$/i.test(v));
   const m=masks[person>=0&&person<masks.length?person:masks.length-1];output={prob:new Float32Array(m.getAsFloat32Array()),width:m.width,height:m.height};
   });if(!output)throw Error('Tiada individu dikesan.');return output;
  };
  let {prob,width:mw,height:mh}=infer(c);let mask=mainForeground(prob,mw,mh);
  // A tighter second inference gives the lightweight model more detail around the cap,
  // face and clothing. Keep the intersection with the original subject, not new scenery.
  const margin=Math.round(Math.max(w,h)*.065),rx=Math.max(0,Math.floor(mask.left*w/mw)-margin),ry=Math.max(0,Math.floor(mask.top*h/mh)-margin);
  const rw=Math.min(w,Math.ceil((mask.right+1)*w/mw)+margin)-rx,rh=Math.min(h,Math.ceil((mask.bottom+1)*h/mh)+margin)-ry;
  if(rw>30&&rh>30&&rw*rh<w*h*.9){
   progress('Memperkemas tepi tubuh dan wajah…');await new Promise<void>(resolve=>setTimeout(resolve,20));
   try{const crop=canvas(rw,rh);crop.ctx.drawImage(c,rx,ry,rw,rh,0,0,rw,rh);const refined=infer(crop.c),combined=new Float32Array(prob.length);
    for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){
     const ox=(x+.5)*w/mw-rx,oy=(y+.5)*h/mh-ry,i=y*mw+x;if(ox<0||oy<0||ox>=rw||oy>=rh)continue;
     const mx=Math.min(refined.width-1,Math.floor(ox/rw*refined.width)),my=Math.min(refined.height-1,Math.floor(oy/rh*refined.height));
     combined[i]=Math.min(prob[i],refined.prob[my*refined.width+mx]);
    }
    const candidate=mainForeground(combined,mw,mh);const originalArea=mask.alpha.reduce((s,v)=>s+v,0),newArea=candidate.alpha.reduce((s,v)=>s+v,0);if(newArea>=originalArea*.86)mask=candidate;
   }catch{/* Preserve the first valid extraction if the refinement is uncertain. */}
  }
  const {c:matte,ctx:mctx}=canvas(mw,mh);const pixels=mctx.createImageData(mw,mh);for(let i=0;i<mask.alpha.length;i++){pixels.data[i*4]=255;pixels.data[i*4+1]=255;pixels.data[i*4+2]=255;pixels.data[i*4+3]=mask.alpha[i];}mctx.putImageData(pixels,0,0);
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(matte,0,0,w,h);ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';
  // Crop excessive empty area, retain all detected body parts and leave a white margin.
  const left=Math.max(0,Math.floor(mask.left*w/mw)),top=Math.max(0,Math.floor(mask.top*h/mh));
  const right=Math.min(w,Math.ceil((mask.right+1)*w/mw)),bottom=Math.min(h,Math.ceil((mask.bottom+1)*h/mh));
  const sw=right-left,sh=bottom-top,pad=Math.max(8,Math.round(Math.max(sw,sh)*.045));const scale=Math.min(1,900/Math.max(sw+2*pad,sh+2*pad));
  const out=canvas(Math.max(1,Math.round((sw+2*pad)*scale)),Math.max(1,Math.round((sh+2*pad)*scale)));
  out.ctx.fillStyle='#fff';out.ctx.fillRect(0,0,out.c.width,out.c.height);out.ctx.drawImage(c,left,top,sw,sh,pad*scale,pad*scale,sw*scale,sh*scale);
  // Opaque image ensures a white background in every poster export and backup.
  let photo=out.c.toDataURL('image/webp',.87);if(!photo.startsWith('data:image/webp'))photo=out.c.toDataURL('image/jpeg',.87);
  return {original,photo};
 }finally{if(typeof source!=='string')URL.revokeObjectURL(url);}
}
