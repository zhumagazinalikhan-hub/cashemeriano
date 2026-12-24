// Everything the site and the app ask the server for. Public values only: the key below is meant to be public.
(()=>{
const URL_="https://ikfdwilgudtpspfsctnn.supabase.co",KEY="sb_publishable_wzMRP_DeXfJBYVUGbO69_Q_kgsm-QDE";
const DEMO=!!window.CM_DEMO||/[?&]demo\b/.test(location.search);
const SITE="https://cashemeriano.com/";
const code=e=>{const m=String(e&&(e.message||e)||"").toLowerCase(),c=String(e&&e.code||"");
 if(/failed to fetch|network|load failed|timeout|aborted/.test(m))return"e_net";
 if(c==="invalid_credentials"||/invalid login/.test(m))return"e_creds";
 if(c==="email_not_confirmed"||/not confirmed/.test(m))return"e_confirm";
 if(c==="user_already_exists"||/already registered/.test(m))return"e_exists";
 if(/rate limit|too many|security purposes/.test(m)||/rate_limit/.test(c))return"e_rate";
 if(c==="weak_password"||/password/.test(m))return"e_pass";
 if(/below_minimum/.test(m))return"e_min";if(/not_enough_stock/.test(m))return"e_stock";
 if(/item_unavailable|bad_quantity|empty_order/.test(m))return"e_item";if(/shop_not_approved/.test(m))return"e_shop";
 if(/violates check|shops_/.test(m))return"e_fields";
 return"e_any"};
const fail=e=>{console.warn(e);throw code(e)};

if(!DEMO){
 const cfg=window.CM_API||{url:URL_,key:KEY};
 const sb=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const rpc=async(f,a)=>{let r;try{r=await sb.rpc(f,a)}catch(e){fail(e)}if(r.error)fail(r.error);return r.data};
 window.CM={demo:false,
  onAuth:cb=>sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>cb(ev,s&&s.user),0)),
  catalogue:()=>rpc("site_catalogue"),
  myShop:()=>rpc("my_shop"),
  apply:s=>rpc("apply_shop",{p_name:s.name,p_bin:s.bin,p_city:s.city,p_contact:s.contact,p_phone:s.phone}),
  place:(key,items,comment)=>rpc("place_order",{p_key:key,p_items:items,p_comment:comment}),
  // true = signed in at once, false = the letter must be opened first
  signUp:async(email,password,shop)=>{const{data,error}=await sb.auth.signUp({email,password,options:{data:{shop},emailRedirectTo:SITE}});if(error)fail(error);
   if(data.user&&data.user.identities&&!data.user.identities.length)throw"e_exists";return!!data.session},
  signIn:async(email,password)=>{const{error}=await sb.auth.signInWithPassword({email,password});if(error)fail(error)},
  signOut:()=>sb.auth.signOut({scope:"local"}),
  reset:async email=>{const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:SITE});if(error)fail(error)},
  setPassword:async password=>{const{error}=await sb.auth.updateUser({password});if(error)fail(error)},
  del:async()=>{await rpc("delete_my_account");await sb.auth.signOut({scope:"local"})}};
 return;
}

