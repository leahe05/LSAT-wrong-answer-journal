// Reads LSAT screenshots in the browser with Tesseract. Nothing is sent anywhere.
{
let wk;
const url=p=>new URL('ocr/'+p,document.baseURI).href;
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('load '+src));document.head.append(s)});
async function worker(onp){
  if(!window.Tesseract)await load(url('tesseract.min.js'));
  const r=await fetch(url('eng.txt'));if(!r.ok)throw Error('language file '+r.status);
  const data=Uint8Array.from(atob((await r.text()).trim()),c=>c.charCodeAt(0));
  const make=(workerPath,corePath)=>Tesseract.createWorker([{code:'eng',data}],1,{workerPath,corePath,workerBlobURL:false,cacheMethod:'none',logger:m=>m.status==='recognizing text'&&onp.f?.(m.progress),errorHandler(){}});
  const limit=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('slow')),ms))]);
  try{return await limit(make(url('worker.min.js'),url('core.wasm.js')),45000)}
  catch{const b=async p=>URL.createObjectURL(new Blob([await(await fetch(url(p))).text()],{type:'text/javascript'}));return limit(make(await b('worker.min.js'),await b('core.wasm.js')+'#.js'),45000)}
}
const prog={};
// small screenshots read much better enlarged; dark ones are flipped
async function prep(f){const b=await createImageBitmap(f),k=Math.min(3,Math.max(1,2200/b.width),Math.sqrt(9e6/(b.width*b.height))),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);
  const d=x.getImageData(0,0,c.width,c.height),a=d.data;let s=0,n=0;for(let i=0;i<a.length;i+=4){const g=a[i]*.3+a[i+1]*.59+a[i+2]*.11;a[i]=a[i+1]=a[i+2]=g;s+=g;n++}if(s/n<110)for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=255-a[i];x.putImageData(d,0,0);return c}
const med=xs=>xs.length?[...xs].sort((a,b)=>a-b)[xs.length>>1]:0;
function segs(blocks,low=10){const out=[];for(const b of blocks||[])for(const p of b.paragraphs)for(const l of p.lines){let cur=null;for(const w of l.words){if(!w.text.trim()||w.confidence<low||/^[|¦]+$/.test(w.text))continue;const h=l.bbox.y1-l.bbox.y0;if(!cur||w.bbox.x0-cur.x1>2.6*h){cur={t:'',x0:w.bbox.x0,ys:[],x1:0};out.push(cur)}cur.t+=(cur.t?' ':'')+w.text;cur.x1=w.bbox.x1;if(/[a-z]{2}/i.test(w.text)||!cur.ys.length)cur.ys.push([w.bbox.y0,w.bbox.y1])}}return out.filter(s=>/[a-z0-9]/i.test(s.t)).map(s=>{const g=s.ys.length>1?s.ys.slice(s.ys.length>2?1:0):s.ys;return{...s,y0:med(g.map(y=>y[0])),y1:med(g.map(y=>y[1]))}})}
// passage or argument on the left, question on the right: look for the empty strip between them
function split(c){const W=c.width,H=c.height,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,st=2,hist={};for(let i=0;i<d.length;i+=4*97)hist[d[i]>>3]=(hist[d[i]>>3]||0)+1;const bg=(+Object.entries(hist).sort((a,b)=>b[1]-a[1])[0][0])*8+4,n=Math.ceil(H/st),blank=[];
  for(let x=0;x<W;x++){let k=0;for(let y=0;y<H;y+=st)if(Math.abs(d[(y*W+x)*4]-bg)>60)k++;blank.push(k<n*.02||k>n*.6)}
  let best=null,a=-1;for(let x=0;x<=W;x++){if(x<W&&blank[x]){if(a<0)a=x}else if(a>=0){const m=(a+x)/2;if(m>W*.25&&m<W*.75&&x-a>W*.02&&(!best||x-a>best[1]-best[0]))best=[a,x];a=-1}}
  if(!best)return[c];const mid=Math.round((best[0]+best[1])/2);return[[0,mid],[mid,W]].map(([p,q])=>{const o=document.createElement('canvas'),pad=20;o.width=q-p+pad*2;o.height=H;const x=o.getContext('2d');x.fillStyle=`rgb(${bg},${bg},${bg})`;x.fillRect(0,0,o.width,H);x.drawImage(c,p,0,q-p,H,pad,0,q-p,H);return o})}
