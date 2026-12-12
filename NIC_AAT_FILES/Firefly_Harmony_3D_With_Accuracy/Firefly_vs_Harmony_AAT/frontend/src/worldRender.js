import {clamp,ease,mix,add,worldPoint,memoryLayout,short} from './scene3d.js';
const gold=[255,205,73], cyan=[56,189,212], purple=[145,133,242];
export const background=(ctx,w,h,fire)=>{const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,fire?'#06101c':'#10182d');g.addColorStop(1,fire?'#102b2a':'#142a3d');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)};
export function fireWorld(s,f,previous,c,t,now){
  const ground=[[-7,0,-7],[7,0,-7],[7,0,7],[-7,0,7]];s.polygon(ground,[18,49,43],1,false);if(s.items.length)s.items.at(-1).z=Infinity;
  for(let i=-6;i<=6;i++){s.line([i,.015,-6],[i,.015,6],i===0?'#668a86':'#294f50');s.line([-6,.015,i],[6,.015,i],i===0?'#668a86':'#294f50')}
  for(let i=0;i<=4;i++){const x=-6+3*i,v=c.lower+(c.upper-c.lower)*i/4;s.label([x,.1,6.7],short(v),'#9ab8bc',10);s.label([-6.7,.1,x],short(v),'#9ab8bc',10)}
  s.label([0,.2,7.4],'x1','#c4e7e4');s.label([-7.4,.2,0],'x2','#c4e7e4');
  // Static scenery outside the search grid, never used as solution points.
  for(let i=0;i<16;i++){const z=-7+i*.9;for(const x of [-7.1,7.1]){s.line([x,0,z],[x+.16,.33,z+.12],'#43765b',2);s.line([x,0,z],[x-.12,.22,z-.12],'#365f4b',2)}}
  const active=f.active, same=previous?.positions?.length===f.positions.length;
  if(f.old&&f.new){const a=worldPoint(f.old,c),b=worldPoint(f.new,c),target=worldPoint(f.targetPosition||f.positions[f.target],c);s.arrow(a,target,'#6dd8f0');s.arrow(a,b,'#ffc45c');s.ellipsoid(a,[.13,.13,.13],[215,142,64],0,.45);}
  f.positions.forEach((p,i)=>{const dest=worldPoint(p,c),src=same?worldPoint(previous.positions[i],c):dest;const pos=mix(src,dest,ease(t));const appear=f.stage==='Initialized'?clamp(t*2.5-i/(Math.max(1,f.positions.length))*1.4):1;if(appear<=0)return;
    const light=f.best===f.worst?1:clamp(1-Math.abs(f.fitness[i]-f.best)/Math.abs(f.worst-f.best));const bodyScale=f.positions.length>15 ? .72 : 1;const size=x=>x*bodyScale;const dx=dest[0]-src[0],dz=dest[2]-src[2];const angle=Math.hypot(dx,dz)>.0001?Math.atan2(dx,dz):i*.87;
    const local=(x,y,z)=>add(pos,[size(x)*Math.cos(angle)+size(z)*Math.sin(angle),size(y),-size(x)*Math.sin(angle)+size(z)*Math.cos(angle)]);
    s.line([pos[0],.035,pos[2]],pos,'rgba(172,221,189,.35)',1,[3,4]);
    s.ellipsoid([pos[0],.03,pos[2]],[size(.28),.012,size(.20)],[5,19,17],0,.8*appear);
    const abdomen=local(0,0,-.24);s.glow(abdomen,size(.70),[255,211,55],(.2+.8*light)*appear);
    s.ellipsoid(abdomen,[size(.19),size(.16),size(.31)],gold.map(v=>v*(.28+.72*light)),angle,appear);
    s.ellipsoid(local(0,0,.06),[size(.17),size(.14),size(.22)],[53,59,44],angle,appear);
    s.ellipsoid(local(0,.025,.29),[size(.13),size(.13),size(.14)],[34,45,42],angle,appear);
    for(const side of [-1,1]){const flap=.25+.15*Math.sin(now*.027+i*1.8);s.ellipsoid(local(side*.22,flap,.02),[size(.31),size(.035),size(.24)],[168,218,207],angle,.68*appear,side*(.28+flap),7,3);s.line(local(side*.05,.08,.37),local(side*.14,.17,.55),'#a6b7a1',1);for(let k=0;k<3;k++)s.line(local(side*.12,-.05,-.11+k*.11),local(side*.29,-.21,-.15+k*.13),'#6a7860',1)}
    if(i===f.bestIndex){for(let k=0;k<24;k++){const a=k*Math.PI/12,b=(k+1)*Math.PI/12;s.line(add(pos,[.48*Math.cos(a),-.17,.48*Math.sin(a)]),add(pos,[.48*Math.cos(b),-.17,.48*Math.sin(b)]),'#71f0aa',2)}}
    s.label(add(pos,[0,.64,0]),`F${i+1} · ${short(f.fitness[i])}`,i===f.bestIndex?'#83f5b4':i===active?'#ffda80':i===f.target?'#6dd8f0':'#e2e7de',11);
  });
}
export function harmonyWorld(s,f,previous,c,t){
  const n=f.positions.length,d=f.positions[0].length,L=memoryLayout(n,d),p=ease(t);const ext=L.extent/2+2;
  s.polygon([[-ext,-.1,-ext],[ext,-.1,-ext],[ext,-.1,ext],[-ext,-.1,ext]],[26,43,65],1,false);if(s.items.length)s.items.at(-1).z=Infinity;
  for(let i=-Math.ceil(ext);i<=ext;i++){s.line([i,-.075,-ext],[i,-.075,ext],'#243d53');s.line([-ext,-.075,i],[ext,-.075,i],'#243d53')}
  const first=L.row(0);s.label(add(first,[(d-1)*.68,.6,-1.1]),'HARMONY MEMORY','#b8c7ff',13);
  const active=f.active,source=f.source,variable=f.variable;
  f.positions.forEach((row,i)=>{const loc=L.row(i),best=i===f.bestIndex,worst=i===f.worstIndex;const col=i===source?cyan:best?[56,180,125]:worst?[187,92,78]:[75,100,146];s.box(add(loc,[(d-1)*.68,.05,0]),[d*1.36+.15,.16,1.17],col);s.label(add(loc,[-.84,.5,0]),`H${i+1}`,best?'#88ffc0':worst?'#ffb19f':'#d8e5ff',11);
    row.forEach((v,j)=>{const q=L.cell(i,j);const selected=i===source&&j===variable;let show=f.stage==='Initialized'?clamp(t*2.6-(i*d+j)/(n*d)*1.5):1;const replacing=f.stage==='Memory updated'&&i===active;if(replacing&&t<.72)show=.28;const val=replacing&&t<.72&&previous?.positions?.[i]?previous.positions[i][j]:v;if(show>0){s.box(q,[1.04,.67*show,.88],selected?cyan:col,show);if(selected)s.glow(add(q,[0,.3,0]),.9,cyan,.65);s.label(add(q,[0,.47,0]),short(val),selected?'#affaff':'#f1f6ff',10)}});
    s.label(add(loc,[(d-1)*1.36+.95,.5,0]),`f=${short(f.fitness[i])}`,best?'#88ffc0':worst?'#ffb19f':'#a9bcd5',10);
  });
  const desk=L.candidate(0);s.box(add(desk,[(d-1)*.68,-.53,0]),[d*1.36+.15,.24,1.45],[65,54,110]);s.label(add(desk,[(d-1)*.68,.8,-1]),'NEW HARMONY','#d1c5ff',13);
  const random=L.random,reject=L.reject;s.box(random,[1.02,1.05,.95],[32,127,149]);s.label(add(random,[0,.75,0]),'RANDOM','#8aeeff',10);s.box(reject,[.95,.55,.95],[124,57,69]);s.label(add(reject,[0,.65,0]),'REJECT','#ffb4ba',10);
  for(let j=0;j<d;j++){const q=L.candidate(j);s.box(add(q,[0,-.38,0]),[1.04,.12,.9],[113,103,161]);s.label(add(q,[0,-.17,.52]),`x${j+1}`,'#bdafd9',10);const val=f.candidate?.[j];if(val===undefined)continue;
    let pos=q,shown=val,col=purple;
    if(j===variable&&['Memory consideration','Random selection'].includes(f.stage)){const from=source>=0?L.cell(source,j):random;pos=mix(add(from,[0,.5,0]),q,p);pos[1]+=Math.sin(Math.PI*p)*.8;col=source>=0?cyan:[69,204,182];s.arrow(add(from,[0,.7,0]),add(q,[0,.1,0]),'#80e5f5')}
    if(j===variable&&f.stage==='Pitch adjustment'){pos=add(q,[0,Math.sin(Math.PI*p)*.75,0]);shown=t<.48?f.sourceValue:val;col=gold;s.label(add(q,[0,1.3,0]),`Δ ${short(f.adjustment)}`,'#ffe09a',11)}
    if(f.stage==='Memory updated'){const target=L.cell(active,j);pos=mix(q,target,p);pos[1]+=Math.sin(Math.PI*p)*1.0;col=[68,200,133];if(t>=.85)continue;s.arrow(add(q,[0,.3,0]),add(target,[0,.3,0]),'#7af5b0')}
    if(f.stage==='Candidate rejected'){pos=mix(q,add(reject,[0,.55,0]),p);col=[213,91,106];if(t>.9)continue;}
    s.box(pos,[1.03,.65,.89],col, f.stage==='Candidate rejected'?1-p*.8:1);s.label(add(pos,[0,.49,0]),short(shown),'#f7f2ff',11);
  }
  if(f.candidateFitness!==undefined)s.label(add(desk,[(d-1)*.68,1.1,1.05]),`f(new) = ${short(f.candidateFitness)} · ${f.accepted?'ACCEPT':'REJECT'}`,f.accepted?'#8bffbd':'#ffb4ba',12);
}
