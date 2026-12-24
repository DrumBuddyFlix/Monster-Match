// Formt runde Körper aus Distanzfunktionen, gibt ihnen Knochen-Gewichte und Schattenwerte und packt sie klein ein.
export const BONES=['hips','torso','head','aL','fL','hL','gL','jL','aR','fR','hR','gR','jR','lL','sL','tL','lR','sR','tR','wL','vL','wR','vR','bL','bR'];
const BI=Object.fromEntries(BONES.map((b,i)=>[b,i])),flip=b=>b.endsWith('L')?b.slice(0,-1)+'R':b;
const {sqrt,abs,min,max,sin,cos,exp,hypot,floor,PI}=Math;
export const rotM=(rx=0,ry=0,rz=0)=>{const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz); // Y*X*Z
 return[c*e+d*b*f,-c*f+d*b*e,d*a,a*f,a*e,-b,-d*e+c*b*f,d*f+c*b*e,c*a]};
export const mul=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const inv=(f,c,r)=>{const m=rotM(...(r||[]));return(x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];return f(m[0]*x+m[3]*y+m[6]*z,m[1]*x+m[4]*y+m[7]*z,m[2]*x+m[5]*y+m[8]*z)}};
export const ell=(c,r,rot)=>inv((x,y,z)=>{const a=x/r[0],b=y/r[1],d=z/r[2],k=hypot(a,b,d),q=hypot(a/r[0],b/r[1],d/r[2]);return q<1e-6?-min(...r):k*(k-1)/q},c,rot);
export const box=(c,h,r,rot)=>inv((x,y,z)=>{const a=abs(x)-h[0]+r,b=abs(y)-h[1]+r,d=abs(z)-h[2]+r;return hypot(max(a,0),max(b,0),max(d,0))+min(max(a,b,d),0)-r},c,rot);
export const cap=(a,b,ra,rb=ra)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=d[0]**2+d[1]**2+d[2]**2;return(x,y,z)=>{x-=a[0];y-=a[1];z-=a[2];const t=min(1,max(0,(x*d[0]+y*d[1]+z*d[2])/l));return hypot(x-d[0]*t,y-d[1]*t,z-d[2]*t)-ra-(rb-ra)*t}};
export const cyl=(c,r,h,e,rot,sz=1)=>inv((x,y,z)=>{const a=hypot(x,z/sz)*min(1,sz)-r*min(1,sz)+e,b=abs(y)-h+e;return hypot(max(a,0),max(b,0))+min(max(a,b),0)-e},c,rot);
const H=(x,y,z)=>{let n=(x*374761393+y*668265263+z*2147483647)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295};
export const noise=(x,y,z)=>{const a=floor(x),b=floor(y),c=floor(z),s=t=>t*t*(3-2*t),u=s(x-a),v=s(y-b),w=s(z-c),l=(p,q,t)=>p+(q-p)*t;
 return l(l(l(H(a,b,c),H(a+1,b,c),u),l(H(a,b+1,c),H(a+1,b+1,c),u),v),l(l(H(a,b,c+1),H(a+1,b,c+1),u),l(H(a,b+1,c+1),H(a+1,b+1,c+1),u),v),w)};
export const fbm=(x,y,z)=>noise(x,y,z)*.55+noise(x*2.1+7,y*2.1,z*2.1)*.3+noise(x*4.3,y*4.3+3,z*4.3)*.15;
const smin=(a,b,k)=>{if(k<=0)return min(a,b);const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};

