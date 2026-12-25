import {BONES,Modell,ell,box,cap,cyl,noise,fbm,rotM,mul} from './kern.mjs';
import {writeFileSync} from 'fs';
const S={sym:true},SUB={sub:true},{sin,cos,abs,max,min,sqrt,PI,hypot}=Math;
// Materialnummern, Aussehen siehe stoffe.js
export const M={haut:0,ringel:1,hose:2,guertel:3,gummi:4,leder:5,wolle:6,teal:7,blau:8,auge:9,pupille:10,iris:11,zahn:12,granit:13,basalt:14,fluegel:15,gold:16,diamant:17,eis:18,obsidian:19,sack:20,seil:21,haut2:22,rotleder:23,streifen:24,panzer:25,glut:26,socke:27,fels:28,knochen:29,boden:30,mund:31,blatt:32,ranke:33,tentakel:34,goldhaut:35,weiss:36,fell:37,saft:38,kralle:39,ringel2:40,haut3:41,klar:42,iris2:43,haar:44,wolle2:45,lila:46,pink:47,lippe:48,hose2:49,lid:50,wasser:51,gischt:52,koralle:53,perle:54,koenigsgold:57,bluemchen:58,strick:59,altehaut:60,grauhaar:61,holz:62,samt:63,pelz:64,tatami:65,papier:66,laterne:67,trikot:68,gruen:69,blond:70,hellehaut:71,fussballschuh:72,fussball:73,matte:74,kies:75,gras:76,nadeln:77,rinde:78,bluete:79,gartenstein:80,zinnober:81,teich:82,anzug:83,hemd:84,chrom:85,lackleder:86};
const hand=(m,r,mat,q,h=.016)=>{const x=r.sh[0]+r.ua+r.fa,y=r.sh[1],z=r.sh[2],k=x+r.ha,pr=[['hL',box([x+r.ha*.5,y,z],[r.ha*.62,q*1.45,q*.72],q*.6),S],['fL',cap([x-.05,y,z],[x+.02,y,z],q*.85,q*.9),S],
  ['hL',cap([x+r.ha*.35,y+q*1.2,z+q*.3],[x+r.ha*1.05,y+q*2.1,z+q*.75],q*.55,q*.45),S]];
 for(const i of[-1,0,1])pr.push(['gL',cap([k,y+i*q,z],[k+r.fi,y+i*q*1.12,z],q*.52,q*.48),S],['jL',cap([k+r.fi,y+i*q*1.12,z],[k+r.fi*1.85,y+i*q*1.18,z],q*.47,q*.38),S]);
 m.form({mat,h,k:q*.35,w:.02,prims:pr})};
const zaehne=(m,b,mat,y,z,w,n,g,o={})=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n,u=i%2?1:-1,zz=z-(o.bogen||0)*x*x;m.rohr(b,mat,[[x,y-u*g*.5,zz-.02],[x,y-u*g*.1,zz],[x,y+u*g*.75,zz+.004]],[w/n*.62,w/n*.5,.003],{u:6})}};

// Freundliches Lächeln: eine glatte, helle Zahnreihe ohne Spitzen und Lücken
const laecheln=(m,y,z,b,k,t,r)=>{const P=[],R=[];for(let i=0;i<=16;i++){const x=(i/8-1)*b;P.push([x,y+x*x*k,z-x*x*t]);R.push(r*Math.pow(max(0,1-(x/b)**4),.5)+.002)}m.rohr('head',M.klar,P,R,{u:10})};
/* ===== POWER PAPI ===== */
function papi(){const m=new Modell(),r={hip:.80,torso:.95,head:1.72,sh:[.40,1.47,0],ua:.33,fa:.31,ha:.12,fi:.085,leg:[.19,.76],th:.31,sn:.28,fuss:.17,radius:.72,fuesse:.3};
 const falt=(x,y,z)=>(fbm(x*5,y*9,z*5)-.5)*.022;
 m.form({mat:M.ringel,h:.029,k:.13,w:.05,disp:falt,prims:[['torso',ell([0,1.26,.03],[.47,.405,.43])],['torso',cap([-.22,1.53,-.02],[.22,1.53,-.02],.15)],['hips',ell([0,1.0,0],[.33,.16,.29])],
  ['aL',cap([.38,1.47,0],[.70,1.47,0],.165,.115),S],['fL',cap([.74,1.47,0],[.97,1.47,0],.118,.092),S]]});
 m.form({mat:M.haut,h:.029,k:.05,prims:[['torso',cap([0,1.6,0],[0,1.7,0],.1)],['head',box([0,2.03,0],[.44,.285,.30],.10)],['head',ell([0,1.84,.2],[.34,.1,.13])],
  ['head',box([.485,2.04,-.01],[.075,.125,.1],.045),S],['head',ell([.565,2.04,.01],[.045,.07,.06]),{sub:true,sym:true}],['head',ell([0,1.99,.33],[.07,.055,.05])],['head',box([0,2.215,.27],[.33,.045,.07],.04)]],disp:(x,y,z)=>(fbm(x*7,y*7,z*7)-.5)*.018});
 m.kugel('head',M.gummi,[.545,2.04,.012],[.02,.045,.04],{sym:true,u:10,v:8});
 m.form({mat:M.mund,h:.02,k:.02,prims:[['head',cap([-.205,1.912,.292],[-.1,1.862,.318],.030,.044)],['head',cap([.205,1.912,.292],[.1,1.862,.318],.030,.044)],['head',cap([-.1,1.862,.318],[.1,1.862,.318],.044)]]});
 laecheln(m,1.876,.349,.172,1.15,.5,.024);
 for(const q of[1,-1]){const c=[q*.128,2.095,.262];m.kugel('head',M.auge,c,[.137,.122,.115],{u:26,v:18});m.ring('head',M.gummi,[c[0],c[1],c[2]+.035],.127,.021,{s:[1.03,.92],u:28});
  m.kugel('head',M.iris,[c[0]-q*.02,c[1]-.004,c[2]+.078],[.058,.058,.04],{u:18,v:10});m.kugel('head',M.pupille,[c[0]-q*.022,c[1]-.004,c[2]+.095],[.034,.036,.03],{u:14,v:10});
  m.kugel('head',M.haut,c,[.149,.134,.128],{t0:0,t1:1.22,rot:[.46,0,-q*.05],u:24,v:10});
  m.rohr('head',M.gummi,[[q*.055,2.262,.345],[q*.14,2.282,.352],[q*.245,2.255,.325]],[.014,.025,.010],{u:8})}
 // Mütze
 m.form({mat:M.wolle,h:.032,k:.05,prims:[['head',ell([0,2.36,-.015],[.44,.40,.345])],['head',box([0,2.1,0],[.6,.22,.6],.01),SUB],['head',cap([0,2.74,-.02],[.0,2.775,-.02],.035)]],disp:(x,y,z)=>sin(Math.atan2(x,z)*30)*.006+(fbm(x*6,y*6,z*6)-.5)*.02});
 m.form({mat:M.teal,h:.026,k:.03,prims:[['head',box([0,2.335,-.005],[.475,.062,.355],.055)]],disp:(x,y,z)=>(fbm(x*8,y*8,z*8)-.5)*.014});
 for(const y of[2.275,2.395])m.form({mat:M.blau,h:.024,k:.02,prims:[['head',box([0,y,-.005],[.487,.024,.367],.023)]]});
 // Hose, Gürtel
 m.form({mat:M.hose,h:.029,k:.09,w:.05,disp:(x,y,z)=>(fbm(x*7,y*13,z*7)-.5)*.026,prims:[['hips',ell([0,.84,0],[.315,.15,.255])],['lL',cap([.175,.78,0],[.19,.47,.0],.155,.142),S],['sL',cap([.19,.44,0],[.195,.235,0],.142,.185),S],['tL',box([.19,.02,0],[.3,.15,.3],.01),{sub:true,sym:true}]]});
 m.form({mat:M.guertel,h:.024,k:.02,prims:[['hips',cyl([0,.945,0],.338,.047,.02,[0,0,0],.84)]]});
 m.kiste('hips',M.gold,[0,.945,.292],[.075,.052,.014]);m.kiste('hips',M.gummi,[0,.945,.300],[.05,.028,.012]);for(const q of[1,-1])m.kiste('hips',M.gummi,[q*.17,.945,.252],[.014,.06,.016],{rot:[0,q*.62,0]});
 hand(m,r,M.haut,.078);
 // Schuhe: rechts einzeln, damit man ihn ausziehen kann
 const schuh=(q,set)=>{const x=q*.19,b=q>0?'tL':'tR',ar=false;
  m.form({mat:M.leder,h:.024,k:.07,set,ao:q>0,prims:[[b,ell([x,.125,.02],[.135,.12,.17])],[b,cap([x,.105,.12],[x,.095,.45],.10,.105)],[b,box([x,-.12,.1],[.4,.16,.9],.01),SUB],[b,cyl([x,.2,-.0],.125,.055,.03)]],disp:(X,Y,Z)=>(fbm(X*9,Y*9,Z*9)-.5)*.012});
  m.form({mat:M.gummi,h:.024,k:.04,set,ao:false,prims:[[b,cap([x,.03,.13],[x,.03,.46],.112,.118)],[b,cap([x,.02,-.07],[x,.02,.13],.12,.112)],[b,box([x,.2,.1],[.4,.155,.9],.01),SUB],[b,box([x,-.2,.1],[.4,.203,.9],.003),SUB]]});
  for(let i=0;i<4;i++){const z=.16+i*.062,y=.215-i*.008;for(const s of[1,-1])m.rohr(b,M.gummi,[[x-s*.055,y-.012,z-.02],[x,y+.006,z],[x+s*.055,y-.012,z+.02]],[.011,.013,.011],{u:6,set})}};
 schuh(1,'main');schuh(-1,'schuh');
 m.form({mat:M.socke,h:.022,k:.05,ao:false,prims:[['tR',cap([-.19,.09,-.03],[-.19,.075,.30],.078,.07)],['tR',cap([-.19,.09,-.02],[-.19,.26,0],.078,.075)],['tR',ell([-.215,.09,.36],[.04,.036,.05])]]});
 return[m,r]}

