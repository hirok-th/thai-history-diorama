let testing=false,solids=[],actors3=[],moving=[],eyes=[],tally={checks:0,frames:0,issues:[],clips:{}}
function wallZone(obj,name,sx,sz,bottom,height,dx=0,dz=0,mobile=false){
 if(!testing)return
 let item={obj,name,sx,sz,bottom,height,dx,dz,mobile}
 if(mobile)moving.push(item);else solids.push(item)
}
function cornersOf(v){
 let o=v.obj
 o.updateWorldMatrix(true,false)
 let m=o.matrixWorld.elements
 let X=m[12]+m[0]*v.dx+m[8]*v.dz,Z=m[14]+m[2]*v.dx+m[10]*v.dz
 let w=Math.hypot(m[0],m[2]),h=Math.hypot(m[8],m[10])
 return {x:X,z:Z,y:m[13]+abs(m[5])*v.bottom,top:m[13]+abs(m[5])*(v.bottom+v.height),name:v.name,hx:w*v.sx/2,hz:h*v.sz/2,c:m[0]/w,s:-m[2]/w}
}
function gap(a,b){
 let x=b.x-a.x,z=b.z-a.z
 let c=abs(a.c*b.c+a.s*b.s),s=abs(a.s*b.c-b.s*a.c)
 return max(a.y-b.top,b.y-a.top,abs(a.c*x-a.s*z)-a.hx-c*b.hx-s*b.hz,abs(a.s*x+a.c*z)-a.hz-s*b.hx-c*b.hz,
  abs(b.c*x-b.s*z)-b.hx-c*a.hx-s*a.hz,abs(b.s*x+b.c*z)-b.hz-s*a.hx-c*a.hz)
}
let obsStatic=null,currentLog=null
function checkFrame(){
 let fresh=obsStatic===null
 if(fresh){
  obsStatic=solids.map(cornersOf)
  currentLog=tally.clips[K]={frames:0,counts:[actors3.length,solids.length,moving.length],minClearance:1000}
 }
 let vehicles=moving.filter(o=>o.obj.visible).map(cornersOf)
 let ids=actors3.map(cornersOf)
 let obstacles=obsStatic.concat(vehicles)
 let eye={x:camera.position.x,z:camera.position.z,y:camera.position.y-.17,top:camera.position.y+.17,name:'camera',c:1,s:0,hx:.17,hz:.17}
 const test=(a,b)=>{
  let d=gap(a,b)
  tally.checks++
  if(!Number.isFinite(d))throw Error('Nonfinite bounds: '+K)
  if(d<currentLog.minClearance)currentLog.minClearance=d
  if(d<-.001){
   let issue=tally.issues.find(r=>r.scene===K&&r.from===a.name&&r.to===b.name)
   if(!issue){issue={scene:K,from:a.name,to:b.name,at:+t.toFixed(3),last:0,overlap:0};tally.issues.push(issue)}
   issue.last=+t.toFixed(3);issue.overlap=max(issue.overlap,+(-d).toFixed(3))
  }
 }
 for(let a of [...ids,eye])for(let b of obstacles)test(a,b)
 for(let i=0;i<vehicles.length;i++){
  for(let v of obsStatic)test(vehicles[i],v)
  for(let j=0;j<i;j++)test(vehicles[i],vehicles[j])
 }
 tally.frames++;currentLog.frames++
}
window.audit=async()=>{
 testing=true
 for(let f=0;f<FPS*300;f++)render(f)
 testing=false
 return tally
}
