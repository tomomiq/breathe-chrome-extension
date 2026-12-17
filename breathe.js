{
// Fixed settings: box breathing 4-4-4-4 (seconds per phase) and the tuned look.
// To tune these with sliders again, check out the git tag "with-controls-panel".
const P={inh:4,hin:4,exh:4,hout:4,turb:.35,scale:1.1,evolve:.25,drift:.05,force:1,width:.35,sway:.3,amount:1,trail:.7,mist:.6,sparkle:.5,glow:.8,belly:.7};
const TINT=[1,.88,.74]; // warm
const $=id=>document.getElementById(id);

/* ---------- noise (simplex 3D) ---------- */
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const G3=new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]);
const perm=new Uint8Array(512),pm=new Uint8Array(512);
function seedNoise(s){const r=mulberry(s),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++){perm[i]=p[i&255];pm[i]=perm[i]%12*3;}}
seedNoise(7);
function N(x,y,z){
  const F=1/3,G=1/6,s=(x+y+z)*F,i=Math.floor(x+s),j=Math.floor(y+s),k=Math.floor(z+s),t=(i+j+k)*G;
  const x0=x-i+t,y0=y-j+t,z0=z-k+t;let i1,j1,k1,i2,j2,k2;
  if(x0>=y0){if(y0>=z0){i1=1;j1=0;k1=0;i2=1;j2=1;k2=0}else if(x0>=z0){i1=1;j1=0;k1=0;i2=1;j2=0;k2=1}else{i1=0;j1=0;k1=1;i2=1;j2=0;k2=1}}
  else{if(y0<z0){i1=0;j1=0;k1=1;i2=0;j2=1;k2=1}else if(x0<z0){i1=0;j1=1;k1=0;i2=0;j2=1;k2=1}else{i1=0;j1=1;k1=0;i2=1;j2=1;k2=0}}
  const x1=x0-i1+G,y1=y0-j1+G,z1=z0-k1+G,x2=x0-i2+2*G,y2=y0-j2+2*G,z2=z0-k2+2*G,x3=x0-1+3*G,y3=y0-1+3*G,z3=z0-1+3*G;
  const ii=i&255,jj=j&255,kk=k&255;let n=0,q,g;
  q=.6-x0*x0-y0*y0-z0*z0;if(q>0){g=pm[ii+perm[jj+perm[kk]]];q*=q;n+=q*q*(G3[g]*x0+G3[g+1]*y0+G3[g+2]*z0);}
  q=.6-x1*x1-y1*y1-z1*z1;if(q>0){g=pm[ii+i1+perm[jj+j1+perm[kk+k1]]];q*=q;n+=q*q*(G3[g]*x1+G3[g+1]*y1+G3[g+2]*z1);}
  q=.6-x2*x2-y2*y2-z2*z2;if(q>0){g=pm[ii+i2+perm[jj+j2+perm[kk+k2]]];q*=q;n+=q*q*(G3[g]*x2+G3[g+1]*y2+G3[g+2]*z2);}
  q=.6-x3*x3-y3*y3-z3*z3;if(q>0){g=pm[ii+1+perm[jj+1+perm[kk+1]]];q*=q;n+=q*q*(G3[g]*x3+G3[g+1]*y3+G3[g+2]*z3);}
  return 32*n;
}
let CX=0,CY=0;
function psi(x,y,z,f){return N(x*f,y*f,z)+.5*N(x*f*2.1+17,y*f*2.1,z*1.4+3);}
function curl(x,y,z,f){const e=.015;CX=(psi(x,y+e,z,f)-psi(x,y-e,z,f))/(2*e*f);CY=-(psi(x+e,y,z,f)-psi(x-e,y,z,f))/(2*e*f);}
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.4;

