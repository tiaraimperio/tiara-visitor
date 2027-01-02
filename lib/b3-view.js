// 3D model of the two blocks for the Office. Loaded when its tab is first opened. Nothing about visitors or security is stored here: those layers come from Google after sign-in.
'use strict';
window.B3=cv=>{
const X=x=>(x-600)/10,Y=y=>(1133-y)/10,lv=n=>890-(n-6)*26.75,U=u=>(38+u*1122-600)/10,Z=v=>(v-1)*55+26;
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,5,900);S.add(new THREE.HemisphereLight('#ffffff','#9aa79c',.62));
const sun=new THREE.DirectionalLight('#fff4de',.72);sun.position.set(-95,150,130);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-95,right:95,top:110,bottom:-70,near:10,far:400});sun.shadow.bias=-.0008;sun.shadow.normalBias=.15;S.add(sun);
// Every solid is a box, grouped by colour into instanced meshes.
const bins={};
const box=(c,x0,x1,y0,y1,z0,z1)=>(bins[c]??=[]).push([X((x0+x1)/2),Y((y0+y1)/2),(z0+z1)/2,(x1-x0)/10,(y1-y0)/10,z1-z0]);
const W='#f7f8f6',GR='#b9c2bd',DK='#2f3f35',GL='#6f8c9c',DR='#39444a',RL='#8f9a9c',IN='#4c5653';
// Podium
box(IN,54,1144,940,1133,-27,23);
for(const[a,b,c]of[[933,946,GR],[978,995,GR],[1007,1020,W],[1033,1048,W],[1061,1076,W]])box(c,38,1160,a,b,-30,26);
for(let x=66;x<1150;x+=75)box(W,x,x+7,946,1062,-29,25);
box(W,48,1150,1076,1133,-29,24);
for(const[a,b]of[[280,350],[355,424],[798,850],[855,904]])box(GL,a,b,1080,1131,20,24.6);
box(DR,680,788,1100,1131,20,24.5);for(let x=682;x<788;x+=6)box(RL,x,x+2,1100,1131,20,24.8);
box(W,203,277,914,1133,18,27.5);
const AF=-8,AB=-27,BF=25,BB=7;
box(W,77,640,905,935,AB+1,AF-1);box(W,595,1000,903,935,BB+1,BF-1);box(W,920,1140,903,935,-10,18);
// Level 5 facilities
box('#4aa3c7',62,425,932,934.5,-3.4,15.8);box('#7fa35c',561,824,932,934.5,-11,-3);box('#c98f5a',960,1120,932,934.5,-26,-19);box(W,176,300,905,935,13,18.5);
// Block bodies
box(W,77,317,197,908,AB,AF);box(W,415,640,170,908,AB,AF);box(DK,101,415,142,200,AB+2,AF-2);box(DK,313,416,142,935,AB+3,AF-2);box(W,314,624,116,172,AB+4,AF-5);
box(W,595,1007,597,908,BB,BF);box(W,917,1135,597,908,-11,BB);box(DK,1005,1135,562,903,BB-1,20);box(DK,935,1120,575,600,-9,BB);
for(const x of[700,775,850])box(W,x,x+38,577,598,13,19);
// Floors: w window, d door, b balcony
const bays={L:[['w',85,98],['w',114,130],['d',133,142],['b',172,203],['d',204,213],['w',217,238],['w',242,263],['d',265,275],['b',277,307]],
 R:[['d',428,437],['w',441,462],['b',471,531],['d',563,590],['w',593,620]],
 B:[['w',622,640],['w',654,670],['d',672,682],['b',690,722],['w',735,756],['w',760,781],['d',784,806],['w',812,850],['d',858,880],['w',885,928],['d',932,943],['b',945,973],['w',985,1003]]};
const row=(set,n)=>{const y=lv(n);for(const[t,a,b]of bays[set]){
  if(set=='L'&&a>160&&(n==17||n==18))continue;
  for(const s of[1,-1]){const f=set=='B'?(s>0?BF:BB):(s>0?AF:AB);if(set=='B'&&s<0&&a>900)continue;const q=(c,x0,x1,y0,y1,d)=>box(c,x0,x1,y0,y1,Math.min(f,f+s*d),Math.max(f,f+s*d));
   if(t=='w')q(GL,a,b,y-8,y+6,.25);else if(t=='d')q(DR,a,b,y-9,y+10,.3);
   else{q(DR,a+2,b-2,y-9,y+9,.2);q(W,a-1,b+1,y+9,y+12,1.9);q(RL,a-1,b+1,y,y+2,1.9);for(let x=a;x<=b;x+=5)q(RL,x,x+1,y,y+10,1.8)}}}};