/* ===== MEGA MAMI ===== */
function mami(){const m=new Modell(),r={hip:.82,torso:.97,head:1.72,sh:[.345,1.48,0],ua:.33,fa:.31,ha:.11,fi:.08,leg:[.165,.78],th:.32,sn:.29,fuss:.17,radius:.72,fuesse:.26,wing:[.30,1.80,-.08],we:[.36,1.50,-.06],haar:1,br:[.135,2.232,.285],auge:[.125,.365,.31]};
 const falt=(x,y,z)=>(fbm(x*5,y*9,z*5)-.5)*.016;
 m.form({mat:M.ringel2,h:.027,k:.13,w:.05,disp:falt,prims:[['torso',ell([0,1.38,.025],[.345,.24,.265])],['torso',cap([-.17,1.51,-.01],[.17,1.51,-.01],.125)],['torso',ell([0,1.16,.01],[.245,.22,.20])],['hips',ell([0,.99,0],[.285,.13,.225])],
  ['aL',cap([.32,1.48,0],[.64,1.48,0],.125,.088),S],['fL',cap([.67,1.48,0],[.91,1.48,0],.09,.078),S]]});
 // Kopf: gleiche Kastenform wie Papi, aber weicher und zum Kinn schmaler
 m.form({mat:M.haut3,h:.026,k:.07,prims:[['torso',cap([0,1.58,0],[0,1.74,.01],.078)],['head',box([0,2.10,0],[.365,.235,.275],.16)],['head',ell([0,1.93,.045],[.265,.165,.225])],['head',ell([0,1.815,.12],[.12,.065,.10])],
  ['head',ell([.20,1.965,.165],[.10,.085,.085]),S],['head',ell([0,1.995,.283],[.036,.034,.036])],['head',ell([.375,2.03,-.02],[.045,.085,.06]),S]]});
 for(const q of[1,-1]){const c=[q*.132,2.080,.200];m.kugel('head',M.klar,c,[.123,.118,.104],{u:26,v:18});m.kugel('head',M.iris2,[c[0]-q*.010,c[1]+.000,c[2]+.061],[.070,.076,.049],{u:20,v:12});m.kugel('head',M.pupille,[c[0]-q*.011,c[1]+.000,c[2]+.082],[.037,.042,.032],{u:16,v:10});m.kugel('head',M.klar,[c[0]+.016,c[1]+.030,c[2]+.106],[.016,.018,.008],{u:8,v:6});
  m.kugel('head',M.lid,c,[.131,.126,.112],{t0:0,t1:.92,rot:[.34,0,q*.12],u:24,v:9});
  // Lidstrich mit Wimpern
  const L=[];for(let i=0;i<=10;i++){const a=-1.15+i*.23;L.push([c[0]+q*sin(a)*.126,c[1]+.052+cos(a)*.036-(a<0?.014*a*a:0),c[2]+cos(a)*.108+.006])}m.rohr('head',M.gummi,L,L.map((_,i)=>.006+.010*sin(PI*i/10)+(i>7?.003:0)),{u:6});
  for(let i=0;i<4;i++){const a=.35+i*.27,p=[c[0]+q*sin(a)*.124,c[1]+.054+cos(a)*.036,c[2]+cos(a)*.108];m.rohr('head',M.gummi,[p,[p[0]+q*(.016+i*.006),p[1]+.013,p[2]+.016],[p[0]+q*(.032+i*.008),p[1]+.034-i*.004,p[2]+.018]],[.008,.0055,.0015],{u:5})}
  // Augenbrauen hängen an eigenen Knochen: beim Laserblick ziehen sie sich zum V zusammen
  m.rohr(q>0?'bL':'bR',M.basalt,[[q*.048,2.212,.300],[q*.095,2.232,.306],[q*.160,2.243,.292],[q*.240,2.214,.240]],[.017,.023,.019,.004],{u:8});
  m.ring('head',M.gold,[q*.415,1.905,-.005],.052,.011,{rot:[0,PI/2-.25*q,0],u:24,v:7})}
 // Mund: volle Lippen, helles Lächeln
 {const P=(y,k)=>Array.from({length:13},(_,i)=>{const x=(i/6-1)*.142;return[x,y+x*x*k,.276-x*x*1.9]});m.rohr('head',M.lippe,P(1.853,2.5),Array.from({length:13},(_,i)=>.005+.017*sin(PI*i/12)),{u:8});laecheln(m,1.876,.278,.116,1.9,1.9,.0165);m.rohr('head',M.lippe,P(1.897,.62).map((p,i)=>[p[0],p[1]+(abs(i-6)===2?.006:i===6?-.003:0)-abs(i-6)*.0006,p[2]]),Array.from({length:13},(_,i)=>.004+.010*sin(PI*i/12)),{u:8})}
 // Lange Haare, die aus der Mütze fallen
 const ga=(x,y,z)=>sin(Math.atan2(x,z+.05)*34+y*5)*.010+(fbm(x*5,y*3,z*5)-.5)*.03;
 m.form({mat:M.haar,h:.029,k:.09,w:.07,disp:ga,prims:[['head',ell([0,2.10,-.17],[.375,.32,.185])],['head',cap([.355,2.27,-.02],[.40,1.90,-.02],.075,.085),S],['wL',cap([.18,1.92,-.24],[.20,1.62,-.27],.17,.15),S],['wL',cap([.405,1.90,-.02],[.355,1.62,.13],.085,.072),S],['vL',cap([.20,1.60,-.28],[.17,1.18,-.27],.15,.075),S],['vL',cap([.35,1.62,.14],[.265,1.24,.285],.070,.026),S]]});
 const hg=p=>{const u=glatt(1.98,1.80,p[1]),t=glatt(1.66,1.44,p[1]);return[[NR('head'),1-u],[NR('wL'),u*(1-t)],[NR('vL'),u*t]].filter(q=>q[1]>.01)};
 for(const [P,w] of[[[[.30,2.30,.18],[.385,2.16,.17],[.41,1.94,.12],[.40,1.70,.17],[.31,1.48,.29],[.33,1.30,.29],[.27,1.15,.30]],.044],[[[.37,2.28,.06],[.45,2.02,.0],[.43,1.80,-.07],[.40,1.60,-.21],[.35,1.40,-.27],[.39,1.18,-.25]],.046],[[[.36,2.26,-.10],[.45,1.95,-.14],[.42,1.70,-.20],[.46,1.45,-.20],[.38,1.20,-.22],[.42,1.04,-.20]],.052],[[[.16,2.25,-.33],[.20,1.92,-.41],[.13,1.62,-.43],[.22,1.36,-.41],[.14,1.10,-.35],[.18,.98,-.33]],.058]]){const K=kurve(P,24);m.rohr(hg,M.haar,K,K.map((_,i)=>w*Math.pow(sin(PI*(.12+.87*i/24)),.7)+.002),{u:8,s:.62,sym:true})}
 // Pony, zur Seite gestrichen
 for(const [P,w] of[[[[-.10,2.36,.27],[-.20,2.315,.290],[-.315,2.235,.235],[-.37,2.05,.15]],.042],[[[-.12,2.36,.25],[-.25,2.30,.27],[-.345,2.20,.19],[-.385,2.02,.10]],.055],[[[-.09,2.35,.27],[.02,2.312,.305],[.16,2.300,.295],[.31,2.235,.235],[.37,2.05,.15]],.042],[[[.05,2.36,.26],[.20,2.31,.28],[.33,2.22,.20],[.385,2.02,.10]],.055]]){const K=kurve(P,16);m.rohr('head',M.haar,K,K.map((_,i)=>w*Math.pow(sin(PI*(.20+.78*i/16)),.7)+.002),{u:8,s:.5})}
 // Mütze in Türkis mit lila Bund, leicht zurückgesetzt
 m.form({mat:M.wolle2,h:.031,k:.05,prims:[['head',ell([0,2.36,-.035],[.415,.36,.335])],['head',box([0,2.1,0],[.6,.235,.6],.01),SUB]],disp:(x,y,z)=>sin(Math.atan2(x,z)*30)*.006+(fbm(x*6,y*6,z*6)-.5)*.02});m.form({mat:M.pink,h:.027,k:.03,disp:(x,y,z)=>(fbm(x*22,y*22,z*22)-.5)*.06,prims:[['head',ell([0,2.79,-.05],[.115,.11,.115])]]});
 m.form({mat:M.lila,h:.026,k:.03,prims:[['head',box([0,2.365,-.02],[.435,.055,.335],.054)]],disp:(x,y,z)=>(fbm(x*8,y*8,z*8)-.5)*.012});
 for(const y of[2.312,2.418])m.form({mat:M.pink,h:.024,k:.02,prims:[['head',box([0,y,-.02],[.446,.020,.346],.019)]]});
 m.form({mat:M.hose2,h:.028,k:.09,w:.05,disp:(x,y,z)=>(fbm(x*7,y*13,z*7)-.5)*.018,prims:[['hips',ell([0,.87,0],[.285,.15,.225])],['lL',cap([.155,.80,0],[.165,.49,.0],.135,.105),S],['sL',cap([.165,.46,0],[.17,.235,0],.105,.125),S],['tL',box([.17,.02,0],[.3,.15,.3],.01),{sub:true,sym:true}]]});
 m.form({mat:M.guertel,h:.022,k:.02,prims:[['hips',cyl([0,.97,0],.292,.036,.018,[0,0,0],.80)]]});m.ring('hips',M.gold,[0,.97,.243],.046,.012,{s:[1.15,.9],u:22});
 hand(m,r,M.haut3,.062);
 for(const q of[1,-1]){const x=q*.165,b=q>0?'tL':'tR';m.ring(q>0?'fL':'fR',M.gold,[q*.955,1.48,0],.068,.012,{rot:[0,PI/2,0],u:22,v:7});
  m.form({mat:M.leder,h:.023,k:.07,prims:[[b,ell([x,.125,.02],[.115,.11,.15])],[b,cap([x,.10,.10],[x,.09,.37],.085,.09)],[b,box([x,-.12,.1],[.4,.16,.9],.01),SUB],[b,cyl([x,.2,0],.108,.05,.03)]]});
  m.form({mat:M.pink,h:.023,k:.04,ao:false,prims:[[b,cap([x,.03,.11],[x,.03,.385],.095,.101)],[b,cap([x,.02,-.06],[x,.02,.11],.103,.096)],[b,box([x,.2,.1],[.4,.155,.9],.01),SUB],[b,box([x,-.2,.1],[.4,.203,.9],.003),SUB]]});
  for(let i=0;i<3;i++){const z=.15+i*.06,y=.195-i*.008;for(const s of[1,-1])m.rohr(b,M.lila,[[x-s*.047,y-.012,z-.02],[x,y+.006,z],[x+s*.047,y-.012,z+.02]],[.010,.012,.010],{u:6})}}
 return[m,r]}

/* ===== BIRA ===== */
function bira(){const m=new Modell(),r={hip:.72,torso:.84,head:2.02,sh:[.74,1.68,0],ua:.36,fa:.36,ha:.19,fi:.12,leg:[.33,.66],th:.25,sn:.23,fuss:.18,radius:.95,fuesse:.22,wing:[.30,1.72,-.36],wl:.75};
 const roh=(x,y,z)=>(fbm(x*4.2,y*4.2,z*4.2)-.5)*.075+max(0,noise(x*9,y*9,z*9)-.62)*.06;
 // Granit-Rumpf aus verkeilten Felsblöcken
 m.form({mat:M.granit,h:.034,k:.045,w:.05,disp:roh,prims:[['torso',box([0,1.30,-.02],[.55,.50,.33],.09,[.04,0,0])],['torso',box([.30,1.60,.10],[.31,.23,.32],.09,[-.12,.18,.10]),S],['torso',box([0,1.76,-.10],[.62,.17,.30],.1,[.1,0,0])],
  ['torso',box([.24,1.27,.23],[.21,.13,.17],.06,[.05,.15,-.06]),S],['torso',box([.23,1.02,.20],[.20,.115,.17],.06,[-.1,.12,.05]),S],['torso',box([.52,1.22,.0],[.13,.34,.25],.08,[0,.2,.10]),S],
  ['hips',box([0,.80,0],[.50,.15,.31],.08)],['torso',box([0,1.34,.20],[.16,.44,.155],.07)],['aL',box([.76,1.76,-.01],[.23,.215,.26],.1,[.1,.2,-.22]),S],
  ['torso',ell([.05,1.44,.475],[.10,.135,.07],[0,0,.1]),SUB],['torso',ell([.27,1.10,.41],[.085,.105,.07],[0,0,-.2]),SUB]]});
 m.kugel('torso',M.obsidian,[.05,1.44,.408],[.078,.112,.045],{rot:[0,0,.1]});m.kugel('torso',M.obsidian,[.27,1.10,.345],[.066,.084,.04],{rot:[0,.1,-.2]});
 // Schwarze Arme und Beine
 const ro2=(x,y,z)=>(fbm(x*6,y*6,z*6)-.5)*.05;
 m.form({mat:M.basalt,h:.031,k:.05,w:.045,disp:ro2,prims:[['aL',cap([.82,1.68,0],[1.08,1.68,0],.165,.17),S],['fL',box([1.27,1.68,0],[.185,.195,.19],.08,[.1,0,.04]),S],['fL',box([1.38,1.68,0],[.075,.215,.21],.05,[.3,0,0]),S],
  ['lL',box([.33,.56,0],[.185,.17,.2],.08,[0,.1,0]),S],['sL',box([.33,.32,0],[.20,.135,.215],.07,[0,-.1,0]),S],['tL',box([.33,.115,.06],[.215,.115,.26],.07),S]]});
 hand(m,r,M.basalt,.098,.024);
 {const x=r.sh[0]+r.ua+r.fa+r.ha+r.fi*1.85,y=r.sh[1];for(const i of[-1,0,1])m.rohr('jL',M.knochen,[[x-.015,y+i*.116,0],[x+.06,y+i*.12,.012],[x+.155,y+i*.122,.055]],[.044,.036,.003],{u:8,sym:true});
  m.rohr('hL',M.knochen,[[x-.17,y+.2,.07],[x-.12,y+.235,.085],[x-.05,y+.26,.12]],[.042,.034,.003],{u:8,sym:true})}
 for(let i=0;i<4;i++){const x=.33+(i-1.5)*.105;m.rohr('tL',M.knochen,[[x,.085,.26],[x,.09,.35],[x,.02,.46]],[.05,.043,.004],{u:8,sym:true})}
 // Metallbänder mit Nieten
 for(const [b,c,R,q] of[['fL',[1.12,1.68,0],.178,[0,PI/2,0]],['sL',[.33,.44,0],.205,[PI/2,0,0]]]){m.ring(b,M.gold,c,R,.021,{rot:q,sym:true,u:26,v:6})}
 // Kopf
 m.form({mat:M.basalt,h:.023,k:.035,disp:(x,y,z)=>(fbm(x*9,y*9,z*9)-.5)*.026,prims:[['torso',cap([0,1.85,0],[0,2.02,.03],.15)],['head',box([0,2.22,.08],[.235,.205,.21],.05)],['head',box([0,2.335,.245],[.225,.04,.075],.03,[.15,0,0])],['head',box([0,2.06,.13],[.205,.075,.21],.045)],
  ['head',box([.115,2.245,.31],[.052,.045,.07],.012,[0,0,.12]),{sub:true,sym:true}],['head',box([0,2.355,.33],[.034,.032,.05],.01),SUB],['head',box([0,2.2,.30],[.035,.06,.045],.02)],['head',box([.17,2.13,.2],[.07,.07,.1],.04),S]]});
 m.kiste('head',M.eis,[.115,2.243,.268],[.043,.036,.018],{sym:true,rot:[0,0,.12]});m.kiste('head',M.eis,[0,2.355,.305],[.026,.025,.012]);
 for(const y of[2.215,2.17])m.kiste('head',M.granit,[0,y,.348],[.021,.017,.008]);
 m.form({mat:M.mund,h:.018,k:.02,prims:[['head',box([0,2.09,.31],[.165,.04,.045],.03)]]});zaehne(m,'head',M.knochen,2.09,.352,.32,9,.075,{bogen:.15});
 // Hörner: gestapelte schwarze Blöcke, im Zickzack
 {const st=[[.135,2.45,.06,.062],[.175,2.55,.045,.053],[.125,2.645,.03,.047],[.175,2.735,.01,.040],[.140,2.82,-.015,.034]];m.form({mat:M.basalt,h:.019,k:.012,ao:false,prims:st.map((c,i)=>['head',box([c[0],c[1],c[2]],[c[3],c[3]*1.12,c[3]],.013,[.1*i,.3*i,(i%2?.18:-.15)]),S])});
  for(const i of[1,3])m.ring('head',M.gold,[st[i][0]*.5+st[i-1][0]*.5,(st[i][1]+st[i-1][1])/2,(st[i][2]+st[i-1][2])/2],.043-.003*i,.011,{rot:[PI/2,0,0],sym:true,u:16,v:6})}
 // Knochenohren
 m.form({mat:M.knochen,h:.019,k:.05,ao:false,prims:[['head',cap([.22,2.22,.04],[.47,2.25,.02],.042,.036),S],['head',ell([.50,2.295,.02],[.055,.045,.045]),S],['head',ell([.505,2.205,.02],[.052,.043,.045]),S]]});
 // Goldkette rechts über die Brust
 const front=[[-.44,1.80,.30],[-.46,1.66,.415],[-.455,1.51,.435],[-.45,1.35,.40],[-.45,1.19,.37],[-.445,1.03,.37],[-.44,.89,.36]];
 front.forEach((c,i)=>m.ring('torso',M.gold,c,.068,.0225,{s:[.82,1.2],rot:[i===0?-.7:-.05,i%2?1.05:-.35,.05],u:22,v:8}));
 // Diamanten im Rücken
 let sd=5;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
 for(let i=0;i<26;i++){const u=i<9?0:1,y=u?1.05+rnd()*.95:1.0+i*.115,x=u?(rnd()-.5)*1.0:(rnd()-.5)*.08,l=(u?.13:.26)+rnd()*.17,R=(u?.032:.055)+rnd()*.022,d=[x*.9+(rnd()-.5)*.5,.35+rnd()*.7,-1],n=hypot(...d),z=-.33+(abs(y-1.4)>.45?.05:0),at=t=>[x+d[0]/n*t,y+d[1]/n*t,z+d[2]/n*t];
  m.rohr('torso',M.diamant,[at(-.08),at(l*.7),at(l)],[R*.8,R,R*.08],{u:6,flat:true,dreh:rnd()*3})}
 for(const [x,y,z,l] of[[.72,1.93,-.08,.20],[.84,1.90,-.12,.15],[.62,1.95,-.16,.16],[.79,1.93,.04,.10]])m.rohr('aL',M.diamant,[[x,y-.06,z],[x+.03,y+l*.7,z-.03],[x+.045,y+l,z-.045]],[.03,.04,.004],{u:6,flat:true,sym:true});
 // Flügel: Schwingarm und Klingenfedern
 const W=r.wing,E=[W[0]+.62,W[1]+.62,W[2]-.05],T=[E[0]+.66,E[1]-.12,E[2]-.02];r.we=E;
 m.form({mat:M.fluegel,h:.028,k:.07,w:.06,ao:false,disp:(x,y,z)=>(fbm(x*8,y*8,z*8)-.5)*.02,prims:[['wL',cap(W,E,.105,.085),S],['vL',cap(E,T,.088,.03),S],['wL',ell([W[0]+.44,W[1]+.35,W[2]-.03],[.30,.21,.052],[0,0,.75]),S],['vL',ell([E[0]+.22,E[1]-.15,E[2]-.03],[.33,.20,.045],[0,0,-.25]),S]]});
 for(const s of[1,-1]){m.kugel('vL',M.auge,[E[0]+.17,E[1]-.13,E[2]-.03+s*.038],[.085,.115,.026],{sym:true,u:18,v:10,rot:[0,0,.3]});m.ring('vL',M.gold,[E[0]+.17,E[1]-.13,E[2]-.03+s*.042],.1,.014,{s:[.86,1.16],rot:[0,0,.3],sym:true,u:22,v:6})}
 m.rohr('vL',M.knochen,[[E[0]-.02,E[1]+.05,E[2]],[E[0]+.02,E[1]+.17,E[2]+.03],[E[0]+.09,E[1]+.27,E[2]+.09]],[.045,.034,.003],{u:8,sym:true});
 const feder=(b,p,w,l,br,z)=>{const n=9,P=[],I=[];for(let i=0;i<=n;i++){const t=i/n,a=w-.28*t*t,x=p[0]+cos(a)*l*t,y=p[1]+sin(a)*l*t,g=br*(i===n?.02:Math.pow(sin(PI*(.16+.84*t)),.75)*(1.08-.35*t)),nx=-sin(a),ny=cos(a),bz=z-.05*sin(PI*t);
   P.push([x+nx*g,y+ny*g,bz],[x,y,bz+.02*(1-t)+.004],[x-nx*g,y-ny*g,bz],[x,y,bz-.02*(1-t)-.004]);if(i<n)for(let j=0;j<4;j++){const e=i*4+j,f=i*4+(j+1)%4;I.push(e,e+4,f,f,e+4,f+4)}}
  m.roh(b,M.fluegel,P,I,{flat:true,sym:true})};
 for(let i=0;i<8;i++){const t=i/7;feder('vL',[E[0]+.60-.62*t,E[1]-.10-.05*t,E[2]-.035],.12-1.32*t,.62+.42*sin(PI*(.25+t*.6)),.082,E[2]-.03-.012*i)}
 for(let i=0;i<7;i++){const t=i/6;feder('wL',[E[0]-.05-.5*t,E[1]-.10-.42*t,E[2]-.02],-1.18-.42*t,.98-.16*t,.085,E[2]-.05-.012*i)}
 for(let i=0;i<7;i++){const t=i/6;feder('vL',[E[0]+.52-.5*t,E[1]-.03-.03*t,E[2]],-.05-1.1*t,.40,.062,E[2]+.028+.006*i)}
 for(let i=0;i<5;i++){const t=i/4;feder('wL',[E[0]-.06-.42*t,E[1]-.03-.40*t,E[2]],-1.1-.45*t,.48,.065,E[2]+.03+.006*i)}
 return[m,r]}

