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

/* Demo: the same screens with a pretend server in memory. Nothing leaves the device. */
let user=null,shop=null,orders=[],cb=()=>{},num=1001;
const wait=v=>new Promise(r=>setTimeout(()=>r(v),350));
const SUM={"00":45000,"05":58000,"06":42000,"07":98000,"08":34000,"16":38000,"17":76000,"19":46000,"20":36000};
const retail=(id,cat)=>SUM[id]||(cat==="shirts"?31000:28000);
const prices=()=>Object.fromEntries(window.CM_DATA.map(([id,cat])=>[id,[retail(id,cat)*.5,retail(id,cat)]]));
const state=()=>({shop,prices:shop&&shop.status==="approved"?prices():{},orders});
window.CM={demo:true,onAuth:f=>{cb=f;setTimeout(()=>f("INITIAL_SESSION",null),0)},
 catalogue:()=>wait({rules:{min:500000,preorder:true,whatsapp:null},products:[]}),
 myShop:()=>wait(state()),
 apply:s=>{shop={...s,status:"pending"};return wait(state())},
 approve:()=>{shop.status="approved";cb("SIGNED_IN",user)},
 place:(k,items,comment)=>{const P=prices(),number=num++,at=new Date().toISOString();
  orders.unshift({number,status:"sent",at,comment,pieces:items.reduce((a,i)=>a+i.qty,0),total:items.reduce((a,i)=>a+i.qty*P[i.uid][0],0),events:[["sent",at]],items:items.map(i=>({...i,id:i.uid,price:P[i.uid][0]}))});return wait({number})},
 signUp:async(email,p,s)=>{await wait();user={email};shop={...s,status:"pending"};cb("SIGNED_IN",user);return true},
 signIn:async email=>{await wait();user={email};shop=shop||{name:"Demo Store",bin:"000000000000",city:"Алматы",contact:"",phone:"+7 700 000 00 00",status:"approved"};cb("SIGNED_IN",user)},
 signOut:async()=>{user=null;cb("SIGNED_OUT",null)},reset:()=>wait(),setPassword:()=>wait(),del:async()=>{user=shop=null;orders=[];cb("SIGNED_OUT",null)}};
})();
