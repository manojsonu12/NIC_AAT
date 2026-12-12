// Lightweight software-rendered 3D engine: world-space meshes, perspective camera,
// depth-sorted faces. No WebGL or extra package required.
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
export const lerp=(a,b,t)=>a+(b-a)*t;
export const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
export const short=x=>Number.isFinite(x)?Number(x.toPrecision(4)).toString():'—';
export const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)};
function shade(color,k){return `rgb(${color.map(x=>Math.round(clamp(x*k,0,255))).join(',')})`}
export class Scene {
  constructor(ctx,w,h,camera){this.ctx=ctx;this.w=w;this.h=h;this.items=[];this.labels=[];this.cam=camera;const {yaw,pitch,dist,look=[0,0,0]}=camera;this.eye=add(look,[dist*Math.sin(yaw)*Math.cos(pitch),dist*Math.sin(pitch),dist*Math.cos(yaw)*Math.cos(pitch)]);this.forward=unit(sub(look,this.eye));this.right=unit(cross(this.forward,[0,1,0]));this.up=cross(this.right,this.forward);this.focal=Math.min(w,h)*1.15;}
  project(p){const v=sub(p,this.eye),z=dot(v,this.forward);if(z<.15)return null;return {x:this.w/2+dot(v,this.right)*this.focal/z,y:this.h/2-dot(v,this.up)*this.focal/z,z,scale:this.focal/z};}
  polygon(points,color,opacity=1,lit=true,stroke=null){const q=points.map(p=>this.project(p));if(q.some(v=>!v))return;const n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));const k=lit ? .62+.38*Math.abs(dot(n,unit([-.5,1,.7]))):1;this.items.push({z:q.reduce((a,p)=>a+p.z,0)/q.length,draw:c=>{c.globalAlpha=opacity;c.fillStyle=shade(color,k);c.beginPath();q.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.8;c.stroke()}}});}
  line(a,b,color,width=1,dash=[]){const p=this.project(a),q=this.project(b);if(!p||!q)return;this.items.push({z:(p.z+q.z)/2,draw:c=>{c.globalAlpha=1;c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();c.setLineDash([])}})}
  box(center,size,color,opacity=1){const [x,y,z]=center,[a,b,d]=size.map(v=>v/2);const v=[[-a,-b,-d],[a,-b,-d],[a,b,-d],[-a,b,-d],[-a,-b,d],[a,-b,d],[a,b,d],[-a,b,d]].map(p=>add(p,center));for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[1,5,6,2],[0,3,7,4]])this.polygon(f.map(i=>v[i]),color,opacity,true,'rgba(220,240,255,.15)')}
  ellipsoid(center,radii,color,angle=0,opacity=1,tilt=0,segments=9,rings=5){const rot=p=>{const x=p[0]*Math.cos(tilt)-p[1]*Math.sin(tilt),y=p[0]*Math.sin(tilt)+p[1]*Math.cos(tilt);return add(center,[x*Math.cos(angle)+p[2]*Math.sin(angle),y,-x*Math.sin(angle)+p[2]*Math.cos(angle)])};const point=(i,j)=>{const a=Math.PI*i/rings,b=2*Math.PI*j/segments;return rot([radii[0]*Math.sin(a)*Math.cos(b),radii[1]*Math.cos(a),radii[2]*Math.sin(a)*Math.sin(b)])};for(let i=0;i<rings;i++)for(let j=0;j<segments;j++)this.polygon([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],color,opacity)}
  glow(p,r,color,strength=1){const q=this.project(p);if(!q)return;this.items.push({z:q.z+.05,draw:c=>{const s=Math.max(2,r*q.scale),g=c.createRadialGradient(q.x,q.y,0,q.x,q.y,s);g.addColorStop(0,`rgba(${color.join(',')},${.55*strength})`);g.addColorStop(1,`rgba(${color.join(',')},0)`);c.globalAlpha=1;c.fillStyle=g;c.fillRect(q.x-s,q.y-s,2*s,2*s)}})}
  label(p,text,color='#edf6ff',size=11){const q=this.project(p);if(q)this.labels.push({q,text,color,size});}
  arrow(a,b,color='#facc69'){const v=sub(b,a),length=Math.hypot(...v);if(length<.01)return;this.line(a,b,color,2,[5,4]);const u=unit(v),side=unit(cross(u,[0,1,0]));const tip=b,base=b.map((x,i)=>x-u[i]*Math.min(.28,length*.45));this.line(tip,add(base,side.map(x=>x*.13)),color,2);this.line(tip,add(base,side.map(x=>-x*.13)),color,2)}
  finish(){const c=this.ctx;this.items.sort((a,b)=>b.z-a.z);for(const v of this.items)v.draw(c);c.globalAlpha=1;this.labels.sort((a,b)=>b.q.z-a.q.z);for(const {q,text,color,size} of this.labels){c.font=`600 ${size}px system-ui`;c.textAlign='center';c.textBaseline='middle';const w=c.measureText(text).width+9;c.fillStyle='rgba(4,12,24,.82)';c.fillRect(q.x-w/2,q.y-size/2-3,w,size+6);c.fillStyle=color;c.fillText(text,q.x,q.y)} }
}
export function worldPoint(p,c){const span=c.upper-c.lower;const scale=x=>12*((x-c.lower)/span-.5);return [scale(p[0]),p.length>2? .85+6*(p[2]-c.lower)/span:.85,scale(p[1])];}
export function memoryLayout(n,d){const rowSpacing=1.38, cellSpacing=1.36;const columns=Math.ceil(n/7),rows=Math.ceil(n/columns), rackWidth=d*cellSpacing+1.4;const left=-(Math.max(columns*rackWidth-1.4,d*cellSpacing+2)+.8)/2;return {extent:Math.max(10,columns*rackWidth+6,rows*rowSpacing+5),row:i=>[left+Math.floor(i/rows)*rackWidth,0,(i%rows-(rows-1)/2)*rowSpacing],cell:(i,j)=>[left+Math.floor(i/rows)*rackWidth+j*cellSpacing,.44,(i%rows-(rows-1)/2)*rowSpacing],candidate:j=>[left+j*cellSpacing,.6,rows*rowSpacing/2+2],random:[left+d*cellSpacing+.5,.55,rows*rowSpacing/2+2],reject:[left+d*cellSpacing+2,.55,rows*rowSpacing/2+2]};}