for(let n=6;n<=32;n++){const y=lv(n);
 if(n<32){row('L',n);box(GR,76,318,y+12,y+14,AB-.2,AF+.3)}row('R',n);box(GR,414,641,y+12,y+14,AB-.2,AF+.3);
 box(GL,364,386,y-8,y+7,AF-3,AF-1.8);
 for(const z of[-24,-20,-15,-11]){if(n<32)box(GL,76.4,78,y-8,y+6,z-1,z+1);if(n>17)box(GL,639,640.6,y-8,y+6,z-1,z+1)}
 if(n<17){row('B',n);box(GR,594,1008,y+12,y+14,BB-.2,BF+.3);box(GR,916,1136,y+12,y+14,-11.2,BB);for(const z of[-9,-5.5,-2,1.5,5])for(const x of[1135,917])box(GL,x-.6,x+.6,y-8,y+6,z-1,z+1)}}
box(GR,163,316,562,608,AF-1,AF+.6);for(let x=164;x<315;x+=5)box(RL,x,x+2,562,608,AF,AF+1);
const solid=new THREE.Group(),xray=new THREE.Group(),marks=new THREE.Group();solid.visible=false;S.add(solid,xray,marks);
const geo=new THREE.BoxGeometry(1,1,1),o=new THREE.Object3D();
for(const c in bins){const m=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:new THREE.Color(c).convertSRGBToLinear()}),bins[c].length);
 bins[c].forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;solid.add(m)}
const lam=c=>new THREE.MeshLambertMaterial({color:new THREE.Color(c).convertSRGBToLinear()});
const g=new THREE.Mesh(new THREE.CylinderGeometry(88,88,1.2,72),lam('#a9b0ab'));g.position.y=-.65;g.receiveShadow=true;solid.add(g);
for(const[x,z]of[[-66,24],[-68,6],[-67,-14],[66,24],[68,4],[67,-16]]){const t=new THREE.Mesh(new THREE.IcosahedronGeometry(4,1),lam('#4d7a35'));t.position.set(x,6.5,z);const k=new THREE.Mesh(new THREE.CylinderGeometry(.5,.6,4),lam('#6d5640'));k.position.set(x,1.8,z);t.castShadow=k.castShadow=true;solid.add(t,k)}

const FY={LG:1162,C1:1054,C2:1027,C3:990,C4:952,G:1104,M:1054,P1:1027,P2:1001,P3:975,P4:952,L5:918,'Roof A':150,'Roof B':566};for(let n=6;n<=32;n++)FY['L'+n]=lv(n);
const slabs=[];const slab=(l,x0,x1,z0,z1,c,op)=>{const y=Y(FY[l]+12),m=new THREE.Mesh(new THREE.BoxGeometry((x1-x0)/10,.25,z1-z0),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false}));m.position.set(X((x0+x1)/2),y,(z0+z1)/2);
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:'#29465c',transparent:true,opacity:.45}));m.add(e);m.l=l;m.op=op;slabs.push(m);xray.add(m)};
for(const l of['G','M','P1','P2','P3','P4','L5'])slab(l,38,1160,-29,26,'#ffffff',l=='L5'?.3:.16);
for(let n=6;n<=32;n++){const l='L'+n;if(n<32)slab(l,50,365,-27.6,-6.2,'#ffffff',.2);slab(l,365,677,-27.6,-6.2,'#ffffff',.2);if(n<17){slab(l,595,1007,6.6,25,'#ffffff',.2);slab(l,929,1140,-11.4,18,'#ffffff',.2)}}
slab('Roof A',365,640,-27,-8,'#ffffff',.25);slab('Roof B',917,1135,-11,18,'#ffffff',.25);
for(const l of['LG','G','C1','C2','C3','C4']){slab(l,83,1081,34.8,61.7,'#f3d9a4',.22);slabs[slabs.length-1].cb=true}
slabs.forEach(s=>s.y0=s.position.y);
const shafts=[];const shaft=(u,v,a,b,c,w,d,name)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,Y(FY[b])-Y(FY[a])+2.4,d),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.35,depthWrite:false}));m.position.set(U(u),(Y(FY[a])+Y(FY[b]))/2,Z(v));xray.add(m);const g=name&&tag(name,[U(u),Y(FY[b])+4,Z(v)],'#6b5b00',2.7);shafts.push({m,g,a:Y(FY[a]),b:Y(FY[b]),y:m.position.y})};
const tag=(text,p,col,h=3.4)=>{const c=document.createElement('canvas'),x=c.getContext('2d'),F='700 60px Figtree,Arial,sans-serif';x.font=F;c.width=x.measureText(text).width+44;c.height=84;x.font=F;x.fillStyle=col;x.beginPath();x.arc(42,42,40,Math.PI/2,Math.PI*1.5);x.arc(c.width-42,42,40,-Math.PI/2,Math.PI/2);x.fill();x.fillStyle='#fff';x.textBaseline='middle';x.fillText(text,22,46);
 const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.minFilter=THREE.LinearFilter;tx.generateMipmaps=false;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true}));s.position.set(...p);s.scale.set(h*c.width/84,h,1);s.renderOrder=6;xray.add(s);return s};
