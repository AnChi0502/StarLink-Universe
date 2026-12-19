// All geometry uses the same 1.78:1 room coordinates in every mode.
export const ROOM_RATIO=1.78;
export const WALL_BOUNDS=[[25,4],[87,4],[87,68],[9,68],[9,26]];
export const FLOOR_BOUNDS=[[8,72],[88,72],[96,88],[81,97],[15,97],[5,88]];
const ROOM_BOUNDS=[[25,4],[87,4],[96,80],[96,88],[81,97],[15,97],[5,88],[9,26]];
const wallKinds=new Set(['window','frame','poster','shelf','star','image']);
const floorKinds=new Set(['cabinet','table','plant','rack','floorLamp','vase','cushion']);
function clip(poly,a,b,c){
 const result=[];for(let n=0;n<poly.length;n++){const p=poly[n],q=poly[(n+1)%poly.length],dp=a*p[0]+b*p[1]-c,dq=a*q[0]+b*q[1]-c;
 if(dp>=-1e-8)result.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);result.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}
 return result;
}
function restrict(poly,boundary,offsets){
 for(let n=0;n<boundary.length&&poly.length;n++){const p=boundary[n],q=boundary[(n+1)%boundary.length],a=-(q[1]-p[1]),b=q[0]-p[0];
 const c=a*p[0]+b*p[1]-Math.min(...offsets.map(o=>a*o[0]+b*o[1]));poly=clip(poly,a,b,c);}
 return poly;
}
function region(o){
 const rad=o.rotation*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),w=o.w*o.scale/2,h=o.h*o.scale/2;
 // Bound displays include the collectible above their base.
 const top=o.kind==='pedestal'&&(o.itemId||o.assetId)?-2.24*h:-h;
 const corners=[[-w,top],[w,top],[w,h],[-w,h]].map(([x,y])=>[c*x-s*y/ROOM_RATIO,s*x*ROOM_RATIO+c*y]);
 let poly=restrict([[0,0],[100,0],[100,100],[0,100]],wallKinds.has(o.kind)?WALL_BOUNDS:ROOM_BOUNDS,corners);
 if(o.kind==='rug')poly=restrict(poly,FLOOR_BOUNDS,corners);
 else if(floorKinds.has(o.kind)){
 const left=Math.min(...corners.map(p=>p[0])),right=Math.max(...corners.map(p=>p[0])),bottom=Math.max(...corners.map(p=>p[1]));
 poly=restrict(poly,FLOOR_BOUNDS,[[left,bottom],[right,bottom]]);
 }
 return poly;
}
function nearest(poly,x,y){
 let inside=true,best=null,distance=Infinity;
 for(let n=0;n<poly.length;n++){const p=poly[n],q=poly[(n+1)%poly.length],dx=q[0]-p[0],dy=q[1]-p[1];
 if(dx*(y-p[1])-dy*(x-p[0])< -1e-7)inside=false;
 const t=Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1))),point=[p[0]+dx*t,p[1]+dy*t],d=(point[0]-x)**2+(point[1]-y)**2;
 if(d<distance){distance=d;best=point;}}
 return inside?[x,y]:best;
}
// Returns a copy: merely displaying an older room never writes corrected coordinates.
export function constrainObject(source){
 const o={...source};let poly=region(o);
 if(!poly.length){let low=.15,high=o.scale;const minimum=region({...o,scale:low});if(!minimum.length)return o;
 for(let n=0;n<22;n++){const mid=(low+high)/2;if(region({...o,scale:mid}).length)low=mid;else high=mid;}
 o.scale=low;poly=region(o);}
 const point=nearest(poly,o.x,o.y);if(point){o.x=point[0];o.y=point[1];}return o;
}
export const polygonPoints=points=>points.map(p=>p.join(',')).join(' ');

function objectBox(source){const o=constrainObject(source),r=o.rotation*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r)),w=(c*o.w+s*o.h/ROOM_RATIO)*o.scale,h=(s*o.w*ROOM_RATIO+c*o.h)*o.scale;return {x:o.x-w/2,y:o.y-h/2,w,h};}
export function findObjectPosition(source,objects){
 const occupied=objects.map(objectBox);let best=null,bestScore=Infinity;
 const points=[[source.x,source.y]];for(let y=18;y<=90;y+=6)for(let x=14;x<=86;x+=6)points.push([x,y]);
 for(const [x,y] of points){const candidate=constrainObject({...source,x,y}),box=objectBox(candidate);
 const overlap=occupied.reduce((sum,b)=>sum+Math.max(0,Math.min(box.x+box.w,b.x+b.w+1)-Math.max(box.x,b.x-1))*Math.max(0,Math.min(box.y+box.h,b.y+b.h+1)-Math.max(box.y,b.y-1)),0);
 const score=Math.hypot(candidate.x-source.x,candidate.y-source.y);
 if(overlap<1e-6&&score<bestScore){bestScore=score;best=candidate;}}
 // If every legal location overlaps, use a predictable legal location near the center.
 return best||constrainObject({...source,x:50,y:55});
}
