// Korea V3 • excerpts that use the episode scene, canvas and Three.js context.
function actor(k,x,y,h,dir=1,o={}){
 let g=o.g,id=o.id||0,d=o.down||0,s=h/240,F=o.fire||0
 if(g)x=g.x
 let tilt=(o.tilt||0)+dir*((g?.weight||0)*.041+d*.136-.053*F+.012*sin(t*3.6+id))
 let pose=rig.poseFor(h,g,tilt,0),lift=(o.lift||0)
 if(!o.noShadow){save(x-22*s,y,s,-.036);oval(-42,1,94,8,'#291c2746');back();groundShadow(x-51*s,y,126*s,13*s,1-lift/220);groundShadow(x,y,60*s,10*s)}
 save(x,y-lift,s)
 let bodyY=pose.hip*.30+21.8+sin(3.8*t+id*5)*1.12-.85*(g?.bob||0)
 for(let j=0;j<2;j++){
 let l=pose.legs[j],a=j?1:-1,fx=l.fx*.30+a*6*d,fy=l.fy*.30-l.up*5.1
 let vx=o.g?.feet?.[j]?.slope||0
 fy+=vx
 if(o.climbing!==undefined){
  let p=sin(o.climbing*PI)*a
  let e=o.topStep??0
  fx=a*11+17*p-17*a*sin(e*3*PI)
  fy=-1-8*(1+p)*(1-e)-max(0,cos(e*3*PI)*a)*12*sin(e*PI)
 
 }
 let hx=l.hx*.30-dir*d*3,hy=bodyY-34+10*d+tilt*hx*dir
 let kp=dir*(9.1*l.up+7*d),kx=(fx+hx)*.5+kp,ky=(hy+fy)*.5-3.4*l.up
 q(fx,fy,kx,ky,hx,hy,black,4.45)
 q(fx-2,fy-.75,fx+dir*2,fy+.3,fx+dir*4,fy-.18,black,3.45)
 }
 
 save(0,bodyY+13*d,dir,tilt,1)
 if(k==='an'){
 let A=[-39,-121]
 for(let j=0;j<=22;j++)A.push(-39-j*4,-121+sin(t*14-j*.56)*j*.46+j*(o.wind?-.45:.61))
 for(let j=22;j>=0;j--)A.push(-39-j*4,-110+sin(t*14-j*.56)*j*.46+j*(o.wind?-.45:.61))
 poly(A,'#d52c24','#5c211e',1.2)
 }
 sprite(bodies[k],-90,-160,180,160)
 if(false){let colors=['#bd2d35','#ffeed9','#2e3d70','#2e3d70','#ffeed9','#bd2d35'];for(let i=0;i<6;i++)box(-51,-104+2*i,19,2.08,colors[i])}
 if(false){for(let i=0;i<3;i++)box(-51+6*i,-104,6.08,12,['#205383','#eae0c5','#ab3832'][i])}
 if(keylight>0){save();c.globalAlpha*=keylight*.60;q(49,-99,58,-86,58,-34,'#ffd989',5);back()}
 save(0,-114,1,dir*(.022*sin(t*4.1+id*12)+(o.head||0)-.09*d));c.translate(0,114)
 sprite(heads[k],-110,-260,220,180);face(k,o,id)
 if(keylight>0){save();c.globalAlpha*=keylight*.66;q(58,-180,78,-136,35,-119,'#ffd084',4);back()}
 back()
 const arm=(j,X,Y,A,B)=>q(j*47,-98,A??(j*66),B??-72,X,Y,black,4.58)
 let tip
 if(o.armed){
 let a=(o.aim??.22)+.037*sin(7*t+id)-.22*F,x=49-7*F,y=-71+sin(7*t+id)*2
 let xx=x+77*cos(a)+8*sin(a),yy=y+77*sin(a)-8*cos(a)
 tip=[s*(dir*xx*cos(tilt)-yy*sin(tilt)),s*(dir*xx*sin(tilt)+yy*cos(tilt)+bodyY+13*d)]
 prop(x,y,a);save(x,y,1,a);q(-47,2,-7,37,49,-1,'#362920',2.2);line(-41,-10,-22,-8,'#c38f63',1.5);line(13,-9,37,-9,'#e7ab68',1.2);back();let reach=u=>[x+u*cos(a)+5*sin(a),y+u*sin(a)-5*cos(a)]
 arm(-1,...reach(-12),-49,-58);arm(1,...reach(29),55,-45)
 }else for(let j of [-1,1]){
 if(j===1&&o.signing)continue;let custom=j===1?o.right:o.left
 if(j===1&&o.grip){
 let [tx,ty,amount]=o.grip,dx=(tx-x)/s,dy=(ty-y+lift)/s-bodyY-13*d
 let gx=dir*(dx*cos(tilt)+dy*sin(tilt)),gy=dy*cos(tilt)-dx*sin(tilt)
 custom=[mix(71,gx,amount),mix(-74,gy,amount),mix(72,(gx+47)*.5+9,amount),mix(-46,(gy-98)*.5+18,amount)]
 }
 if(custom){arm(j,...custom);continue}
 let swing=dir*pose.lag,xx=j*48-29*swing*j,yy=-41-11*abs(swing)-(o.run?11:0)
 if(o.bag&&j===-1){xx=-66+swing*3;yy=-73;bag(xx,yy,-.15*swing-.06*sin(4*t))}
 arm(j,xx,yy,j*(57-18*swing),-68+6*swing)
 }
 back();back();return tip
}