/* ===== MR. BIG PLANT ===== */
const glatt=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},NR=n=>BONES.indexOf(n);
const kurve=(p,n)=>{const o=[],g=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);for(let i=0;i<=n;i++){const u=i/n*(p.length-1),k=min(p.length-2,u|0),t=u-k,P=j=>p[max(0,min(p.length-1,j))];o.push([0,1,2].map(q=>g(P(k-1)[q],P(k)[q],P(k+1)[q],P(k+2)[q],t)))}return o};
// Efeublatt: fünf Zacken, gewölbt, mit Rippen
const efeu=(m,b,c,R,o={})=>{const U=60,W=5,P=[],I=[],Q=rotM(...(o.rot||[])),h=o.h||.05;for(const s of[1,-1])for(let k=0;k<=W;k++)for(let i=0;i<U;i++){const a=i/U*2*PI,z=cos(a*2.5),l=.46+.54*Math.pow(abs(z),1.7)*(1-.35*glatt(1.9,3.14,abs(a>PI?a-2*PI:a))),q=k/W,r=R*l*q;
   P.push(mul(Q,[sin(a)*r,s>0?h*(1-q*q)+.016*(1-q)+.02*abs(z)*q*(1-q)*2+.008:-.006,cos(a)*r]).map((v,j)=>v+c[j]))}
 const N=(W+1)*U;for(let k=0;k<W;k++)for(let i=0;i<U;i++){const e=k*U+i,f=k*U+(i+1)%U;I.push(e,e+U,f,f,e+U,f+U,N+e,N+f,N+e+U,N+f,N+f+U,N+e+U)}for(let i=0;i<U;i++){const e=W*U+i,f=W*U+(i+1)%U;I.push(e,N+e,f,f,N+e,N+f)}m.roh(b,o.mat??M.blatt,P,I,o)};
const blatt=(m,b,a,e,w,o={})=>{const v=e.map((q,i)=>q-a[i]),p=t=>a.map((q,i)=>q+v[i]*t+(i===1?(o.hang??-.12)*t*t*hypot(...v):0));m.rohr(b,o.mat??M.blatt,[0,.12,.3,.5,.7,.86,1].map(p),[.12,.5,.92,1,.74,.4,.02].map(q=>q*w),{u:8,s:.17,...o})};
function pflanze(){const m=new Modell(),r={hip:1.0,torso:1.14,head:2.02,sh:[.52,1.80,0],ua:.42,fa:.42,ha:.15,fi:.14,leg:[.25,.96],th:.42,sn:.38,fuss:.16,radius:.76,fuesse:.22,wing:[.50,1.90,-.08],we:[.62,2.34,-.12],ranken:1};
 const faser=(x,y,z)=>sin((x*7+z*9+fbm(x*3,y*2,z*3)*9)*3.2)*.011+(fbm(x*6,y*3,z*6)-.5)*.05;
 const armf=(x,y,z)=>sin((y*8+z*8)*3+x*5+fbm(x*3,y*4,z*4)*6)*.009+(fbm(x*4,y*7,z*7)-.5)*.035;
 // Rumpf: breite Schultern, schmale Taille, aus Ranken gewachsen
 m.form({mat:M.ranke,h:.03,k:.10,w:.05,disp:faser,prims:[['torso',cap([-.36,1.76,-.02],[.36,1.76,-.02],.17)],['torso',ell([.2,1.62,.05],[.25,.24,.21],[0,0,.2]),S],['torso',cap([.27,1.66,0],[.14,1.2,0],.14,.12),S],['torso',cap([0,1.12,0],[0,1.5,-.03],.17,.22)],['hips',cap([-.16,1.0,0],[.16,1.0,0],.15)],['torso',cap([0,1.84,0],[0,2.0,.02],.12,.10)]]});
 m.form({mat:M.ranke,h:.028,k:.08,w:.045,disp:armf,prims:[['aL',ell([.54,1.81,0],[.18,.165,.17]),S],['aL',cap([.55,1.80,0],[.92,1.80,0],.125,.095),S],['fL',cap([.96,1.80,0],[1.32,1.80,0],.098,.078),S],['fL',ell([1.06,1.80,0],[.14,.115,.115]),S]]});
 m.form({mat:M.ranke,h:.029,k:.07,w:.045,disp:faser,prims:[['lL',cap([.24,.96,0],[.33,.60,.05],.145,.115),S],['sL',cap([.33,.56,.05],[.29,.20,0],.112,.10),S],['tL',cap([.28,.16,0],[.28,.07,.02],.105,.14),S]]});
 // Bauch: liegende Blattrippen
 for(let i=0;i<5;i++){const y=1.40-i*.068,w=.165-abs(i-1)*.006;m.rohr('torso',M.blatt,kurve([[-w-.03,y+.012,.10],[-w*.6,y,.205],[0,y-.008,.235],[w*.6,y,.205],[w+.03,y+.012,.10]],10),[.012,.024,.031,.034,.036,.036,.036,.034,.031,.024,.012],{u:8})}
 // Blaues Saftfenster in der Brust, eingefasst von Ranken
 m.form({mat:M.saft,h:.022,k:.02,ao:false,disp:(x,y,z)=>(fbm(x*9,y*9,z*9)-.5)*.03,prims:[['torso',box([0,1.60,.215],[.15,.145,.05],.035,[-.08,0,0])]]});
 for(const [a,b] of[[[-.17,1.44,.225],[-.175,1.77,.19]],[[.175,1.77,.19],[.17,1.44,.225]],[[-.19,1.76,.2],[.19,1.76,.2]],[[.19,1.45,.23],[-.19,1.45,.23]]])m.rohr('torso',M.ranke,kurve([a,a.map((v,i)=>(v+b[i])/2+(i===2?.035:0)),b],8),[.02,.03,.034,.03,.034,.03,.034,.03,.02],{u:7});
 // Ranken, die sich um Brust, Arme und Beine winden
 for(const [b,p,q] of[['torso',[[-.30,1.84,.10],[-.12,1.80,.19],[.22,1.70,.27],[.36,1.52,.12],[.20,1.34,-.14]],.026],['torso',[[.32,1.86,.08],[.38,1.62,.16],[.24,1.42,.18],[.02,1.22,.215],[-.17,1.12,.10]],.024]])m.rohr(b,M.ranke,kurve(p,18),Array.from({length:19},(_,i)=>q*sin(PI*(.08+.88*i/18))+.004),{u:7});
 const wind=(b,x0,x1,R,n,ph)=>{const P=[],Q=[];for(let i=0;i<=26;i++){const t=i/26,a=t*n*2*PI+ph,w=R*(1-.22*t);P.push([x0+(x1-x0)*t,1.80+sin(a)*w,cos(a)*w]);Q.push(.021*sin(PI*(.05+.93*t))+.003)}m.rohr(b,M.blatt,P,Q,{u:6,sym:true})};wind('aL',.60,.93,.128,1.6,.4);wind('fL',.98,1.30,.112,1.7,2);
 // Becken: Samenkapsel mit dunklem Rand
 m.form({mat:M.blatt,h:.026,k:.05,disp:(x,y,z)=>sin(x*46)*.007,prims:[['hips',ell([0,.945,.05],[.215,.20,.20])],['hips',box([0,1.2,0],[.5,.2,.5],.01),SUB]]});m.ring('hips',M.obsidian,[0,1.005,.03],.215,.022,{s:[1,.96],rot:[PI/2,0,0],u:34});
 m.rohr('hips',M.obsidian,kurve([[-.21,.99,.10],[-.15,.83,.19],[0,.745,.225],[.15,.83,.19],[.21,.99,.10]],12),Array(13).fill(.014),{u:6});
 for(let i=0;i<7;i++){const a=(i+.5)/7*2*PI;blatt(m,'hips',[sin(a)*.2,1.03,cos(a)*.17],[sin(a)*.37,.80,cos(a)*.33],.065,{hang:-.1})}
 // Ranke von der linken Hüfte
 m.rohr('hips',M.ranke,kurve([[.16,1.02,-.05],[.34,1.05,-.02],[.52,1.0,.04],[.62,.90,.02],[.58,.80,-.03],[.52,.84,-.03]],16),Array.from({length:17},(_,i)=>.045*(1-i/17)+.006),{u:8});blatt(m,'hips',[.5,1.0,.04],[.62,1.15,.10],.05);
 // Schulterblätter
 for(const [a,e,w] of[[[.46,1.93,.08],[.80,1.86,.26],.12],[[.42,1.94,-.08],[.78,1.92,-.26],.12],[[.52,1.95,0],[.90,2.0,.02],.11],[[.30,1.90,.12],[.44,1.76,.34],.09]])blatt(m,a[0]>.4?'aL':'torso',a,e,w,{sym:true,hang:-.22});
 // Tentakel: je drei, biegen sich zum Schießen nach vorn
 const gew=p=>{const t=glatt(2.18,2.50,p[1]),u=glatt(1.84,1.96,p[1]);return[[NR('torso'),1-u],[NR('wL'),u*(1-t)],[NR('vL'),u*t]].filter(q=>q[1]>.01)};
 for(const [x,z,dx,l,b] of[[.36,-.10,.03,.86,.05],[.52,-.05,.13,1.0,.09],[.66,-.10,.30,.98,.13]]){const P=kurve([[x,1.80,z],[x+dx*.2+b,2.05,z-.03],[x+dx*.55+b,2.34,z-.05],[x+dx*.95,1.92+l*.72,z-.02],[x+dx*1.25-.03,1.92+l,z+.07]],20);
  m.rohr(gew,M.tentakel,P,P.map((_,i)=>(.056*(1-i/20*.78)+.004)*(1+.10*(i%2))*(i===20?.25:1)),{u:9,sym:true});for(let i=5;i<18;i+=2){const p=P[i],R=.056*(1-i/20*.78);m.kugel(gew(p)[0][1]>.5?'wL':'vL',M.saft,[p[0],p[1],p[2]+R*.88],[R*.42,R*.42,R*.25],{sym:true,u:8,v:6})}}
 // Kopf: golden, zwei eingerollte Hörner, weiße Augen ohne Pupillen
 m.form({mat:M.goldhaut,h:.022,k:.055,disp:(x,y,z)=>(fbm(x*8,y*8,z*8)-.5)*.022,prims:[['head',ell([0,2.27,.03],[.165,.215,.175])],['head',ell([0,2.12,.075],[.15,.105,.13])],['head',cap([0,1.98,.02],[0,2.1,.03],.10,.12)],['head',box([.075,2.325,.165],[.075,.024,.04],.02,[.25,.25,.42]),S],['head',ell([0,2.215,.205],[.032,.05,.035])],['head',ell([.115,2.19,.13],[.05,.05,.05]),S],
  ['head',ell([.078,2.262,.215],[.052,.030,.04],[0,.3,.38]),{sub:true,sym:true}]]});
 for(const q of[1,-1]){m.kugel('head',M.weiss,[q*.074,2.258,.172],[.050,.031,.028],{rot:[0,q*.3,q*.36],u:18,v:12});m.rohr('head',M.gummi,[[q*.016,2.275,.222],[q*.075,2.312,.222],[q*.15,2.352,.165]],[.014,.021,.005],{u:7})}
 m.rohr('head',M.mund,kurve([[-.105,2.085,.165],[-.06,2.125,.198],[0,2.135,.21],[.06,2.125,.198],[.105,2.085,.165]],10),[.006,.015,.022,.027,.030,.030,.030,.027,.022,.015,.006],{u:8});for(const q of[1,-1])m.rohr('head',M.zahn,[[q*.026,2.135,.222],[q*.026,2.10,.232],[q*.026,2.062,.228]],[.019,.018,.007],{u:8});
 m.rohr('head',M.goldhaut,kurve([[.05,2.42,.03],[.10,2.53,.03],[.22,2.60,.04],[.36,2.575,.05],[.44,2.47,.07],[.42,2.36,.10],[.355,2.35,.12]],22),Array.from({length:23},(_,i)=>(.050*(1-i/23)+.007)*(1+.07*(i%2))),{u:10,sym:true});
 for(let i=0;i<9;i++){const a=i/9*2*PI;blatt(m,'torso',[sin(a)*.10,1.94,.01+cos(a)*.10],[sin(a)*.27,2.00-.03*cos(a),.01+cos(a)*.27],.07,{hang:-.25})}
 m.rohr('torso',M.ranke,kurve([[.17,1.90,.02],[.215,2.15,.05],[.23,2.40,.04],[.27,2.60,.05]],12),Array.from({length:13},(_,i)=>.022-.0012*i),{u:7});blatt(m,'torso',[.27,2.59,.05],[.31,2.74,.07],.035,{hang:0});
 // rechter Arm: Wurzelrohr mit Haken; linke Hand: lange Krallen
 m.form({mat:M.ranke,h:.025,k:.04,w:.03,disp:armf,prims:[['fR',cyl([-1.22,1.80,0],.155,.21,.04,[0,0,PI/2])],['hR',cyl([-1.43,1.80,0],.115,.06,.03,[0,0,PI/2])]]});for(const x of[1.03,1.22,1.41])m.ring('fR',M.blatt,[-x,1.80,0],x>1.4?.118:.158,.02,{rot:[0,PI/2,0],u:24});
 m.rohr('hR',M.saft,[[-1.44,1.80,0],[-1.54,1.80,0],[-1.62,1.80,0],[-1.67,1.80,0]],[.07,.075,.055,.006],{u:14});m.rohr('hR',M.ranke,kurve([[-1.36,1.70,.06],[-1.50,1.62,.12],[-1.63,1.64,.15],[-1.66,1.75,.14],[-1.59,1.79,.12]],14),Array.from({length:15},(_,i)=>.040*(1-i/16)+.004),{u:8});
 for(let i=0;i<4;i++){const a=i*PI/2+.6;blatt(m,'fR',[-1.05,1.80+sin(a)*.15,cos(a)*.15],[-.88,1.80+sin(a)*.34,cos(a)*.34],.07,{hang:0})}
 m.form({mat:M.ranke,h:.022,k:.04,w:.03,prims:[['hL',ell([1.42,1.80,0],[.12,.115,.075])],['fL',cap([1.28,1.80,0],[1.38,1.80,0],.075,.08)]]});
 for(const [y,l] of[[.088,.9],[.03,1.05],[-.03,1],[-.088,.85]])m.rohr('gL',M.ranke,[[1.44,1.80+y*.8,0],[1.50,1.80+y,0],[1.51+.14*l,1.80+y*1.2,0]],[.034,.036,.03],{u:8}),m.rohr('jL',M.kralle,[[1.49+.14*l,1.80+y*1.2,0],[1.57+.18*l,1.80+y*1.28,.0],[1.60+.33*l,1.80+y*1.3,.05]],[.032,.027,.003],{u:8});
 m.rohr('hL',M.kralle,[[1.38,1.88,.04],[1.47,1.94,.09],[1.58,1.95,.13]],[.036,.027,.003],{u:8});
 // Rindenflecken auf den Beinen, Efeufüße auf Seerosenblättern
 m.kugel('sL',M.fels,[.385,.42,.045],[.05,.13,.085],{rot:[0,0,.1]});m.kugel('sL',M.fels,[.24,.33,.09],[.065,.085,.05]);m.kugel('sR',M.fels,[-.23,.38,.07],[.05,.12,.06]);
 for(let i=0;i<5;i++){const a=(i-2)*.95;m.rohr('tL',M.ranke,kurve([[.28,.11,.02],[.28+sin(a)*.15,.09,.02+cos(a)*.17],[.28+sin(a)*.27,.045,.02+cos(a)*.31]],6),[.075,.07,.06,.05,.038,.022,.005],{u:7,sym:true})}
 efeu(m,'tL',[.29,.035,.06],.50,{sym:true,h:.045});efeu(m,'tL',[.29,.012,-.02],.42,{sym:true,h:.02,rot:[0,.62,0]});
 for(const [a,e] of[[[.34,.70,.13],[.50,.74,.26]],[[.30,.30,.10],[.42,.42,.24]],[[.20,.62,-.08],[.22,.70,-.27]]])blatt(m,'lL',a,e,.055,{sym:true});
 for(const [y,x,l] of[[1.80,.12,.3],[1.55,.2,.34],[1.30,.1,.28]])blatt(m,'torso',[x,y,-.20],[x*1.6,y-.12,-.20-l],.10,{sym:true,hang:-.2});
 return[m,r]}

