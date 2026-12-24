// Size advisor: height and weight, then body details, then the preferred fit. Everything stays on this device.
// The chart holds body girths each size fits "up to" (cm), and the garment's own sleeve, length and inseam.
// The real chart is edited in the admin (Rules); the one below is a sample until then.
(()=>{
const S=["S","M","L","XL","XXL"],row=(...a)=>Object.fromEntries(S.map((s,i)=>[s,Object.fromEntries(a.map(([k,v])=>[k,v[i]]))]));
const TOP=[["chest",[96,102,108,114,120]],["waist",[82,88,94,101,108]],["hips",[97,102,107,113,119]],["arm",[62,63,65,66,68]],["len",[68,70,72,74,76]]];
const LEG=[["waist",[82,88,94,101,108]],["hips",[97,102,107,113,119]],["thigh",[56,59,62,66,70]],["inseam",[78,80,81,82,83]]];
const BASE={shirts:row(...TOP),knitwear:row(...TOP),jackets:row(...TOP),trousers:row(...LEG)};
const SETS=["07","17"]; // suit and set: jacket and trousers together
const GIRTH=["chest","waist","hips","thigh"],W={chest:.6,waist:.25,hips:.15},WL={waist:.5,hips:.3,thigh:.2};
const LIM={chest:[76,150],waist:[60,150],hips:[78,150],thigh:[42,88],arm:[52,78],inseam:[64,98]};
const STEP={chest:4,waist:6,hips:4,thigh:3,arm:2,inseam:3};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

let me={h:178,w:78,fit:0,d:{}};
try{const x=JSON.parse(localStorage.getItem("cm-fit"));if(x&&x.h&&x.w)me={fit:0,d:{},...x}}catch(e){}
let done=false;try{done=!!localStorage.getItem("cm-fit")}catch(e){}
const keep=()=>{done=true;try{localStorage.setItem("cm-fit",JSON.stringify(me))}catch(e){}};

// A rough average man of this height and weight. The person corrects every number on the second step.
const guess=k=>{const b=me.w/(me.h/100)**2-24,t=me.h-178;return{chest:100+b*2.2+t*.25,waist:87+b*2.6+t*.15,hips:99+b*1.9+t*.25,thigh:57.5+b*1.5+t*.1,arm:me.h*.355,inseam:me.h*.45}[k]};
const val=k=>Math.round(clamp(guess(k)+(me.d[k]||0),...LIM[k]));
const chartOf=(R,cat)=>({...BASE[cat]||BASE.shirts,...((R.chart||{})[cat]||{})});
const parts=p=>p.cat==="trousers"?["waist","hips","thigh","inseam"]:SETS.includes(p.k)?["chest","waist","hips","arm","inseam"]:["chest","waist","hips","arm"];

// Where the body sits on the size scale: 0 is the first size, .5 is between the first and the second.
const place=(c,ss,k,v)=>{const top=ss.map(s=>+c[s][k]);if(top.some(x=>!x))return null;
 const mid=top.map((x,i)=>x-(i?x-top[i-1]:top[1]-top[0]||6)/2);if(ss.length<2)return 0;
 let i=0;while(i<mid.length-2&&v>mid[i+1])i++;return i+(v-mid[i])/((mid[i+1]-mid[i])||1)};
const calc=(p,R)=>{const c=chartOf(R,p.cat),ss=p.sizes.map(s=>s[0]).filter(s=>c[s]);if(!ss.length)return null;
 const w=p.cat==="trousers"?WL:W;let sum=0,ws=0;const at={};
 for(const k in w){const x=place(c,ss,k,val(k));if(x!=null){at[k]=x;sum+=x*w[k];ws+=w[k]}}if(!ws)return null;
 // the widest part decides when it is more than half a size above the average
 let pos=Math.max(sum/ws,Math.max(...Object.values(at))-.6)+me.fit*.5;
 return{c,ss,at,pos,i:clamp(Math.round(pos),0,ss.length-1),out:pos<-.75?-1:pos>ss.length-.4?1:0}};

/* the figure: real centimetres, 1.3 px each */
const K=1.3,man=on=>{const v=k=>val(k)*K,H=me.h*K,b=292,top=b-H,x=62,ch=v("chest")*.165,wa=v("waist")*.168,hi=v("hips")*.17,th=v("thigh")*.15,sh=ch+6*K,leg=v("inseam"),arm=v("arm");
 const y=f=>top+H*f,ys=y(.185),yc=y(.27),yw=y(.4),yh=y(.49),yk=b-leg,ay=ys+4+Math.sqrt(arm*arm-144),n=r=>r.toFixed(1);
 const side=s=>`${n(x+s*6*K)} ${n(y(.155))} Q${n(x+s*8*K)} ${n(ys-2)} ${n(x+s*sh)} ${n(ys+3)}`;
 const torso=`M${side(-1)} Q${n(x-ch-1)} ${n(yc-8)} ${n(x-ch)} ${n(yc)} C${n(x-ch)} ${n(yc+14)} ${n(x-wa)} ${n(yw-14)} ${n(x-wa)} ${n(yw)} S${n(x-hi)} ${n(yh-10)} ${n(x-hi)} ${n(yh)}`;
 const legL=`Q${n(x-hi)} ${n(yk+10)} ${n(x-hi+3)} ${n(yk+leg*.35)} L${n(x-hi*.62)} ${n(b-4)} L${n(x-hi*.62+8)} ${n(b-4)} L${n(x-Math.max(1.5,hi-2*th))} ${n(yk+leg*.3)} L${n(x)} ${n(yk)}`;
 const legR=`L${n(x+Math.max(1.5,hi-2*th))} ${n(yk+leg*.3)} L${n(x+hi*.62-8)} ${n(b-4)} L${n(x+hi*.62)} ${n(b-4)} L${n(x+hi-3)} ${n(yk+leg*.35)} Q${n(x+hi)} ${n(yk+10)} ${n(x+hi)} ${n(yh)}`;
 const up=`C${n(x+hi)} ${n(yh-10)} ${n(x+wa)} ${n(yw+14)} ${n(x+wa)} ${n(yw)} S${n(x+ch)} ${n(yc+14)} ${n(x+ch)} ${n(yc)} Q${n(x+ch+1)} ${n(yc-8)} ${n(x+sh)} ${n(ys+3)} Q${n(x+8*K)} ${n(ys-2)} ${n(x+6*K)} ${n(y(.155))}Z`;
 const armP=s=>`M${n(x+s*(sh-4))} ${n(ys+8)} L${n(x+s*(sh+8))} ${n(ay)}`;
 const ln=(k,yy,w)=>on===k?`<path class="m" d="M${n(x-w)} ${n(yy)}H${n(x+w)}"/>`:"";
 return `<svg viewBox="0 0 124 300" aria-hidden="true"><path class="r" d="M8 ${n(b)}V20${Array.from({length:14},(_,i)=>`M8 ${n(b-i*20)}h${i%2?4:7}`).join("")}"/><path class="h" d="M8 ${n(top)}H116"/>
 <path class="a" d="${armP(-1)}${armP(1)}"/><path class="b" d="${armP(-1)}${armP(1)}"/><path class="t" d="${torso} ${legL} ${legR} ${up}"/><ellipse class="t" cx="${x}" cy="${n(y(.075))}" rx="${n(8.4*K)}" ry="${n(H*.068)}"/>
 ${ln("chest",yc,ch)}${ln("waist",yw,wa)}${ln("hips",yh,hi)}${on==="thigh"?`<path class="m" d="M${n(x-hi+1)} ${n(yk+leg*.12)}H${n(x-2)}"/>`:""}${on==="arm"?`<path class="m" d="${armP(1)}"/>`:""}${on==="inseam"?`<path class="m" d="M${x} ${n(yk)}V${n(b-4)}"/>`:""}</svg>`};

/* the panel */
window.CM_FIT={
 // the size to show next to a piece, once the person has been through the steps
 size(p,R){if(!done)return null;const r=calc(p,R);return r&&!r.out?r.ss[r.i]:null},
 // rows for a plain size table: [size, {part: "97–102"}]
 table(p,R){const c=chartOf(R,p.cat),ss=p.sizes.map(s=>s[0]).filter(s=>c[s]),ks=(p.cat==="trousers"?LEG:TOP).map(x=>x[0]).filter(k=>ss.every(s=>+c[s][k]));
  return{ks,rows:ss.map((s,i)=>[s,...ks.map(k=>{const v=+c[s][k];if(!GIRTH.includes(k))return String(v);const lo=i?+c[ss[i-1]][k]+1:v-((+(c[ss[1]]||{})[k]||v+6)-v)+1;return lo+"–"+v})])}},
 open(el,o){const{p,R,t,esc,img,name,onAdd,onChange}=o;let step=done&&calc(p,R)?3:0,tab=0,on=null,pick=null;
  const seg=()=>`<div class="fseg cap" role="tablist">${["fitFind","fitTable"].map((k,i)=>`<button type="button" role="tab" aria-selected="${i===tab}" data-tab="${i}">${t(k)}</button>`).join("")}</div>`;
  const big=(k,min,max,u)=>`<div class="fnum"><label for="f-${k}">${t(k==="h"?"fitH":"fitW")}</label><div><b id="fv-${k}">${me[k]}</b> ${t(u)}</div><div class="fsl"><button type="button" data-n="${k}" data-by="-1" aria-label="${t(k==="h"?"fitH":"fitW")} −1">−</button><input type="range" id="f-${k}" min="${min}" max="${max}" value="${me[k]}"><button type="button" data-n="${k}" data-by="1" aria-label="${t(k==="h"?"fitH":"fitW")} +1">+</button></div></div>`;
  const live=()=>{const r=calc(p,R);return r?r.out?"?":r.ss[r.i]:"–"};
  const part=k=>{const d=me.d[k]||0,st=STEP[k],z=d<=-st*.6?0:d>=st*.6?2:1;return `<fieldset class="fp" data-p="${k}"><legend>${t("fp_"+k)}</legend><div class="fc"><button type="button" data-d="-1" aria-label="${t("fp_"+k)} −1">−</button><output>${val(k)} ${t("cm")}</output><button type="button" data-d="1" aria-label="${t("fp_"+k)} +1">+</button></div><div class="fo">${[0,1,2].map(i=>`<button type="button" data-lv="${i}" aria-pressed="${i===z}">${t(i===1?"fitAvg":`fz_${k==="arm"||k==="inseam"?"len":"wide"}${i}`)}</button>`).join("")}</div></fieldset>`};
  const bars=(r,i)=>{const s=r.ss[i],out=[];
   for(const k of parts(p)){let q;if(GIRTH.includes(k)){if(r.at[k]==null)continue;q=(i-r.at[k])/1.2}else if(k==="arm"){if(!+r.c[s].arm)continue;q=(+r.c[s].arm-val("arm"))/4}else{const c=chartOf(R,"trousers");if(!c[s]||!+c[s].inseam)continue;q=(+c[s].inseam-val("inseam"))/6}
    const len=!GIRTH.includes(k),a=Math.abs(q)<.38?1:q<0?0:2;out.push([t("fp_"+k),clamp(q,-1,1),t(a===1?"fitIdeal":`fr_${len?"len":"wide"}${a}`)])}
   return out.map(([n,q,x])=>`<div class="fb"><span>${n}</span><i><u style="left:${50+q*46}%"></u></i><span>${x}</span></div>`).join("")};
  const draw=()=>{const r=calc(p,R);let h=seg(),f="";
   if(tab){const tb=this.table(p,R);h+=`<div class="ftb"><table><tr><th>${t("size")}</th>${tb.ks.map(k=>`<th>${t(k==="arm"?"fitSleeve":"fp_"+k)}</th>`).join("")}</tr>${tb.rows.map(x=>`<tr>${x.map((v,i)=>i?`<td>${esc(v)}</td>`:`<th scope="row">${esc(v)}</th>`).join("")}</tr>`).join("")}</table><p class="mute">${t("fitCm")}</p></div>`}
   else{h+=`<div class="fpr"><img src="${esc(img)}" alt=""><span>${esc(name)}</span></div>`;
    if(step<3)h+=`<div class="fst" role="img" aria-label="${step+1} / 3">${[0,1,2].map(i=>`<i class="${i<=step?"on":""}"></i>`).join("")}</div>`;
    if(step===0)h+=`<h2>${t("fit1")}</h2><p class="mute">${t("fit1t")}</p><div class="f2"><div class="fm">${man()}</div><div>${big("h",150,210,"cm")}${big("w",45,150,"kg")}</div></div><div class="flv"><span>${t("fitLive")}</span><b>${live()}</b></div>`;
    if(step===1)h+=`<h2>${t("fit2")}</h2><p class="mute">${t("fit2t")}</p><div class="f2 st"><div class="fm">${man(on)}</div><div>${parts(p).map(part).join("")}</div></div><div class="flv"><span>${t("fitLive")}</span><b>${live()}</b></div>`;
    if(step===2)h+=`<h2>${t("fit3")}</h2><p class="mute">${t("fit3t")}</p><div role="radiogroup" aria-label="${esc(t("fit3"))}">${[-1,0,1].map((v,i)=>`<button type="button" class="fr" role="radio" aria-checked="${me.fit===v}" data-f="${v}"><svg viewBox="0 0 40 48" aria-hidden="true"><path class="t" d="M${13-v*3-(v>0?2:0)} 6H${27+v*3+(v>0?2:0)}L${28+v*4+(v>0?3:0)} 43H${12-v*4-(v>0?3:0)}Z"/><path class="d" d="M14 4V45M26 4V45"/></svg><span><b>${t("ff"+i)}</b><span class="mute">${t("ff"+i+"t")}</span></span></button>`).join("")}</div>`;
    if(step===3&&r){const i=pick==null?r.i:pick,s=r.ss[i],near=r.pos-r.i,j=near>.25&&r.i<r.ss.length-1?r.i+1:near<-.25&&r.i>0?r.i-1:null,[a,b]=j==null?[]:[Math.min(r.i,j),Math.max(r.i,j)];
     h+=`<div class="fres"><span class="cap">${t(pick==null||pick===r.i?"fitYour":"fitTry")}</span><b class="${r.out&&i===r.i?"no":""}">${esc(s)}</b><p>${r.out?t(r.out>0?"fitBig":"fitSmall"):j!=null?t("fitBetween",{a:r.ss[a],b:r.ss[b]}):t("fitExact")}</p></div>
     <div class="fsc" style="--n:${r.ss.length}"><i><u style="left:${clamp((r.pos+.5)/r.ss.length*100,1,99)}%"><em>${t("fitYou")}</em></u></i><div>${r.ss.map((x,q)=>`<button type="button" data-s="${q}" aria-pressed="${q===i}">${esc(x)}</button>`).join("")}</div></div><p class="mute" style="text-align:center">${t("fitTap")}</p>
     ${bars(r,i)}<p class="mute" style="margin-top:16px">${t("fitNote")}</p>`;
     f=`<button type="button" class="btn cap" data-add1="${esc(s)}">${t("fitAdd",{s})}</button><button type="button" class="lnk" data-go0>${t("fitEdit")}</button>`}
    if(step<3)f=`${step?`<button type="button" class="btn line fbk" data-bk aria-label="${t("back")}">←</button>`:""}<button type="button" class="btn cap" data-nx>${t(step===2?"fitSee":"fitNext")}</button>`}
   el.querySelector(".body").innerHTML=h;const ft=el.querySelector(".ft");ft.innerHTML=f;ft.hidden=!f;ft.classList.toggle("col",step===3&&!tab)};
  const refresh=()=>{el.querySelectorAll(".fm").forEach(x=>x.innerHTML=man(step===1?on:null));const l=el.querySelector(".flv b");if(l)l.textContent=live()};
  const top=()=>{el.querySelector(".body").scrollTop=0};
  const setP=k=>{const f=el.querySelector(`[data-p="${k}"]`),n=document.createElement("div");n.innerHTML=part(k);f.querySelector("output").textContent=n.querySelector("output").textContent;const z=n.querySelectorAll("[data-lv]");f.querySelectorAll("[data-lv]").forEach((b,i)=>b.setAttribute("aria-pressed",z[i].getAttribute("aria-pressed")));el.querySelectorAll(".fp").forEach(x=>x.classList.toggle("on",x===f));refresh()};
  el.oninput=e=>{const k=e.target.id.slice(2);if(k==="h"||k==="w"){me[k]=+e.target.value;el.querySelector("#fv-"+k).textContent=me[k];refresh()}};
  el.onclick=e=>{const q=s=>e.target.closest(`[${s}]`);let b;
   if(b=q("data-tab")){tab=+b.dataset.tab;draw();top()}
   else if(b=q("data-n")){const k=b.dataset.n,i=el.querySelector("#f-"+k);me[k]=clamp(me[k]+ +b.dataset.by,+i.min,+i.max);i.value=me[k];el.querySelector("#fv-"+k).textContent=me[k];refresh()}
   else if(b=q("data-d")){const k=on=b.closest(".fp").dataset.p,v=clamp(val(k)+ +b.dataset.d,...LIM[k]);me.d[k]=v-guess(k);setP(k)}
   else if(b=q("data-lv")){const k=on=b.closest(".fp").dataset.p;me.d[k]=(+b.dataset.lv-1)*STEP[k];setP(k)}
   else if(b=q("data-f")){me.fit=+b.dataset.f;draw();el.querySelector(`[data-f="${me.fit}"]`).focus()}
   else if(b=q("data-s")){pick=+b.dataset.s;const y=el.querySelector(".body").scrollTop;draw();el.querySelector(".body").scrollTop=y}
   else if(q("data-nx")){if(step===2){keep();onChange()}step++;pick=null;draw();top()}
   else if(q("data-bk")){step--;draw();top()}
   else if(q("data-go0")){step=0;draw();top()}
   else if(b=q("data-add1"))onAdd(b.dataset.add1)};
  draw()}};
})();