function rows(a){a.sort((p,q)=>p.y0-q.y0);const r=[];for(const l of a){const m=r.at(-1),mid=(l.y0+l.y1)/2;if(m&&mid<m.y1&&mid>m.y0){const f=l.x0<m.x0;m.t=f?l.t+' '+m.t:m.t+' '+l.t;m.x0=Math.min(m.x0,l.x0);m.x1=Math.max(m.x1,l.x1);m.y1=Math.max(m.y1,l.y1)}else r.push({...l})}return r}
function paras(ls,ch){if(!ls.length)return[];const step=[];for(let i=1;i<ls.length;i++)step.push(ls[i].y0-ls[i-1].y1);const h=med(ls.map(l=>l.y1-l.y0)),so=[...step].sort((a,b)=>a-b),low=ch&&ls.length<13&&so.length&&so.at(-1)<so[0]*1.35&&so[0]>h?0:so[Math.floor(step.length*.1)]||0,out=[[ls[0]]];for(let i=1;i<ls.length;i++)step[i-1]>low+h*.42?out.push([ls[i]]):out.at(-1).push(ls[i]);return out}
const join=ls=>ls.map(l=>l.t).join(' ').replace(/(\w)- (?=[a-z])/g,'$1-').replace(/\s+/g,' ').replace(/\|/g,'I').replace(/\s*—\s*/g,'—').replace(/\b(passage [AB])[il1I]s\b/gi,'$1 is').trim(),full=ls=>paras(ls).map(join).join('\n\n');
const MK=/^[^\w]{0,2}([A-E])\s?[)\].:}]\s*(?=\S)/,JUNK=/^(?:[^\w\s"“'‘]{1,3}|[(\[]?[A-EO0QG®©@]{1,2}[)\].}]|[B-Eb-eOo0QG®©@]|[(\[]\w{1,2}[)\]])\s+(?=\S)/;
function choices(ls){ // 1: lines that open with A) ... E)
  let at=[],want=0;ls.forEach((l,i)=>{const m=l.t.match(MK);if(!m)return;const k='ABCDE'.indexOf(m[1]);if(k===want||(at.length&&k===want+1&&k<5)){at.push([i,k]);want=k+1}});
  if(at.length>=4&&at[0][1]===0){const c=['','','','',''];at.forEach(([i,k],n)=>{const part=ls.slice(i,at[n+1]?.[0]??ls.length);const ps=n===at.length-1?paras(part)[0]:part;c[k]=join(ps).replace(MK,'')});return{pre:ls.slice(0,at[0][0]),c}}
  // 2: five separate blocks after the question
  const p=paras(ls,true);if(p.length>=6){let s=-1;p.forEach((g,i)=>{if(p.length-i-1>=5&&/\?$|(which one|following|except|argument|author|passage|because|that|it|is)[:.]?$/i.test(join(g)))s=i});if(s<0)s=p.length-6;const five=p.slice(s+1,s+6).map(join),j=five.filter(t=>JUNK.test(t)).length;return{pre:p.slice(0,s+1).flat(),c:five.map((t,i)=>j>=2?t.replace(JUNK,'').replace(RegExp('^'+'ABCDE'[i]+'\\s+(?=[a-z])'),''):t)}}
  return null}
// ---- LawHub's section review page, whole window or just the panel
const isBlue=(r,g,b)=>b>246&&r>228&&r<246&&g>236&&g<251&&b-r>6; // explanation box
const isGreen=(r,g,b)=>g>240&&g-r>14&&g-b>8&&r>190,isPink=(r,g,b)=>r>244&&g<236&&b<238&&g>200&&r-g>14; // answer tags
function runs(ok,n,min){const o=[];let a=-1;for(let i=0;i<=n;i++){if(i<n&&ok(i)){if(a<0)a=i}else if(a>=0){if(i-a>=min)o.push([a,i]);a=-1}}return o}
const fuse=(rs,gap)=>rs.reduce((o,q)=>{const l=o.at(-1);l&&q[0]-l[1]<=gap?l[1]=q[1]:o.push([...q]);return o},[]);
// A zoomed-out page is as wide as before but everything on it is smaller, so try a few sizes and keep the one that finds the most.
function lawhub(cv){const W=cv.width,H=cv.height,d=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data;let best=null,top=0;for(const z of[1,.8,.67,.5,.4,.33,.25]){const L=reviewAt(W,H,d,W/1600*z);if(!L)continue;const hit=L.divs.filter(v=>L.tags.some(t=>(t.y0+t.y1)/2>v[0]-6&&(t.y0+t.y1)/2<v[1]+6)).length,n=hit*3+Math.min(L.boxes.length,5)-Math.abs(L.divs.length-hit);if(n>top){top=n;best=L}}
  // the answer tags are always the same height, so they give the exact size
  return best&&(reviewAt(W,H,d,med(best.tags.map(t=>t.y1-t.y0))/33)||best)}
function reviewAt(W,H,d,u){const at=(x,y)=>{const i=(y*W+x)*4;return[d[i],d[i+1],d[i+2]]};
  // answer tags
  const tag=new Uint8Array(W*H);for(let i=0,p=0;p<W*H;p++,i+=4)tag[p]=isGreen(d[i],d[i+1],d[i+2])?1:isPink(d[i],d[i+1],d[i+2])?2:0;
  const rowsHit=fuse(runs(y=>{let k=0;for(let x=Math.floor(W*.3);x<W;x++)if(tag[y*W+x])k++;return k>Math.min(12,14*u)},H,2),Math.ceil(7*u)).filter(q=>q[1]-q[0]>=14*u),tags=[];
  for(const[y0,y1]of rowsHit){const cols=fuse(runs(x=>{let k=0;for(let y=y0;y<y1;y++)if(tag[y*W+x])k++;return k>(y1-y0)*.3},W,2),Math.ceil(14*u)).filter(q=>q[1]-q[0]>30*u);if(!cols.length)continue;const x0=cols[0][0],x1=cols.at(-1)[1],w=x1-x0,h=y1-y0;if(w/h<1.4||w/h>7||w>W*.35)continue;let g=0,p=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const t=tag[y*W+x];t===1?g++:t===2&&p++}if((g+p)/(w*h)<.35)continue;tags.push({x0,x1,y0,y1,ok:g>p,sel:w/h>3})}
  if(!tags.length)return null;
  const right=med(tags.map(t=>t.x1));
  // the thin line between each letter and its choice
  const line=x=>runs(y=>{const[a,b,c]=at(x,y),v=(a+b+c)/3;if(v>247||v<195||Math.max(a,b,c)-Math.min(a,b,c)>14)return false;const l=at(Math.max(0,x-4),y),r=at(Math.min(W-1,x+4),y);return Math.min(...l)>v+4&&Math.min(...r)>v+4},H,Math.max(9,Math.min(18,20*u)));
  let best=null;for(let x=Math.floor(right*.4);x<right-60;x++){const ls=line(x).filter(l=>tags.some(t=>(t.y0+t.y1)/2>l[0]-6&&(t.y0+t.y1)/2<l[1]+6)),n=ls.reduce((s,l)=>s+l[1]-l[0],0);if(ls.length&&(!best||n>best.n))best={x,n}}
  if(!best)return null;const dx=best.x;let divs=line(dx).filter(l=>tags.some(t=>(t.y0+t.y1)/2>l[0]-6&&(t.y0+t.y1)/2<l[1]+6)||l[1]-l[0]>28*u);if(!divs.length)return null;
  // panel edges
  let side=0;const navy=x=>{let k=0,n=0;for(let y=Math.floor(H*.45);y<H*.85;y+=3){n++;if(Math.max(...at(x,y))<90)k++}return k/n>.45};for(let x=0;x<W*.35;x++)if(navy(x))side=x+1;if(side)side+=2;
  const wide=y=>{let k=0,n=0;for(let x=side+Math.floor((W-side)*.06);x<side+(right-side)*.97;x+=2){n++;if(Math.min(...at(x,y))<240)k++}return k/n>.8};
  let top=0,bot=H;const bars=runs(wide,H,Math.max(u<.9?1:3,Math.round(3*u))).filter(b=>b[1]<divs[0][0]+30&&b[1]-b[0]<16*u+4);if(bars.length)top=bars.at(-1)[1]+1;
  const next=runs(y=>{let k=0;for(let x=Math.floor(W*.5);x<W;x++){const[r,g,b]=at(x,y);if(b>140&&b<185&&r<60&&g>75&&g<128)k++}return k>30*u},H,Math.min(8,Math.ceil(10*u))).filter(b=>b[0]>divs.at(-1)[0]);if(next.length){bot=next.at(-1)[0]-2;for(let y=bot;y>bot-70*u&&y>0;y--){let k=0,n=0;for(let x=Math.floor(side+(W-side)*.04);x<right;x+=3){n++;if(Math.min(...at(x,y))<250)k++}if(k/n>.85){bot=y-1;break}}}
  divs=divs.filter(l=>l[1]>top&&l[0]<bot);
  // explanation boxes
  const bx=Math.floor(right-Math.max(2,(right-dx)*.006)),bn=Math.max(3,Math.round(6*u)),boxes=fuse(runs(y=>{let k=0;for(let i=1;i<=bn;i++)if(isBlue(...at(bx-i,y)))k++;return k>bn/2},H,2),Math.max(5,Math.round(12*u))).filter(b=>b[1]-b[0]>=14*u&&b[1]>top&&b[0]<bot);
  // gutter between the argument and the question
  const ink=x=>{let k=0;for(let y=top;y<bot;y+=2)if(Math.min(...at(x,y))<200)k++;return k>1};
  const gut=runs(x=>x>side+(W-side)*.12&&x<dx-24*u&&!ink(x),W,Math.round(8*u)).filter(g=>{let k=0;for(let y=top;y<bot;y+=9)if(isBlue(...at(Math.round((g[0]+g[1])/2),y)))k++;return k<2}).filter(g=>g[1]>dx-(right-dx)*.75);
  const cut=gut.length?gut.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0]:null;
  return{u,W,H,top,bot,side,dx,right,divs,boxes,tags,cut:cut?Math.round((cut[0]+cut[1])/2):Math.round(dx-110*u)}}
