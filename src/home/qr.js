// A QR code for a link, drawn as SVG in the browser (no library). The same code as Easy Upload's lib/qr.mjs.
// Byte mode, error correction M (a code still reads with about 15% of it damaged), versions 1 to 10 (up to 213 bytes:
// far more than a link). The steps are the standard's (ISO/IEC 18004): data bits, Reed-Solomon blocks, the fixed
// patterns, the zigzag placement, and the mask that scores best. tests/qr.test.mjs checks it against known codes.

// Error correction M, per version: [EC codewords per block, blocks in group 1, data codewords each, blocks in group 2, data each].
const M=[null,[10,1,16,0,0],[16,1,28,0,0],[26,1,44,0,0],[18,2,32,0,0],[24,2,43,0,0],[16,4,27,0,0],[18,4,31,0,0],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44]];
const ALIGN=[null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];

// GF(256) with the polynomial 0x11D.
const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((y>>>i)&1)*x;}return z&0xff;};
function divisor(degree){
 const r=new Array(degree).fill(0);r[degree-1]=1;let root=1;
 for(let i=0;i<degree;i++){for(let j=0;j<degree;j++){r[j]=mul(r[j],root);if(j+1<degree)r[j]^=r[j+1];}root=mul(root,2);}
 return r;
}
function remainder(data,div){
 const r=new Array(div.length).fill(0);
 for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>{r[i]^=mul(c,f);});}
 return r;
}

// The data codewords, then each block's error correction, interleaved as the standard reads them.
function codewords(bytes,ver){
 const [ec,n1,d1,n2,d2]=M[ver],cap=n1*d1+n2*d2;
 const bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};
 put(4,4);put(bytes.length,ver<10?8:16);for(const b of bytes)put(b,8);
 put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a<<1|b,0));
 for(let pad=0xec;data.length<cap;pad^=0xec^0x11)data.push(pad);
 const blocks=[],div=divisor(ec);let at=0;
 for(let i=0;i<n1+n2;i++){const len=i<n1?d1:d2,d=data.slice(at,at+len);at+=len;blocks.push({d,e:remainder(d,div)});}
 const out=[];
 for(let i=0;i<Math.max(d1,d2);i++)for(const b of blocks)if(i<b.d.length)out.push(b.d[i]);
 for(let i=0;i<ec;i++)for(const b of blocks)out.push(b.e[i]);
 return out;
}

const MASKS=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];

function build(ver,data,mask){
 const size=ver*4+17;
 const dark=Array.from({length:size},()=>new Array(size).fill(false)),fixed=Array.from({length:size},()=>new Array(size).fill(false));
 const set=(x,y,v)=>{dark[y][x]=v;fixed[y][x]=true;};
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
 const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<size&&y>=0&&y<size)set(x,y,d!==2&&d!==4);}};
 finder(3,3);finder(size-4,3);finder(3,size-4);
 const al=ALIGN[ver];
 for(const ay of al)for(const ax of al){
  if((ax===6&&ay===6)||(ax===6&&ay===al.at(-1))||(ax===al.at(-1)&&ay===6))continue;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(ax+dx,ay+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 }
 // Format: error correction M (00) and the mask, with its BCH bits, in its two places.
 let rem=mask;for(let i=0;i<10;i++)rem=(rem<<1)^((rem>>>9)*0x537);
 const f=((mask<<10)|rem)^0x5412,bit=(v,i)=>((v>>>i)&1)===1;
 for(let i=0;i<=5;i++)set(8,i,bit(f,i));
 set(8,7,bit(f,6));set(8,8,bit(f,7));set(7,8,bit(f,8));
 for(let i=9;i<15;i++)set(14-i,8,bit(f,i));
 for(let i=0;i<8;i++)set(size-1-i,8,bit(f,i));
 for(let i=8;i<15;i++)set(8,size-15+i,bit(f,i));
 set(8,size-8,true);
 if(ver>=7){
  let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1f25);
  const v=(ver<<12)|r;
  for(let i=0;i<18;i++){const a=size-11+i%3,b=Math.floor(i/3);set(a,b,bit(v,i));set(b,a,bit(v,i));}
 }
 // The data, two columns at a time from the bottom right, up and down in turn; then the mask over it.
 let i=0;
 for(let right=size-1;right>=1;right-=2){
  if(right===6)right=5;
  for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){
   const x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;
   if(!fixed[y][x]&&i<data.length*8){dark[y][x]=((data[i>>>3]>>>(7-(i&7)))&1)===1;i++;}
  }
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!fixed[y][x]&&MASKS[mask](x,y))dark[y][x]=!dark[y][x];
 return dark;
}

// The standard's score for a mask (lower reads better): runs, 2x2 blocks, finder-like patterns, and the dark share.
function penalty(m){
 const size=m.length;let p=0;
 const lines=[];for(let y=0;y<size;y++){lines.push(m[y]);lines.push(m.map(r=>r[y]));}
 for(const line of lines){
  let run=1;
  for(let i=1;i<=size;i++){if(i<size&&line[i]===line[i-1])run++;else{if(run>=5)p+=run-2;run=1;}}
  const s=line.map(v=>v?'1':'0').join('');
  for(let i=0;i+11<=size;i++){const w=s.slice(i,i+11);if(w==='10111010000'||w==='00001011101')p+=40;}
 }
 for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=m[y][x];if(c===m[y][x+1]&&c===m[y+1][x]&&c===m[y+1][x+1])p+=3;}
 const darkN=m.flat().filter(Boolean).length,total=size*size;
 p+=Math.floor(Math.abs(darkN*20-total*10)/total)*10;
 return p;
}

// The modules (true = dark), smallest version that fits; `mask` only for tests (otherwise the best one).
export function qrMatrix(text,{mask=null}={}){
 const bytes=[...new TextEncoder().encode(String(text))];
 let ver=1;
 while(ver<=10){const [,n1,d1,n2,d2]=M[ver];if(4+(ver<10?8:16)+bytes.length*8<=(n1*d1+n2*d2)*8)break;ver++;}
 if(ver>10)throw Error('too long for a QR code here');
 const data=codewords(bytes,ver);
 if(mask!==null)return build(ver,data,mask);
 let best=null,score=Infinity;
 for(let k=0;k<8;k++){const m=build(ver,data,k),s=penalty(m);if(s<score){score=s;best=m;}}
 return best;
}

// As SVG: one path of dark squares, a quiet zone of 4 around it, sharp edges.
export function qrSvg(text,{label='QR'}={}){
 const m=qrMatrix(text),n=m.length+8;
 let d='';
 for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])d+=`M${x+4} ${y+4}h1v1h-1z`;
 return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#0b1d3a" d="${d}"/></svg>`;
}