export class Modell{
 constructor(){this.sets={};this.fields=[];this.raws=[]}
 set(n='main'){return this.sets[n]??={p:[],n:[],m:[],a:[],si:[],sw:[],i:[]}}
 // Teil: prims = [[knochen, distanzfunktion, {sym,sub}]...]
 form({mat,h=.03,k=.06,w=.045,prims,disp,set,ao=true}){if(h>.018&&h<.1)h*=1.2;
  const L=[];for(const [b,f,o={}] of prims){L.push([b,f,o.sub]);if(o.sym)L.push([flip(b),(x,y,z)=>f(-x,y,z),o.sub])}
  const add=L.filter(p=>!p[2]),sub=L.filter(p=>p[2]);
  const F=(x,y,z)=>{let d=9;for(const p of add)d=smin(d,p[1](x,y,z),k);for(const p of sub)d=-smin(-d,p[1](x,y,z),k*.4);return disp?d+disp(x,y,z):d};
  if(ao)this.fields.push(F);
  const S=8*h,lo=[9,9,9],hi=[-9,-9,-9],R=this.raum||[-2.4,-.3,-1.6,2.4,3.6,1.6],blocks=[];
  for(let x=R[0];x<R[3];x+=S)for(let y=R[1];y<R[4];y+=S)for(let z=R[2];z<R[5];z+=S)if(abs(F(x+S/2,y+S/2,z+S/2))<S*1.5+.05){blocks.push([x,y,z]);[x,y,z].forEach((v,i)=>{lo[i]=min(lo[i],v);hi[i]=max(hi[i],v+S)})}
  const N=lo.map((v,i)=>Math.round((hi[i]-v)/h)+2),id=(i,j,l)=>i+N[0]*(j+N[1]*l),G=new Float32Array(N[0]*N[1]*N[2]).fill(NaN);
  for(const b of blocks){const o=b.map((v,i)=>Math.round((v-lo[i])/h));for(let l=0;l<=8;l++)for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){const q=id(o[0]+i,o[1]+j,o[2]+l);if(G[q]!==G[q])G[q]=F(lo[0]+(o[0]+i)*h,lo[1]+(o[1]+j)*h,lo[2]+(o[2]+l)*h)}}
  const out=this.set(set),V=new Map(),e=h*.3;
  const grad=(x,y,z)=>{const g=[F(x+e,y,z)-F(x-e,y,z),F(x,y+e,z)-F(x,y-e,z),F(x,y,z+e)-F(x,y,z-e)],l=hypot(...g)||1;return[g[0]/l,g[1]/l,g[2]/l,l/2/e]};
  const vert=(i,j,l)=>{const q=id(i,j,l);if(V.has(q))return V.get(q);let x=0,y=0,z=0,n=0;
   for(let c=0;c<8;c++)for(const s of[1,2,4])if(!(c&s)){const a=G[id(i+(c&1),j+(c>>1&1),l+(c>>2))],d=c|s,b=G[id(i+(d&1),j+(d>>1&1),l+(d>>2))];if(a<0!==b<0){const t=a/(a-b);x+=(c&1)+(s===1?t:0);y+=(c>>1&1)+(s===2?t:0);z+=(c>>2)+(s===4?t:0);n++}}
   x=lo[0]+(i+x/n)*h;y=lo[1]+(j+y/n)*h;z=lo[2]+(l+z/n)*h;let g;
   for(let r=0;r<3;r++){g=grad(x,y,z);const d=max(-h*.6,min(h*.6,F(x,y,z)/max(g[3],.5)));x-=g[0]*d;y-=g[1]*d;z-=g[2]*d}g=grad(x,y,z);
   const ws=new Map(),ds=add.map(p=>p[1](x,y,z)),m=min(...ds);add.forEach((p,r)=>{const u=exp(-(ds[r]-m)/w);if(u>.02)ws.set(BI[p[0]],max(ws.get(BI[p[0]])||0,u))});
   const v=this.put(out,[x,y,z],g,mat,[...ws]);V.set(q,v);return v};
  for(let l=1;l<N[2]-1;l++)for(let j=1;j<N[1]-1;j++)for(let i=1;i<N[0]-1;i++){const a=G[id(i,j,l)];if(a!==a)continue;
   [[1,0,0],[0,1,0],[0,0,1]].forEach((d,ax)=>{const b=G[id(i+d[0],j+d[1],l+d[2])];if(b!==b||a<0===b<0)return;
    const u=[[0,1,0],[0,0,1],[1,0,0]][ax],w=[[0,0,1],[1,0,0],[0,1,0]][ax],q=[[0,0],[1,0],[1,1],[0,1]].map(([r,s])=>vert(i-u[0]*r-w[0]*s,j-u[1]*r-w[1]*s,l-u[2]*r-w[2]*s));
    a<0?out.i.push(q[0],q[3],q[2],q[0],q[2],q[1]):out.i.push(q[0],q[1],q[2],q[0],q[2],q[3])})}
  return this}
 put(o,p,n,mat,w){w.sort((a,b)=>b[1]-a[1]);w=w.slice(0,4);const s=w.reduce((a,b)=>a+b[1],0);o.p.push(...p);o.n.push(n[0],n[1],n[2]);o.m.push(mat);
  const q=w.map(v=>Math.round(v[1]/s*255));q[0]+=255-q.reduce((a,b)=>a+b,0);for(let r=0;r<4;r++){o.si.push(w[r]?w[r][0]:0);o.sw.push(q[r]||0)}return o.p.length/3-1}
 // Fertige Netze: punkte, flächen; flat = harte Kanten
 roh(bone,mat,P,I,{flat,sym,set,N}={}){const o=this.set(set);if(!N){let v=0;for(let t=0;t<I.length;t+=3){const [a,b,c]=[P[I[t]],P[I[t+1]],P[I[t+2]]];v+=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0])}if(v<0)I=I.map((_,i)=>I[i%3===1?i+1:i%3===2?i-1:i])}
  const go=(P,I,b,N)=>{
   if(flat){for(let t=0;t<I.length;t+=3){const [a,c,d]=[P[I[t]],P[I[t+1]],P[I[t+2]]],u=c.map((v,i)=>v-a[i]),v=d.map((q,i)=>q-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n);if(l<1e-9)continue;o.i.push(...[a,c,d].map(p=>this.put(o,p,n.map(q=>q/l),mat,[[BI[b],1]])))}}
   else{if(!N){N=P.map(()=>[0,0,0]);for(let t=0;t<I.length;t+=3){const [a,c,d]=[I[t],I[t+1],I[t+2]],u=P[c].map((v,i)=>v-P[a][i]),v=P[d].map((q,i)=>q-P[a][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const s of[a,c,d])n.forEach((q,i)=>N[s][i]+=q)}N=N.map(n=>{const l=hypot(...n)||1;return n.map(q=>q/l)})}
    const s=P.map((p,i)=>this.put(o,p,N[i],mat,typeof b==='function'?b(p):[[BI[b],1]]));for(const i of I)o.i.push(s[i])}};
  go(P,I,bone,N);if(sym){const R=[];for(let t=0;t<I.length;t+=3)R.push(I[t],I[t+2],I[t+1]);go(P.map(p=>[-p[0],p[1],p[2]]),R,typeof bone==='function'?p=>bone([-p[0],p[1],p[2]]).map(([i,w])=>[BI[flip(BONES[i])],w]):flip(bone),N&&N.map(n=>[-n[0],n[1],n[2]]))}return this}
 kugel(b,mat,c,r,o={}){const m=rotM(...(o.rot||[])),U=o.u||20,W=o.v||14,t0=o.t0||0,t1=o.t1||PI,P=[],N=[],I=[];r=typeof r==='number'?[r,r,r]:r;
  for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){const t=t0+(t1-t0)*j/W,a=i/U*2*PI,q=[sin(t)*sin(a),cos(t),sin(t)*cos(a)],l=q.map((v,s)=>v/r[s]),k=hypot(...l);P.push(mul(m,q.map((v,s)=>v*r[s])).map((v,s)=>v+c[s]));N.push(mul(m,l.map(v=>v/k)));if(i<U&&j<W){const s=j*(U+1)+i;I.push(s,s+U+1,s+1,s+1,s+U+1,s+U+2)}}
  return this.roh(b,mat,P,I,{...o,N})}
 ring(b,mat,c,R,r,o={}){const m=rotM(...(o.rot||[])),s=o.s||[1,1],U=o.u||22,W=o.v||8,P=[],N=[],I=[];
  for(let i=0;i<=U;i++)for(let j=0;j<=W;j++){const a=i/U*2*PI,t=j/W*2*PI,q=[cos(a)*(R+r*cos(t))*s[0],sin(a)*(R+r*cos(t))*s[1],r*sin(t)];P.push(mul(m,q).map((v,k)=>v+c[k]));N.push(mul(m,[cos(a)*cos(t),sin(a)*cos(t),sin(t)]));if(i<U&&j<W){const k=i*(W+1)+j;I.push(k,k+W+1,k+1,k+1,k+W+1,k+W+2)}}
  return this.roh(b,mat,P,I,{...o,N})}
 // Rohr/Kralle/Kristall entlang eines Pfads
 rohr(b,mat,pts,rad,o={}){const U=o.u||8,P=[],I=[],n=pts.length;let vor=null;for(let i=0;i<n;i++){const a=pts[max(0,i-1)],c=pts[min(n-1,i+1)];let t=c.map((v,k)=>v-a[k]),l=hypot(...t);t=t.map(v=>v/l);const up=abs(t[1])>.9?[0,0,1]:[0,1,0];let x=[up[1]*t[2]-up[2]*t[1],up[2]*t[0]-up[0]*t[2],up[0]*t[1]-up[1]*t[0]];if(vor){const q=vor[0]*t[0]+vor[1]*t[1]+vor[2]*t[2];x=vor.map((v,k)=>v-t[k]*q)}l=hypot(...x);x=vor=x.map(v=>v/l);const y=[t[1]*x[2]-t[2]*x[1],t[2]*x[0]-t[0]*x[2],t[0]*x[1]-t[1]*x[0]];
   for(let j=0;j<U;j++){const q=j/U*2*PI+(o.dreh||0),s=o.s||1;P.push(pts[i].map((v,k)=>v+(x[k]*cos(q)+y[k]*sin(q)*s)*rad[i]));if(i<n-1){const e=i*U+j,f=i*U+(j+1)%U;I.push(e,f,e+U,f,f+U,e+U)}}}
  P.push(pts[0],pts[n-1]);for(let j=0;j<U;j++){I.push(n*U,(j+1)%U,j,n*U+1,(n-1)*U+j,(n-1)*U+(j+1)%U)}return this.roh(b,mat,P,I,o)}
 kiste(b,mat,c,h,o={}){const m=rotM(...(o.rot||[])),P=[],I=[0,2,3,0,3,1,4,5,7,4,7,6,0,1,5,0,5,4,2,6,7,2,7,3,0,4,6,0,6,2,1,3,7,1,7,5];for(let i=0;i<8;i++)P.push(mul(m,[(i&1?1:-1)*h[0],(i&2?1:-1)*h[1],(i&4?1:-1)*h[2]]).map((v,k)=>v+c[k]));return this.roh(b,mat,P,I,{flat:true,...o})}
 pack(rig){const F=(x,y,z)=>{let d=9;for(const f of this.fields)d=min(d,f(x,y,z));return d},res={rig,teile:{}};let tot=0;
  for(const [name,o] of Object.entries(this.sets)){const n=o.p.length/3;tot+=n;let R=0;for(const v of o.p)R=max(R,abs(v));const s=32767/R;
   for(let t=0;t<o.i.length;t+=3){const [a,b,c]=[0,1,2].map(k=>o.p.slice(o.i[t+k]*3,o.i[t+k]*3+3)),u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]),m=o.n.slice(o.i[t]*3,o.i[t]*3+3);if((u[1]*v[2]-u[2]*v[1])*m[0]+(u[2]*v[0]-u[0]*v[2])*m[1]+(u[0]*v[1]-u[1]*v[0])*m[2]<0)[o.i[t+1],o.i[t+2]]=[o.i[t+2],o.i[t+1]]}
   const pos=new Int16Array(o.p.map(v=>Math.round(v*s))),nor=new Int8Array(n*4),mat=new Uint8Array(n*4);
   for(let i=0;i<n;i++){const p=o.p.slice(i*3,i*3+3),q=o.n.slice(i*3,i*3+3);let a=0,u=1;for(const [t,g] of[[.03,.5],[.08,.3],[.18,.2],[.35,.12]]){a+=g*max(0,t-F(p[0]+q[0]*t,p[1]+q[1]*t,p[2]+q[2]*t))/t}
    for(let k=0;k<3;k++)nor[i*4+k]=Math.round(q[k]*127);mat[i*4]=o.m[i];mat[i*4+1]=Math.round(255*max(.12,1-a*1.15))}
   const idx=n>65535?new Uint32Array(o.i):new Uint16Array(o.i),b=a=>Buffer.from(a.buffer).toString('base64');
   res.teile[name]={n,s:1/s,w:n>65535?4:2,pos:b(pos),nor:b(nor),mat:b(mat),si:b(new Uint8Array(o.si)),sw:b(new Uint8Array(o.sw)),idx:b(idx)}}
  return[JSON.stringify(res),tot]}
}