/* ===== DER KLEINE AFFE am Lebensbalken ===== */
function affe(){const m=new Modell(),r={hip:.42,torso:.50,head:.94,sh:[.15,.86,0],ua:.36,fa:.36,ha:.07,fi:.07,leg:[.10,.40],th:.19,sn:.17,fuss:.05};
 const zott=(x,y,z)=>(fbm(x*16,y*9,z*16)-.5)*.045;
 m.form({mat:M.fell,h:.026,k:.06,w:.03,disp:zott,prims:[['torso',ell([0,.66,0],[.18,.27,.155])],['hips',ell([0,.46,0],[.155,.12,.14])],['head',ell([0,1.10,.01],[.185,.17,.165])],['head',ell([.185,1.13,-.01],[.055,.065,.03]),S],['aL',cap([.14,.86,0],[.51,.86,0],.062,.046),S],['fL',cap([.51,.86,0],[.87,.86,0],.048,.042),S],['hL',ell([.91,.86,0],[.06,.055,.035]),S],['lL',cap([.10,.42,0],[.11,.21,.01],.066,.052),S],['sL',cap([.11,.21,.01],[.11,.06,0],.05,.042),S],['tL',ell([.11,.04,.05],[.055,.035,.11]),S]]});
 m.form({mat:M.haut2,h:.024,k:.05,prims:[['head',ell([.055,1.135,.11],[.075,.075,.07]),S],['head',ell([0,1.035,.13],[.10,.07,.075])]]});
 for(const q of[1,-1]){m.kugel('head',M.auge,[q*.06,1.145,.158],[.045,.050,.035],{u:14,v:10});m.kugel('head',M.pupille,[q*.055,1.143,.186],[.019,.022,.012],{u:10,v:8});m.kugel('head',M.haut2,[q*.19,1.13,.012],[.032,.04,.012],{u:10,v:8})}
 m.rohr('head',M.mund,kurve([[-.075,1.045,.175],[0,1.010,.205],[.075,1.045,.175]],8),[.004,.010,.014,.016,.017,.016,.014,.010,.004],{u:7});for(const q of[1,-1])m.rohr('head',M.zahn,[[q*.03,1.025,.205],[q*.03,.995,.210]],[.010,.003],{u:6});
 const x=.15+.72+.07;for(const i of[-1,0,1]){m.rohr('gL',M.fell,[[x-.03,.86+i*.032,0],[x+.07,.86+i*.040,0]],[.021,.019],{u:7,sym:true});m.rohr('jL',M.kralle,[[x+.06,.86+i*.040,0],[x+.13,.86+i*.043,.004],[x+.20,.86+i*.045,.014]],[.021,.017,.003],{u:7,sym:true});m.rohr('tL',M.kralle,[[.11+i*.035,.04,.12],[.11+i*.045,.045,.18],[.11+i*.05,.02,.235]],[.018,.015,.002],{u:7,sym:true})}
 m.rohr('hips',M.fell,kurve([[0,.42,-.10],[.05,.28,-.24],[.20,.22,-.28],[.32,.32,-.24],[.30,.44,-.22],[.23,.42,-.22]],18),Array.from({length:19},(_,i)=>.030-.0009*i),{u:8});
 return[m,r]}

/* ===== GEGNER ===== */
function gegner(n){const m=new Modell(),r=[{hip:.95,torso:1.08,head:1.80,sh:[.34,1.62,0],ua:.33,fa:.32,ha:.12,fi:.08,leg:[.16,.92],th:.40,sn:.38,fuss:.14,radius:.72,fuesse:.25},
  {hip:.95,torso:1.08,head:1.90,sh:[.44,1.70,0],ua:.33,fa:.32,ha:.13,fi:.09,leg:[.17,.92],th:.40,sn:.38,fuss:.14,radius:.76,fuesse:.3},
  {hip:1.02,torso:1.16,head:1.98,sh:[.46,1.78,0],ua:.36,fa:.35,ha:.14,fi:.1,leg:[.18,.98],th:.43,sn:.40,fuss:.15,radius:.76,fuesse:.25}][n];
 const [sx,sy]=r.sh,L=r.leg,kn=L[1]-r.th,fu=r.fuss,el=sx+r.ua,wr=el+r.fa,H=r.head;
 const bein=(mat,a,b,c,o={})=>m.form({mat,h:.03,k:.07,w:.045,disp:o.disp,prims:[['hips',ell([0,r.hip,0],[L[0]+a*.95,.15,a*1.35])],['lL',cap([L[0],L[1]-.05,0],[L[0]+.01,kn+.04,.01],a,b),S],['sL',cap([L[0]+.01,kn-.02,.0],[L[0]+.01,fu+.05,0],b,c),S]]});
 const fuss=(mat,w,l,hh)=>m.form({mat,h:.026,k:.06,prims:[['tL',cap([L[0],.075,-.02],[L[0],.07,l],w,w*.95),S],['tL',cyl([L[0],fu,0],w*.95,hh,.03),S],['tL',box([0,-.2,0],[1,.203,1],.003),SUB]]});
 if(n===0){const st=(x,y,z)=>(fbm(x*9,y*9,z*9)-.5)*.045;
  m.form({mat:M.sack,h:.03,k:.09,disp:st,prims:[['torso',ell([0,1.42,0],[.33,.37,.25])],['hips',ell([0,1.02,0],[.27,.17,.22])],['aL',cap([.32,sy,0],[el-.04,sy,0],.12,.1),S]]});
  m.form({mat:M.sack,h:.027,k:.06,disp:st,prims:[['head',ell([0,2.08,.01],[.25,.28,.24])],['head',cap([0,2.33,0],[.05,2.47,-.03],.07,.1)]]});
  m.ring('torso',M.seil,[0,1.80,0],.13,.03,{rot:[PI/2,0,0]});m.ring('head',M.seil,[.01,2.345,0],.085,.022,{rot:[PI/2,0,0]});
  for(const q of[1,-1])for(const s of[1,-1])m.rohr('head',M.gummi,[[q*.1-.045,2.12+s*.045,.232],[q*.1,2.12,.25],[q*.1+.045,2.12-s*.045,.232]],[.012,.014,.012],{u:6});
  for(let i=-3;i<=3;i++)m.rohr('head',M.gummi,[[i*.04,1.99,.222-abs(i)*.007],[i*.04,1.955,.225-abs(i)*.007],[i*.04,1.92,.212-abs(i)*.007]],[.007,.008,.007],{u:5});m.rohr('head',M.gummi,[[-.14,1.955,.195],[0,1.955,.226],[.14,1.955,.195]],[.007,.009,.007],{u:5});
  m.form({mat:M.seil,h:.028,k:.03,w:.03,disp:(x,y,z)=>sin(x*90)*.005*(x>.6||x<-.6),prims:[['fL',cap([el-.02,sy,0],[wr-.02,sy,0],.095,.09),S]]});hand(m,r,M.sack,.062);
  bein(M.sack,.125,.105,.1,{disp:st});for(const y of[kn,fu+.14])m.ring('sL',M.seil,[L[0]+.01,y,0],.112,.024,{rot:[PI/2,0,0],sym:true,u:18});fuss(M.seil,.095,.17,.04);
  for(const [R,q] of[[.15,.019],[.085,.017]])m.ring('torso',M.rotleder,[0,1.45,.247],R,q,{rot:[-.03,0,0],u:26,v:6});m.kugel('torso',M.rotleder,[0,1.45,.25],[.035,.035,.02])}
 if(n===1){const mu=(x,y,z)=>(fbm(x*6,y*6,z*6)-.5)*.02;
  m.form({mat:M.haut2,h:.03,k:.09,w:.045,disp:mu,prims:[['torso',cap([0,1.80,0],[0,1.93,.01],.125)],['torso',cap([.12,1.80,-.02],[.38,1.74,-.01],.11),S],['torso',ell([.17,1.66,.13],[.19,.13,.13]),S],['aL',ell([.46,sy+.01,0],[.17,.155,.16]),S],['aL',ell([.63,sy+.03,0],[.17,.125,.12]),S],['aL',cap([.5,sy,0],[el,sy,0],.10,.09),S],['fL',ell([el+.12,sy,0],[.18,.105,.105]),S]]});
  m.form({mat:M.streifen,h:.03,k:.1,disp:mu,prims:[['torso',ell([0,1.50,0],[.385,.35,.265])],['torso',ell([.15,1.655,.115],[.18,.12,.14]),S],['hips',ell([0,1.09,0],[.29,.16,.23])],['torso',cap([.2,1.62,0],[.2,1.86,-.02],.10),S]]});
  m.form({mat:M.haut2,h:.027,k:.06,disp:mu,prims:[['head',box([0,2.10,.0],[.185,.225,.205],.13)],['head',ell([0,1.98,.10],[.155,.09,.125])],['head',ell([0,2.085,.215],[.045,.055,.05])],['head',box([0,2.175,.175],[.15,.03,.05],.025)],['head',ell([.195,2.08,0],[.03,.055,.04]),S]]});
  for(const q of[1,-1]){m.kugel('head',M.auge,[q*.077,2.125,.172],[.042,.036,.04],{u:14,v:10});m.kugel('head',M.pupille,[q*.072,2.122,.203],[.017,.018,.013],{u:10,v:8});m.rohr('head',M.gummi,[[q*.03,2.165,.225],[q*.09,2.185,.225],[q*.15,2.165,.18]],[.012,.021,.008],{u:6});
   m.rohr('head',M.gummi,[[q*.005,2.025,.255],[q*.07,2.005,.262],[q*.15,2.02,.215],[q*.205,2.085,.17],[q*.19,2.12,.165]],[.026,.036,.027,.014,.004],{u:8})}
  m.form({mat:M.gummi,h:.026,k:.02,prims:[['head',cyl([0,2.29,-.01],.33,.016,.013)],['head',cyl([0,2.45,-.01],.205,.17,.03)]]});m.form({mat:M.rotleder,h:.024,k:.02,prims:[['head',cyl([0,2.335,-.01],.213,.034,.012)]]});
  m.form({mat:M.rotleder,h:.026,k:.07,w:.03,prims:[['hL',ell([wr+.13,sy,.01],[.19,.155,.145]),S],['hL',cap([wr+.06,sy+.12,.06],[wr+.19,sy+.13,.09],.055),S],['hL',cap([wr-.04,sy,0],[wr+.02,sy,0],.095,.1),S]]});m.ring('hL',M.zahn,[wr-.03,sy,0],.1,.018,{rot:[0,PI/2,0],sym:true});
  bein(M.gummi,.155,.115,.09,{disp:mu});fuss(M.rotleder,.092,.17,.13);m.form({mat:M.gold,h:.024,k:.02,prims:[['hips',cyl([0,1.10,0],.292,.05,.018,[0,0,0],.82)]]});m.kugel('hips',M.gold,[0,1.10,.245],[.10,.075,.03])}
 if(n===2){const ko=(x,y,z)=>(fbm(x*7,y*7,z*7)-.5)*.022;
  m.form({mat:M.basalt,h:.03,k:.08,w:.045,disp:ko,prims:[['torso',ell([0,1.52,-.01],[.33,.36,.23])],['torso',cap([0,1.05,0],[0,1.4,-.01],.2,.2)],['torso',cap([0,1.84,0],[0,2.02,.02],.12)],['torso',cap([.1,1.86,-.03],[.40,1.80,-.01],.115),S],['aL',ell([.62,sy+.02,0],[.19,.125,.12]),S],['aL',cap([.46,sy,0],[el,sy,0],.12,.09),S],['fL',cap([el,sy,0],[wr,sy,0],.095,.08),S]]});
  m.form({mat:M.panzer,h:.028,k:.03,disp:ko,prims:[['torso',box([.155,1.70,.13],[.165,.13,.14],.07,[-.15,.25,.08]),S],['torso',box([.095,1.50,.17],[.085,.062,.09],.03,[0,.2,0]),S],['torso',box([.09,1.36,.155],[.08,.058,.09],.03,[0,.2,0]),S],['hips',box([0,1.10,.0],[.29,.08,.225],.06)],['torso',box([0,1.72,-.17],[.30,.17,.09],.06)],
   ['aL',ell([.52,sy+.095,0],[.205,.14,.205],[0,0,-.3]),S],['fL',box([el+.18,sy+.02,0],[.15,.105,.11],.05),S],['sL',box([L[0]+.01,kn-.2,.03],[.105,.17,.11],.05),S],['lL',box([L[0]+.03,kn+.24,.03],[.12,.14,.12],.05),S]]});
  for(const [y,w] of[[1.84,.0],[1.79,.1]])for(const q of[1])m.rohr('torso',M.gold,[[.01+w,y-.19,.29],[.13+w*.6,y-.23,.27],[.3,y-.13,.18]],[.012,.014,.01],{u:6,sym:true});
  for(const [x,z,l] of[[.54,.02,.26],[.62,-.08,.2],[.62,.1,.2]])m.rohr('aL',M.gold,[[x,sy+.17,z],[x+.05,sy+.17+l*.6,z*1.4],[x+.12,sy+.17+l,z*1.7]],[.045,.032,.003],{u:8,sym:true});
  m.kugel('torso',M.glut,[0,1.62,.255],[.05,.065,.035]);m.ring('torso',M.gold,[0,1.62,.262],.062,.014,{s:[.9,1.15]});m.kiste('hips',M.gold,[0,1.10,.232],[.075,.07,.012],{rot:[0,0,PI/4]});
  m.form({mat:M.panzer,h:.025,k:.04,disp:ko,prims:[['head',ell([0,2.20,.0],[.205,.255,.225])],['head',box([0,2.06,.13],[.13,.09,.10],.05)],['head',box([0,2.255,.185],[.18,.032,.06],.025,[.2,0,0])],['head',box([.085,2.19,.235],[.062,.024,.06],.01,[0,0,.28]),{sub:true,sym:true}]]});
  m.kiste('head',M.glut,[.085,2.187,.188],[.055,.02,.012],{sym:true,rot:[0,.2,.28]});zaehne(m,'head',M.knochen,2.05,.232,.2,7,.055);
  m.rohr('head',M.gold,[[.13,2.36,.05],[.27,2.46,.03],[.36,2.62,-.02],[.33,2.80,-.03],[.24,2.92,.05]],[.075,.066,.05,.03,.003],{u:12,sym:true});m.rohr('head',M.gold,[[0,2.40,.14],[0,2.47,.0],[0,2.38,-.17]],[.012,.028,.012],{u:6});
  bein(M.basalt,.145,.11,.085,{disp:ko});fuss(M.panzer,.098,.2,.09);for(let i=-1;i<2;i++)m.rohr('tL',M.gold,[[L[0]+i*.06,.07,.26],[L[0]+i*.063,.07,.33],[L[0]+i*.066,.015,.39]],[.034,.027,.003],{u:7,sym:true});
  hand(m,r,M.panzer,.064);const x=wr+r.ha+r.fi*1.85;for(const i of[-1,0,1])m.rohr('jL',M.gold,[[x-.01,sy+i*.076,0],[x+.04,sy+i*.078,.01],[x+.09,sy+i*.08,.035]],[.027,.02,.002],{u:7,sym:true})}
 return[m,r]}