/* Demo: the same screens with a pretend server kept in this browser. Nothing leaves the device. */
const KEYD="cm-demo",NAMES=Object.fromEntries(window.CM_DATA.map(r=>[r[0],r]));
let cb=()=>{};const wait=v=>new Promise(r=>setTimeout(()=>r(v),300));
const iso=d=>new Date(Date.now()-d*864e5).toISOString();
const SUM={"00":45000,"05":58000,"06":42000,"07":98000,"08":34000,"16":38000,"17":76000,"19":46000,"20":36000};
const retail=id=>SUM[id]||(NAMES[id][1]==="shirts"?31000:28000);
const prices=()=>Object.fromEntries(window.CM_DATA.map(([id])=>[id,[retail(id)*.5,retail(id)]]));
const mk=(number,status,items,x={})=>{const it=items.map(([id,size,qty])=>({uid:id,id,size,qty,price:retail(id)*.5}));return{number,status,comment:"",carrier:"",track:"",url:"",eta:null,place:"",pieces:it.reduce((a,i)=>a+i.qty,0),total:it.reduce((a,i)=>a+i.qty*i.price,0),items:it,...x}};
const fresh=()=>({user:null,num:1003,shops:{"demo@cashemeriano.com":{pw:"demo-demo",name:"Demo Store",bin:"000000000000",city:"Алматы",contact:"Алия",phone:"+7 700 000 00 00",status:"approved",
 orders:[mk(1002,"shipped",[["01","S",1],["01","M",3],["01","L",4],["01","XL",3],["01","XXL",1],["14","M",3],["14","L",4],["14","XL",3],["20","M",3],["20","L",4]],{at:iso(4),carrier:"Демо-доставка",track:"DEMO 1002 0001 KZ",eta:iso(-3).slice(0,10),place:"Караганда, сортировочный центр",events:[["sent",iso(4),""],["confirmed",iso(3.8),""],["invoiced",iso(3),""],["shipped",iso(2),""],["shipped",iso(1),"Караганда, сортировочный центр"]]}),
  mk(1001,"delivered",[["05","M",2],["05","L",3],["07","L",2],["07","XL",2],["12","M",6],["12","L",8]],{at:iso(32),carrier:"Демо-доставка",track:"DEMO 1001 0001 KZ",events:[["sent",iso(32),""],["confirmed",iso(31),""],["invoiced",iso(30),""],["shipped",iso(29),""],["delivered",iso(25),""]]})]}}});
let S;try{S=JSON.parse(localStorage.getItem(KEYD))}catch(e){}if(!S||!S.shops)S=fresh();
const put=()=>{try{localStorage.setItem(KEYD,JSON.stringify(S))}catch(e){}};
const mine=()=>S.shops[S.user],who=()=>S.user?{id:S.user,email:S.user}:null;
const pub=({pw,orders,...s})=>s;
const state=()=>{const s=mine();return JSON.parse(JSON.stringify({shop:s&&s.name?pub(s):null,prices:s&&s.status==="approved"?prices():{},orders:s?s.orders:[]}))};
window.CM={demo:true,onAuth:f=>{cb=f;setTimeout(()=>f("INITIAL_SESSION",who()),0)},onChange(){},
 catalogue:()=>wait({rules:{min:500000,preorder:true,whatsapp:null},products:[]}),
 myShop:()=>wait(state()),
 apply:s=>{Object.assign(mine(),s,{status:"pending"});put();return wait(state())},
 place:(k,items,comment)=>{const s=mine(),o=s.orders.find(x=>x.key===k);if(o)return wait({number:o.number});const number=S.num++,at=new Date().toISOString();s.orders.unshift(mk(number,"sent",items.map(i=>[i.uid,i.size,i.qty]),{key:k,at,comment,events:[["sent",at,""]]}));put();return wait({number})},
 signUp:async(email,pw,s)=>{await wait();email=email.toLowerCase();if(S.shops[email])throw"e_exists";S.shops[email]={pw,...s,status:"pending",orders:[]};S.user=email;put();cb("SIGNED_IN",who());return true},
 signIn:async(email,pw)=>{await wait();email=email.toLowerCase();if(!S.shops[email]||S.shops[email].pw!==pw)throw"e_creds";S.user=email;put();cb("SIGNED_IN",who())},
 signOut:async()=>{S.user=null;put();cb("SIGNED_OUT",null)},reset:()=>wait(),setPassword:()=>wait(),del:async()=>{delete S.shops[S.user];S.user=null;put();cb("SIGNED_OUT",null)}};