// Other sites keep everything in a column with wide white margins. Cut those off so the sizes below still fit.
function trim(cv){const W=cv.width,H=cv.height,d=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,full=x=>{let k=0;for(let y=0;y<H;y+=2){const i=(y*W+x)*4;if(Math.min(d[i],d[i+1],d[i+2])<245)k++}return k>H*.03};
  let a=0,b=W-1;while(a<b&&!full(a))a++;while(b>a&&!full(b))b--;const pad=Math.round(W*.01);a=Math.max(0,a-pad);b=Math.min(W,b+pad);if(b-a>W*.92||b-a<W*.3)return null;
  const c=document.createElement('canvas');c.width=b-a;c.height=H;c.getContext('2d',{willReadFrequently:true}).drawImage(cv,-a,0);return c}
// ---- LawHub's test page: each answer sits in its own shaded box, with the letter to its left
function testPage(cv){const W=cv.width,H=cv.height,d=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,at=(x,y)=>{const i=(y*W+x)*4;return[d[i],d[i+1],d[i+2]]},u=W/1600;
  const shade=(x,y)=>{const[r,g,b]=at(x,y),lo=Math.min(r,g,b),hi=Math.max(r,g,b);return lo>=228&&lo<=250&&hi-lo<=6};
  // rows where a long stretch of the right half is lightly shaded
  const span=y=>{let a=-1,z=-1,k=0;for(let x=Math.floor(W*.35);x<W;x+=2)if(shade(x,y)){if(a<0)a=x;z=x;k++}return{a,z,k:k*2}};
  const hit=runs(y=>span(y).k>W*.2,H,Math.max(12,Math.round(12*u)));if(hit.length<2)return null;
  // left and right edges of each box: columns shaded for most of its height
  const edges=hit.map(([y0,y1])=>{const cols=fuse(runs(x=>{let k=0,n=0;for(let y=y0+2;y<y1-2;y+=2){n++;if(shade(x,y))k++}return k/n>.45},W,2),Math.ceil(24*u)).filter(c=>c[1]-c[0]>W*.2).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));return cols[0]?{y0,y1,x0:cols[0][0],x1:cols[0][1]}:null}).filter(Boolean);
  const bx0=med(edges.map(e=>e.x0)),mx1=med(edges.map(e=>e.x1)),same=edges.filter(e=>Math.abs(e.x0-bx0)<14*u&&Math.abs(e.x1-mx1)<48*u),bx1=Math.min(...same.map(e=>e.x1)); // a scrollbar can look like part of a box
  if(same.length<2||bx0<W*.35)return null;
  // now look again for boxes of any colour in that column, so a selected answer counts too
  const lum=y=>{const v=[];for(let i=1;i<60;i++){const c=at(Math.round(bx0+(bx1-bx0)*i/60),y);v.push(Math.min(...c))}return med(v)};
  const yA=same[0].y0,yZ=same.at(-1).y1,tall=Math.max(...same.map(e=>e.y1-e.y0)),all=fuse(runs(y=>lum(y)<=250,H,4),1).filter(b=>b[1]-b[0]>=Math.max(12,Math.round(12*u))).filter(b=>b[0]>yA-tall*2.5&&b[1]<yZ+tall*2.5&&b[1]-b[0]<H*.5);
  let divs=all.length>=2?all:same.map(e=>[e.y0,e.y1]);if(divs.length>5)divs=divs.filter(b=>same.some(e=>e.y0<b[1]&&e.y1>b[0])).slice(0,5);
  const wide=y=>{let k=0,n=0;for(let x=Math.floor(W*.06);x<bx1;x+=2){n++;if(Math.min(...at(x,y))<242)k++}return k/n>.8};
  let top=0,bot=H;const bars=runs(wide,H,2).filter(b=>b[1]<divs[0][0]&&b[1]-b[0]<16*u+4);if(bars.length)top=bars.at(-1)[1]+1;
  const next=runs(y=>{let k=0;for(let x=Math.floor(W*.4);x<W;x++){const[r,g,b]=at(x,y);if(b>125&&b<200&&r<90&&g>70&&g<140&&b-r>50)k++}return k>12*u},H,6).filter(b=>b[0]>divs.at(-1)[1]);if(next.length)bot=next[0][0]-4;
  // an answer that runs into the bottom frame is cut off
  const line2=y=>{let k=0,n=0;for(let x=Math.floor(W*.06);x<bx1;x+=2){n++;if(Math.min(...at(x,y))<250)k++}return k/n>.9};const foot=runs(line2,H,1).find(b=>b[0]>divs.at(-1)[0]+12*u&&b[1]-b[0]<16*u),end=divs.at(-1)[1],dark=y=>{for(let x=bx0+4;x<bx1-4;x++)if(Math.min(...at(x,y))<150)return true};
  let air=0;while(air<14*u&&!dark(end-4-air))air++;const cutoff=!!foot&&foot[0]-end<18*u&&air<14*u;if(foot)bot=Math.min(bot,foot[0]-1);
  let side=0;for(let x=0;x<W*.35;x++){let k=0,n=0;for(let y=Math.floor(H*.45);y<H*.85;y+=3){n++;if(Math.max(...at(x,y))<90)k++}if(k/n>.45)side=x+3}
  // the tool strip or scrollbar on the right is one long shaded column
  let edge=W;for(let x=Math.round(bx1+4*u);x<W;x++){let k=0,m=0;for(let y=top;y<bot;y++){const c=at(x,y);if(Math.min(...c)<=250&&Math.min(...c)>150){if(++k>m)m=k}else k=0}if(m>Math.max(60*u,(bot-top)*.12)){edge=x-2;break}}
  const ink=x=>{let k=0;for(let y=top+2;y<end;y+=2)if(Math.min(...at(x,y))<170)k++;return k>1}; // only beside the answers, so page numbers below don't count
  const gut=runs(x=>x>bx0-W*.16&&x<bx0&&!ink(x),W,Math.max(4,Math.round(5*u))).filter(g=>g[1]<bx0-10*u).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];if(!gut)return null;
  // 7Sage puts tabs and a thin line above the question: start reading below the line
  let qtop=top;const u0=Math.max(1,8*u),line=runs(y=>{if(y<=top+u0||y>=divs[0][0]-14*u)return false;let k=0,n=0;for(let x=bx0;x<bx1;x+=2){n++;if(Math.min(...at(x,y))<249)k++}return k/n>.9},H,1).filter(b=>b[1]-b[0]<u0).at(-1);
  if(line){qtop=line[1];const any=y=>{for(let x=Math.round((gut[0]+gut[1])/2);x<bx1;x++)if(Math.min(...at(x,y))<235)return true};while(qtop<line[1]+u0&&any(qtop))qtop++}
  return{test:true,cutoff,qtop,W,H,top,bot,side,dx:bx0,right:bx1,edge,divs,boxes:[],tags:[],cut:Math.round((gut[0]+gut[1])/2)}}