const YL='#e3c81e';
for(const[n,u,v,a,b]of[['STR.1',.1,.28,'G','L32'],['STR.2',.26,.17,'L5','Roof A'],['STR.3',.46,.28,'G','Roof A'],['STR.4',.83,.45,'L5','Roof B'],['STR.5',.783,.778,'G','Roof B'],['STR.6',.56,.78,'L5','L16'],['STR.7',.185,.95,'G','L5'],['STR.8',.235,.3,'G','L5'],['STR.9',.88,.48,'G','L5'],['STR.10',.53,.72,'G','L5']])shaft(u,v,a,b,YL,3,4,n);
shaft(.3,.31,'G','Roof A','#a61b1b',9,6);shaft(.86,.8,'G','Roof B','#a61b1b',9,3);
// Units: [number, x0, x1, y0, y1] in site plan pixels; S marks two-bedroom end units
const PL=(q)=>q.split('|').map(s=>{const a=s.split(',');return{n:a[0],r:a.slice(1,5).map(Number),two:a[5]=='S'}});
const UA=PL('1,220,258,243,338|2,183,220,243,338|3,146,183,243,338|3A,108,146,243,338|5,25,85,253,330,S|6,47,108,138,215,S|7,108,146,128,225|8,146,183,128,225|9,183,220,128,225|10,220,258,128,225|11,333,371,128,225|12,371,409,128,225|13,409,446,128,225|13A,446,484,128,225|15,484,521,128,225|16,521,580,138,215,S|17,506,570,250,330,S|18,446,484,243,338|19,409,446,243,338|20,371,409,243,338');
const UB=PL('1,817,872,565,643,S|2,784,817,560,643|3,751,784,560,643|3A,718,751,560,643|5,685,718,560,643|6,652,685,560,643|7,619,652,560,643|8,586,619,560,643|9,533,586,565,635,S|10,512,567,472,540,S|11,588,620,465,547|12,620,653,465,547|13,653,686,465,547|13A,686,718,465,547|15,718,751,465,547|16,751,784,465,547|17,808,890,422,455|18,808,890,390,422|19,808,890,357,390|20,816,890,287,340,S|21,910,985,305,357,S|22,910,992,357,390|23,910,992,390,422|23A,910,992,422,455|25,910,992,455,487');
const FL=n=>n==14?'13A':n==24?'23A':String(n).padStart(2,'0'),UN=[],byPos={};
for(let n=6;n<=32;n++)for(const[b,set]of[['A',UA],['B',UB]]){if(b=='B'&&n>16)continue;
 // Levels 17 and 18 lose four homes to plant rooms and level 32 has the right half only, so numbering restarts
 let s=set;if(b=='A'&&(n==17||n==18))s=set.slice(4);if(n==32)s=set.slice(10);
 s.forEach((u,k)=>{const nm=set[k].n,[x0,x1,y0,y1]=u.r,q=x=>38+(x-12)/1000*1122,z=y=>((y-113)/542-1)*55+26,d={id:`${b}-${FL(n)}-${nm.replace(/^\d(?=A?$)/,'0$&')}`,b,n,nm,two:u.two,pos:b+u.n,guess:s!=set,p:[X((q(x0)+q(x1))/2),Y(lv(n)),(z(y0)+z(y1))/2],s:[(q(x1)-q(x0))/10,2.1,z(y1)-z(y0)]};UN.push(d);byPos[d.pos+'/'+n]=d})}