/* ===== KULISSE: Gerippe eines Riesen (Einheit: Meter) ===== */
function kulisse(){const m=new Modell();m.raum=[-9,-3,-9,9,13,9];const ro=(x,y,z)=>(fbm(x*.9,y*.9,z*.9)-.5)*.5;
 m.form({mat:M.knochen,h:.26,k:1.1,disp:ro,ao:true,prims:[['hips',ell([0,6.6,-1.2],[4.3,3.9,4.6])],['hips',box([0,3.6,1.6],[2.3,1.7,2.0],.8)],['hips',box([2.4,4.9,1.8],[1.5,.6,1.2],.5,[0,.5,-.2]),S],['hips',box([0,6.35,2.6],[3.3,.5,.8],.4)],
  ['hips',ell([1.65,5.05,3.0],[1.15,1.0,2.0],[0,0,-.2]),{sub:true,sym:true}],['hips',ell([.42,3.75,3.5],[.42,.8,1.2],[0,0,.25]),{sub:true,sym:true}],['hips',box([2.6,1.4,.8],[.4,1.6,1.9],.35,[.2,-.2,0]),S],['hips',box([0,.4,2.6],[2.3,.55,.9],.4)]]});
 for(let i=0;i<10;i++){const x=(i-4.5)*.44;m.rohr('hips',M.zahn,[[x,2.5,3.45-x*x*.09],[x,1.9,3.55-x*x*.09],[x,1.2+(i%3)*.12,3.5-x*x*.09]],[.24,.23,.05],{u:7});m.rohr('hips',M.zahn,[[x,.5,3.4-x*x*.09],[x,1.0,3.45-x*x*.09],[x,1.45,3.4-x*x*.09]],[.2,.19,.04],{u:7})}
 m.kugel('hips',M.glut,[1.65,4.95,1.9],[.34,.34,.2],{sym:true});
 for(const [s] of[[1]])m.rohr('hips',M.basalt,[[3.2,8.6,-.6],[5.4,9.6,-.6],[7.2,11,.2],[8.0,13.2,1.6],[7.2,15.4,3.4]],[1.15,1.0,.8,.5,.03],{u:14,sym:true});
 // Rippen rund um den Kampfplatz
 for(let i=0;i<12;i++){const a=(-90+34+i*(250/11))*PI/180,j=(i*37%7)/7,h=9+j*3.5,kn=i%5===3?.55:1,P=[],R=[];for(let k=0;k<=9;k++){const t=k/9*kn,q=13.6+sin(t*2.6)*3.1-t*t*4.6,w=a+t*.12;P.push([cos(w)*q,-.8+h*t*(1.25-.25*t),sin(w)*q]);R.push((.62-.42*t)*(1+.12*sin(k*2.3))*(k===9&&kn===1?.08:1))}m.rohr('hips',M.knochen,P,R,{u:10,set:'rippen',s:.72})}
 return[m,{}]}

/* ===== KING KORALLE ===== Körper aus Wasser (Teil "wasser", durchscheinend), Krone und Dreizack golden (Teil "main") */
function koralle(){const m=new Modell(),r={hip:1.04,torso:1.20,head:1.98,sh:[.43,1.72,0],ua:.36,fa:.35,ha:.12,fi:.085,leg:[0,1.0],th:.42,sn:.38,fuss:.18,radius:.74,fuesse:0,wing:[.20,2.02,-.14],we:[.30,1.70,-.24],haar:1,welle:1,dreizack:[-1.12,-.10,.055]};
 const W={set:'wasser'},flies=(x,y,z)=>sin(Math.atan2(x,z)*3+y*11)*.010+(fbm(x*4,y*3,z*4)-.5)*.045,wirbel=(x,y,z)=>sin(Math.atan2(x,z)*3+y*12)*.026+(fbm(x*5,y*4,z*5)-.5)*.05;
 // Oberkörper: kräftig, breite Schultern, läuft unten in eine Wassersäule aus
 m.form({...W,mat:M.wasser,h:.030,k:.10,w:.05,disp:flies,prims:[['torso',cap([-.27,1.70,-.02],[.27,1.70,-.02],.15)],['torso',ell([.135,1.60,.10],[.165,.13,.115],[0,0,.12]),S],['torso',cap([0,1.24,0],[0,1.56,-.02],.17,.245)],['torso',ell([.055,1.36,.13],[.07,.12,.07]),S],['torso',cap([0,1.78,-.01],[0,1.94,.01],.115,.10)],
  ['aL',ell([.46,1.73,0],[.165,.15,.155]),S],['aL',cap([.48,1.72,0],[.77,1.72,0],.112,.085),S],['aL',ell([.62,1.745,.02],[.12,.075,.08]),S],['fL',cap([.80,1.72,0],[1.11,1.72,0],.092,.066),S],['fL',ell([.91,1.72,0],[.12,.095,.095]),S]]});
 m.form({...W,mat:M.wasser,h:.030,k:.12,w:.06,disp:wirbel,prims:[['hips',cap([0,1.24,0],[0,1.0,0],.18,.175)],['lL',cap([0,.96,0],[0,.62,0],.175,.165)],['sL',cap([0,.58,0],[0,.24,0],.165,.24)],['tL',ell([0,.12,0],[.44,.13,.44])]]});
 {const q=.050,x=r.sh[0]+r.ua+r.fa,y=r.sh[1],k=x+r.ha,pr=[['hL',box([x+r.ha*.5,y,0],[r.ha*.62,q*1.45,q*.75],q*.6),S],['fL',cap([x-.05,y,0],[x+.02,y,0],q*.95,q*.95),S],['hL',cap([x+r.ha*.35,y+q*1.2,q*.3],[x+r.ha*1.05,y+q*2.1,q*.75],q*.55,q*.42),S]];
  for(const i of[-1,0,1])pr.push(['gL',cap([k,y+i*q,0],[k+r.fi,y+i*q*1.12,0],q*.52,q*.48),S],['jL',cap([k+r.fi,y+i*q*1.12,0],[k+r.fi*1.9,y+i*q*1.18,0],q*.47,q*.32),S]);m.form({...W,mat:M.wasser,h:.0165,k:q*.35,w:.02,prims:pr})}
 // Kopf mit starker Stirn, Nase, Wangen
 m.form({...W,mat:M.wasser,h:.022,k:.055,disp:(x,y,z)=>(fbm(x*7,y*7,z*7)-.5)*.02,prims:[['head',ell([0,2.24,.01],[.185,.225,.195])],['head',ell([0,2.09,.06],[.150,.12,.14])],['head',box([.078,2.292,.165],[.078,.026,.045],.022,[.2,.25,.34]),S],['head',ell([0,2.195,.215],[.036,.062,.044])],['head',ell([.105,2.165,.135],[.052,.045,.05]),S],['head',ell([.19,2.21,-.01],[.03,.055,.035]),S],['head',ell([.078,2.232,.215],[.050,.030,.040],[0,.3,.28]),{sub:true,sym:true}]]});
 for(const q of[1,-1]){m.kugel('head',M.eis,[q*.075,2.230,.176],[.044,.028,.026],{rot:[0,q*.3,q*.25],u:16,v:10});
  m.rohr('head',M.gischt,kurve([[q*.012,2.262,.232],[q*.075,2.302,.232],[q*.15,2.335,.170],[q*.21,2.365,.10]],8),[.012,.022,.028,.029,.026,.021,.015,.009,.003],{...W,u:7,s:.8});
  // Schnurrbart in zwei Wellen
  m.rohr('head',M.gischt,kurve([[q*.004,2.128,.228],[q*.065,2.112,.226],[q*.13,2.068,.19],[q*.19,2.052,.15],[q*.225,2.095,.13]],14),Array.from({length:15},(_,i)=>.031*Math.pow(1-i/15,.7)+.003),{...W,u:8})}
 m.kugel('head',M.mund,[0,2.082,.196],[.048,.018,.014],{u:14,v:8});
 // Bart: fließt in Strähnen auf die Brust, Spitzen aus Gischt
 for(let i=0;i<9;i++){const u=(i-4)/4,a=abs(u),x=u*.155,l=.40-.17*a*a-(i%2)*.05,P=kurve([[x,2.10-.0*a+a*a*.10,.155-a*a*.09],[x*1.18,2.02+a*a*.05,.205-a*a*.09],[x*1.05+(i%2?.02:-.02),2.02-l*.5+a*.03,.255-a*a*.10],[x*.75+(i%2?-.025:.025),2.04-l*.85+a*.02,.245-a*a*.08],[x*.62+(i%2?.02:-.02),2.03-l,.285-a*a*.08]],14);
  m.rohr('head',i%2?M.gischt:M.wasser,P,P.map((_,k)=>(.050-.010*a)*Math.pow(sin(PI*(.22+.76*k/14)),.8)+.003),{...W,u:8,s:.8})}
 // Haare: lange Wellen nach hinten
 const hg=p=>{const u=glatt(2.10,1.92,p[1]),t=glatt(1.78,1.60,p[1]);return[[NR('head'),1-u],[NR('wL'),u*(1-t)],[NR('vL'),u*t]].filter(q=>q[1]>.01)};
 for(const [P,w,g] of[[[[.02,2.42,-.06],[.05,2.32,-.22],[.06,2.05,-.27],[.10,1.78,-.32],[.04,1.55,-.30],[.10,1.38,-.38]],.085],[[[.08,2.42,-.04],[.17,2.28,-.17],[.19,2.02,-.24],[.25,1.78,-.28],[.21,1.56,-.33],[.29,1.40,-.36]],.075,1],[[[.12,2.40,.0],[.215,2.24,-.09],[.24,2.02,-.13],[.32,1.84,-.20],[.33,1.66,-.27],[.42,1.52,-.30]],.060],[[[.14,2.38,.05],[.222,2.22,.0],[.235,2.04,-.03],[.27,1.90,-.12],[.38,1.76,-.24]],.045,1]]){const K=kurve(P,20);m.rohr(hg,g?M.gischt:M.wasser,K,K.map((_,i)=>w*Math.pow(sin(PI*(.16+.82*i/20)),.75)+.002),{...W,u:9,s:.75,sym:true})}
 // Welle, auf der er reitet: Zungen, die sich nach außen überschlagen
 for(let i=0;i<9;i++){const a=i/9*2*PI+.2,g=i%3===0?1.22:i%3===1?.92:1.05,s=sin(a),c=cos(a),tw=.22,q=(R,y,t=0)=>[sin(a+t)*R,y,cos(a+t)*R];
  const K=kurve([q(.12,.06),q(.32,.08,tw*.3),q(.46*g,.18*g,tw*.7),q(.53*g,.35*g,tw),q(.62*g,.44*g,tw*1.2),q(.72*g,.40*g,tw*1.35),q(.74*g,.30*g,tw*1.4)],18);m.rohr('tL',M.wasser,K.slice(0,15),K.slice(0,15).map((_,k)=>.115*Math.pow(sin(PI*(.30+.55*k/18)),.8)),{...W,u:9,s:.55});
  m.rohr('tL',M.gischt,K.slice(11),K.slice(11).map((_,k)=>[.050,.062,.060,.052,.040,.026,.012,.003][k]),{...W,u:8,s:.75});
  for(let k=0;k<3;k++){const p=q((.60+.07*k)*g,(.46-.05*k)*g+.03,tw*1.3+.10*(k-1));m.kugel('tL',M.gischt,p,.030-.006*k,{...W,u:8,v:6})}}
 // Zwei Bänder, die sich um die Säule nach oben drehen
 for(const ph of[0,PI]){const P=[],Q=[];for(let i=0;i<=30;i++){const t=i/30,a=ph+t*5.2,R=.30-.10*t+.05*sin(t*PI);P.push([sin(a)*R,.20+t*.98,cos(a)*R]);Q.push(.040*Math.pow(sin(PI*(.05+.93*t)),.7)+.003)}m.rohr(p=>{const u=glatt(.50,.70,p[1]),t=glatt(.90,1.06,p[1]);return[[NR('sL'),1-u],[NR('lL'),u*(1-t)],[NR('hips'),u*t]].filter(q=>q[1]>.01)},M.gischt,P,Q,{...W,u:7,s:.7})}
 // Wasserpeitsche: steckt in der Säule und schnellt beim Tritt heraus
 {const P=kurve([[0,1.0,0],[.015,.80,0],[-.01,.58,0],[.01,.38,0],[0,.22,0],[0,.12,.02]],16);m.rohr(p=>{const u=glatt(.66,.50,p[1]);return[[NR('lR'),1-u],[NR('sR'),u]].filter(q=>q[1]>.01)},M.wasser,P,P.map((_,i)=>.10*(1-i/16*.45)),{...W,u:9});for(const [x,z] of[[0,0],[.05,.03],[-.05,.02],[.02,-.05]])m.rohr('sR',M.gischt,kurve([[x*.6,.26,z*.6],[x*1.3,.15,z*1.3],[x*2.0,.05,z*1.8+.03],[x*1.6,-.06,z*1.4+.08]],7),[.045,.05,.046,.038,.028,.019,.010,.002],{...W,u:8})}
 // Kleine Fische, die in ihm schwimmen
 const fisch=(b,c,s,w)=>{const Q=rotM(0,w,0),p=(x,y,z)=>mul(Q,[x*s,y*s,z*s]).map((v,i)=>v+c[i]);m.rohr(b,M.koralle,[p(0,0,1),p(0,0,.7),p(0,0,.2),p(0,0,-.4),p(0,0,-.8)],[.02,.30,.46,.28,.08].map(v=>v*s),{u:10,s:1.5});m.roh(b,M.koralle,[p(0,0,-.7),p(0,.55,-1.4),p(0,.05,-1.15),p(0,-.55,-1.4),p(.06,0,-1)],[0,1,4,1,2,4,2,3,4,3,0,4,0,2,1,0,3,2],{flat:true})};
 fisch('torso',[-.09,1.47,.10],.062,1.3);fisch('torso',[.08,1.33,.09],.045,-1.7);fisch('lL',[.02,.80,.07],.05,1.7);
 // Krone aus goldenen Korallenästen
 const ast=(b,P,w,o={})=>{const K=kurve(P,10);m.rohr(b,M.koenigsgold,K,K.map((_,i)=>w*(1-.55*i/10)*(1+.10*(i%2))),{u:7,...o});m.kugel(b,M.koenigsgold,K[10],w*.62,{u:8,v:6,...o})};
 m.form({mat:M.koenigsgold,h:.018,k:.02,disp:(x,y,z)=>(fbm(x*20,y*20,z*20)-.5)*.03,prims:[['head',cyl([0,2.405,.0],.205,.034,.020,[-.10,0,0],1.04)],['head',cyl([0,2.40,.0],.168,.09,.01,[-.10,0,0],1.04),SUB]]});
 for(const y of[2.368,2.442])m.ring('head',M.koenigsgold,[0,y,(y-2.405)*-.1],.203,.011,{rot:[PI/2-.10,0,0],s:[1,1.04],u:36,v:7});
 for(let i=0;i<9;i++){const a=(i-4)/4.5*PI,s=sin(a),c=cos(a),g=1-.42*abs(i-4)/4,R=.196,q=(k,h,t=0)=>[sin(a+t)*R*k,2.42+h*g,cos(a+t)*R*k*1.04-.0];ast('head',[q(1,0),q(1.10,.10,.05),q(1.12,.20,-.05),q(1.32,.32,.03)],.030);ast('head',[q(1.09,.09),q(1.22,.15,.20),q(1.30,.24,.24)],.019);if(i%2===0)ast('head',[q(1.11,.16),q(1.14,.22,-.17),q(1.25,.29,-.22)],.017);
  if(i%2===0)m.kugel('head',M.perle,[s*.218,2.405-c*.02,c*.225],i===4?.036:.026,{u:12,v:9})}
 // Goldener Dreizack, liegt in der rechten Faust
 {const x=r.dreizack[0]-.12,y=r.sh[1],z=r.dreizack[2],p=(a,b,c=0)=>[x+c,y+(b>0?b*.92:b*.86)-.20,z+a],stab=kurve([p(.0,-.86),p(.015,-.55),p(-.012,-.2),p(.010,.15),p(-.010,.5),p(0,.78)],26);
  m.rohr('hR',M.koenigsgold,stab,stab.map((_,i)=>.030+.005*(i%3===0)+.003*sin(i*2.1)),{u:9});m.kugel('hR',M.perle,p(0,-.89),.045,{u:12,v:9});
  for(const [h,s] of[[-.62,1],[-.40,-1],[.34,1],[.52,-1]])ast('hR',[p(.01*s,h),p(.075*s,h+.05,.03),p(.10*s,h+.13,.02)],.016);
  for(const h of[.10,-.13,.74])m.ring('hR',M.koenigsgold,p(0,h),.037,.013,{rot:[PI/2,0,0],u:18,v:7});m.kugel('hR',M.perle,p(0,.81),.058,{u:16,v:12});
  m.rohr('hR',M.koenigsgold,kurve([p(0,.78),p(0,.95),p(.008,1.12),p(0,1.32)],10),[.036,.034,.032,.031,.031,.030,.030,.042,.030,.016,.002],{u:8});
  for(const s of[1,-1]){m.rohr('hR',M.koenigsgold,kurve([p(0,.78),p(.12*s,.80),p(.185*s,.90),p(.165*s,1.04),p(.18*s,1.22)],14),[.034,.034,.034,.033,.033,.032,.031,.030,.030,.029,.029,.040,.028,.015,.002],{u:8});ast('hR',[p(.17*s,.87),p(.235*s,.89,.02),p(.265*s,.96,.02)],.016)}}
 return[m,r]}