function crop(b,x0,y0,x1,y1,k,hide=[]){const c=document.createElement('canvas'),p=16;c.width=Math.max(1,(x1-x0)*k)+p*2;c.height=Math.max(1,(y1-y0)*k)+p*2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(b,x0,y0,x1-x0,y1-y0,p,p,(x1-x0)*k,(y1-y0)*k);for(const h of hide)x.fillRect(p+(h.x0-x0-5)*k,p+(h.y0-y0-5)*k,(h.x1-h.x0+10)*k,(h.y1-h.y0+10)*k);return c}
// the question runs wider than the answers, right up to the scrollbar
function stemEdge(cv,L,y1){const x0=Math.round(L.right+4),x1=Math.min(L.W,Math.round(L.right+(L.right-L.dx)*.25)),y0=L.top+4,h=Math.round(y1-y0),w=x1-x0;if(w<1||h<8)return x0;const d=cv.getContext('2d',{willReadFrequently:true}).getImageData(x0,y0,w,h).data;for(let x=0;x<w;x++){let k=0;for(let y=0;y<h;y++){const i=(y*w+x)*4;if(Math.min(d[i],d[i+1],d[i+2])<246)k++}if(k>h*.7)return Math.max(x0,x0+x-2)}return x1}
// the big A to E letter: as it is first, then cut out tightly at a few sizes in case that fails
function letterShots(cv,x0,y0,x1,y1,k){const w=x1-x0,h=y1-y0,d=cv.getContext('2d',{willReadFrequently:true}).getImageData(x0,y0,w,h).data,out=[crop(cv,x0,y0,x1,y1,k)];let a=w,b=-1,c=h,e=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(Math.max(d[i],d[i+1],d[i+2])<130){if(x<a)a=x;if(x>b)b=x;if(y<c)c=y;if(y>e)e=y}}if(b>a&&e>c)for(const t of[48,32,72])out.push(crop(cv,x0+a-2,y0+c-2,x0+b+3,y0+e+3,t/(e-c+1)));return out}
// the right answer has a green frame: stop the question above its top line
function stemEnd(cv,L,y1){const x0=Math.round(L.dx),w=Math.round(L.right-L.dx),y0=Math.round(L.top+8*(L.u||1)),h=Math.round(y1-y0);if(h<2||w<2)return y1;const d=cv.getContext('2d',{willReadFrequently:true}).getImageData(x0,y0,w,h).data;for(let y=0;y<h;y++){let k=0;for(let x=0;x<w;x++){const i=(y*w+x)*4;if(Math.min(d[i],d[i+1],d[i+2])<236)k++}if(k>w*.8)return y0+y-1}return y1}
async function readHub(w,cv,L,step){const su=L.u||L.W/1600,k=Math.min(3,Math.max(1,2.94/su)),lines=async(...a)=>rows(segs((await w.recognize(crop(cv,...a),{},{text:false,blocks:true})).data.blocks,0)),n=L.divs.length+L.boxes.length+3;let i=0;const go=()=>step(++i/n);
  const o={pt:'',snum:'',num:'',stem:'',left:[],ch:{},ex:{}};
  if(L.top>30){const h=(await lines(L.side,Math.max(0,L.top-L.W*.17),L.W,L.top,k)).map(l=>l.t).join(' ');o.pt=h.match(/(?:Prep\s?Test|\bPT)\s*(\d{1,3})\b/i)?.[1]||'';o.snum=h.match(/Section\s*([1-5])\b/i)?.[1]||'';o.num=h.match(/\b(\d{1,2})\s*of\s*\d{2}\b/i)?.[1]||''}go();
  o.left=(await lines(L.side,L.top,L.cut,L.bot,k)).filter(l=>!/^(prev|next|[\d\s|]+)$/i.test(l.t));go();
  const edge=8*su,parts=[];
  for(const[y0,y1]of L.divs){const t=L.tags.find(t=>(t.y0+t.y1)/2>y0-6&&(t.y0+t.y1)/2<y1+6),clip=L.cutoff&&y1===L.divs.at(-1)[1]||!(L.test&&L.divs.length===5)&&(y0<=L.top+edge*2.5||y1>=L.bot-edge);
    const tx=join(await lines(L.dx+3,Math.max(L.top,y0-4),L.right+4,Math.min(L.bot,y1+4),k,L.tags));
    await w.setParameters({tessedit_pageseg_mode:'10',tessedit_char_whitelist:'ABCDE'});let lt=L.test&&L.divs.length===5?'ABCDE'[L.divs.findIndex(v=>v[0]===y0)]:'';if(!clip&&!lt)for(const a of letterShots(cv,Math.round(L.dx-(L.dx-L.cut)*.72),y0,L.dx-3,y1,k)){lt=((await w.recognize(a)).data.text.match(/[A-E]/)||[''])[0];if(lt)break}await w.setParameters({tessedit_pageseg_mode:'3',tessedit_char_whitelist:''});
    parts.push({y:y0,kind:'c',lt,tx,clip,ok:t?.ok,sel:t?.sel,tag:!!t});go()}
  for(const[y0,y1]of L.boxes){parts.push({y:y0,kind:'x',tx:join(await lines(L.cut,Math.max(y0+1,L.top),L.right-1,Math.min(y1-1,L.bot),k)),clip:y0<=L.top+edge*2.5||y1>=L.bot-edge});go()}
  parts.sort((a,b)=>a.y-b.y);const cs=parts.filter(p=>p.kind==='c'),A='ABCDE',known=cs.findIndex(c=>c.lt);cs.forEach((c,j)=>{if(!c.lt&&known>=0)c.lt=A[A.indexOf(cs[known].lt)+j-known]||''});
  let last='';for(const p of parts){if(p.kind==='c'){last=p.lt;if(p.lt)o.ch[p.lt]=p}else{const l=last||(cs[0]?.lt?A[A.indexOf(cs[0].lt)-1]:'');if(l)o.ex[l]=p}}
  const f=parts[0];if(f?.kind==='c'&&!f.clip&&(f.lt==='A'||!f.lt)&&f.y-L.top>20*su)o.stem=join(await lines(L.cut,L.qtop||L.top,L.test?L.edge:stemEdge(cv,L,f.y-2),stemEnd(cv,{...L,top:L.qtop||L.top},f.y-2),k));go();return o}