const showLevel=l=>{shafts.forEach(s=>{if(s.g&&s.z0!=null)s.g.position.z=s.z0});slabs.forEach(s=>{s.visible=!s.cb||!!LY?.c;s.position.y=s.y0;const h=!l||s.l==l;s.material.opacity=h?(l?.6:s.op):.03;s.children[0].visible=h});shafts.forEach(s=>{const y=l?Y(FY[l]):0,h=!l||(y>=s.a-.5&&y<=s.b+.5);s.m.visible=h;if(s.g)s.g.visible=h&&!!l;s.m.scale.y=l?1.5/s.m.geometry.parameters.height:1;s.m.position.y=l?y:s.y;if(s.g)s.g.position.y=l?y+3:s.b+4})};
const near=d=>{const s=d.b=='A'?[['STR.1',.1,.28],['STR.2',.26,.17],['STR.3',.46,.28]]:[['STR.4',.83,.45],['STR.5',.783,.778],['STR.6',.56,.78]];return s.map(a=>[a[0],Math.hypot(U(a[1])-d.p[0],Z(a[2])-d.p[2])]).sort((a,b)=>a[1]-b[1])[0][0]};
const byId=Object.fromEntries(UN.map(d=>[d.id,d]));
// one mesh for the plain units, one for the coloured ones, which stay visible through the walls
const plain=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:new THREE.Color('#9aa8b8').convertSRGBToLinear(),transparent:true,opacity:.22,depthWrite:false}),UN.length);plain.frustumCulled=false;xray.add(plain);
const hot=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({transparent:true,opacity:.95,depthTest:false}),UN.length);hot.frustumCulled=false;hot.renderOrder=3;hot.setColorAt(0,new THREE.Color());marks.add(hot);
const sel=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:'#111111',depthTest:false}));sel.renderOrder=5;sel.visible=false;marks.add(sel);
const ul=new THREE.Group();S.add(ul);let pin=null,COL={},LAB=[],walls=true,level='',LY=null,cur=null,dirty=true,moved=false,view='angle';
const wipe=s=>{s.material.map.dispose();s.material.dispose();s.parent.remove(s)};
const lab=(x,p,c,h)=>{const s=tag(x,p,c,h);ul.add(s);return s};
const draw=()=>{if(LY)return drawLay();plain.visible=marks.visible=true;const n=+level.slice(1);showLevel(level);[...ul.children].forEach(wipe);pin=null;let i=0,k=0;const c=new THREE.Color();
 UN.forEach(d=>{if(level&&d.n!=n)return;o.position.set(...d.p);o.scale.set(d.s[0]*.94,d.s[1]*(level?.4:.8),d.s[2]*.94);o.updateMatrix();const h=COL[d.id];if(h){hot.setMatrixAt(k,o.matrix);hot.setColorAt(k,c.set(h).convertSRGBToLinear());(hot.ids??=[])[k++]=d}else{plain.setMatrixAt(i,o.matrix);(plain.ids??=[])[i++]=d}
  if(level)lab(d.nm,[d.p[0],d.p[1]+1.5,d.p[2]],h||'#33404f',2.7)});
 if(!level&&LAB.length<=40)LAB.forEach(id=>{const d=byId[id];if(d&&COL[id])lab(id,[d.p[0],d.p[1]+2.6,d.p[2]],COL[id],2.5)});
 const b=walls&&!level;solid.visible=b;xray.visible=!b;plain.count=i;hot.count=k;plain.instanceMatrix.needsUpdate=hot.instanceMatrix.needsUpdate=hot.instanceColor.needsUpdate=true;pick(cur);dirty=true};
