export type Foreground = {alpha: Uint8ClampedArray; left:number; top:number; right:number; bottom:number};

/** Keep the main connected subject, not small people or objects in the background. */
export function mainForeground(prob:Float32Array,width:number,height:number):Foreground {
 const size=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||prob.length!==size)throw Error('Topeng gambar tidak sah.');
 const labels=new Int32Array(size),queue=new Int32Array(size);
 let label=0,best=0,bestScore=0,bestCount=0;
 for(let i=0;i<size;i++){
  if(labels[i]||!(prob[i]>=.47))continue;
  label++;let head=0,tail=1,sumX=0;queue[0]=i;labels[i]=label;
  while(head<tail){const at=queue[head++],x=at%width,y=Math.floor(at/width);sumX+=x;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=width||ny>=height)continue;
    const j=ny*width+nx;if(!labels[j]&&prob[j]>=.47){labels[j]=label;queue[tail++]=j;}
   }
  }
  const distance=Math.abs(sumX/tail-width/2)/(width/2),score=tail*(1-.22*distance);
  if(score>bestScore){bestScore=score;best=label;bestCount=tail;}
 }
 if(!best||bestCount<size*.018||bestCount>size*.985)throw Error('Individu utama tidak dapat dikenal pasti dengan yakin. Cuba gambar seorang petugas yang lebih jelas.');
 const alpha=new Uint8ClampedArray(size);let left=width,top=height,right=-1,bottom=-1;
 for(let i=0;i<size;i++){
  const x=i%width,y=Math.floor(i/width);let near=labels[i]===best;
  if(!near&&prob[i]>.22){for(let dy=-1;dy<=1&&!near;dy++)for(let dx=-1;dx<=1;dx++){
   const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<width&&ny<height&&labels[ny*width+nx]===best){near=true;break;}
  }}
  if(!near)continue;const t=Math.max(0,Math.min(1,(prob[i]-.22)/.60));alpha[i]=Math.round(255*t*t*(3-2*t));
  if(alpha[i]>20){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
 }
 if(right<left||bottom<top)throw Error('Tiada tubuh yang dikesan.');
 return {alpha,left,top,right,bottom};
}
