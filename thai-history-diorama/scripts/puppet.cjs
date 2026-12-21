// Korea V3 • 800 units per figure, time in seconds.
const {min,max,abs,sin,cos,PI}=Math;
const sat=x=>max(0,min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
const FOOT=42, HEM=714, REST=75;
// Clock times can be shared by visual animation and the foley mix.
function timedStride(from,to,beats,t) {
 if(beats.length<3||beats.some((b,j)=>!Number.isFinite(b)||(j>0&&b<=beats[j-1])))throw Error('Step times must increase');
 let i=0;
 while(i+2<beats.length&&t>=beats[i+1])i++;
 const u=sat((t-beats[i])/(beats[i+1]-beats[i]));
 return stride(from,to,0,beats.length-1,beats.length-1,i+u)
}
function stride(from,to,begin,finish,steps,t){
 if(steps<2||steps%1||finish<=begin)throw Error('Invalid walking interval');
 const q=steps*sat((t-begin)/(finish-begin)),k=min(Math.floor(q),steps-1),u=q-k;
 // Shorten the last two strides spatially as well as in time.
 const weightAt=i=>steps<5?1:i===steps-2?.54:i===steps-3?.78:i===0?.87:1;
 let sum=0,prev=0;
 for(let j=0;j<steps-1;j++){sum+=weightAt(j);if(j<k)prev+=weightAt(j)}
 const length=(to-from)/sum,dir=Math.sign(length);
 const stand=from+prev*length,lo=stand-(k?weightAt(k-1)*length:0),hi=stand+(k<steps-1?weightAt(k)*length:0);
 // Integrate the change in stance. No floor motion during double support.
 const x=stand+.5*((1-u)**2*(lo-stand)+u*u*(hi-stand));
 const push=sat((u-.115)/.733);
 const swing=lo+(hi-lo)*push**3*(10+push*(-15+6*push));
 const lift=sin(PI*push)**1.45*(1.22-.36*push);
 const feet=[0,1].map(i=>{
  const moving=i===k%2,pos=moving?swing:stand;
  return {dx:pos-x,up:moving?lift:0,planted:!moving||push<=0||push>=1,worldX:pos}
 });
 const weight=smooth(min(q,steps-q))*(.52+.48*sat((steps-q)/2));
 return {x,dir,feet,weight,wave:cos(PI*q)*dir*weight,lag:cos(PI*(q-.12))*dir*weight,
  carry:cos(PI*(q-.21))*dir*weight,
  bob:sin(PI*sat((u-.12)/.71))**2*weight,load:Math.exp(-((Math.min(abs(u-.89),abs(u+.11))/.137)**2))*weight,travel:abs(length)*((1-u)*weightAt(max(0,k-1))+u*weightAt(min(steps-2,k)))}
}
const idle={weight:0,wave:0,bob:0,lag:0,load:0,travel:0,feet:[{dx:0,up:0},{dx:0,up:0}]};
function poseFor(h,motion,lean=0,settle=0){
 const s=h/800,g=motion||idle;
 const amp=sat(g.travel/(h*.065)),tilt=lean+.011*amp*g.wave;
 const hip=-REST-amp*(9.3*g.bob-3.6*g.load)+settle;
 const legs=g.feet.map((p,i)=>{
  const side=i?1:-1;
  const fx=side*FOOT+p.dx/s,fy=-4.45-18*amp*p.up;
  const hx=side*FOOT*cos(tilt)+24*sin(tilt),hy=hip+side*FOOT*sin(tilt)-24*cos(tilt);
  return {hx,hy,fx,fy,kx:(hx+fx)*.5+11*amp*p.up*(g.dir||1),ky:(hy+fy)*.5-4*p.up,up:p.up,planted:p.planted}
 });
 return {tilt,hip,legs,amp,phase:g.wave*amp,lag:g.lag*amp}
}
function hand(side,shoulder,phase,action){
 const [x,y,bx,by,m=1]=action||[0,0,0,0,0],mix=(v,z)=>v+(z-v)*sat(m);
 return {sx:side*shoulder,sy:479,px:side*mix(shoulder-15-phase*35, x),
  py:mix(613-14*phase**2+3*phase,y),ex:side*mix(shoulder+29-21*phase,bx),ey:mix(562+4*phase,by)}
}
// A grip follows the load. Binding the bag to this same end point prevents sliding.
function carryPose(g,raise=0){
 const k=sat(raise),p=g?.carry||0;
 return [153-8*p+26*k,581-4*abs(p)-60*k,179-5*p+13*k,558-48*k,1]
}
function mouthLevel(envelope,frame){
 const val=n=>envelope[frame+n]||0;
 const v=(val(-1)+3*val(0)+val(1))/5;
 if(val(0)<.105&&min(val(-1),val(1))<.25)return 0;
 return v<.14?0:v<.38?.31:v<.69?.63:1
}
module.exports={timedStride,stride,poseFor,hand,carryPose,mouthLevel}