const pick=d=>{cur=d||null;if(pin){wipe(pin);pin=null}sel.visible=!!d;if(d){sel.position.set(...d.p);sel.scale.set(d.s[0]*1.05,d.s[1]*1.2,d.s[2]*1.05);pin=lab(d.id,[d.p[0],d.p[1]+4,d.p[2]],'#111111',3.8);pin.renderOrder=9}dirty=true};
// Layers: dots and labels handed over by the app. item={lv,at:[[u,v,dx,dy]],c,lab,h}; lines join two items
const POD=['G','M','P1','P2','P3','P4','L5'],EY=l=>POD.indexOf(l)*9,lg=new THREE.Group();S.add(lg);let at=[],spot=[],onitem=()=>{};
const atY=i=>LY.spread?EY(i.lv)+1.6:i.lv=='Roof A'?101.5:i.lv=='Roof B'?59.3:Y(FY[i.lv]);
const drawLay=()=>{[...ul.children].forEach(wipe);pin=null;plain.visible=marks.visible=false;cur=null;showLevel(level);
 [...lg.children].forEach(m=>{lg.remove(m);if(!m.keep){m.geometry?.dispose?.();m.material?.dispose?.()}});at=[];spot=[];
 if(LY.spread){slabs.forEach(s=>{const i=POD.includes(s.l)&&!s.cb,h=i&&(!level||s.l==level);s.visible=h;if(i)s.position.y=EY(s.l);s.material.opacity=level?.6:.3;s.children[0].visible=h});
  shafts.forEach(s=>{const h=s.a<Y(FY.L5)-2;s.m.visible=h;s.m.scale.y=(level?1.5:54)/s.m.geometry.parameters.height;s.m.position.y=level?EY(level):27;if(s.g){s.g.visible=h;s.g.position.y=level?EY(level)+6:58}});
  if(!level)POD.forEach(l=>lab(l,[61,EY(l),-31],'#14231c',3.4))}
 shafts.forEach(s=>{if(s.g){s.z0??=s.g.position.z;s.g.position.z=s.z0-(level?4:0)}});
 const b=walls&&!level&&!!LY.walls;solid.visible=b;xray.visible=!b;
 const vis=LY.items.filter(i=>!level||i.lv==level),pos=(i,a)=>[U(a[0])+(a[2]||0),atY(i)+(a[3]||0),Z(a[1])],n=vis.reduce((k,i)=>k+(i.lab?0:i.at.length),0);
 if(n){const m=new THREE.InstancedMesh(new THREE.SphereGeometry(LY.dot||.62,12,8),new THREE.MeshBasicMaterial(),n),c=new THREE.Color();let k=0;m.frustumCulled=false;o.scale.set(1,1,1);vis.forEach(i=>i.lab||i.at.forEach(a=>{o.position.set(...pos(i,a));o.updateMatrix();m.setMatrixAt(k,o.matrix);m.setColorAt(k++,c.set(i.c).convertSRGBToLinear())}));lg.add(m)}
 vis.forEach(i=>i.at.forEach(a=>{const p=pos(i,a);at.push({i,p});if(i.lab)lab(i.lab,p,i.c,i.h||3.4)}));
 if(!level)(LY.lines||[]).forEach(([a,b])=>{const p=new THREE.Vector3(...pos(a,a.at[0])),q=new THREE.Vector3(...pos(b,b.at[0])),d=q.clone().sub(p),mt=()=>new THREE.MeshBasicMaterial({color:new THREE.Color(a.c).convertSRGBToLinear(),depthTest:false,transparent:true}),t=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,d.length(),8),mt()),c=new THREE.Mesh(new THREE.ConeGeometry(1.3,3.4,12),mt()),u=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());for(const e of[t,c]){e.position.copy(p).add(q).multiplyScalar(.5);e.quaternion.copy(u);e.renderOrder=3;lg.add(e)}});
 dirty=true};