const nm=t=>t.toLowerCase().replace(/[^a-z0-9]/g,''),alike=(a,b)=>{a=nm(a);b=nm(b);if(a===b)return a.length>0;if(a.length<6||b.length<6)return false;const g=t=>{const s=new Set;for(let i=0;i<t.length-1;i++)s.add(t.slice(i,i+2));return s},x=g(a),y=g(b);let k=0;x.forEach(v=>y.has(v)&&k++);return 2*k/(x.size+y.size)>.82};
// joins two screenshots of the same scrolling text, in either order
function weave(a,b){if(!a.length)return b;if(!b.length)return a;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(alike(a[i].t,b[j].t)&&(i+1>=a.length||j+1>=b.length||alike(a[i+1].t,b[j+1].t))){const head=i>=j?a.slice(0,i):b.slice(0,j),A=a.slice(i),B=b.slice(j);return[...head,...(A.length>=B.length?A:B)]}return[...a,...b]}
function mergeHub(ps){const sn=p=>p.stem.match(/^(\d{1,2})[.,]\s/)?.[1]||'',same=(a,b)=>{if(!a.left.length||!b.left.length)return true;if(!a.left.some(l=>b.left.some(m=>alike(l.t,m.t))))return a.left.length>14&&b.left.length>14&&!(sn(a)&&sn(b)&&sn(a)!==sn(b));if(sn(a)&&sn(b)&&sn(a)!==sn(b))return false;return!'ABCDE'.split('').some(l=>a.ch[l]&&b.ch[l]&&!a.ch[l].clip&&!b.ch[l].clip&&!alike(a.ch[l].tx,b.ch[l].tx))};
  const base=ps.find(p=>p.stem)||ps[0],use=ps.filter(p=>p===base||same(base,p)),hn=use.map(p=>p.num).filter(Boolean),main=sn(base)||hn.sort((a,b)=>hn.filter(x=>x===b).length-hn.filter(x=>x===a).length)[0]||'',A='ABCDE',o={hub:true,sec:'LR',qtype:'',pt:'',snum:'',num:main,passage:'',stimulus:'',question:'',choices:['','','','',''],ex:['','','','',''],correct:null,picked:null,ok:true,other:ps.length-use.length};let left=[];
  const better=(n,m)=>!m||(m.clip&&!n.clip)||(m.clip===n.clip&&n.tx.length>m.tx.length),ch={},ex={};
  for(const p of use){o.pt=o.pt||p.pt;o.snum=o.snum||p.snum;if(p.stem.length>o.question.length)o.question=p.stem;left=weave(left,p.left);for(const l of A){if(p.ch[l]&&better(p.ch[l],ch[l]))ch[l]=p.ch[l];if(p.ex[l]&&better(p.ex[l],ex[l]))ex[l]=p.ex[l];if(p.ch[l]?.tag){if(p.ch[l].ok)o.correct=A.indexOf(l);if(p.ch[l].sel)o.picked=A.indexOf(l)}}}
  [...A].forEach((l,i)=>{o.choices[i]=ch[l]&&!ch[l].clip?ch[l].tx:'';o.ex[i]=ex[l]&&!ex[l].clip?ex[l].tx:''});
  const q=o.question.match(/^(\d{1,2})[.,]\s+/);if(q){o.num=o.num||q[1];o.question=o.question.slice(q[0].length)}else o.question=o.question.replace(/^\(\s*\w{1,2}\s*[.,)]*\s*(?=[A-Z])/,''); // a circled question number
  const five=left.filter(l=>/^(5|[1-9][05])\s+\S/.test(l.t));if(five.length>2)five.forEach(l=>l.t=l.t.replace(/^\d+\s+/,''));
  const tx=left.length>16||left.reduce((n,l)=>n+l.t.split(/\s+/).length,0)>180?full(left):join(left),rc=tx.split(/\s+/).length>210;o[rc?'passage':'stimulus']=tx;if(rc)o.sec='RC';o.qtype=guess(o.question,rc);return o}
