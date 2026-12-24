/* Schriftzug MONSTER MATCH: Steinblöcke mit Sprühfarbe, Echsenauge, Zähnen und Rückenplatten.
   Rechnet einmal offline ein Relief aus und schreibt rohe RGBA-Pixel. Aufruf: node werkstatt/logo.mjs BREITE ziel.rgba */
import{Worker,isMainThread,workerData,parentPort}from'node:worker_threads';import fs from'node:fs';
const{min,max,abs,hypot,sin,cos,floor,PI,sqrt,pow}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const G={
M:[122,[0,0,34,3,33,66,55,30,67,29,88,68,87,2,123,-2,120,138,90,141,61,94,31,142,-3,137]],
O:[103,[15,0,84,-3,101,16,103,122,86,141,16,139,-2,120,-1,17]],
N:[105,[0,-2,34,1,35,68,70,0,105,2,103,139,70,141,69,78,35,140,-2,138]],
S:[99,[0,4,84,-2,99,14,98,76,84,88,39,92,39,103,97,101,95,139,16,142,-1,126,0,66,14,54,59,50,59,40,2,42]],
T:[107,[33,0,73,-3,71,96,105,95,107,139,-2,141,0,98,34,99]],
E:[91,[0,0,90,-2,88,37,39,38,39,53,78,52,77,87,39,88,39,103,90,101,92,140,-2,139]],
R:[103,[0,-2,37,0,38,40,60,-1,104,2,79,50,98,66,99,122,84,140,-2,141],[38,78,61,76,62,102,38,104]],
A:[114,[-4,0,35,-2,41,24,72,23,76,-1,116,2,84,140,29,141],[48,54,66,53,60,90,52,90]],
C:[99,[16,0,98,-3,97,36,42,38,41,102,96,101,98,139,14,142,-2,124,0,16]],
H:[105,[0,-1,38,2,39,50,65,51,65,0,103,-2,105,139,67,141,65,91,39,90,38,140,-3,141]]};
// Teile: {p:Vieleck, h:Loch, z, t:Art 0 Stein 1 Zahn 2 Platte, i:Nummer, zeile}
const T=[];const setz=(P,x,y,s,r)=>{const o=[];for(let i=0;i<P.length;i+=2){const a=(P[i]-52)*s,b=(P[i+1]-70)*s;o.push(x+a*cos(r)-b*sin(r),y+a*sin(r)+b*cos(r))}return o};
const zeile=(w,s,y0,bogen,R,z)=>{const ges=[...w].reduce((a,c)=>a+G[c][0]*s+5,-5);let x=-ges/2;[...w].forEach((c,i)=>{const g=G[c],m=x+g[0]*s/2,u=m/(ges/2),y=y0-bogen*u*u+(i%2?-3:3),q=(k)=>setz(k,m+(52-g[0]/2)*s,y,s,R[i]);
  T.push({p:q(g[1]),h:g[2]&&q(g[2]),z:z+(i%2?5:-2),t:0,i:T.length,zeile:y0>0?0:1});
  if(c==='C')for(const k of[[42,32,62,32,53,67],[60,32,80,32,71,64],[78,32,98,32,89,61],[42,106,60,106,50,72],[58,106,79,106,69,74],[77,106,98,106,88,77]])T.push({p:q(k),z:z-8,t:1,i:T.length,zeile:1,d:9});
  if(c==='O')T.auge={x:m,y,s,z:z+14};
  if(y0>0){const n=2;for(let k=0;k<n;k++){const a=(k+.5)/n*g[0],hh=30+14*(1-abs(u))+((i+k)%2?0:9);T.push({p:q([a-29,126,a+29,126,a+17,142+hh*.55,a+2+u*10,146+hh*1.05,a-17,142+hh*.5]),z:z-16,t:2,i:T.length,zeile:0,d:8})}}
  x+=g[0]*s+5})};
