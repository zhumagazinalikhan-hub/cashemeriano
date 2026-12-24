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

// Another tab (the demo admin page, demo/admin.html) changed the pretend server: show it at once.
window.CM.store={get S(){return S},put,fresh(){S=fresh();put()},names:NAMES};
addEventListener("storage",e=>{if(e.key!==KEYD||!e.newValue)return;const u=S.user;S=JSON.parse(e.newValue);if(S.user!==u)cb(S.user?"SIGNED_IN":"SIGNED_OUT",who());CM.onChange()});
})();
