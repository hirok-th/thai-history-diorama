const FPS=48
const [northFlag,southFlag,unFlag,firstFlag]=await Promise.all(['nk','sk','un','early'].map(f=>img(f+'.svg')))
function realFlag(p,d){
 const texImg=d<0?northFlag:unFlag
 const unit=group(p,d*.142,1.016,.134),w=.918,h=w*(d<0?.5:2/3)
 const brass=tmp(new THREE.MeshStandardMaterial({color:0xdeaa51,roughness:.32,metalness:.31}))
 C(unit,0,.025,0,.12,.051,brass,32,.93)
 C(unit,0,.059,0,.098,.024,brass,32,.57)
 C(unit,0,.617,0,.014,1.113,brass,20)
 O(unit,0,1.197,0,.034,.041,.034,brass)
 const pic=layer(1254,round(1254*h/w),()=>sprite(texImg,0,0,1254,round(1254*h/w)))
 const tx=tmp(texture(pic));tx.anisotropy=8
 const shader=tmp(new THREE.MeshStandardMaterial({map:tx,emissiveMap:tx,emissive:0xffffff,emissiveIntensity:.24,side:THREE.DoubleSide,roughness:.88}))
 const surface=tmp(new THREE.PlaneGeometry(w,h,40,14)),cloth=new THREE.Mesh(surface,shader)
 unit.add(cloth);cloth.castShadow=true;cloth.receiveShadow=true
 const {position:v,uv}=surface.attributes
 update(()=>{
  for(let i=0;i<v.count;i++){
   let x=uv.getX(i),q=1-uv.getY(i),f=sin(10.8*x+.53*q+t*1.65+d)
   v.setXYZ(i,d*(.014+x*w*.981),1.15-q*h-.039*x*x+.008*f*x,(.032*f+.011*sin(x*17+t*2.35+q*.94))*x+.016*sin(PI*x))
  }
  v.needsUpdate=true;surface.computeVertexNormals()
 })
}
function flagBox(flag,x,y,width){
 let height=width*flag.naturalHeight/flag.naturalWidth
 box(x-4,y-4,width+8,height+8,'#122530cc','#ffebbd',1.1,4)
 sprite(flag,x,y,width,height)
}
function relief(north,early=false){
 let image=north?northFlag:early?firstFlag:southFlag
 return layer(1280,720,()=>{
   box(0,0,1280,720,north?'#e21b27':'#f4f7f8')
   if(north)sprite(image,501,173,325,162.5)
   else sprite(image,527,404,219,146)
   c.globalCompositeOperation='multiply';c.globalAlpha=.42;sprite(peninsula,0,0,1280,720)
   c.globalAlpha=1;c.globalCompositeOperation='destination-in';sprite(peninsula,0,0,1280,720)
 },2)
}
let earlySouth
function insetFlags(){
 if(is('flags')){
  flagBox(northFlag,844,116,148);label('เกาหลีเหนือ',918,217,23)
  flagBox(firstFlag,302,382,139);label('เกาหลีใต้',371,503,23)
 }
 if(is('near dmz border')){
  flagBox(northFlag,359,114,102);flagBox(southFlag,799,436,108)
 }
}