const broad=new THREE.MeshLambertMaterial({side:THREE.DoubleSide})
broad.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 coords;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoords=position;')
 shader.fragmentShader='varying vec3 coords;\n'+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 float scuff=fract(sin(dot(floor(coords*90.),vec3(43.24,51.2,27.13)))*4319.6);
 float edge=max(max(abs(coords.x),abs(coords.y)),abs(coords.z));
 float wear=1.-smoothstep(.65,2.7,length(fwidth(coords))*89.);
 float grain=sin(78.*coords.y+2.*sin(7.*coords.x+3.*coords.z)+4.*coords.z);
 diffuseColor.rgb*=.989+(scuff-.5)*.113*wear+.025*grain*(1.-smoothstep(.004,.046,fwidth(coords.y)));
 
 if(edge<.501){float second=dot(abs(coords),vec3(1.))-edge-min(abs(coords.x),min(abs(coords.y),abs(coords.z)));
 diffuseColor.rgb+=vec3(.039,.034,.026)*smoothstep(.47,.50,second);}
 `)
}
function batch(node){
 node.updateWorldMatrix(true,true)
 let inv=node.matrixWorld.clone().invert(),bins=new Map()
 node.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.material?.map||!o.material?.isMeshLambertMaterial||o.userData.dynamic||o.material.vertexColors)return
  let k=o.geometry.uuid+o.castShadow
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(o)
 })
 for(let arr of bins.values()){
  if(arr.length<2)continue
  let im=new THREE.InstancedMesh(arr[0].geometry,broad,arr.length)
  im.castShadow=arr[0].castShadow;im.receiveShadow=true
  arr.forEach((o,i)=>{im.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));im.setColorAt(i,o.material.color);o.removeFromParent()})
  node.add(im);tmp(im)
 }
}
function lens(x,y,z,X,Y,Z,fov=34,d=null){
 let nudge=hot*.049
 camera.position.set(x+nudge*sin(37*t),y+nudge*cos(41*t),z)
 camera.lookAt(X,Y,Z);camera.fov=fov;camera.updateProjectionMatrix()
 focus=d??camera.position.distanceTo(V(X,Y,Z))
}
function pan(a,b,aim,end,fov=34,delta=0){
 update(()=>{let f=U*.27+ease(U)*.73;let v=V(...a).lerp(V(...b),f),to=V(...aim).lerp(V(...end),f)
 lens(v.x,v.y,v.z,to.x,to.y,to.z,fov+delta*f)})
}
function makeLight(){
 scene.background=Col(night?'#344a69':dusk?'#ead0ab':'#aed4e7')
 scene.fog=new THREE.FogExp2(night?'#294266':dusk?'#c4ab87':winter?'#bfceda':'#abc4c8',world==='port'?.011:world==='room'?.003:.015)
 skyLight=new THREE.HemisphereLight(night?0xb0d5ff:0xd5e8ff,night?0x646e8b:0xc3a988,night?1.025:1.53)
 scene.add(skyLight)
 mainLight=new THREE.DirectionalLight(night?0x9bc6ff:dusk?0xffbe76:0xffe8c7,night?1.19:dusk?2.59:2.45)
 mainLight.position.set(-16,night?13:dusk?9.5:17.3,10)
 mainLight.castShadow=true
 Object.assign(mainLight.shadow.camera,{left:-17,right:17,bottom:-15,top:15,near:.3,far:70})
 mainLight.shadow.mapSize.set(2048,2048);mainLight.shadow.normalBias=.019;mainLight.shadow.bias=-.00019;mainLight.shadow.radius=2.45
 scene.add(mainLight,mainLight.target)
}

function person(k,X,Z,H,faceDir,opts={}){
 let par=opts.parent||root,id=castCount++,r=opts.res??(H>1.91||opts.close?704:H>1.37?416:214)
 let card=createCanvas(r,r),dc=card.getContext('2d')
 let tx=tmp(new THREE.CanvasTexture(card));tx.colorSpace=THREE.SRGBColorSpace;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.anisotropy=2
 let paper=tmp(new THREE.MeshLambertMaterial({map:tx,side:THREE.DoubleSide,alphaTest:.28,emissiveMap:tx,emissive:0xffffff,emissiveIntensity:night?.155:.25}))
 let base=group(par,X,0,Z)
 if(testing&&!opts.parent){
  let left=opts.bag?.495:.37,right=opts.armed?.571:.40
  if(k==='an')left=.55
  let width=left+right
  actors3.push({obj:base,name:'actor'+id,sx:H*width,sz:.11,dx:faceDir*(right-left)*H/2,dz:0,bottom:.006,height:H})
 }
 let cut=solid(base,planeGeo,paper,0,H*.555,0,H*1.26,H*1.26,1)
 cut.frustumCulled=false
 let sh=shadowAt(base,0,0,0,H*.97,H*.431)
 let a=opts.start??0,b=opts.end??L
 let walk=opts.walk??0
 let num=opts.steps??max(2,round((b-a)/(opts.run?.25:.386)))
 let local=opts.tempo??0,drift=opts.travelZ??0,span=Math.hypot(walk,drift)
 let l=span*240/H*(walk<0?-1:1);if(span>.07)num=max(num,1+Math.ceil(span/(H*(opts.run?.17:.14))))
 let ownFlash=null
 if(opts.armed&&opts.fighter!=null)ownFlash=glow(base,0,0,.053,1,1,'#ffad51',0)
 let breath=winter&&H>1.45&&id<13?glow(base,0,0,.042,.7,.23,'#bacad2',.14):null
 update(()=>{
  let g=null,prog=0
  if(span){
   g=rig.stride(0,l,a,b,num,T-local)
   prog=g.x/l;g.x=0
  }
  let x=X+walk*prog,z=Z+drift*prog
  let state=opts.motion?opts.motion(prog):{}
  let y=state.y??opts.y??(opts.parent?0:is('river china bridge')?.045:fieldFn(x,z)+.006)
  base.position.set(state.x??x,y,state.z??z)
  let v=base.getWorldPosition(V())
  let yaw=Math.atan2(camera.position.x-v.x,camera.position.z-v.z)
  base.rotation.y=yaw-(par===root?0:par.rotation.y)
  if(g){
   const proj=(walk*cos(yaw)-drift*sin(yaw))*Math.sign(l)/span
   for(let foot of g.feet){
    let rel=foot.dx/l,sx=x+rel*walk,sz=z+rel*drift
    foot.dx*=proj
    foot.slope=opts.y===undefined&&!is('bridge river china')?min(10,max(-10,(y-fieldFn(sx,sz)-.006)*240/H)):0
   }
  }
  let ratio=1-sat((camera.position.y-v.y)/max(.1,v.distanceTo(camera.position))-.58)*.29
  cut.scale.y=H*1.26*ratio;cut.position.y=H*.555*ratio
  let d=state.dir??faceDir,dt=8
  if(opts.fighter!=null){
   let ev=shot.hits.filter(e=>e[1]===d&&e[2]===opts.fighter&&t>=e[0]).at(-1)
   if(ev)dt=t-ev[0]
  }
  let recoil=dt<.05?ease(dt/.05):exp(-(dt-.05)*15),turn=.066*sin(t*2.54+id*8.41),jolt=fx*(.65+.32*sin(id+2))
  if(breath){let p=(t*.81+id*.36)%1;breath.position.set((.129+.22*p)*d*H,H*(.533+.119*p),.114);breath.scale.set(.09+.65*p,.041+.32*p,1);breath.material.opacity=.22*sin(p*PI)}
  let amount=(state.down??opts.down??0)+(opts.fighter!=null?jolt:0)
  let action={id:id+2,noShadow:true,g,head:turn-.052*recoil,tilt:.085*d*(g?.weight||0)*(opts.run?1:.19),look:sin(t*2.5+id)*.24,wind:true,fear:opts.fighter!=null?-.55:.042,aim:.041+.018*sin(id+4*t),...opts,...state,down:amount,fire:recoil,shut:state.shut||opts.shut||jolt>.85}
  if(testing)return;let prev=c;c=dc
  c.resetTransform();c.clearRect(0,0,r,r);c.lineJoin='round';c.lineCap='round'
  c.scale(r/302.4,r/302.4);c.translate(151.2,284.4)
  let tip=actor(k,0,0,240,d,action)
  if(ownFlash&&tip){
   let [u,w]=tip
   ownFlash.position.set(u*H/240,-w*H/240,.076);ownFlash.material.opacity=2.24*exp(-dt*21)
   if(dt<.117){save(u,w,d,0,1);poly([0,0,23,-17,17,-6,58,0,19,7,26,16],'#ffd563');oval(16,0,14,5,'#fff9b1');back()}
   if(dt<.5)haze(pale,u+d*(19+dt*39),w-34*dt,58+93*dt,45+86*dt,.78*(1-dt*2))
  }
  c=prev;tx.needsUpdate=true
  paper.emissiveIntensity=(night?.134:.234)+recoil*.5+hot*.39
  sh.visible=state.y==null||state.y<.2
 })
 return base
}