const TYPES=[[/parallel|pattern of reasoning|most similar in its reasoning/i,(q)=>/flaw|questionable/i.test(q)?'Parallel flaw':'Parallel reasoning'],[/if (which one of the following|.*) is assumed|assumed.*(follows|properly)|follows logically if/i,'Sufficient assumption'],[/must be false|cannot be true|could be true except/i,'Must be false'],[/must (also )?be true|follows logically|properly inferred|can be (properly )?(inferred|concluded)/i,'Must be true / inference'],[/depends on|requires|relies on|required|necessary|assumption/i,'Necessary assumption'],[/weaken|undermine|calls? into question|casts? .*doubt/i,'Weaken'],[/flaw|vulnerable to criticism|questionable|error (of|in) reasoning/i,'Flaw'],[/principle|proposition/i,'Principle'],[/resolve|reconcile|explain|paradox|discrepancy/i,'Resolve the paradox'],[/evaluat|useful to (know|determine)/i,'Evaluate'],[/statements? above.*support|most strongly supported/i,'Most strongly supported'],[/strengthen|(most|adds?).*support|justif/i,'Strengthen'],[/disagree|point at issue|agree/i,'Point at issue'],[/role|figures in/i,'Role of a statement'],[/main (point|conclusion)|(overall|main) conclusion|expresses the conclusion/i,'Main conclusion'],[/proceeds by|method|technique|responds? (to|by)|argumentative/i,'Method of reasoning']];
const RCT=[[/main (point|idea)/i,'Main point'],[/primary purpose|main purpose/i,'Primary purpose'],[/both passages|passage [ab]\b/i,'Comparative passages'],[/attitude|stance|tone/i,'Author’s attitude'],[/analogous|most similar to/i,'Analogy / application'],[/meaning|the (word|phrase|term)/i,'Meaning in context'],[/function|in order to|primarily to|organization|structure/i,'Function / structure'],[/weaken|strengthen|undermine/i,'Strengthen / weaken (RC)'],[/infer|suggest|impl|most likely|agree/i,'Passage inference'],[/according to|states|mentions/i,'Stated detail']];
const guess=(q,rc)=>{for(const[r,t]of rc?RCT:TYPES)if(r.test(q))return typeof t==='function'?t(q):t;return''};
function parse(pages){const o={sec:'LR',qtype:'',num:'',passage:'',stimulus:'',question:'',choices:['','','','',''],ok:false};let left='';
  for(const cs of pages){let hit=null,rest=[];for(const c of[...cs].reverse()){const h=!hit&&!o.ok&&choices(c);if(h)hit=h;else rest.unshift(c)}
    const side=rest.map(full).filter(Boolean).join('\n\n');
    if(!hit){left+=(left?'\n\n':'')+side;continue}
    o.ok=true;o.choices=hit.c;let ps=paras(hit.pre).map(join),q='';
    if(cs.length>1&&side){q=ps.filter(p=>!/^(question )?\d+( of \d+)?$/i.test(p)).join(' ');left+=(left?'\n\n':'')+side}
    else{q=ps.pop()||'';const s=q.match(/[^.!?]+(?:[.!?]["”’)]*(?=\s+["“‘(A-Z])|$)/g);if(s&&s.length>1){let k=s.length-1;while(k>0&&!/which|following|argument|reasoning|author|passage|statement|conclusion|except/i.test(s[k]))k--;if(k===0)k=s.length-1;ps.push(s.slice(0,k).join('').trim());q=s.slice(k).join('').trim()}left+=(left&&ps.length?'\n\n':'')+ps.join('\n\n')}
    const n=(q.match(/^(\d{1,2})\s*[.):]\s+/)||left.match(/^(\d{1,2})\s*[.):]\s+/));if(n){o.num=n[1];q=q.replace(/^\d{1,2}\s*[.):]\s+/,'');left=left.replace(/^\d{1,2}\s*[.):]\s+/,'')}o.question=q}
  const rc=left.split(/\s+/).length>210;if(rc)o.sec='RC';o[rc?'passage':'stimulus']=left;o.qtype=guess(o.question,rc);return o}
