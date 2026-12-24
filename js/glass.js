// Bottom bar with a liquid-glass lens. Hold and slide: the lens follows the finger, magnifies and bends what is
// under it with a rainbow rim; let go to choose. Without WebGL or with reduced motion a plain pill moves instead.
(()=>{
const nav=document.getElementById("nav"),btns=[...nav.querySelectorAll("button")],PAD=18;
const pill=document.createElement("div");pill.className="lens";pill.hidden=true;nav.prepend(pill);
const cv=document.createElement("canvas");cv.className="lensc";cv.setAttribute("aria-hidden","true");nav.append(cv);
const calm=matchMedia("(prefers-reduced-motion:reduce)");
const VS="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS=`precision highp float;uniform vec2 R,C,B;uniform float D,L;uniform sampler2D T;
float sd(vec2 p){float r=min(B.x,B.y);vec2 q=abs(p)-B+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
vec4 tx(vec2 p,float f){vec2 u=p/R;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);return texture2D(T,vec2(u.x,(u.y+f)*.5));}
void main(){vec2 p=vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D),q=p-C;float d=sd(q);
 if(d>.7){gl_FragColor=tx(p,0.);return;}
 vec2 n=normalize(vec2(sd(q+vec2(.5,0.))-sd(q-vec2(.5,0.)),sd(q+vec2(0.,.5))-sd(q-vec2(0.,.5)))+1e-5);
 float e=1.-clamp(-d/17.,0.,1.),b=e*e*e*L;vec2 m=C+q/(1.+.15*L);
 vec4 r=tx(m-n*b*20.,1.),g=tx(m-n*b*24.,1.),l=tx(m-n*b*28.,1.);
 float A=max(r.a,max(g.a,l.a));vec3 c=vec3(r.r+A-r.a,g.g+A-g.a,l.b+A-l.a);
 float rim=smoothstep(1.5,.0,abs(d+.8))*L,li=.5+.5*dot(n,normalize(vec2(-.5,-.85)));
 vec3 bow=.5+.5*cos(6.283*(vec3(0.,.33,.67)+q.x/B.x*.9+d*.09));
 float fr=b*.3+.10*L;c=c+(1.-A)*fr*mix(vec3(1.),bow,.7*e);A=A+(1.-A)*fr;
 float ra=rim*(.35+.5*li);c=mix(c,vec3(mix(.3,1.,smoothstep(.25,.75,li))),ra);A=max(A,ra);
 float k=smoothstep(.7,-.3,d);vec4 o=vec4(c,A)*k+tx(p,0.)*(1.-k);gl_FragColor=o;}`;
let gl=null,U={},tex;
const init=()=>{gl=cv.getContext("webgl",{premultipliedAlpha:true,antialias:false});if(!gl)return false;
 const pr=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(h));gl=null;return false}gl.attachShader(pr,h)}
 gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 for(const k of"RCBDLT")U[k]=gl.getUniformLocation(pr,k);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);return true};
cv.addEventListener("webglcontextlost",e=>{e.preventDefault();gl=null;nav.classList.remove("liquid")});

/* the bar's own content as a picture: top half as it rests, bottom half with heavier lines for inside the lens */
let W=0,H=0,D=1,mid=[],iw=0;
const measure=()=>{const o=nav.getBoundingClientRect();W=o.width+PAD*2;H=o.height+PAD*2;D=Math.min(3,devicePixelRatio||1);
 mid=btns.map(b=>{const r=b.getBoundingClientRect();return r.left-o.left+r.width/2});iw=btns[0].getBoundingClientRect().width;return o.width>0};
const paint=()=>{const t=document.createElement("canvas");t.width=Math.round(W*D);t.height=Math.round(H*D)*2;const x=t.getContext("2d"),o=nav.getBoundingClientRect(),ink=getComputedStyle(nav).color;
 for(const solid of[0,1]){x.setTransform(D,0,0,D,(PAD-o.left)*D,(PAD-o.top)*D+solid*t.height/2);
  for(const b of btns){const s=b.querySelector("svg");if(s){const r=s.getBoundingClientRect(),k=r.width/24;x.save();x.translate(r.left,r.top);x.scale(k,k);x.strokeStyle=x.fillStyle=ink;x.lineWidth=parseFloat(getComputedStyle(s).strokeWidth)*(solid&&!b.classList.contains("on")?1.35:1);
   for(const e of s.children){const p=new Path2D(e.tagName==="circle"?`M${+e.getAttribute("cx")-e.getAttribute("r")} ${e.getAttribute("cy")}a${e.getAttribute("r")} ${e.getAttribute("r")} 0 1 0 ${2*e.getAttribute("r")} 0a${e.getAttribute("r")} ${e.getAttribute("r")} 0 1 0 ${-2*e.getAttribute("r")} 0`:e.getAttribute("d"));x.stroke(p)}x.restore()}x.textAlign="center";x.textBaseline="middle";
   const l=b.querySelector(".lb");if(l){const q=l.getBoundingClientRect(),c=getComputedStyle(l);x.font=`${solid?500:c.fontWeight} ${c.fontSize} ${c.fontFamily}`;x.fillStyle=ink;if("letterSpacing"in x)x.letterSpacing=c.letterSpacing;const w=c.textTransform==="uppercase"?l.textContent.toUpperCase():l.textContent;x.fillText(w,q.left+q.width/2,q.top+q.height/2+.5);if("letterSpacing"in x)x.letterSpacing="0px"}
   const g=b.querySelector(".badge");if(g&&g.offsetWidth){const z=g.getBoundingClientRect(),y=getComputedStyle(g);x.fillStyle=y.backgroundColor;x.beginPath();x.roundRect?x.roundRect(z.left,z.top,z.width,z.height,z.height/2):x.rect(z.left,z.top,z.width,z.height);x.fill();x.fillStyle=y.color;x.font=`${y.fontWeight} ${y.fontSize} ${y.fontFamily}`;x.fillText(g.textContent,z.left+z.width/2,z.top+z.height/2+.5)}}}
 cv.width=t.width;cv.height=t.height/2;cv.style.width=W+"px";cv.style.height=H+"px";gl.viewport(0,0,cv.width,cv.height);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,t)};

/* motion: a spring for the place, another for how far the glass is lifted */
let x=0,v=0,lift=0,lv=0,to=null,hold=false,raf=0,last=0;
const cur=()=>btns.findIndex(b=>b.classList.contains("on"));
const place=()=>{const s=Math.min(.34,Math.abs(v)/2600)*Math.min(1,lift),w=(iw-4+lift*20)*(1+s),bh=nav.clientHeight,h=(bh-8+lift*22)*(1-s*.42);
 pill.style.width=w+"px";pill.style.height=h+"px";pill.style.transform=`translate(${x-w/2}px,${(bh-h)/2}px)`;pill.style.setProperty("--l",Math.max(0,Math.min(1,lift)));
 if(gl&&nav.classList.contains("liquid")){gl.uniform2f(U.R,W,H);gl.uniform2f(U.C,x+PAD,H/2);gl.uniform2f(U.B,w/2,h/2);gl.uniform1f(U.D,D);gl.uniform1f(U.L,Math.max(0,Math.min(1.15,lift)));gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3)}};
const tick=n=>{let dt=Math.min(.034,(n-last)/1000||.016);last=n;const goal=to==null?x:to,up=hold||Math.abs(goal-x)>iw*.35?1:0;
 for(let i=0;i<4;i++){const h=dt/4;v+=((goal-x)*(hold?620:300)-v*(hold?44:27))*h;x+=v*h;lv+=((up-lift)*420-lv*30)*h;lift+=lv*h}
 place();
 if(!hold&&Math.abs(goal-x)<.3&&Math.abs(v)<4&&lift<.01&&Math.abs(lv)<.1){x=goal;v=lift=lv=0;raf=0;place();nav.classList.remove("liquid");if(cur()<0)pill.hidden=true;return}raf=requestAnimationFrame(tick)};
const wake=()=>{if(raf)return;if(!measure())return;if(gl||init()){paint();nav.classList.add("liquid")}last=performance.now();raf=requestAnimationFrame(tick)};
const sync=()=>{if(hold)return;const i=cur();if(!nav.offsetWidth)return;if(i<0){if(!raf)pill.hidden=true;return}
 measure();const fresh=pill.hidden;pill.hidden=false;to=mid[i];if(fresh||calm.matches){x=to;v=lift=lv=0;place()}else if(Math.abs(to-x)>.5)wake();else if(!raf)place()};
let q=0;const later=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;sync()})};
new MutationObserver(l=>{if(l.some(m=>m.target!==nav))later()}).observe(nav,{subtree:true,attributes:true,attributeFilter:["class"]});
new MutationObserver(later).observe(document.body,{attributes:true,attributeFilter:["class"]});
new ResizeObserver(later).observe(nav);if(document.fonts)document.fonts.ready.then(later);

/* finger */
let id=null,x0=0,far=false,doneAt=-1e9,doneI=-1;
// One tap, one choice. iPhone may answer a tap with pointer events, with a plain click, or with both, so either may choose and the echo is dropped.
const choose=i=>{const n=performance.now();if(i===doneI&&n-doneAt<350)return;doneI=i;doneAt=n;btns[i].click()};
const near=c=>mid.reduce((a,m,i)=>Math.abs(m-c)<Math.abs(mid[a]-c)?i:a,0);
const at=e=>Math.max(mid[0]-8,Math.min(mid[mid.length-1]+8,e.clientX-nav.getBoundingClientRect().left));
nav.addEventListener("pointerdown",e=>{if(e.button||(id!=null&&!e.isPrimary)||!measure())return;id=e.pointerId;try{nav.setPointerCapture(id)}catch(_){}x0=e.clientX;far=false;const c=at(e);
 if(calm.matches){to=mid[near(c)];return}if(pill.hidden){pill.hidden=false;x=mid[near(c)];v=0}hold=true;to=mid[near(c)];wake()});
nav.addEventListener("pointermove",e=>{if(e.pointerId!==id)return;if(Math.abs(e.clientX-x0)>7)far=true;if(far&&!calm.matches)to=at(e)});
const end=(e,ok)=>{if(e.pointerId!==id)return;id=null;hold=false;const i=near(at(e)),was=cur();to=mid[ok?i:Math.max(0,was)];if(ok&&!(far&&i===was))choose(i);else if(ok){doneI=i;doneAt=performance.now()}later();if(!calm.matches)wake()};
nav.addEventListener("pointerup",e=>end(e,true));nav.addEventListener("pointercancel",e=>end(e,false));
// Keyboard and screen reader clicks (detail 0) pass. A click right after a choice is its echo, even if the sheet that just opened gets it.
addEventListener("click",e=>{if(!e.isTrusted||!e.detail)return;const inNav=nav.contains(e.target),o=nav.getBoundingClientRect(),over=inNav||(e.clientX>=o.left&&e.clientX<=o.right&&e.clientY>=o.top&&e.clientY<=o.bottom);
 if(over&&performance.now()-doneAt<(inNav?700:350)){e.stopPropagation();e.preventDefault();return}
 if(inNav&&measure()){e.stopPropagation();e.preventDefault();choose(near(at(e)))}},true);
// After a scroll WebKit can keep an old map of where touches matter; listening on the whole page keeps the bar in it.
document.addEventListener("touchstart",()=>{},{passive:true});
nav.addEventListener("contextmenu",e=>e.preventDefault());
sync();
})();