// Freundliche Augen mit Lid: c = Mitte der rechten Hälfte (wird gespiegelt), g = Größe
const augen=(m,c,g,haut,o={})=>{for(const q of[1,-1]){const k=[q*c[0],c[1],c[2]];m.kugel('head',M.klar,k,[g,g*.95,g*.85],{u:22,v:14});m.kugel('head',o.iris??M.blau,[k[0]-q*g*.08,k[1],k[2]+g*.50],[g*.50,g*.54,g*.40],{u:16,v:10});m.kugel('head',M.pupille,[k[0]-q*g*.09,k[1],k[2]+g*.66],[g*.27,g*.30,g*.27],{u:12,v:8});if(o.glanz!==false)m.kugel('head',M.klar,[k[0]+g*.12,k[1]+g*.24,k[2]+g*.88],g*.10,{u:8,v:6});m.kugel('head',haut,k,[g*1.08,g*1.05,g*.95],{t0:0,t1:o.lid??1.0,rot:[.40,0,-q*(o.kipp??.1)],u:20,v:9})}};
const stiefel=(m,x,mat,sohle,o={})=>{const w=o.w||.115,l=o.l||.34;for(const q of[1,-1]){const b=q>0?'tL':'tR',X=q*x;m.form({mat,h:.023,k:.07,prims:[[b,ell([X,.12,.02],[w,.11,w*1.25])],[b,cap([X,.09,.08],[X,.085,l],w*.80,w*.86)],[b,box([X,-.12,.1],[.4,.15,.9],.01),SUB],[b,cyl([X,.2,0],w*.96,o.schaft||.06,.03)]]});m.form({mat:sohle,h:.023,k:.03,ao:false,prims:[[b,cap([X,.03,-.05],[X,.03,l+.01],w*.88,w*.93)],[b,box([X,.2,.1],[.4,.155,.9],.01),SUB],[b,box([X,-.2,.1],[.4,.203,.9],.003),SUB]]})}};
/* ===== DIE OLLE OMA ===== Buckel über rig.buckel, Stock liegt in der rechten Hand */
function oma(){const m=new Modell(),r={hip:.76,torso:.90,head:1.42,sh:[.285,1.27,0],ua:.28,fa:.27,ha:.10,fi:.07,leg:[.13,.72],th:.29,sn:.27,fuss:.16,radius:.68,fuesse:.35,buckel:.46,griff:'stock'};
 const falt=(x,y,z)=>(fbm(x*6,y*8,z*6)-.5)*.018;
 m.form({mat:M.strick,h:.027,k:.10,w:.05,disp:falt,prims:[['torso',ell([0,1.12,.02],[.275,.25,.215])],['torso',cap([-.15,1.29,-.02],[.15,1.29,-.02],.115)],['torso',ell([0,1.25,-.13],[.215,.175,.155])],['torso',ell([.10,1.12,.14],[.115,.10,.09]),S],['aL',cap([.27,1.27,0],[.54,1.27,0],.105,.082),S],['fL',cap([.57,1.27,0],[.79,1.27,0],.082,.072),S]]});
 m.ring('fL',M.strick,[.80,1.27,0],.064,.018,{rot:[0,PI/2,0],sym:true,u:20,v:7});for(let i=0;i<4;i++)m.kugel('torso',M.perle,[0,1.25-i*.085,.205+.02*sin(i*1.1)],.017,{u:9,v:7});
 // Blümchenkleid
 m.form({mat:M.bluemchen,h:.028,k:.11,w:.07,disp:(x,y,z)=>sin(Math.atan2(x,z)*11)*.012*max(0,min(1,(.85-y)*3))+(fbm(x*6,y*6,z*6)-.5)*.012,prims:[['torso',cap([0,.98,.01],[0,.90,.01],.225,.225)],['hips',cap([0,.86,0],[0,.70,0],.225,.245)],['lL',cap([.09,.66,0],[.115,.42,.0],.175,.195),S],['hips',box([0,.10,0],[.6,.20,.6],.01),SUB]]});
 m.form({mat:M.altehaut,h:.024,k:.05,w:.04,prims:[['lL',cap([.13,.55,0],[.135,.44,0],.075,.07),S],['sL',cap([.135,.42,0],[.135,.18,0],.07,.058),S]]});stiefel(m,.135,M.pink,M.gummi,{w:.095,l:.24,schaft:.02});for(const q of[1,-1])m.kugel(q>0?'tL':'tR',M.pelz,[q*.135,.175,.21],.045,{u:12,v:9});
 hand(m,r,M.altehaut,.052,.0155);
 // Kopf: rund, weiche Bäckchen, große Nase, Kinn
 m.form({mat:M.altehaut,h:.022,k:.06,ao:false,disp:(x,y,z)=>(fbm(x*9,y*14,z*9)-.5)*.007,prims:[['torso',cap([0,1.33,.0],[0,1.45,.02],.075)],['head',ell([0,1.665,.02],[.225,.235,.215])],['head',ell([0,1.545,.07],[.150,.085,.125])],['head',ell([.12,1.585,.145],[.072,.060,.060]),S],['head',ell([0,1.520,.155],[.042,.030,.035])],['head',ell([0,1.625,.245],[.046,.048,.055])],['head',ell([.225,1.655,-.01],[.03,.06,.04]),S]]});
 augen(m,[.090,1.695,.165],.070,M.altehaut,{lid:1.12,kipp:-.12});
 for(const q of[1,-1]){m.rohr('head',M.grauhaar,[[q*.035,1.795,.218],[q*.10,1.818,.205],[q*.17,1.785,.155]],[.010,.017,.006],{u:7});
  // Runde Brille mit Bügeln
  m.ring('head',M.koenigsgold,[q*.096,1.692,.280],.086,.0105,{rot:[0,q*.12,0],u:30,v:8});m.rohr('head',M.koenigsgold,[[q*.180,1.70,.262],[q*.232,1.70,.12],[q*.245,1.695,-.01],[q*.24,1.65,-.05]],[.009,.008,.008,.006],{u:6});
  // Brillenkette aus Perlen
  const K=kurve([[q*.246,1.69,-.02],[q*.285,1.58,.05],[q*.265,1.45,.10],[q*.20,1.385,.04],[q*.11,1.375,-.10]],24);K.forEach((p,i)=>i&&m.kugel('head',i%3?M.koenigsgold:M.perle,p,i%3?.0105:.015,{u:7,v:5}))}
 m.rohr('head',M.koenigsgold,[[-.02,1.704,.292],[0,1.716,.298],[.02,1.704,.292]],[.008,.009,.008],{u:6});
 {const P=(y,k,b)=>Array.from({length:11},(_,i)=>{const x=(i/5-1)*b;return[x,y+x*x*k,.238-x*x*2.4]});m.rohr('head',M.lippe,P(1.555,3.6,.090),Array.from({length:11},(_,i)=>.005+.013*sin(PI*i/10)),{u:7});for(const q of[1,-1])m.rohr('head',M.mund,[[q*.092,1.60,.196],[q*.108,1.575,.186],[q*.106,1.545,.172]],[.002,.004,.001],{u:5})}
 // Graues Haar mit Dutt
 const wel=(x,y,z)=>sin(Math.atan2(x,z+.02)*26+y*9)*.008+(fbm(x*7,y*7,z*7)-.5)*.03;
 m.form({mat:M.grauhaar,h:.025,k:.06,disp:wel,prims:[['head',ell([0,1.745,-.045],[.255,.215,.22])],['head',ell([0,1.60,.20],[.205,.205,.17]),SUB],['head',ell([.215,1.70,.02],[.055,.10,.09]),S],['head',ell([.11,1.885,.085],[.13,.055,.09],[0,0,-.25]),S]]});
 m.form({mat:M.grauhaar,h:.022,k:.03,disp:(x,y,z)=>sin(Math.atan2(x,z+.10)*3+y*50)*.010,prims:[['head',ell([0,2.00,-.10],[.125,.105,.12])]]});m.ring('head',M.pink,[0,1.935,-.09],.088,.016,{rot:[PI/2,0,0],u:24,v:7});m.rohr('head',M.holz,[[-.19,2.05,-.06],[.19,1.97,-.14]],[.009,.007],{u:6});m.kugel('head',M.koenigsgold,[-.195,2.052,-.06],.020,{u:9,v:7});
 // Gehstock
 {const x=-(r.sh[0]+r.ua+r.fa+.10),p=(b,a=0)=>[x+a,1.27+b,.045],K=kurve([p(-.76),p(-.45,.006),p(-.15,-.004),p(.06),p(.15,-.03),p(.18,-.10),p(.13,-.17),p(.05,-.175)],30);m.rohr('hR',M.holz,K,K.map((_,i)=>.0265+.002*sin(i*1.7)),{u:9});m.kugel('hR',M.holz,K[30],.030,{u:10,v:8});m.rohr('hR',M.gummi,[p(-.80),p(-.70)],[.036,.031],{u:10});m.ring('hR',M.koenigsgold,p(-.02),.030,.010,{rot:[PI/2,0,0],u:16,v:6})}
 return[m,r]}