const seen=new WeakMap();
window.readShot=async(files,onp)=>{prog.f=null;if(!wk)wk=worker(prog).catch(e=>{wk=null;throw e});const w=await wk,out=[];let i=0;
  for(const f of files){let p=seen.get(f);if(!p){const b=await createImageBitmap(f);let cv=document.createElement('canvas');cv.width=b.width;cv.height=b.height;cv.getContext('2d',{willReadFrequently:true}).drawImage(b,0,0);let L=null;try{L=lawhub(cv);if(!L){const t=trim(cv);if(t&&(L=testPage(t)))cv=t;else L=testPage(cv)}}catch(e){console.warn(e)}
      if(L)p={hub:await readHub(w,cv,L,q=>onp((i+Math.min(1,q))/files.length))};
      else{const cs=split(await prep(f)),pg=[];let k=0;for(const c of cs){prog.f=q=>onp((i+(k+q)/cs.length)/files.length);const r=await w.recognize(c,{},{text:false,blocks:true});pg.push(rows(segs(r.data.blocks)));k++}prog.f=null;p={pg}}
      seen.set(f,p)}out.push(p);i++}
  const hub=out.filter(p=>p.hub).map(p=>p.hub);if(hub.length)return mergeHub(structuredClone(hub));return parse(structuredClone(out.map(p=>p.pg)))};
window.readShot.layout=lawhub;window.readShot.test=testPage;window.readShot.trim=trim;
}