zeile('MONSTER',1,78,20,[.05,-.03,.02,-.04,.03,-.02,-.06],0);zeile('MATCH',1.13,-92,-8,[-.04,.03,-.02,.04,-.03],10);
const poly=(P,x,y)=>{let d=1e9,s=1;for(let i=0,j=P.length-2;i<P.length;j=i,i+=2){const ex=P[j]-P[i],ey=P[j+1]-P[i+1],wx=x-P[i],wy=y-P[i+1],t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey)),bx=wx-ex*t,by=wy-ey*t;d=min(d,bx*bx+by*by);const a=y>=P[i+1],b=y<P[j+1],c=ex*wy>ey*wx;if(a&&b&&c||!a&&!b&&!c)s=-s}return s*sqrt(d)};
const X0=-412,X1=412,Y0=-196,Y1=218,NX=X1-X0+1,NY=Y1-Y0+1;
// Rauschen
const hs=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);return mix(mix(mix(hs(i,j,k),hs(i+1,j,k),u),mix(hs(i,j+1,k),hs(i+1,j+1,k),u),v),mix(mix(hs(i,j,k+1),hs(i+1,j,k+1),u),mix(hs(i,j+1,k+1),hs(i+1,j+1,k+1),u),v),w)};
const fb=(x,y,z)=>vn(x,y,z)*.55+vn(x*2.1,y*2.1,z*2.1)*.28+vn(x*4.3,y*4.3,z*4.3)*.17;
const riss=(x,y)=>{const i=floor(x),j=floor(y);let a=9,b=9;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const q=hypot(i+u+hs(i+u,j+v,3)-x,j+v+hs(i+u,j+v,7)-y);if(q<a){b=a;a=q}else if(q<b)b=q}return b-a};
function rechne({W,H,von,bis,feld,art}){
 const D=new Float32Array(feld),I=new Uint8Array(art),au=T.auge,out=new Uint8ClampedArray(W*(bis-von)*4);
 const naht=(x,y)=>{const a=cl(x-X0,0,NX-1.01),b=cl(y-Y0,0,NY-1.01),i=a|0,j=b|0,u=a-i,v=b-j,o=j*NX+i;return mix(mix(D[o],D[o+1],u),mix(D[o+NX],D[o+NX+1],u),v)};
 const wer=(x,y)=>I[(cl(y-Y0,0,NY-1)+.5|0)*NX+(cl(x-X0,0,NX-1)+.5|0)];
 let kratz=(x,y)=>{let k=0;for(let i=0;i<3;i++){const a=x-(-250+i*24)-(y+92)*.42,l=cl((y+165)/150);if(y>-168&&y<-12)k=max(k,ss(5.5*sin(l*PI)+.3,0,abs(a+sin(y*.06+i)*2)))}return k};
 const sdf=(x,y,z,fein=true)=>{const t=T[wer(x,y)],d2=naht(x,y)+3,hz=t.d||24,b=t.t?5:7,q=d2+b,r=abs(z-t.z)-hz+b;let d=hypot(max(q,0),max(r,0))+min(max(q,r),0)-b;
  if(t.t)d+=max(0,-d2<14?0:0)+ (t.t===2?abs(sin((x+y*.3)*.45))*.8:0);
  if(d<9&&fein){if(!t.t){const f=fb(x*.05,y*.05,z*.05+t.i*7);d+=(f-.45)*7+(vn(x*.35,y*.35,z*.35)-.5)*1.1;const c=riss(x*.015+t.i,y*.015+fb(x*.03,y*.03,2)*.9);d+=(1-ss(0,.036,c))*3.2;if(t.zeile)d+=kratz(x,y)*6}else d+=(vn(x*.3,y*.3,z*.3)-.5)*.9}
  const e=hypot((x-au.x)/1.0,(y-au.y)/1.28,z-au.z+12)-27;                                   // Auge im O
  const loch=hypot((x-au.x),(y-au.y)/1.32)-31;d=max(d,-(max(loch,-(z-au.z+22))));return e<d?[e,1]:[d,0]};
 const f=(x,y,z)=>sdf(x,y,z)[0],n3=(x,y,z,e)=>{const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=hypot(a,b,c)||1;return[a/l,b/l,c/l]};
 const no=v=>{const l=hypot(...v);return v.map(a=>a/l)},R=no([-.13,.30,-1]),L=no([-.55,.85,.75]),L2=no([.6,-.9,.35]),L3=no([1,.25,.2]),Hh=no([L[0]-R[0],L[1]-R[1],L[2]-R[2]]);
 const sch=(X1-X0)/W;
 for(let py=von;py<bis;py++)for(let px=0;px<W;px++){const wx=X0+(px+.5)*sch,wy=Y1-(py+.5)*sch;let t=0,x,y,z,hit=0,nah=99;const ox=wx-R[0]*48,oy=wy-R[1]*48,oz=48;
  for(let i=0;i<110;i++){x=ox+R[0]*t;y=oy+R[1]*t;z=oz+R[2]*t;const s=sdf(x,y,z);nah=min(nah,s[0]);if(s[0]<.12){hit=1+s[1];break}t+=max(.12,s[0]*.72);if(z<-60)break}
  const o=((py-von)*W+px)*4;if(!hit){const a=pow(1-ss(2,17,nah),1.3)*.88;out[o]=16;out[o+1]=6;out[o+2]=10;out[o+3]=a*255;continue}
  const n=n3(x,y,z,.7),T0=T[wer(x,y)];let ao=1;for(let k=1;k<5;k++){const h=k*4.5;ao-=max(0,h-f(x+n[0]*h,y+n[1]*h,z+n[2]*h))*.034}ao=cl(ao,.12);
  let sh=1;for(let k=0,q=2.5;k<16;k++){const s=f(x+L[0]*q+n[0],y+L[1]*q+n[1],z+L[2]*q+n[2]);sh=min(sh,.5+.5*s/(.09*q));if(sh<0){sh=0;break}q+=cl(s,2.2,9);if(z+L[2]*q>60)break}sh=cl(sh);sh=sh*sh*(3-2*sh);
  let c,gl=.08,pw=22,leucht=0;
  if(hit===2){const a=(x-au.x)/27,b=(y-au.y)/34.5,r=hypot(a,b),w=Math.atan2(b,a),fas=vn(w*9,r*3,1);c=[mix(.95,.75,r)*(.65+fas*.6),mix(.62,.12,r)*(.55+fas*.7),.02];const s=abs(a)-.17*sqrt(max(0,1-b*b*1.5));if(s<.05)c=c.map(v=>v*ss(0,.05,s));gl=1.3;pw=90;leucht=.55*(1-ss(.3,.95,r))}
  else if(T0.t===1){c=[.92,.84,.66].map((v,i)=>v*(.8+.25*fb(x*.1,y*.05,z*.1))-(i*.03));gl=.6;pw=50}
  else if(T0.t===2){const u=ss(140,205,y);c=[mix(.50,.95,u),mix(.10,.42,u),mix(.05,.06,u)].map(v=>v*(.6+.7*fb(x*.12,y*.12,z*.1)));gl=.5;pw=40}
  else{const f1=fb(x*.09,y*.09,z*.09+T0.i),f2=vn(x*.7,y*.7,z*.7);c=[.30,.275,.27].map((v,i)=>v*(.55+f1*.8+(f2-.5)*.25)+(i===0?.02:0));const moos=ss(.55,.7,fb(x*.045+9,y*.045,z*.05))*ss(.2,.8,n[1]);c=[mix(c[0],.13,moos),mix(c[1],.24,moos),mix(c[2],.05,moos)];
   // Sprühfarbe auf der Vorderseite
   const d2=naht(x,y),vor=ss(.55,.8,n[2])*ss(8,16,z-T0.z);if(vor>0){const kx=T0.p.reduce((a,v,i)=>i%2?a:a+v,0)/(T0.p.length/2),ky=T0.p.reduce((a,v,i)=>i%2?a+v:a,0)/(T0.p.length/2),v=cl((y-ky)/150+.5+(fb(x*.03,y*.03,5)-.5)*.35);
     const A=T0.zeile?[[.42,.0,.10],[.80,.05,.0],[.95,.36,.0]]:[[.0,.11,.12],[.01,.27,.02],[.30,.56,.0]],k=v*2,a=A[min(1,k|0)],b=A[min(1,k|0)+1],m=cl(k-min(1,k|0));let fa=a.map((q,i)=>mix(q,b[i],m));
     const grob=(fb(x*.12,y*.12,T0.i)-.5)*5,g=naht(x+1,y)-naht(x-1,y),h=naht(x,y+1)-naht(x,y-1),rand=ss(-11,-8,d2+grob*.4);fa=fa.map((q,i)=>mix(q*(.82+f1*.4),[.02,.008,.03][i],rand));
     const lz=ss(.35,.8,(-g*.6+h*.8)/2)*ss(-20.5,-18.5,d2)*ss(-13,-15,d2)*ss(.30,.42,vn(x*.045+3,y*.045,T0.i));fa=fa.map(q=>mix(q,1,lz*.95));
     // Sprühpunkte und abgewetzte Stellen
     const p=hs(floor(x*.55),floor(y*.55),T0.i);if(p>.985)fa=fa.map(q=>min(1,q*1.6+.15));const ab=1-ss(.60,.72,fb(x*.055+3,y*.055,T0.i+4));c=c.map((q,i)=>mix(q,fa[i],vor*ab*(T0.zeile?1-kratz(x,y):1)*(ss(-3.5,-5.5,d2+grob*.5))));gl=.10}}
  const nl=max(0,n[0]*L[0]+n[1]*L[1]+n[2]*L[2]),n2=max(0,n[0]*L2[0]+n[1]*L2[1]+n[2]*L2[2]),n4=max(0,n[0]*L3[0]+n[1]*L3[1]+n[2]*L3[2]),sp=pow(max(0,n[0]*Hh[0]+n[1]*Hh[1]+n[2]*Hh[2]),pw)*gl*sh;
  const li=[1.75*nl*sh+1.5*n2*ao+.35*n4+.42*ao,1.62*nl*sh+.55*n2*ao+.4*n4+.40*ao,1.42*nl*sh+.16*n2*ao+.62*n4+.46*ao];
  for(let i=0;i<3;i++){let v=(c[i]*li[i]*mix(.55,1,ao)+sp*1.0+c[i]*leucht*2)*.78;v=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);out[o+i]=pow(cl(v),1/2.2)*255}out[o+3]=255}
 return out}
if(isMainThread){const W=+process.argv[2]||700,H=Math.round(W*(NY-1)/(NX-1)),N=4,feld=new SharedArrayBuffer(NX*NY*4),art=new SharedArrayBuffer(NX*NY),D=new Float32Array(feld),I=new Uint8Array(art);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){let b=1e9,w=0;for(const t of T){let d=poly(t.p,X0+i,Y0+j);if(t.h)d=max(d,-poly(t.h,X0+i,Y0+j));if(t.t)d+=t.t===2?1.5:.5;if(d<b){b=d;w=t.i}}D[j*NX+i]=b;I[j*NX+i]=w}
 const aus=Buffer.alloc(W*H*4),B=16;let nx=0;await Promise.all([...Array(N)].map(()=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url));const los=()=>{if(nx>=H){w.terminate();return ok()}const von=nx;nx=min(H,nx+B);w.postMessage({W,H,von,bis:nx,feld,art})};w.on('message',m=>{aus.set(m.o,m.von*W*4);los()});w.on('error',no);los()})));
 fs.writeFileSync(process.argv[3],aus);console.log(W,H)}
else parentPort.on('message',m=>parentPort.postMessage({von:m.von,o:rechne(m)}));