/* ===== DER WILDE WEIHNACHTSMANN ===== */
function santa(){const m=new Modell(),r={hip:.93,torso:1.07,head:1.83,sh:[.45,1.60,0],ua:.35,fa:.33,ha:.13,fi:.09,leg:[.20,.88],th:.37,sn:.34,fuss:.17,radius:.80,fuesse:.35};
 const falt=(x,y,z)=>(fbm(x*5,y*7,z*5)-.5)*.026,wolle=(x,y,z)=>(fbm(x*17,y*17,z*17)-.5)*.05;
 m.form({mat:M.samt,h:.031,k:.13,w:.055,disp:falt,prims:[['torso',ell([0,1.24,.07],[.455,.385,.415])],['torso',cap([-.26,1.63,-.02],[.26,1.63,-.02],.175)],['hips',cap([0,.98,.02],[0,.80,.02],.385,.40)],['aL',cap([.42,1.60,0],[.76,1.60,0],.170,.130),S],['fL',cap([.80,1.60,0],[1.06,1.60,0],.128,.115),S]]});
 // Pelzbesatz: Saum, Knopfleiste, Ärmel, Kragen
 m.form({mat:M.pelz,h:.026,k:.04,w:.04,disp:wolle,prims:[['hips',cyl([0,.70,.02],.405,.055,.05)],['torso',cap([0,1.58,.33],[0,1.42,.445],.048)],['torso',cap([0,1.42,.445],[0,1.14,.485],.05)],['hips',cap([0,.92,.415],[0,.74,.425],.05)],['fL',cyl([1.09,1.60,0],.128,.052,.04,[0,0,PI/2]),S],['torso',cyl([0,1.76,.0],.185,.055,.04)]]});
 m.form({mat:M.gummi,h:.024,k:.02,disp:(x,y,z)=>(fbm(x*9,y*9,z*9)-.5)*.008,prims:[['hips',cyl([0,1.01,.045],.445,.062,.022,[-.04,0,0],.94)]]});m.kiste('hips',M.koenigsgold,[0,1.01,.475],[.092,.078,.014]);m.kiste('hips',M.gummi,[0,1.01,.482],[.058,.046,.014]);m.kiste('hips',M.koenigsgold,[.018,1.01,.492],[.042,.010,.010]);
 m.form({mat:M.samt,h:.029,k:.08,w:.05,disp:falt,prims:[['hips',ell([0,.86,.0],[.33,.16,.29])],['lL',cap([.18,.80,0],[.20,.52,0],.165,.140),S],['sL',cap([.20,.48,0],[.20,.34,0],.138,.130),S]]});
 m.form({mat:M.gummi,h:.025,k:.05,w:.04,prims:[['sL',cap([.20,.36,0],[.20,.20,0],.128,.118),S]]});m.ring('sL',M.pelz,[.20,.375,0],.125,.042,{rot:[PI/2,0,0],sym:true,u:26,v:9});stiefel(m,.20,M.gummi,M.leder,{w:.128,l:.34});
 hand(m,r,M.leder,.072,.019);
 // Kopf mit roten Wangen und dicker Nase
 m.form({mat:M.haut3,h:.026,k:.06,prims:[['torso',cap([0,1.70,0],[0,1.86,.01],.12)],['head',ell([0,2.12,.01],[.235,.255,.225])],['head',ell([0,2.10,.250],[.052,.050,.054])],['head',ell([.125,2.075,.165],[.075,.062,.06]),S],['head',ell([.235,2.10,-.01],[.034,.062,.042]),S]]});
 m.kugel('head',M.haut2,[0,2.10,.262],[.054,.050,.050],{u:16,v:12});m.kugel('head',M.haut2,[.140,2.080,.196],[.052,.036,.024],{sym:true,u:16,v:10});augen(m,[.088,2.165,.180],.066,M.haut3,{lid:.95});
 for(const q of[1,-1]){m.rohr('head',M.pelz,kurve([[q*.025,2.245,.232],[q*.09,2.272,.228],[q*.165,2.245,.175],[q*.20,2.215,.14]],8),[.016,.026,.032,.033,.031,.027,.021,.014,.005],{u:8});
  m.rohr('head',M.pelz,kurve([[q*.004,2.035,.268],[q*.07,2.030,.275],[q*.145,1.99,.235],[q*.215,1.985,.19],[q*.245,2.03,.165]],14),Array.from({length:15},(_,i)=>.045*Math.pow(1-i/15,.6)+.004),{u:9})}
 m.kugel('head',M.mund,[0,1.985,.238],[.058,.024,.018],{u:14,v:8});m.rohr('head',M.lippe,[[-.055,1.968,.244],[0,1.955,.256],[.055,1.968,.244]],[.006,.013,.006],{u:7});
 // Rauschebart
 m.form({mat:M.pelz,h:.029,k:.08,disp:(x,y,z)=>sin(x*40+y*14+z*9)*.010+(fbm(x*8,y*6,z*8)-.5)*.05,prims:[['head',ell([0,1.86,.14],[.235,.175,.145])],['head',ell([0,1.70,.21],[.175,.185,.115])],['head',ell([.215,2.00,.04],[.060,.150,.105]),S],['head',ell([0,1.985,.27],[.075,.036,.09]),SUB]]});
 for(let i=0;i<9;i++){const u=(i-4)/4,a=abs(u),x=u*.19,l=.40-.20*a*a-(i%2)*.04,P=kurve([[x,1.94+a*.02,.235-a*a*.10],[x*1.12,1.80+a*.03,.300-a*a*.12],[x*.95+(i%2?.02:-.02),1.92-l*.72,.335-a*a*.12],[x*.62+(i%2?-.02:.02),1.92-l,.315-a*a*.08]],12);m.rohr('head',M.pelz,P,P.map((_,k)=>.062*Math.pow(sin(PI*(.20+.78*k/12)),.75)+.003),{u:8,s:.8})}
 m.form({mat:M.pelz,h:.028,k:.05,disp:wolle,prims:[['head',ell([0,2.10,-.11],[.235,.20,.165])]]});
 // Zipfelmütze
 m.form({mat:M.samt,h:.029,k:.10,w:.05,disp:(x,y,z)=>(fbm(x*7,y*7,z*7)-.5)*.03,prims:[['head',ell([0,2.36,-.01],[.262,.20,.25])],['head',box([0,2.1,0],[.6,.18,.6],.01),SUB],['head',cap([0,2.47,-.03],[.13,2.64,-.09],.165,.105)],['head',cap([.13,2.64,-.09],[.30,2.60,-.14],.100,.066)],['head',cap([.30,2.60,-.14],[.385,2.44,-.13],.064,.045)]]});
 m.form({mat:M.pelz,h:.027,k:.03,disp:wolle,prims:[['head',cyl([0,2.300,-.005],.292,.062,.055,[-.06,0,0],.96)]]});m.form({mat:M.pelz,h:.024,k:.02,disp:wolle,prims:[['head',ell([.40,2.355,-.125],[.085,.085,.085])]]});
 // Geschenkesack auf dem Rücken, Gurt über die Schulter
 m.form({mat:M.sack,h:.033,k:.10,w:.05,disp:(x,y,z)=>sin(Math.atan2(x,z+.55)*9+y*3)*.012+(fbm(x*5,y*5,z*5)-.5)*.07,prims:[['torso',ell([-.02,1.34,-.56],[.40,.42,.30])],['torso',ell([.04,1.10,-.56],[.36,.25,.28])],['torso',cap([-.04,1.66,-.50],[-.06,1.84,-.47],.20,.16)],['torso',cap([-.06,1.90,-.46],[-.08,2.02,-.45],.16,.23)],['torso',ell([-.08,2.12,-.45],[.20,.13,.20]),SUB]]});
 m.ring('torso',M.seil,[-.06,1.83,-.47],.172,.026,{rot:[PI/2-.06,0,.06],u:26});m.rohr('torso',M.seil,kurve([[-.18,1.84,-.38],[-.27,1.86,-.10],[-.25,1.74,.17],[-.08,1.50,.40],[.20,1.24,.475],[.42,1.10,.20],[.40,1.12,-.30]],26),Array(27).fill(.024),{u:8});
 const paket=(c,h,ro,p,b)=>{m.kiste('torso',p,c,h,{rot:ro});const Q=rotM(...ro);for(const d of[[1.02,1.02,.18],[.18,1.02,1.02]])m.kiste('torso',b,c,h.map((v,i)=>v*d[i]),{rot:ro});const o=mul(Q,[0,h[1]*1.05,0]).map((v,i)=>v+c[i]);for(const q of[1,-1])m.ring('torso',b,[o[0]+q*.035,o[1]+.025,o[2]],.032,.011,{rot:[0,.3*q,q*.5],u:14,v:6})};
 paket([-.17,2.07,-.42],[.085,.085,.085],[.2,.5,.25],M.teal,M.koenigsgold);paket([.03,2.09,-.50],[.09,.07,.07],[-.2,.2,-.25],M.lila,M.pink);paket([-.06,2.14,-.37],[.060,.075,.060],[.3,-.4,.05],M.koenigsgold,M.samt);
 return[m,r]}

/* ===== FUSSBALLMONSTER JONA ===== nach Jonas Zeichnung. Der Ball gehört nicht zum Modell, er rollt selbst (fussball.js) */
/* Das Auge im Oval, Jonas Vereinswappen: c = Mitte, g = halbe Höhe, dreh = Drehung nach außen */
function wappen(m, knochen, [x, y, z], g, dreh = 0) {
  const rot = [0, dreh, 0];
  const vor = (weit) => [x + sin(dreh) * weit, y, z + cos(dreh) * weit];
  m.kugel(knochen, M.gummi, [x, y, z], [g * 0.86, g * 1.08, 0.016], { rot });
  m.kugel(knochen, M.klar, vor(0.005), [g * 0.76, g * 0.98, 0.018], { rot });
  m.kugel(knochen, M.gummi, vor(0.012), [g * 0.62, g * 0.38, 0.017], { rot });
  m.kugel(knochen, M.klar, vor(0.016), [g * 0.53, g * 0.29, 0.017], { rot });
  m.kugel(knochen, M.gruen, vor(0.022), [g * 0.26, g * 0.26, 0.016], { rot });
  m.kugel(knochen, M.pupille, vor(0.027), [g * 0.13, g * 0.13, 0.015], { rot });
}