/* Demo of the admin: what the manager sees. The real one is a separate site for staff. */
const ST={sent:"Новый",confirmed:"Принят",invoiced:"Счёт выставлен",shipped:"В пути",delivered:"Доставлен",cancelled:"Отменён"},FL=["sent","confirmed","invoiced","shipped","delivered"],NX={sent:"Принять заказ",confirmed:"Счёт выставлен",invoiced:"Отправить",shipped:"Доставлен"};
const h=x=>String(x??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),money=n=>new Intl.NumberFormat("ru-RU").format(n)+" ₸",when=d=>new Date(d).toLocaleString("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
let el,open=null,tab="orders",note="";
const all=()=>Object.entries(S.shops).flatMap(([e,s])=>s.orders.map(o=>({o,s,e}))).sort((a,b)=>b.o.number-a.o.number);
const draw=()=>{const L=all(),neu=L.filter(x=>x.o.status==="sent").length,P=Object.entries(S.shops).filter(x=>x[1].status==="pending"),one=open&&L.find(x=>x.o.number===open);let b="";
 if(one){const{o,s}=one,i=FL.indexOf(o.status),g={};o.items.forEach(x=>{(g[x.id]=g[x.id]||[]).push(x)});
  b=`<button type="button" class="bk" data-a="back">← Все заказы</button><header><h1>CM-${o.number}</h1><span class="st ${o.status}">${ST[o.status]}</span></header>${note?`<p class="ok" role="status">${note}</p>`:""}<p>${h(s.name)}, ${h(s.city)} · ${h(s.phone)}<br>${when(o.at)} · ${o.pieces} шт. · <b>${money(o.total)}</b></p>
  ${o.status!=="cancelled"&&i<4?`<div class="act"><button type="button" class="pri" data-a="next">${NX[o.status]}</button><button type="button" data-a="cancel">Отменить</button></div>`:""}
  ${o.status!=="cancelled"?`<form id="dlv"><h2>Доставка</h2>${[["carrier","Служба доставки"],["track","Трек-номер"],["url","Ссылка для отслеживания"],["place","Где сейчас"]].map(([k,n])=>`<label>${n}<input name="${k}" maxlength="160" value="${h(o[k])}" ${k==="url"?'placeholder="https://"':""}></label>`).join("")}<label>Ожидаемая дата<input type="date" name="eta" value="${h(o.eta||"")}"></label><p class="er" role="alert"></p><button class="pri">Сохранить доставку</button></form>`:""}
  <h2>Состав</h2>${Object.entries(g).map(([id,x])=>`<div class="r"><span>${h(NAMES[id][3][0])}, ${h(NAMES[id][4][0])}<small>${x.map(q=>q.size+" × "+q.qty).join(", ")}</small></span><b>${x.reduce((a,q)=>a+q.qty,0)} шт.</b></div>`).join("")}${o.comment?`<h2>Комментарий</h2><p>${h(o.comment)}</p>`:""}`}
 else if(tab==="orders")b=`<header><h1>Заказы</h1></header>${neu?`<p class="ok">Ждут решения: ${neu}</p>`:""}${L.map(({o,s})=>`<button type="button" class="r" data-o="${o.number}"><span>CM-${o.number}<small>${h(s.name)} · ${when(o.at)}</small></span><span class="rt"><span class="st ${o.status}">${ST[o.status]}</span><small>${o.pieces} шт. · ${money(o.total)}</small></span></button>`).join("")||"<p>Заказов пока нет.</p>"}`;
 else b=`<header><h1>Магазины</h1></header>${Object.entries(S.shops).filter(x=>x[1].name).map(([e,s])=>`<div class="r"><span>${h(s.name)}<small>${h(s.city)} · БИН ${h(s.bin)} · ${h(s.phone)}</small><small>${h(e)}</small></span>${s.status==="pending"?`<button type="button" class="pri" data-ok="${h(e)}">Одобрить</button>`:`<span class="st confirmed">${s.status==="approved"?"Одобрен":"Отклонён"}</span>`}</div>`).join("")}`;
 el.innerHTML=`<nav><button type="button" data-tab="orders" aria-pressed="${tab==="orders"}">Заказы${neu?` (${neu})`:""}</button><button type="button" data-tab="shops" aria-pressed="${tab==="shops"}">Магазины${P.length?` (${P.length})`:""}</button></nav><main>${b}<p class="fine">Демо админки: данные хранятся только в этом браузере. <button type="button" data-a="reset">Начать демо заново</button></p></main>`};
const upd=(o,st,n="")=>{o.status=st;o.events.push([st,new Date().toISOString(),n]);put();CM.onChange()};
window.CM.admin=on=>{if(!el){el=document.createElement("div");el.id="dadm";document.body.append(el);
  el.addEventListener("click",e=>{const x=e.target.closest("button");if(!x||x.form)return;const d=x.dataset,cur=open&&all().find(q=>q.o.number===open);note="";
   if(d.tab){tab=d.tab;open=null}else if(d.o)open=+d.o;else if(d.ok){S.shops[d.ok].status="approved";put();CM.onChange()}
   else if(d.a==="back")open=null;else if(d.a==="next"){upd(cur.o,FL[FL.indexOf(cur.o.status)+1]);note="Статус сохранён, магазин его уже видит."}else if(d.a==="cancel"){upd(cur.o,"cancelled");note="Заказ отменён."}
   else if(d.a==="reset"){S=fresh();put();open=null;tab="orders";cb("SIGNED_OUT",null)}draw();el.scrollTop=0});
  el.addEventListener("submit",e=>{e.preventDefault();const{o}=all().find(q=>q.o.number===open),v=Object.fromEntries(new FormData(e.target));for(const k in v)v[k]=v[k].trim();if(v.url&&!/^https:\/\/[^\s"<>]+$/.test(v.url)){el.querySelector(".er").textContent="Ссылка должна начинаться с https://";return}
   if(v.place&&v.place!==o.place)o.events.push([o.status,new Date().toISOString(),v.place]);Object.assign(o,v,{eta:v.eta||null});put();CM.onChange();note="Доставка сохранена, магазин её уже видит.";draw();el.scrollTop=0})}
 el.classList.toggle("on",on);if(on){open=null;note="";draw()}document.body.style.overflow=on?"hidden":""};
const css=document.createElement("style");css.textContent=`#dadm{display:none;position:fixed;inset:var(--demo,0px) 0 0;z-index:205;overflow-y:auto;background:#F6EFE3;color:#2E1D17;font:15px/1.5 Jost,sans-serif}#dadm.on{display:block}#dadm nav{display:flex;gap:4px;background:#2E1D17;padding:6px 12px;position:sticky;top:0;z-index:1}#dadm nav button{min-height:44px;padding:0 16px;border-radius:6px;color:#D9CBB6}#dadm nav [aria-pressed=true]{background:rgba(212,180,122,.2);color:#fff}#dadm main{max-width:720px;margin:auto;padding:22px 16px 60px}#dadm header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}#dadm h1{font:500 34px/1.1 "Cormorant Garamond",serif;margin:0}#dadm h2{font:500 24px/1.2 "Cormorant Garamond",serif;margin:24px 0 8px}#dadm b{font-weight:500}#dadm .r{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;text-align:left;background:#FFFDF8;border:1px solid #DCCBB0;border-radius:8px;padding:12px 14px;margin-bottom:8px}#dadm .rt{text-align:right}#dadm .r>.st,#dadm .r>.pri,#dadm .rt{flex:none}#dadm small{display:block;color:#716359;font-size:13px}#dadm .st{display:inline-block;padding:3px 10px;border-radius:12px;font-size:13px;background:#ECE4D6;white-space:nowrap}#dadm .sent{background:#F4E4C4;color:#6E4A12}#dadm .confirmed,#dadm .invoiced,#dadm .shipped{background:#E3EBDA;color:#3B5A2A}#dadm .cancelled{background:#F3DAD3;color:#8A2E1C}#dadm .ok{background:#E3EBDA;color:#3B5A2A;padding:10px 14px;border-radius:8px}#dadm .er{color:#8A2E1C;margin:0}#dadm .act{display:flex;gap:10px;margin:16px 0}#dadm .act button,#dadm .pri,#dadm .bk{min-height:46px;padding:0 20px;border-radius:6px;border:1px solid #C9B496}#dadm .pri{background:#8C4D3B;border-color:#8C4D3B;color:#fff;font-weight:500}#dadm .bk{border:0;padding:0;margin-bottom:8px;color:#8C4D3B}#dadm form{background:#FFFDF8;border:1px solid #DCCBB0;border-radius:10px;padding:4px 16px 16px;margin-top:16px;display:grid;gap:12px}#dadm label{display:grid;gap:4px;font-size:14px;color:#5A4C42}#dadm input{width:100%;min-height:46px;border:1px solid #C9B496;border-radius:6px;padding:0 12px;font:16px Jost,sans-serif;background:#fff;color:#2E1D17}#dadm .fine{margin-top:28px;font-size:13px;color:#716359}#dadm .fine button{text-decoration:underline;min-height:44px}`;document.head.append(css);
})();