const mark=i=>{spot.forEach(m=>{lg.remove(m);m.geometry.dispose();m.material.dispose()});spot=i?at.filter(x=>x.i==i).map(x=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1.9,18,12),new THREE.MeshBasicMaterial({color:'#ffd21f',transparent:true,opacity:.75,depthTest:false}));m.renderOrder=5;m.position.set(...x.p);lg.add(m);return m}):[];dirty=true};
const layer=L=>{const was=LY;LY=L;if(!L){[...lg.children].forEach(m=>lg.remove(m));at=[];plain.visible=marks.visible=true}if(was?.name!=L?.name){level='';cur=null;aimAt();go('angle')}draw()};
const tapLay=(x,y,b)=>{const v=new THREE.Vector3();let best,bd=28;at.forEach(a=>{v.set(...a.p).project(cam);const q=Math.hypot((v.x+1)/2*b.width-x,(1-v.y)/2*b.height-y);if(q<bd){bd=q;best=a.i}});if(best){mark(best);onitem(best)}};
const ctl=new THREE.OrbitControls(cam,cv);ctl.enablePan=false;ctl.enableDamping=true;ctl.minPolarAngle=.12;ctl.maxPolarAngle=1.52;ctl.target.set(0,45,0);ctl.addEventListener('change',()=>dirty=true);ctl.addEventListener('start',()=>moved=true);
const V={angle:[-.5,1.32],front:[0,1.5],back:[Math.PI-.4,1.34],top:[-.35,.55],plan:[0,.42],stack:[.12,1.2]};
const aimAt=()=>{const n=+level.slice(1);LY?.spread?ctl.target.set(0,level?EY(level):27,0):level?ctl.target.set(n>16?-24:0,Y(FY[level]),n>16?-17:-2):ctl.target.set(0,45,0)};
const go=v=>{if(LY?.spread&&!level&&v=='angle')v='stack';view=v;moved=false;const[a,p]=V[v],f=Math.tan(cam.fov*Math.PI/360),one=+level.slice(1)>16,d=v=='stack'?Math.max(44/f,66/f/cam.aspect)+28:v=='plan'?Math.max((one?17:34)/f,(one?34:59)/f/cam.aspect)+4:Math.max(58/f,62/f/cam.aspect)+30;ctl.minDistance=22;ctl.maxDistance=d*1.5;cam.far=d*3;cam.updateProjectionMatrix();cam.position.setFromSphericalCoords(d,p,a).add(ctl.target);ctl.update();dirty=true};
const size=()=>{const b=cv.getBoundingClientRect();if(!b.width||!b.height)return;R.setSize(b.width,b.height,false);cam.aspect=b.width/b.height;cam.updateProjectionMatrix();if(!moved)go(view);dirty=true};new ResizeObserver(size).observe(cv);size();
let down,onpick=()=>{};cv.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
cv.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>8)return;const b=cv.getBoundingClientRect();if(LY)return tapLay(e.clientX-b.left,e.clientY-b.top,b);const rc=new THREE.Raycaster();rc.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
 const hit=m=>m.count?rc.intersectObject(m).sort((a,b)=>a.distance-b.distance).map(x=>m.ids[x.instanceId])[0]:null,d=hit(hot)||(solid.visible?null:hit(plain));if(d){pick(d);onpick(d.id)}});
// draws only when something moved, and not at all while the tab is closed
let run=false;const tick=()=>{if(!run)return;if(!cv.offsetParent){run=false;return}requestAnimationFrame(tick);ctl.update();if(dirty){dirty=false;R.render(S,cam);if(solid.visible)R.shadowMap.autoUpdate=false}};
return{onpick(f){onpick=f},onitem(f){onitem=f},layer,mark,wake(){if(!run){run=true;dirty=true;requestAnimationFrame(tick)}},paint(c,l){COL=c;LAB=l||[];draw()},level(l){level=l;cur=null;aimAt();go(l?'plan':'angle');draw()},turn:go,
 body(on){walls=on;draw()},has:id=>!!byId[id],
 find(id){const d=byId[id];if(!d)return null;if(level&&level!='L'+d.n){level='L'+d.n;aimAt();go('plan');draw()}pick(d);return d},
 about(id){const d=byId[id];if(!d)return null;const u=byPos[d.pos+'/'+(d.n+1)],w=byPos[d.pos+'/'+(d.n-1)];return{two:d.two,up:u?.id||'',dn:w?.id||'',stairs:near(d),guess:!!(d.guess||u?.guess||w?.guess)}},
 levels:Array.from({length:27},(_,i)=>({v:'L'+(i+6),n:FL(i+6)})),count:UN.length};
};