function jona() {
  const m = new Modell();
  const r = {
    hip: 1.0, torso: 1.14, head: 1.94,
    sh: [0.45, 1.68, 0], ua: 0.37, fa: 0.35, ha: 0.13, fi: 0.095,
    leg: [0.215, 0.95], th: 0.4, sn: 0.36, fuss: 0.19,
    radius: 0.8, fuesse: 0.2,
    wing: [0.24, 2.12, -0.04], we: [0.3, 1.84, -0.04], haar: 1, // lange Strähnen, sie wehen mit
    ball: 1, // hat immer einen Ball dabei
  };
  const falten = (x, y, z) => (fbm(x * 5, y * 7, z * 5) - 0.5) * 0.024;

  // Trikot: gerade geschnitten, kurze Ärmel
  m.form({ mat: M.trikot, h: 0.03, k: 0.12, w: 0.05, disp: falten, prims: [
    ['torso', box([0, 1.36, 0.02], [0.39, 0.4, 0.28], 0.2)],
    ['torso', cap([-0.27, 1.69, -0.01], [0.27, 1.69, -0.01], 0.155)],
    ['hips', cyl([0, 1.02, 0.02], 0.39, 0.12, 0.05, [0, 0, 0], 0.78)],
    ['aL', cap([0.42, 1.68, 0], [0.72, 1.68, 0], 0.155, 0.15), S],
    ['aL', box([0.95, 1.68, 0], [0.16, 0.3, 0.3], 0.01), { sub: true, sym: true }],
  ] });
  m.ring('torso', M.gruen, [0, 1.815, 0.0], 0.135, 0.03, { rot: [PI / 2 + 0.12, 0, 0], u: 28 });
  m.ring('aL', M.gruen, [0.785, 1.68, 0], 0.142, 0.018, { rot: [0, PI / 2, 0], sym: true, u: 26 });
  wappen(m, 'torso', [-0.19, 1.56, 0.315], 0.125, -0.12);

  // Hose
  m.form({ mat: M.gruen, h: 0.028, k: 0.08, w: 0.05, disp: falten, prims: [
    ['hips', ell([0, 0.92, 0.01], [0.375, 0.15, 0.29])],
    ['lL', cap([0.2, 0.86, 0], [0.22, 0.66, 0], 0.185, 0.19), S],
    ['lL', box([0.24, 0.42, 0], [0.22, 0.16, 0.4], 0.01), { sub: true, sym: true }],
  ] });
  wappen(m, 'lR', [-0.24, 0.7, 0.185], 0.085, -0.15);

  // Haut: Arme, Beine, Hals und Kopf
  m.form({ mat: M.hellehaut, h: 0.027, k: 0.05, w: 0.045, prims: [
    ['aL', cap([0.7, 1.68, 0], [0.82, 1.68, 0], 0.095, 0.092), S],
    ['fL', cap([0.84, 1.68, 0], [1.15, 1.68, 0], 0.11, 0.08), S],
    ['lL', cap([0.215, 0.72, 0], [0.215, 0.57, 0], 0.13, 0.115), S],
    ['sL', cap([0.215, 0.53, -0.01], [0.215, 0.24, 0], 0.122, 0.09), S],
    ['sL', ell([0.215, 0.45, -0.04], [0.105, 0.13, 0.11]), S],
  ] });
  hand(m, r, M.hellehaut, 0.074);
  m.form({ mat: M.hellehaut, h: 0.026, k: 0.06, prims: [
    ['torso', cap([0, 1.76, 0], [0, 1.96, 0.01], 0.105)],
    ['head', ell([0, 2.2, 0.01], [0.285, 0.31, 0.25])],
    ['head', ell([0, 2.02, 0.06], [0.2, 0.14, 0.175])],
    ['head', ell([0.15, 2.09, 0.16], [0.09, 0.075, 0.07]), S],
    ['head', ell([0, 2.135, 0.275], [0.042, 0.04, 0.045])],
  ] });

  // Gesicht: freundliche Augen, breites Lächeln
  augen(m, [0.115, 2.235, 0.2], 0.082, M.hellehaut, { iris: M.blau, lid: 0.85 });
  for (const q of [1, -1])
    m.rohr('head', M.blond, [[q * 0.045, 2.335, 0.262], [q * 0.12, 2.36, 0.25], [q * 0.205, 2.335, 0.195]], [0.012, 0.02, 0.008], { u: 8 });
  const mund = Array.from({ length: 13 }, (_, i) => i / 6 - 1);
  m.rohr('head', M.mund, mund.map((u) => [u * 0.13, 1.995 + u * u * 0.055, 0.262 - u * u * 0.045]), mund.map((u) => 0.006 + 0.026 * sqrt(1 - u * u)), { u: 10 });
  laecheln(m, 2.004, 0.279, 0.1, 3.2, 2.6, 0.014);

  // Blonde Haare: Hinterkopf am Kopf, lange Strähnen an den wehenden Knochen
  const straehnig = (x, y, z) => sin(Math.atan2(x, z + 0.05) * 32 + y * 5) * 0.01 + (fbm(x * 5, y * 3, z * 5) - 0.5) * 0.03;
  m.form({ mat: M.blond, h: 0.029, k: 0.08, w: 0.07, disp: straehnig, prims: [
    ['head', ell([0, 2.24, -0.09], [0.31, 0.29, 0.21])],
    ['head', cap([0.285, 2.36, 0.02], [0.315, 2.12, 0.02], 0.07, 0.075), S],
    ['wL', cap([0.14, 2.1, -0.17], [0.17, 1.9, -0.22], 0.14, 0.13), S],
    ['wL', cap([0.315, 2.12, 0.02], [0.345, 1.92, 0.03], 0.075, 0.07), S],
    ['vL', cap([0.17, 1.88, -0.23], [0.16, 1.58, -0.27], 0.13, 0.06), S],
    ['vL', cap([0.345, 1.92, 0.03], [0.36, 1.68, 0.09], 0.07, 0.025), S],
  ] });
  const haarKnochen = ([, y]) => {
    const abKopf = glatt(2.2, 2.05, y);
    const abMitte = glatt(1.98, 1.78, y);
    return [[NR('head'), 1 - abKopf], [NR('wL'), abKopf * (1 - abMitte)], [NR('vL'), abKopf * abMitte]].filter(([, w]) => w > 0.01);
  };
  const STRAEHNEN = [
    [[[0.25, 2.4, 0.15], [0.32, 2.24, 0.14], [0.34, 2.02, 0.13], [0.39, 1.82, 0.16], [0.36, 1.6, 0.2]], 0.04],
    [[[0.29, 2.4, 0.04], [0.37, 2.14, 0.03], [0.38, 1.94, 0.0], [0.43, 1.74, 0.04], [0.4, 1.56, 0.08]], 0.046],
    [[[0.27, 2.38, -0.1], [0.36, 2.1, -0.12], [0.34, 1.88, -0.2], [0.38, 1.66, -0.22], [0.33, 1.48, -0.26]], 0.05],
    [[[0.12, 2.36, -0.25], [0.16, 2.08, -0.32], [0.11, 1.84, -0.36], [0.17, 1.62, -0.36], [0.12, 1.42, -0.32]], 0.055],
  ];
  for (const [punkte, dicke] of STRAEHNEN) {
    const linie = kurve(punkte, 20);
    const radien = linie.map((_, i) => dicke * Math.pow(sin(PI * (0.12 + (0.87 * i) / 20)), 0.7) + 0.002);
    m.rohr(haarKnochen, M.blond, linie, radien, { u: 8, s: 0.62, sym: true });
  }

  // Beanie: gestrickte Trainingsmütze mit umgeschlagenem Bund, das Wappen vorn darauf
  const gestrickt = (x, y, z) => sin(Math.atan2(x, z) * 34) * 0.006 + (fbm(x * 6, y * 6, z * 6) - 0.5) * 0.02;
  m.form({ mat: M.gruen, h: 0.028, k: 0.05, disp: gestrickt, prims: [
    ['head', ell([0, 2.44, -0.045], [0.325, 0.3, 0.305])],
    ['head', ell([0, 2.62, -0.13], [0.2, 0.15, 0.19])],
    ['head', box([0, 2.2, 0], [0.6, 0.2, 0.6], 0.01), SUB],
  ] });
  m.form({ mat: M.gruen, h: 0.026, k: 0.03, disp: gestrickt, prims: [
    ['head', cyl([0, 2.445, -0.03], 0.345, 0.065, 0.045, [-0.1, 0, 0], 0.93)],
  ] });
  wappen(m, 'head', [0, 2.475, 0.298], 0.066);

  // Riesige Fußballschuhe: Schaft, Schnürung und Stollen
  for (const q of [1, -1]) {
    const x = q * 0.215;
    const b = q > 0 ? 'tL' : 'tR';
    m.form({ mat: M.fussballschuh, h: 0.025, k: 0.07, prims: [
      [b, ell([x, 0.17, 0.0], [0.15, 0.13, 0.19])],
      [b, cap([x, 0.15, 0.1], [x, 0.125, 0.5], 0.125, 0.1)],
      [b, cap([x, 0.12, 0.5], [x + q * 0.015, 0.115, 0.62], 0.09, 0.045)],
      [b, cyl([x, 0.27, -0.01], 0.13, 0.04, 0.03)],
      [b, box([x, -0.13, 0.2], [0.4, 0.19, 0.9], 0.01), SUB],
    ] });
    for (let i = 0; i < 4; i++) {
      const z = 0.17 + i * 0.065;
      const y = 0.275 - i * 0.012;
      for (const s of [1, -1])
        m.rohr(b, M.klar, [[x - s * 0.06, y - 0.014, z - 0.02], [x, y + 0.006, z], [x + s * 0.06, y - 0.014, z + 0.02]], [0.011, 0.013, 0.011], { u: 6 });
    }
    for (const [dx, z] of [[-0.07, -0.11], [0.07, -0.11], [-0.08, 0.14], [0.08, 0.14], [-0.075, 0.31], [0.075, 0.31], [-0.055, 0.47], [0.055, 0.47]])
      m.rohr(b, M.klar, [[x + dx, 0.09, z], [x + dx, 0.03, z], [x + dx, 0.002, z]], [0.034, 0.028, 0.02], { u: 8 });
  }
  return [m, r];
}
/* ===== AGENT XY ===== Sonnenbrille und Blitzdings gehören nicht zum Modell, er holt sie erst heraus (agent.js) */
function agent() {
  const m = new Modell();
  const r = {
    hip: 1.02, torso: 1.17, head: 1.93,
    sh: [0.37, 1.67, 0], ua: 0.36, fa: 0.34, ha: 0.12, fi: 0.085,
    leg: [0.15, 0.97], th: 0.42, sn: 0.38, fuss: 0.17,
    radius: 0.72, fuesse: 0.18,
    agent: 1, // hat Sonnenbrille und Blitzdings dabei
  };
  const falten = (x, y, z) => (fbm(x * 5, y * 6, z * 5) - 0.5) * 0.014;

  // Weißes Hemd: vorn im Ausschnitt, Kragen, Manschetten
  m.form({ mat: M.hemd, h: 0.026, k: 0.05, prims: [
    ['torso', ell([0, 1.5, 0.03], [0.2, 0.29, 0.205])],
    ['torso', cap([0, 1.7, 0], [0, 1.82, 0.005], 0.112)],
  ] });
  for (const q of [1, -1])
    m.kiste('torso', M.hemd, [q * 0.058, 1.79, 0.108], [0.058, 0.03, 0.012], { rot: [-0.25, q * 0.45, q * -0.55] });
  m.rohr('fL', M.hemd, [[1.02, 1.67, 0], [1.065, 1.67, 0], [1.075, 1.67, 0]], [0.09, 0.09, 0.08], { u: 20, sym: true });

  // Jackett: tailliert, vorn offen bis zum obersten Knopf
  m.form({ mat: M.anzug, h: 0.027, k: 0.1, w: 0.05, disp: falten, prims: [
    ['torso', box([0, 1.43, 0], [0.31, 0.3, 0.205], 0.16)],
    ['torso', cap([-0.27, 1.665, -0.015], [0.27, 1.665, -0.015], 0.125)],
    ['torso', ell([0, 1.2, 0], [0.275, 0.2, 0.205])],
    ['hips', cyl([0, 1.02, 0], 0.305, 0.13, 0.05, [0, 0, 0], 0.76)],
    ['aL', cap([0.35, 1.67, 0], [0.7, 1.67, 0], 0.122, 0.098), S],
    ['fL', cap([0.73, 1.67, 0], [1.02, 1.67, 0], 0.098, 0.084), S],
    ['torso', ell([0, 1.62, 0.24], [0.125, 0.33, 0.13]), SUB],
    ['torso', cyl([0, 1.85, 0], 0.135, 0.16, 0.02), SUB],
  ] });
  // Revers: zwei schräge Streifen, die sich über dem Knopf treffen
  for (const q of [1, -1])
    m.rohr('torso', M.lackleder, [[q * 0.125, 1.775, 0.06], [q * 0.158, 1.66, 0.165], [q * 0.115, 1.48, 0.212], [q * 0.012, 1.3, 0.224]], [0.012, 0.043, 0.036, 0.008], { u: 8, s: 0.4 });
  for (const y of [1.265, 1.17]) m.kugel('torso', M.lackleder, [0, y, 0.217], [0.019, 0.019, 0.01], { u: 12, v: 8 });
  m.kiste('torso', M.hemd, [0.205, 1.555, 0.199], [0.045, 0.013, 0.008], { rot: [0, 0.2, 0.06] }); // Einstecktuch

  // Schmale schwarze Krawatte
  m.kiste('torso', M.lackleder, [0, 1.772, 0.128], [0.027, 0.025, 0.016]);
  m.rohr('torso', M.lackleder, [[0, 1.76, 0.135], [0, 1.69, 0.2], [0, 1.6, 0.238], [0, 1.45, 0.25], [0, 1.28, 0.222]], [0.02, 0.026, 0.031, 0.035, 0.02], { u: 8, s: 0.4 });

  // Hose mit scharfer Bügelfalte, blanke Schuhe
  m.form({ mat: M.anzug, h: 0.027, k: 0.07, w: 0.05, disp: falten, prims: [
    ['hips', ell([0, 0.95, 0], [0.262, 0.14, 0.195])],
    ['lL', cap([0.14, 0.9, 0], [0.15, 0.56, 0], 0.128, 0.104), S],
    ['sL', cap([0.15, 0.53, 0], [0.152, 0.22, 0], 0.104, 0.1), S],
    ['tL', box([0.15, 0.03, 0], [0.3, 0.15, 0.3], 0.01), { sub: true, sym: true }],
  ] });
  stiefel(m, 0.152, M.lackleder, M.gummi, { w: 0.092, l: 0.33, schaft: 0.03 });
  hand(m, r, M.haut3, 0.062);

  // Kopf: kantiges Kinn, gerader Mund
  m.form({ mat: M.haut3, h: 0.025, k: 0.05, prims: [
    ['torso', cap([0, 1.76, 0], [0, 1.95, 0.005], 0.088)],
    ['head', box([0, 2.2, 0.0], [0.235, 0.27, 0.215], 0.15)],
    ['head', box([0, 2.02, 0.04], [0.19, 0.085, 0.17], 0.07)],
    ['head', ell([0, 1.965, 0.17], [0.08, 0.045, 0.05])],
    ['head', ell([0.13, 2.13, 0.15], [0.075, 0.05, 0.06]), S],
    ['head', box([0, 2.145, 0.225], [0.03, 0.058, 0.04], 0.025, [-0.2, 0, 0])],
    ['head', box([0, 2.285, 0.19], [0.17, 0.028, 0.045], 0.026)],
    ['head', ell([0.245, 2.15, -0.01], [0.035, 0.068, 0.048]), S],
  ] });
  // Sturer Blick: halb geschlossene Lider, tiefe gerade Brauen
  augen(m, [0.098, 2.215, 0.17], 0.062, M.haut3, { iris: M.pupille, lid: 1.3, kipp: -0.16, glanz: false });
  for (const q of [1, -1])
    m.rohr('head', M.fell, [[q * 0.03, 2.268, 0.238], [q * 0.1, 2.288, 0.236], [q * 0.155, 2.296, 0.212]], [0.013, 0.02, 0.006], { u: 8 });
  m.rohr('head', M.mund, [[-0.085, 2.028, 0.197], [-0.04, 2.034, 0.217], [0.04, 2.034, 0.217], [0.085, 2.028, 0.197]], [0.004, 0.008, 0.008, 0.004], { u: 8 });

  // Kurze schwarze Haare mit Seitenscheitel
  const gekaemmt = (x, y, z) => sin((x + z * 0.35) * 70) * 0.004;
  m.form({ mat: M.fell, h: 0.025, k: 0.05, disp: gekaemmt, prims: [
    ['head', box([0, 2.4, -0.035], [0.255, 0.13, 0.225], 0.11)],
    ['head', box([0, 2.26, -0.11], [0.25, 0.2, 0.14], 0.1)],
    ['head', cap([-0.13, 2.475, 0.13], [0.1, 2.5, 0.15], 0.062, 0.075)],
    ['head', cap([0.235, 2.34, 0.05], [0.24, 2.23, 0.045], 0.026, 0.018), S],
    ['head', cap([-0.115, 2.56, 0.2], [-0.115, 2.54, -0.15], 0.014), SUB],
  ] });
  return [m, r];
}
const job={papi,mami,oma,santa,jona,agent,bira,pflanze,koralle,affe,sparring:()=>gegner(0),rummel:()=>gegner(1),pro:()=>gegner(2),kulisse},n=process.argv[2];
{const t=Date.now(),[m,r]=job[n](),[s,v]=m.pack(r);writeFileSync(new URL('../modelle/'+n+'.json',import.meta.url),s);console.log(n,v+' Punkte',(s.length/1024|0)+' KB',Date.now()-t+' ms')}