/* ---------- WebGL ---------- */
const cv=$('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,premultipliedAlpha:false});
if(!gl){$('err').style.display='grid';throw 0;}
const hasF=!!gl.getExtension('EXT_color_buffer_float');
const IF=hasF?gl.RGBA16F:gl.RGBA8,TY=hasF?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,EPS=hasF?.0006:1.5/255;
const MAXPT=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
const SN=`vec3 m3(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 m4(vec4 x){return x-floor(x*(1./289.))*289.;}vec4 pe(vec4 x){return m4(((x*34.)+10.)*x);}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=m3(i);
vec4 p=pe(pe(pe(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 nm=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));p0*=nm.x;p1*=nm.y;p2*=nm.z;p3*=nm.w;vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;return 105.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;
const H='#version 300 es\nprecision highp float;\n';
const VQ=H+'out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0,1);}';
const FADV=H+SN+`in vec2 vUv;out vec4 o;uniform sampler2D uPrev;uniform float uA,uT,uDt,uDecay,uEps,uTurb,uFreq,uAdv,uSway,uMouth,uOut;uniform vec2 uWind;
void main(){vec2 w=(vUv*2.-1.)*vec2(uA,1.);float e=.03,f=uFreq;
vec2 c=vec2(snoise(vec3(w.x*f,(w.y+e)*f,uT))-snoise(vec3(w.x*f,(w.y-e)*f,uT)),-(snoise(vec3((w.x+e)*f,w.y*f,uT))-snoise(vec3((w.x-e)*f,w.y*f,uT))))/(2.*e*f);
float bk=smoothstep(uMouth-.05,uMouth+.25,w.y)*uOut;vec2 v=(uWind*bk+c*vec2(uSway,1.)*uTurb*mix(.12,1.,bk))*uAdv;vec4 p=textureLod(uPrev,vUv-v*uDt*vec2(.5/uA,.5),0.);o=max(p*uDecay-uEps,0.);}`;
const VPT=H+'layout(location=0) in vec4 aP;uniform float uA;out float vA;void main(){gl_Position=vec4(aP.x/uA,aP.y,0,1);gl_PointSize=aP.z;vA=aP.w;}';
const FPT=H+'in float vA;out vec4 o;uniform float uSharp;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;float f=mix(exp(-r*3.5)*(1.-r),exp(-r*14.)+.18*exp(-r*3.)*(1.-r),uSharp);o=vec4(vec3(vA*f),vA*f);}';
const VLN=H+'layout(location=0) in vec3 aP;uniform float uA;out float vA;void main(){gl_Position=vec4(aP.x/uA,aP.y,0,1);vA=aP.z;}';
const FLN=H+'in float vA;out vec4 o;void main(){o=vec4(vec3(vA),vA);}';

const FCOMP=H+SN+`in vec2 vUv;out vec4 o;uniform sampler2D uTrail,uMist;uniform vec3 uTint;uniform float uGlow,uMistAmt,uT,uA,uFill,uBelly,uD;uniform vec4 uLB;uniform sampler2D uLung;
float dYs(float x){float t=x/.27;return uD-.07*t*t;}
void main(){float tr=textureLod(uTrail,vUv,0.).r;
float g=textureLod(uTrail,vUv,2.).r*.5+textureLod(uTrail,vUv,3.5).r*.8+textureLod(uTrail,vUv,5.).r*1.1;
float m=texture(uMist,vUv).r;vec2 w=(vUv*2.-1.)*vec2(uA,1.);
if(m>.002){float d=snoise(vec3(w*2.6,uT*1.3))*.6+snoise(vec3(w*6.,uT*2.+4.))*.3;m*=clamp(1.+d*1.3,0.,2.2);}
float bg=0.;vec2 lw=vec2(w.x/(1.+.06*uFill),-.02+(w.y+.02)/(1.+.235*uFill));
float dx=abs(w.x),yy=dYs(w.x),dd=w.y-yy;if(dx<.32)bg+=(exp(-dd*dd/.00004)*.5+exp(-dd*dd/.0005)*.22)*smoothstep(.31,.2,dx)*(.4+.5*uFill)*uBelly;
float bv=(yy-w.y)/(yy+.66);if(bv>-.05&&bv<1.05){float hw=.21*(1.+.12*uFill)*sqrt(max(0.,1.-pow(max(0.,bv-.45)/.55,2.)));bg+=smoothstep(hw+.01,hw-.08,dx)*smoothstep(-.01,.08,bv)*(.015+.1*uFill)*uBelly;}vec2 luv=(lw-uLB.xy)/uLB.zw;if(luv.x>0.&&luv.x<1.&&luv.y>0.&&luv.y<1.)bg+=(textureLod(uLung,luv,2.).r*.6+textureLod(uLung,luv,3.5).r*.5)*(.02+.14*uFill)*uBelly;
float sh=1.-.6*exp(-dd*dd/.0007)*smoothstep(.31,.2,dx);vec3 col=uTint*((tr*1.5+g*uGlow*.45+m*uMistAmt)*sh+bg);col=1.-exp(-col*1.25);
float vig=smoothstep(1.6,.1,length(w*vec2(.8,1.)));col+=vec3(.026,.018,.013)*(.4+.6*vig);
col+=(fract(sin(dot(gl_FragCoord.xy+fract(uT*7.),vec2(12.9898,78.233)))*43758.5453)-.5)/200.;o=vec4(col,1);}`;
function prog(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};
  const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name;u[nm]=gl.getUniformLocation(p,nm);}return{p,u};}
const pAdv=prog(VQ,FADV),pPt=prog(VPT,FPT),pLn=prog(VLN,FLN),pComp=prog(VQ,FCOMP);
const empty=gl.createVertexArray();
function dyn(size,comps){const vao=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,size*4,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,comps,gl.FLOAT,false,0,0);gl.bindVertexArray(null);return{vao,b};}
const MAX=7000;
const lineD=new Float32Array(MAX*6),mistD=new Float32Array(MAX*4),sparkD=new Float32Array(MAX*4);
const vLine=dyn(MAX*6,3),vMist=dyn(MAX*4,4),vSpark=dyn(MAX*4,4);
function target(w,h,mips){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,IF,w,h,0,gl.RGBA,TY,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(mips)gl.generateMipmap(gl.TEXTURE_2D);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,fb,w,h};}
let W=0,Hh=0,A=1,DPR=1,trA,trB,miA,miB;
function resize(){DPR=Math.min(devicePixelRatio||1,2);const w=Math.round(innerWidth*DPR),h=Math.round(innerHeight*DPR);if(w===W&&h===Hh)return;
  W=cv.width=w;Hh=cv.height=h;A=w/h;for(const t of [trA,trB,miA,miB])if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.fb);}
  trA=target(w,h,1);trB=target(w,h,1);const mw=Math.max(2,w>>1),mh=Math.max(2,h>>1);miA=target(mw,mh,0);miB=target(mw,mh,0);}
addEventListener('resize',resize);resize();
const LB=[-.4,-.45,.8,.5];
let lungTex=null;const mkLung=()=>{const c=document.createElement('canvas');c.width=256;c.height=160;const x=c.getContext('2d');x.fillStyle='#fff';
  for(const pts of [LUNG_L,LUNG_R]){x.beginPath();pts.forEach(([px,py],k)=>{const X=(px-LB[0])/LB[2]*256,Y=(1-(py-LB[1])/LB[3])*160;k?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();x.fill();}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);return t;};

/* ---------- breath cycle ---------- */
const NAMES=['Inhale','Hold','Exhale','Hold'];
const ph={i:0,p:0};
const ease=t=>t*t*(3-2*t);
let outAmt=0,fill=0;
const LUNG_R=[[.085,-.02],[.15,-.05],[.205,-.13],[.235,-.23],[.245,-.33],[.215,-.375],[.16,-.36],[.11,-.335],[.06,-.355],[.04,-.27],[.055,-.17],[.05,-.08]];
LUNG_R.forEach(p=>{p[0]=p[0]*1.1+.012;});
const LUNG_L=LUNG_R.map(([x,y])=>[-x,y]);LUNG_L[8]=[-.085,-.35];LUNG_L[9]=[-.09,-.27];LUNG_L[10]=[-.065,-.18];
const HIL=[.07,-.19];
function inPoly(pts,x,y){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
function samplePoly(pts){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  for(let k=0;k<50;k++){const x=x0+Math.random()*(x1-x0),y=y0+Math.random()*(y1-y0);if(inPoly(pts,x,y))return[x,y];}return[(x0+x1)/2,(y0+y1)/2];}
const D0=-.33,DDROP=.08,DW=.27,DH=.07,BOT=-.66,APEX=-.02,LSTR=DDROP/.34;
let dCur=D0;
const dY=x=>{const t=x/DW;return dCur-DH*t*t;};
const bellyHW=v=>.21*(1+.12*fill)*Math.sqrt(Math.max(0,1-(Math.max(0,v-.45)/.55)**2));
function homePos(i){if(ZN[i]===0){const v=HY[i],x=HX[i]*bellyHW(v)*.88,top=dY(x);GX=x;GY=top-(.05+v*.9)*(top-BOT);}
  else{GX=HX[i]*(1+.06*fill);GY=APEX+(HY[i]-APEX)*(1+LSTR*fill);}}
const M=[0,0];

/* ---------- particles: state 0 drawn in, 1 belly pool, 2 rising, 3 exhaled plume, 4 ambient mote ---------- */
const X=new Float32Array(MAX),Y=new Float32Array(MAX),JX=new Float32Array(MAX),JY=new Float32Array(MAX),AGE=new Float32Array(MAX),LIFE=new Float32Array(MAX),SEED=new Float32Array(MAX);
const ST=new Uint8Array(MAX),SP=new Uint8Array(MAX),S=new Float32Array(MAX),SX=new Float32Array(MAX),SY=new Float32Array(MAX),O=new Float32Array(MAX),BOW=new Float32Array(MAX),TH=new Float32Array(MAX),ZN=new Uint8Array(MAX),HX=new Float32Array(MAX),HY=new Float32Array(MAX),RR=new Float32Array(MAX),REL=new Float32Array(MAX);
const FIELDS=[ZN,HX,HY,X,Y,JX,JY,AGE,LIFE,SEED,ST,SP,S,SX,SY,O,BOW,TH,RR,REL];
let n=0;
function spawn(st,x,y){if(n>=MAX)return -1;const i=n++;for(const f of FIELDS)f[i]=0;ST[i]=st;X[i]=SX[i]=x;Y[i]=SY[i]=y;SEED[i]=Math.random();SP[i]=Math.random()<.22?1:0;O[i]=Math.random()*2-1;return i;}
function spawnIn(pp){const a=-.35+Math.random()*(Math.PI+.7),r=.22+Math.random()*.42;
  const x=Math.max(-A*.95,Math.min(A*.95,M[0]+Math.cos(a)*r*Math.min(1.4,A*1.6))),y=Math.min(1.02,M[1]+Math.sin(a)*r*.8);
  const i=spawn(0,x,y);if(i>=0){BOW[i]=(Math.random()*2-1)*.14;const z=Math.random();ZN[i]=z<.42?0:z<.71?1:2;if(ZN[i]){const h=samplePoly(ZN[i]===1?LUNG_L:LUNG_R);HX[i]=h[0];HY[i]=h[1];}else{HX[i]=Math.random()*2-1;HY[i]=Math.random();}}}
function spawnAmb(){const i=spawn(4,(Math.random()*2-1)*A,Math.random()*2-1);if(i>=0){LIFE[i]=4+Math.random()*5;SP[i]=1;}}
let time=0,T=0,accIn=0,accAmb=0,wind=[0,0],GX=0,GY=0;
function inPath(i,s){const a=.4;
  if(s<a){const u=s/a,e=u*u,sx=SX[i],sy=SY[i],dx=M[0]-sx,dy=M[1]-sy,l=Math.hypot(dx,dy)||1,b=Math.sin(Math.PI*u)*BOW[i];
    GX=sx+dx*e-dy/l*b;GY=sy+dy*e+dx/l*b;}
  else{const u=(s-a)/(1-a);
    if(u<.4){GY=M[1]+(-.1-M[1])*(u/.4);GX=O[i]*.02;}
    else{const v=ease((u-.4)/.6);homePos(i);const ex=GX,ey=GY;GX=O[i]*.02+(ex-O[i]*.02)*v;GY=-.1+(ey+.1)*v;}}}
function outPath(i,s){const e=ease(Math.min(1,s/.3));GX=SX[i]+(O[i]*.025-SX[i])*e;GY=SY[i]+(M[1]-SY[i])*s;}
function disp(x,y,amp){const f=P.scale*1.5;GX+=N(x*f,y*f,T)*amp;GY+=N(x*f+31,y*f,T+9)*amp;}
function step(dt){
  time+=dt;T+=dt*(.03+P.evolve*.6);
  const D=[P.inh,P.hin,P.exh,P.hout];
  if(D[ph.i]<.05){ph.p=0;do ph.i=(ph.i+1)%4;while(D[ph.i]<.05);}
  ph.p+=dt/D[ph.i];while(ph.p>=1){ph.p-=1;do ph.i=(ph.i+1)%4;while(D[ph.i]<.05);}
  const pi=ph.i,pp=ph.p;
  const cl=v=>Math.max(0,Math.min(1,v));fill=pi===0?ease(cl(pp/.9)):pi===1?1:pi===2?1-ease(cl(pp/.85)):0;dCur=D0-DDROP*fill;
  wind=[P.drift,.03];outAmt+=((pi>=2?1:0)-outAmt)*(1-Math.exp(-3*dt));
  if(pi===0&&pp<.7){accIn+=1300*P.amount/(.7*D[0])*dt;while(accIn>=1){accIn--;spawnIn(pp);}}
  accAmb+=12*P.amount*dt;while(accAmb>=1){accAmb--;spawnAmb();}
  const inRate=1/Math.max(.8,.5*D[0]),outT=Math.min(2.5,Math.max(.7,.35*D[2]));
  const releasing=pi===2||pi===3,mh=miA.h,kd=Math.exp(-1.1*dt),f=P.scale;
  let w=0,L3=0,Mc=0,Sc=0;
  for(let i=0;i<n;i++){
    let st=ST[i];const age=AGE[i]+dt,x=X[i],y=Y[i],sd=SEED[i];let nx,ny,fade=1;
    if(st<=2){
      if(st===0){S[i]+=dt*inRate;if(S[i]>=1){st=1;TH[i]=Math.random()*6.283;RR[i]=Math.sqrt(Math.random())*.92;REL[i]=Math.random()*.65;}else{inPath(i,S[i]);disp(GX,GY,.05*P.turb);}}
      if(st===1){if(releasing&&(pi===3||pp>=REL[i])){st=2;S[i]=0;SX[i]=x;SY[i]=y;}
        else{TH[i]+=dt*(.5+.9*sd);homePos(i);const r=(ZN[i]?.006:.01)+.012*sd;GX+=Math.cos(TH[i])*r;GY+=Math.sin(TH[i])*r;if(!ZN[i])GX+=Math.sin(T*2+HY[i]*6)*.008;disp(GX,GY,(ZN[i]?.015:.02)*P.turb);}}
      if(st===2){S[i]+=dt/(.35+(outT-.35)*REL[i]/.65);if(S[i]>=1){st=3;AGE[i]=0;const a=Math.PI/2+gauss()*(.08+.5*P.width),sp=(.45+.6*Math.random())*P.force;JX[i]=Math.cos(a)*sp;JY[i]=Math.sin(a)*sp;LIFE[i]=3.5+Math.random()*2.5;}
        else{outPath(i,S[i]);disp(GX,GY,.04*P.turb);}}
      if(st<=2){const k=1-Math.exp(-(st===1?3:10)*dt);nx=x+(GX-x)*k;ny=y+(GY-y)*k;fade=Math.min(1,age*3);if(age>90)continue;}
    }
    if(st>=3){const a2=st===3&&ST[i]!==3?0:age,life=LIFE[i];if(a2>life||x<-A-.6||x>A+.6||y<-1.6||y>1.6)continue;
      let jx=JX[i]*kd,jy=JY[i]*kd;
      if(st===4){curl(x,y,T,f);const te=P.turb*.5;nx=x+(jx+wind[0]+CX*te)*dt;ny=y+(jy+wind[1]+CY*te)*dt;}
      else{const kp=Math.exp(-.6*dt);jx=JX[i]*kp;jy=JY[i]*kp;curl(x,y,T,f*1.8);const te=P.turb*(.15+.85*Math.min(1,a2*.6)),h=Math.max(0,y-M[1]);
        nx=x+(jx+wind[0]*Math.min(1,h)+CX*te*(.15+.85*P.sway)+(x-M[0])*(.05+.35*P.width)*.5)*dt;
        ny=y+(jy+.12*P.force+wind[1]+CY*te*.6)*dt;}
      JX[w]=jx;JY[w]=jy;
      const lf=a2/life;fade=Math.min(1,a2*(st===4?1:6))*(lf<.5?1:1-(lf-.5)/.5);}
    const ag=ST[i]!==st&&st===3?0:age;
    if(st<3){JX[w]=0;JY[w]=0;}
    X[w]=nx;Y[w]=ny;AGE[w]=ag;LIFE[w]=LIFE[i];SEED[w]=sd;ST[w]=st;SP[w]=SP[i];S[w]=S[i];SX[w]=SX[i];SY[w]=SY[i];O[w]=O[i];BOW[w]=BOW[i];TH[w]=TH[i];RR[w]=RR[i];REL[w]=REL[i];
    if(st!==4){const la=(st===1?.065:.13)*fade*(.55+.45*sd);lineD[L3++]=x;lineD[L3++]=y;lineD[L3++]=la;lineD[L3++]=nx;lineD[L3++]=ny;lineD[L3++]=la;
      if(P.mist>0){mistD[Mc++]=nx;mistD[Mc++]=ny;mistD[Mc++]=Math.min(MAXPT*.9,mh*(st===3?.025+.06*Math.min(1,ag*.5):.028)*(.7+.6*sd));mistD[Mc++]=(st===3?.02/(1+ag*.8):st===1?(ZN[w]?.003:.005):.01)*fade;}}
    if(SP[w]&&P.sparkle>0){const tw=.5+.5*Math.sin(ag*(3+7*sd)+sd*40);sparkD[Sc++]=nx;sparkD[Sc++]=ny;sparkD[Sc++]=(1.1+2.4*sd)*DPR*(st===4?.8:1);sparkD[Sc++]=P.sparkle*fade*(st===4?.35:1)*(.3+.7*tw*tw*tw);}
    w++;}
  n=w;return[L3/3,Mc/4,Sc/4];
}
function upload(v,data,len){gl.bindBuffer(gl.ARRAY_BUFFER,v.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,len);}
function advect(src,dst,decay,turb,adv,dt){gl.bindFramebuffer(gl.FRAMEBUFFER,dst.fb);gl.viewport(0,0,dst.w,dst.h);gl.disable(gl.BLEND);gl.useProgram(pAdv.p);const u=pAdv.u;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(u.uPrev,0);gl.uniform1f(u.uA,A);gl.uniform1f(u.uT,T);gl.uniform1f(u.uDt,dt);
  gl.uniform1f(u.uDecay,decay);gl.uniform1f(u.uEps,EPS);gl.uniform1f(u.uTurb,turb);gl.uniform1f(u.uFreq,P.scale);gl.uniform1f(u.uAdv,adv);gl.uniform2f(u.uWind,wind[0],wind[1]);gl.uniform1f(u.uSway,.2+.8*P.sway);gl.uniform1f(u.uMouth,M[1]);gl.uniform1f(u.uOut,outAmt);
  gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);}
function points(v,count,sharp){if(!count)return;gl.useProgram(pPt.p);gl.uniform1f(pPt.u.uA,A);gl.uniform1f(pPt.u.uSharp,sharp);gl.bindVertexArray(v.vao);gl.drawArrays(gl.POINTS,0,count);}
let last=performance.now(),shownWord='',shownCount='';
function frame(now){requestAnimationFrame(frame);if(!lungTex)lungTex=mkLung();const dt=Math.min(.05,(now-last)/1000);last=now;
  const[nl,nm,ns]=step(dt);upload(vLine,lineD,nl*3);upload(vMist,mistD,nm*4);upload(vSpark,sparkD,ns*4);
  const k=dt*60;
  advect(miA,miB,Math.pow(.975,k),P.turb*.8,1,dt);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);points(vMist,nm,0);[miA,miB]=[miB,miA];
  advect(trA,trB,Math.pow(.86+.13*P.trail,k),P.turb*.3,.35,dt);gl.enable(gl.BLEND);
  if(nl){gl.useProgram(pLn.p);gl.uniform1f(pLn.u.uA,A);gl.bindVertexArray(vLine.vao);gl.drawArrays(gl.LINES,0,nl);}
  gl.bindTexture(gl.TEXTURE_2D,trB.t);gl.generateMipmap(gl.TEXTURE_2D);[trA,trB]=[trB,trA];
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);gl.disable(gl.BLEND);gl.useProgram(pComp.p);const u=pComp.u;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,trA.t);gl.uniform1i(u.uTrail,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,miA.t);gl.uniform1i(u.uMist,1);gl.activeTexture(gl.TEXTURE0);
  gl.uniform3fv(u.uTint,TINT);gl.uniform1f(u.uGlow,P.glow);gl.uniform1f(u.uMistAmt,P.mist);gl.uniform1f(u.uT,T);gl.uniform1f(u.uA,A);
  gl.uniform1f(u.uFill,fill);gl.uniform1f(u.uD,dCur);gl.uniform4f(u.uLB,LB[0],LB[1],LB[2],LB[3]);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,lungTex);gl.uniform1i(u.uLung,2);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(u.uBelly,P.belly);
  gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);points(vSpark,ns,1);
  const D=[P.inh,P.hin,P.exh,P.hout],word=NAMES[ph.i],cnt=String(Math.min(Math.ceil(D[ph.i]),Math.floor(D[ph.i]*ph.p)+1));
  if(word!==shownWord){$('word').textContent=shownWord=word;}
  if(cnt!==shownCount){$('count').textContent=shownCount=cnt;}
  $('bar').style.transform=`scaleX(${ph.p.toFixed(3)})`;
}
requestAnimationFrame(frame);
}
