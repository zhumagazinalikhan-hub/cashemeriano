{
const $=id=>document.getElementById(id);
const esc=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch(e){return d}};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* ---------- language ---------- */
const LANGS=[["ru","RU"],["kk","ҚАЗ"],["en","EN"]],DB=["ru","kz","en"];
let L=Math.max(0,LANGS.findIndex(l=>l[0]===load("cm-lang","ru")));
const t=(k,v)=>{let s=(window.CM_T[k]||[k,k,k])[L];if(v)for(const x in v)s=s.split("{"+x+"}").join(v[x]);return s};
const loc=a=>Array.isArray(a)?a[L]:"";
const fmt=n=>new Intl.NumberFormat("ru-RU",{maximumFractionDigits:0}).format(n)+" ₸";
const day=d=>new Date(d).toLocaleDateString(["ru-RU","kk-KZ","en-GB"][L],{day:"numeric",month:"long"});

/* ---------- catalogue: bundled first, then whatever the admin holds ---------- */
const SIZES=["S","M","L","XL","XXL"];
const CATS=["shirts","knitwear","jackets","trousers"],CIMG={shirts:"p09-m",knitwear:"p14-m",jackets:"p07-m",trousers:"p20-m"};
const POLO=["g2","g1","g3","g4","g5","fb"].map(f=>`img/${f}.jpg`);
let P=window.CM_DATA.map(([id,cat,hex,name,col,desc],i)=>({k:id,cat,hex,name,col,desc,ref:id==="00"?"0127/101/521":`0127/${199+i}/${293+i*7}`,pics:id==="00"?POLO:[`img/p${id}-m.jpg`,`img/p${id}-p.jpg`],sizes:SIZES.map(s=>[s,true])}));
let R={min:0,preorder:true,whatsapp:null,packs:null};
const byK=k=>P.find(p=>p.k===k);
const pack0={jackets:[1,2,3,2,1]};
const packOf=p=>{const m=R.packs&&R.packs[p.cat];return p.sizes.map(([s])=>m?+m[s]||0:(pack0[p.cat]||[1,3,4,3,1])[SIZES.indexOf(s)]||0)};
const packshot=p=>p.k==="00"&&p.pics[3]?p.pics[3]:p.pics[1]||p.pics[0];
const SAME=[["01","12"],["21","22"]]; // one style in two colours
const family=p=>{const g=SAME.find(x=>x.includes(p.k));return g?[p,...g.filter(k=>k!==p.k).map(byK).filter(Boolean)]:[p]};
const title=p=>loc(p.name);
const merge=c=>{R={...R,...c.rules};if(!c.products.length)return;
 const old=new Map(P.map(p=>[p.k,p])),pick=(v,b)=>DB.map((d,i)=>(v&&v[d])||(b&&b[i])||(v&&(v.ru||v.en))||"");
 P=c.products.map(x=>{const b=old.get(x.id);return{k:x.id||x.uid,uid:x.uid,cat:x.cat,hex:b?b.hex:x.hex||"#999",name:pick(x.name,b&&b.name),col:pick(x.color,b&&b.col),desc:pick(x.desc,b&&b.desc),ref:x.sku||"",
  pics:x.pics.length?x.pics.map(u=>u.replace(/^\/(?=img\/)/,"")):b?b.pics:["img/logo-dark.png"],sizes:x.sizes.length?x.sizes:SIZES.map(s=>[s,false])}})};

const bars=()=>{const b=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SystemBars;if(b)b.setStyle({style:$("home").classList.contains("on")&&!document.querySelector(".sheet.on")&&scrollY<innerHeight*.9?"DARK":"LIGHT"}).catch(()=>{})}; // the app only: white clock on the dark cover, black elsewhere
let barT;addEventListener("scroll",()=>{clearTimeout(barT);barT=setTimeout(bars,120)},{passive:true});

/* filters: colour family, size, article number, stock */
const HUES={white:"#f3f1ec",beige:"#d2c3a7",grey:"#8a8c8e",blue:"#4f6f98",green:"#7f9460",brown:"#7f6450",red:"#6e2430"};
const HUE={"00":"green","01":"red","02":"beige","03":"white","04":"blue","05":"grey","06":"grey","07":"grey","08":"beige","09":"white","10":"brown","11":"blue","12":"brown","13":"grey","14":"blue","15":"blue","16":"white","17":"brown","18":"grey","19":"beige","20":"white","21":"brown","22":"red","23":"brown","24":"white","25":"blue","26":"red"};
const hue=p=>{if(HUE[p.k])return HUE[p.k];const n=parseInt(String(p.hex).slice(1),16);let a="grey",m=1e9;for(const k in HUES){const h=parseInt(HUES[k].slice(1),16),d=[16,8,0].reduce((t,b)=>t+((n>>b&255)-(h>>b&255))**2,0);if(d<m){m=d;a=k}}return a};
const plain=x=>String(x).toLowerCase().replace(/[^0-9a-zа-я]/g,"");
let F={c:new Set,s:new Set,a:"",stock:false};
const fN=()=>F.c.size+F.s.size+(F.a?1:0)+(F.stock?1:0);
const fits=p=>(!F.c.size||F.c.has(hue(p)))&&(!F.a||plain(p.ref).includes(plain(F.a)))&&(!(F.s.size||F.stock)||p.sizes.some(([s,ok])=>(!F.s.size||F.s.has(s))&&(!F.stock||ok)));

const LOOKS=[
 {s:"img/h-jacket.jpg",ids:["05","13"]},{s:"img/h-shirt.jpg",ids:["01","08"]},{s:"img/h-suit.jpg",ids:["07"]},
 {s:"img/g1.jpg",ids:["00","20"]},{s:"img/p17-m.jpg",ids:["17","24"]},{s:"img/p15-m.jpg",ids:["15","20"]}];

/* ---------- state ---------- */
let user=null,me={shop:null,prices:{},orders:[]},ready=false;
let bag=load("cm-order",{}),wish=load("cm-wish",[]),view=load("cm-view",2),note=load("cm-note",""),okey=load("cm-key",null);
const approved=()=>!!(me.shop&&me.shop.status==="approved");
const price=p=>{const x=me.prices[p.uid||p.k];return approved()&&x?x[0]:null};
const rrp=p=>{const x=me.prices[p.uid||p.k];return approved()&&x?x[1]:null};
const cnt=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
const lines=()=>P.filter(p=>cnt(bag[p.k]));
const pieces=()=>lines().reduce((a,p)=>a+cnt(bag[p.k]),0);
const total=()=>lines().reduce((a,p)=>a+cnt(bag[p.k])*(price(p)||0),0);
const badge=()=>{const n=pieces();document.querySelectorAll(".badge").forEach(b=>{b.textContent=n>99?"99+":n;b.style.display=n?"block":"none"})};
const saveBag=()=>{okey=null;keep("cm-key",null);keep("cm-order",bag);badge()};
let cur=P[0],lookI=0;

function toast(x,ms){const el=$("toast"),long=x.length>34;el.textContent=x;el.style.whiteSpace=long?"normal":"nowrap";el.style.width=long?"min(360px,90vw)":"";el.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("on"),ms||(long?4200:1900))}
const msg=e=>t(typeof e==="string"&&e.startsWith("e_")?e:(console.error(e),"e_any"));

/* ---------- static texts ---------- */
const paint=()=>{document.documentElement.lang=LANGS[L][0];
 document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t));
 document.querySelectorAll("[data-al]").forEach(e=>e.setAttribute("aria-label",t(e.dataset.al)));
 document.querySelectorAll("[data-ph]").forEach(e=>e.placeholder=t(e.dataset.ph));
 document.querySelectorAll("[data-lang]").forEach(e=>{e.setAttribute("aria-label",t("language"));e.innerHTML=LANGS.map(([c,n],i)=>`<button type="button" data-l="${i}" lang="${c}" aria-pressed="${i===L}">${n}</button>`).join("")})};
document.addEventListener("click",e=>{const b=e.target.closest("[data-l]");if(!b||!b.closest("[data-lang]"))return;L=+b.dataset.l;keep("cm-lang",LANGS[L][0]);refresh()});

/* ---------- home ---------- */
// Every cover has two photos: tall for a phone, wide for a laptop or a tablet on its side.
const WIDE="(min-aspect-ratio:1/1)";
const pic=(f,o="")=>`<picture><source media="${WIDE}" srcset="img/h-${f}-w.jpg"><img src="img/h-${f}.jpg" alt="" ${o}></picture>`;
const sl=$("slides"),HERO=[["polo","story"],["suit","look-2"],["shirt","look-1"],["jacket","look-0"]],HN=HERO.length;
sl.innerHTML=HERO.map(([f,h],i)=>`<a class="slide" href="#${h}" tabindex="-1">${pic(f,i?'loading="lazy"':'fetchpriority="high"')}</a>`).join("");
document.querySelectorAll("[data-pic]").forEach(e=>e.insertAdjacentHTML("afterbegin",pic(e.dataset.pic,'loading="lazy"')));
$("sdots").innerHTML="<i></i>".repeat(HN);
const sIdx=()=>Math.round(sl.scrollLeft/Math.max(1,sl.clientWidth));
const sMark=()=>[...$("sdots").children].forEach((d,k)=>d.classList.toggle("on",k===sIdx()));
const sGo=i=>sl.scrollTo({left:((i+HN)%HN)*sl.clientWidth,behavior:"smooth"});
sl.addEventListener("scroll",sMark,{passive:true});$("sprev").addEventListener("click",()=>sGo(sIdx()-1));$("snext").addEventListener("click",()=>sGo(sIdx()+1));

const gi=(p,img)=>{const n=cnt(bag[p.k]);return `<div class="gi"><a href="#p-${p.k}"><img src="${esc(img)}" alt="${esc(title(p)+", "+loc(p.col))}" loading="lazy"><div class="n">${esc(title(p))}</div><div class="pr">${esc(loc(p.col))}${price(p)!=null?" · "+fmt(price(p)):""}</div>${approved()?`<div class="pr art">${esc(p.ref)}</div>`:""}</a><button class="plus ${n?"has":""}" type="button" data-add="${p.k}" aria-label="${esc(t("chooseSizes")+": "+title(p))}">${n||"+"}</button></div>`};
const drawHome=()=>{const s=me.shop&&me.shop.status,ok=approved();
 $("hcopy").innerHTML=`<div class="cap">${t("season")}</div><h1>${t("heroLine")}</h1><div class="two cap"><button class="btn" type="button" data-go="shop">${t(ok?"newOrder":"seeCollection")}</button>${ok?`<button class="btn line" type="button" data-go="orders">${t("myOrders")}</button>`:s?`<button class="btn line" type="button" data-open="account">${t("apply")}</button>`:`<button class="btn line" type="button" data-acc="up">${t("openTrade")}</button>`}</div>`;
 $("hcats").innerHTML=CATS.map(c=>`<a href="#shop-${c}"><img src="img/${CIMG[c]}.jpg" alt="" loading="lazy"><span>${t(c)}<em>${P.filter(p=>p.cat===c).length}</em></span></a>`).join("");
 $("hnew").innerHTML=P.slice(0,8).map(p=>gi(p,p.pics[0])).join("");
 const st=$("hstate"),n=pieces(),o=me.orders[0];st.hidden=!s;$("hcta").hidden=$("hhow").hidden=ok;
 if(ok)st.innerHTML=`<div class="in"><h2>${esc(me.shop.name)}</h2><p>${o?`${t("lastOrder")}: CM-${o.number}, ${t("st_"+o.status).toLowerCase()}`:t("approved")}${R.min?`<br>${t("minIs",{s:fmt(R.min)})}`:""}</p><div class="two cap">${n?`<button class="btn" type="button" data-open="bag">${t("basket")} · ${t("pcs",{n})}</button>`:`<button class="btn" type="button" data-go="shop">${t("newOrder")}</button>`}${o?`<button class="btn line" type="button" data-re="${o.number}">${t("reorder")} CM-${o.number}</button>`:""}</div></div>`;
 else if(s)st.innerHTML=`<div class="in"><h2>${t(s)}</h2><p style="margin:0">${t(s+"T")}</p></div>`};

/* ---------- collection ---------- */
let shopCat="all";
const drawShop=c=>{shopCat=c;const l=P.filter(p=>(c==="all"||p.cat===c)&&fits(p));$("filt").textContent=t("filters")+(fN()?" · "+fN():"");
 $("chips").innerHTML=["all",...CATS].map(k=>`<button type="button" data-go="${k==="all"?"shop":"shop-"+k}" class="${k===c?"on":""}">${t(k==="all"?"allShort":k)}</button>`).join("");
 $("grid").className="grid"+(view===1?" one":"");$("grid").innerHTML=l.length?l.map(p=>gi(p,p.pics[0])).join(""):`<div class="box" style="grid-column:1/-1"><p>${t("noMatch")}</p><button class="btn cap" type="button" data-freset>${t("reset")}</button></div>`;
 document.querySelectorAll(".top .v").forEach(b=>b.classList.toggle("on",+b.dataset.v===view));
 const on=$("chips").querySelector(".on");if(on)$("chips").scrollLeft=on.offsetLeft-60};
document.querySelectorAll(".top .v").forEach(b=>b.addEventListener("click",()=>{view=+b.dataset.v;keep("cm-view",view);drawShop(shopCat)}));
const drawFilt=()=>{const all=P.filter(p=>shopCat==="all"||p.cat===shopCat),hs=Object.keys(HUES).filter(h=>all.some(p=>hue(p)===h)),ss=[...new Set(all.flatMap(p=>p.sizes.map(s=>s[0])))];
 $("fbody").innerHTML=`<label class="f"><span>${t("fArt")}</span><input id="fart" inputmode="numeric" autocomplete="off" placeholder="0127/200/300" value="${esc(F.a)}"></label><h3>${t("fColour")}</h3><div class="fcs">${hs.map(h=>`<button type="button" data-fc="${h}" aria-pressed="${F.c.has(h)}"><i style="background:${HUES[h]}"></i>${t("c_"+h)}</button>`).join("")}</div><h3>${t("fSize")}</h3><div class="fcs">${ss.map(x=>`<button type="button" data-fs="${esc(x)}" aria-pressed="${F.s.has(x)}">${esc(x)}</button>`).join("")}</div><label class="fck"><input type="checkbox" id="fst" ${F.stock?"checked":""}>${t("inStock")}</label>`;fCount()};
const fCount=()=>{const n=P.filter(p=>(shopCat==="all"||p.cat===shopCat)&&fits(p)).length;$("fshow").textContent=t("showN",{n});$("freset").disabled=!fN()};
$("filt").addEventListener("click",()=>{drawFilt();openS("fpop")});
$("fbody").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const[set,v]=b.dataset.fc?[F.c,b.dataset.fc]:[F.s,b.dataset.fs];set.has(v)?set.delete(v):set.add(v);b.setAttribute("aria-pressed",set.has(v));fCount()});
$("fbody").addEventListener("input",e=>{if(e.target.id==="fart")F.a=e.target.value.trim();if(e.target.id==="fst")F.stock=e.target.checked;fCount()});
$("fshow").addEventListener("click",()=>{closeAll();drawShop(shopCat);scrollTo(0,0)});
document.addEventListener("click",e=>{if(!e.target.closest("[data-freset],#freset"))return;F={c:new Set,s:new Set,a:"",stock:false};if($("fpop").classList.contains("on"))drawFilt();drawShop(shopCat)});
const drawSearch=()=>{const q=$("q").value.trim().toLowerCase(),l=!q?P:P.filter(p=>[...p.name,...p.col,...p.desc,p.ref,...(window.CM_T[p.cat]||[])].join(" ").toLowerCase().includes(q)||(/\d/.test(q)&&plain(p.ref).includes(plain(q))));
 $("sres").innerHTML=l.length?l.map(p=>gi(p,packshot(p))).join(""):`<p class="mute" style="grid-column:1/-1;padding:20px 10px">${t("nothing")}</p>`};
$("q").addEventListener("input",drawSearch);

/* ---------- menu ---------- */
let mt=0;
const drawMenu=()=>{const M=[
 {n:"tabCol",tiles:[["#shop","p01-m","newIn"],["#shop-knitwear","p14-m","knitwear"],["#shop-jackets","p07-m","suits"]],list:[["#shop","all"],...CATS.map(c=>["#shop-"+c,c])]},
 {n:"tabLooks",tiles:[["#story","h-sea","edTitle"],["#look-0","h-jacket","season"],["#look-2","h-suit","suits"]],list:[["#story","seeLooks"]]},
 {n:"tabB2b",tiles:[],list:[...(approved()?[["#orders","myOrders"]]:[]),["#wholesale","terms"],["@account",user?"account":"openTrade"]]}];
 $("mtabs").innerHTML=M.map((m,i)=>`<button type="button" class="${i===mt?"on":""}" data-m="${i}">${t(m.n)}</button>`).join("");const m=M[mt];
 $("mbody").innerHTML=(m.tiles.length?`<div class="tiles">${m.tiles.map(([h,f,n])=>`<a href="${h}"><img src="img/${f}.jpg" alt="" loading="lazy"><span>${t(n)}</span></a>`).join("")}</div>`:"")+`<ul class="mlist cap">${m.list.map(([h,n])=>`<li>${h[0]==="@"?`<a href="#" data-acc="${user?"":"up"}">${t(n)}</a>`:`<a href="${h}">${t(n)}</a>`}</li>`).join("")}</ul>`};
$("mtabs").addEventListener("click",e=>{const b=e.target.closest("[data-m]");if(b){mt=+b.dataset.m;drawMenu()}});

/* ---------- product ---------- */
const arrow='<svg class="ic" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
const sizeTable=p=>{const x=CM_FIT.table(p,R);return `<div class="ftb"><table><tr><th>${t("size")}</th>${x.ks.map(k=>`<th>${t(k==="arm"?"fitSleeve":"fp_"+k)}</th>`).join("")}</tr>${x.rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</table></div>`};
const fitTxt=p=>{const s=CM_FIT.size(p,R);return s?t("fitMine",{s}):t("fitOpen")};
const openFit=p=>{const back=$("size").classList.contains("on")?draft:null;openS("fit");
 CM_FIT.open($("fit"),{p,R,t,esc,img:packshot(p),name:title(p)+", "+loc(p.col),onChange:redraw,onAdd:s=>{openQ(p.k);if(back)for(const k in draft)if(back[k])draft[k]=back[k];const x=p.sizes.find(z=>z[0]===s);if(x&&(x[1]||R.preorder))draft[p.k][s]=Math.min(999,(draft[p.k][s]||0)+1);qPaint()}})};
const drawProduct=p=>{$("pfit").textContent=fitTxt(p);cur=p;const n=cnt(bag[p.k]);
 $("pimg").src=p.pics[0];$("pimg").alt=title(p);$("pname").textContent=title(p);
 $("pprice").innerHTML=price(p)!=null?`${fmt(price(p))} <span class="mute">${t("perPiece")}</span>`:approved()?t("priceHidden"):`<button type="button" class="lnk" data-acc="" style="min-height:32px">${t("priceHidden")}</button>`;
 $("psel").textContent=n?t("inOrder",{n}):t("chooseSizes");
 const f=family(p);$("cols").innerHTML=f.length<2?"":[...f].sort((a,b)=>a.k<b.k?-1:1).map(x=>`<a href="#p-${x.k}" class="${x===p?"on":""}" title="${esc(loc(x.col))}" aria-label="${esc(loc(x.col))}"><i style="background:${esc(x.hex)}"></i></a>`).join("");
 $("inf").innerHTML=`<p>${t("colour")}: ${esc(loc(p.col))} · ${t("ref")} ${esc(p.ref)}</p><p>${esc(loc(p.desc))}</p>${rrp(p)?`<p class="mute">${t("rrp")}: ${fmt(rrp(p))}</p>`:""}`;
 $("pacc").innerHTML=[["sizeGuide",sizeTable(p)],["care",t("careT")],["ship",t("shipT")]].map(([k,b])=>`<details><summary class="cap">${t(k)}${arrow}</summary><div class="b">${b}</div></details>`).join("");
 $("photos").innerHTML=p.pics.map((x,i)=>i?`<button type="button" data-z="${i}"><img src="${esc(x)}" alt="" loading="lazy"></button>`:"").join("");
 const li=LOOKS.findIndex(l=>l.ids.includes(p.k));$("vlook").hidden=li<0;$("vlook").dataset.l2=li;
 $("save").firstElementChild.style.fill=wish.includes(p.k)?"currentColor":"none";zset(p.pics);document.title=title(p)+" · Cashemeriano"};
$("vlook").addEventListener("click",()=>go("look-"+$("vlook").dataset.l2));
$("psel").addEventListener("click",()=>openQ(cur.k));$("pfit").addEventListener("click",()=>openFit(cur));
const step=d=>go("p-"+P[(P.indexOf(cur)+d+P.length)%P.length].k);
$("prv").addEventListener("click",()=>step(-1));$("nxt").addEventListener("click",()=>step(1));
$("save").addEventListener("click",()=>{const i=wish.indexOf(cur.k);if(i<0)wish.push(cur.k);else wish.splice(i,1);keep("cm-wish",wish);toast(t(i<0?"saved":"unsaved"));$("save").firstElementChild.style.fill=i<0?"currentColor":"none"});
$("share").addEventListener("click",async()=>{const url="https://cashemeriano.com/"+location.hash;try{if(navigator.share&&matchMedia("(pointer:coarse)").matches)await navigator.share({url});else{await navigator.clipboard.writeText(url);toast(t("copied"))}}catch(e){}});

/* ---------- looks ---------- */
$("stack").innerHTML=LOOKS.map((l,i)=>`<a href="#look-${i}"><img src="${l.s}" alt="" loading="lazy"></a>`).join("");
const drawLook=i=>{lookI=i;const l=LOOKS[i];$("lim").firstChild.src=l.s;
 $("lcards").innerHTML=l.ids.map(byK).filter(Boolean).map(p=>`<div class="card"><a href="#p-${p.k}"><img src="${esc(packshot(p))}" alt=""><div class="n">${esc(title(p))}</div><div class="mute">${price(p)!=null?fmt(price(p)):esc(loc(p.col))}</div></a><button class="plus" type="button" data-add="${p.k}" aria-label="${esc(t("chooseSizes")+": "+title(p))}">+</button></div>`).join("");zset([l.s])};
$("lprv").addEventListener("click",()=>go("look-"+(lookI+LOOKS.length-1)%LOOKS.length));$("lnxt").addEventListener("click",()=>go("look-"+(lookI+1)%LOOKS.length));

/* ---------- sizes and quantities ---------- */
let draft={},had=false;
const openQ=k=>{const f=family(byK(k));draft=Object.fromEntries(f.map(p=>[p.k,{...(bag[p.k]||{})}]));had=f.some(p=>cnt(bag[p.k]));$("szn").textContent=title(f[0]);$("szfit").textContent=fitTxt(f[0]);$("szfit").onclick=()=>openFit(f[0]);
 const off=(p,s)=>!s[1]&&!R.preorder;
 $("szb").innerHTML=f.map(p=>`<div class="qc" data-k="${p.k}"><div class="h"><div><img src="${esc(packshot(p))}" alt=""><span>${esc(loc(p.col))}</span></div><div><button type="button" class="lnk" data-pack>${t("pack",{p:packOf(p).join("-")})}</button></div></div><div class="qg">${p.sizes.map(s=>`<div class="q ${s[1]?"":"pre"}" data-s="${esc(s[0])}"><button type="button" data-d="1" ${off(p,s)?"disabled":""} aria-label="${esc(s[0])} +1">+</button><label>${esc(s[0])}<input inputmode="numeric" maxlength="3" ${off(p,s)?"disabled":""} aria-label="${esc(loc(p.col)+" "+s[0])}"></label><button type="button" data-d="-1" ${off(p,s)?"disabled":""} aria-label="${esc(s[0])} −1">−</button></div>`).join("")}</div></div>`).join("")+(f.some(p=>p.sizes.some(s=>!s[1]))?`<p class="mute" style="margin:0 0 8px">${t("preorderT")}</p>`:"");
 qPaint();openS("size")};
const qPaint=skip=>{let n=0,sum=0,priced=true;
 $("szb").querySelectorAll(".qc").forEach(c=>{const p=byK(c.dataset.k),d=draft[p.k];c.querySelectorAll(".q").forEach(q=>{const v=d[q.dataset.s]||0,i=q.querySelector("input");if(i!==skip)i.value=v;q.classList.toggle("has",v>0)});const k=cnt(d);n+=k;if(price(p)==null)priced=false;else sum+=k*price(p)});
 $("szt").innerHTML=`${t("pcs",{n})}<b>${priced?fmt(sum):""}</b>`;$("szadd").textContent=t(had?"updOrder":"addOrder");$("szadd").disabled=!n&&!had};
const put=(c,s,v)=>{draft[c.dataset.k][s]=Math.max(0,Math.min(999,v||0))};
$("szb").addEventListener("click",e=>{const c=e.target.closest(".qc");if(!c)return;const d=e.target.closest("[data-d]");
 if(d){const s=d.closest(".q").dataset.s;put(c,s,(draft[c.dataset.k][s]||0)+ +d.dataset.d);qPaint()}
 if(e.target.closest("[data-pack]")){const p=byK(c.dataset.k),k=packOf(p);p.sizes.forEach((s,i)=>{if(s[1]||R.preorder)put(c,s[0],(draft[p.k][s[0]]||0)+k[i])});qPaint()}});
$("szb").addEventListener("input",e=>{const q=e.target.closest(".q");if(q){put(q.closest(".qc"),q.dataset.s,parseInt(e.target.value.replace(/\D/g,""),10));qPaint(e.target)}});
$("szb").addEventListener("focusin",e=>{if(e.target.matches("input"))e.target.select()});
$("szb").addEventListener("focusout",()=>qPaint());
$("szadd").addEventListener("click",()=>{for(const k in draft){const d=Object.fromEntries(Object.entries(draft[k]).filter(x=>x[1]>0));if(cnt(d))bag[k]=d;else delete bag[k]}
 saveBag();const back=inBag;closeAll();if(back)openS("bag");else{redraw();toast(t(had?"saved":"added"))}});

/* ---------- basket ---------- */
let btab=0,inBag=false,sent=null;
const sizesTxt=(p,o)=>p.sizes.filter(s=>o[s[0]]).map(s=>s[0]+" "+o[s[0]]).join(", ");
const drawBag=()=>{$("btab").innerHTML=["basket","wish"].map((k,i)=>`<button type="button" class="${i===btab?"on":""}" data-b="${i}">${t(k)}</button>`).join("");const el=$("bagl"),emp=(a,b)=>`<div class="box"><h2>${t(a)}</h2><p>${t(b)}</p><button class="btn cap" type="button" data-go="shop">${t("seeCollection")}</button></div>`;
 if(btab===1){const w=wish.map(byK).filter(Boolean);el.innerHTML=w.length?`<div class="grid sgrid" style="padding-top:14px">${w.map(p=>gi(p,packshot(p))).join("")}</div>`:emp("emptyW","emptyWT");return}
 if(sent){el.innerHTML=`<div class="box"><h2>${t("sentT",{n:"CM-"+sent})}</h2><p>${t("sentD")}</p><div class="two cap"><button class="btn" type="button" data-go="orders">${t("myOrders")}</button>${waBtn("CM-"+sent)||`<button class="btn line" type="button" data-go="shop">${t("viewAll")}</button>`}</div></div>`;return}
 const l=lines();if(!l.length){el.innerHTML=emp("emptyB","emptyBT");return}
 const ok=approved(),sum=total(),low=ok&&R.min>0&&sum<R.min;
 el.innerHTML=`<div class="box">${R.min>0?`<div class="min">${ok?`<div>${low?t("minLeft",{s:fmt(R.min-sum)}):t("minOk")}</div><i><u style="width:${Math.min(100,sum/R.min*100)}%"></u></i>`:""}<div class="mute">${t("minIs",{s:fmt(R.min)})}</div></div>`:""}
 ${l.map(p=>{const o=bag[p.k];return `<div class="ln"><a href="#p-${p.k}"><img src="${esc(packshot(p))}" alt=""></a><div class="g"><div><span>${esc(title(p))}, ${esc(loc(p.col))}</span><span style="white-space:nowrap">${t("pcs",{n:cnt(o)})}</span></div><div class="mute">${esc(sizesTxt(p,o))}</div>${price(p)!=null?`<div>${fmt(cnt(o)*price(p))}</div>`:""}<div class="a"><button type="button" class="lnk" data-ed="${p.k}">${t("edit")}</button><button type="button" class="lnk" data-rm="${p.k}">${t("remove")}</button></div></div></div>`}).join("")}
 <div class="sum"><span>${t("total")}, ${t("pcs",{n:pieces()})}</span><span>${ok?fmt(sum):""}</span></div>
 ${ok?`<label class="f"><span>${t("comment")}</span><textarea id="note" maxlength="1000">${esc(note)}</textarea></label>`:""}
 <p class="err" role="alert" id="berr"></p>
 ${ok?`<button class="btn cap" type="button" id="send" ${low?"disabled":""}>${t("send")}</button>`:user&&me.shop?`<button class="btn cap" type="button" disabled>${t("waitApp")}</button>`:`<button class="btn cap" type="button" data-acc="up">${t("needAcc")}</button>`}
 <p style="margin:12px 0 0">${t("sendNote")}</p></div>`};
$("btab").addEventListener("click",e=>{const b=e.target.closest("[data-b]");if(b){btab=+b.dataset.b;drawBag()}});
$("bagl").addEventListener("input",e=>{if(e.target.id==="note"){note=e.target.value;keep("cm-note",note)}});
$("bagl").addEventListener("click",async e=>{const ed=e.target.closest("[data-ed]"),rm=e.target.closest("[data-rm]");
 if(ed){inBag=true;openQ(ed.dataset.ed)}
 if(rm){delete bag[rm.dataset.rm];saveBag();drawBag();redraw()}
 if(e.target.id==="send"){const b=e.target;b.disabled=true;b.textContent=t("sending");
  if(!okey){okey=uuid();keep("cm-key",okey)} // the same order is never saved twice, even if the answer was lost
  try{const items=lines().flatMap(p=>Object.entries(bag[p.k]).map(([size,qty])=>({uid:p.uid||p.k,size,qty})));const r=await CM.place(okey,items,note);
   bag={};note="";keep("cm-note","");saveBag();sent=r.number;await loadMe();drawBag();redraw();$("bag").scrollTop=0}
  catch(x){drawBag();$("berr").textContent=msg(x)}}});

/* ---------- orders ---------- */
const waBtn=n=>R.whatsapp?`<a class="btn line cap" href="https://wa.me/${esc(String(R.whatsapp).replace(/\D/g,""))}?text=${encodeURIComponent(n)}" target="_blank" rel="noopener">${t("writeMgr")}</a>`:"";
const FLOW=["sent","confirmed","invoiced","shipped","delivered"];
const oname=i=>{const p=P.find(p=>p.uid===i.uid||p.k===i.id);return p?`${title(p)}, ${loc(p.col)}`:(i.name&&(i.name[DB[L]]||i.name.ru||i.name.en))||""};
const timeline=o=>{if(o.status==="cancelled")return"";const idx=FLOW.indexOf(o.status),ev=o.events||[];
 return `<ol class="tl">${FLOW.map((s,j)=>{const d=j<=idx&&ev.find(e=>e[0]===s),n=ev.filter(e=>e[0]===s&&e[2]);return `<li class="${j<=idx?"d":""} ${j===idx?"now":""}"><span>${t("st_"+s)}${n.map(e=>`<small>${esc(e[2])}, ${day(e[1])}</small>`).join("")}</span>${d?`<time>${day(d[1])}</time>`:""}</li>`}).join("")}</ol>`};
const delivery=o=>{if(o.status==="cancelled")return"";if(!o.track&&!o.carrier&&!o.place&&!o.eta)return o.status==="delivered"?"":`<p class="mute">${t("noTrack")}</p>`;const safe=/^https:\/\//.test(o.url||"")?o.url:"";
 return `<div class="trk">${o.track?`<div class="mute">${t("track")}</div><div class="no"><b>${esc(o.track)}</b><button type="button" class="lnk" data-copy="${esc(o.track)}">${t("copyTrack")}</button></div>`:""}<dl class="dl">${[["carrier",esc(o.carrier||"")],["nowAt",o.status==="delivered"?"":esc(o.place||"")],["eta",o.eta&&o.status!=="delivered"?day(o.eta):""]].filter(x=>x[1]).map(([k,v])=>`<dt>${t(k)}</dt><dd>${v}</dd>`).join("")}</dl>${safe?`<a class="btn line cap" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${t("openTrack")}</a>`:""}</div>`};
const head=o=>`<span>CM-${o.number}<br><span class="mute">${day(o.at)} · ${t("pcs",{n:o.pieces})}</span></span><span style="text-align:right">${t("st_"+o.status)}<br><span class="mute">${fmt(o.total)}</span></span>`;
const active=()=>me.orders.find(o=>o.status!=="delivered"&&o.status!=="cancelled");
document.addEventListener("click",async e=>{const b=e.target.closest("[data-copy]");if(b)try{await navigator.clipboard.writeText(b.dataset.copy);toast(t("trackCopied"))}catch(x){toast(b.dataset.copy)}});
const drawOrders=()=>{$("ordw").innerHTML=`<h1>${t("myOrders")}</h1>`+(!approved()?`<p>${t(me.shop?me.shop.status+"T":"applyLead")}</p><button class="btn cap" type="button" data-acc="">${t(user?"account":"signIn")}</button>`:!me.orders.length?`<p class="mute">${t("noOrders")}</p><button class="btn cap" type="button" data-go="shop">${t("newOrder")}</button>`:me.orders.map((o,i)=>{const g={};o.items.forEach(x=>{const k=x.uid||x.id;(g[k]=g[k]||{n:oname(x),r:x.sku||(P.find(p=>p.uid===x.uid||p.k===x.id)||{}).ref||"",s:[],q:0}).s.push(x.size+" "+x.qty);g[k].q+=x.qty});
 return `<details class="ord" ${i?"":"open"}><summary>${head(o)}</summary><div class="b">${delivery(o)}${timeline(o)}${Object.values(g).map(x=>`<div class="oi"><span>${esc(x.n)}<br><span class="mute">${esc(x.r)} · ${esc(x.s.join(", "))}</span></span><span style="white-space:nowrap">${t("pcs",{n:x.q})}</span></div>`).join("")}${o.comment?`<p class="mute">${esc(o.comment)}</p>`:""}<div class="two" style="margin-top:14px"><button class="btn cap" type="button" data-re="${o.number}">${t("reorder")}</button>${waBtn("CM-"+o.number)}</div></div></details>`}).join(""))};
document.addEventListener("click",e=>{const r=e.target.closest("[data-re]");if(!r)return;const o=me.orders.find(x=>x.number===+r.dataset.re);
 o.items.forEach(i=>{const p=P.find(p=>p.uid===i.uid||p.k===i.id);if(p&&p.sizes.some(s=>s[0]===i.size)){(bag[p.k]=bag[p.k]||{})[i.size]=Math.min(999,(bag[p.k][i.size]||0)+i.qty)}});sent=null;btab=0;saveBag();redraw();openS("bag");toast(t("reordered"))});
const drawTerms=()=>{$("terw").innerHTML=`<h1>${t("terms")}</h1><ol style="padding-left:18px;margin:0">${[1,2,3].map(i=>`<li style="padding:8px 0 8px 6px">${t("how"+i)}.<br><span class="mute">${t("how"+i+"t")}</span></li>`).join("")}</ol>${R.min?`<h2>${t("minIs",{s:fmt(R.min)})}</h2>`:""}<h2>${t("ship")}</h2><p class="mute">${t("shipT")}</p><p class="mute">${t("sendNote")}</p>${user?"":`<button class="btn cap" type="button" data-acc="up">${t("openTrade")}</button>`}`};

/* ---------- account ---------- */
const DM=CM.demo?{name:"Demo Store",bin:"000000000000",city:"Алматы",contact:"Алия",phone:"+7 700 000 00 00",email:"demo@cashemeriano.com",pw:"demo-demo"}:{}; // demo: the form is filled in, nobody types a real password
let atab=CM.demo?"in":"up",mail=null,delAsk=false,recover=false;
const inp=(n,k,x="",v="")=>`<label class="f"><span>${t(k)}</span><input name="${n}" ${x} value="${esc(v)}"></label>`;
const shopF=(s={})=>inp("name","fShop",'required minlength="2" maxlength="120" autocomplete="organization"',s.name)+inp("bin","fBin",'required inputmode="numeric" maxlength="12" pattern="[0-9]{12}"',s.bin)+inp("city","fCity",'required minlength="2" maxlength="80" autocomplete="address-level2"',s.city)+inp("contact","fContact",'maxlength="120" autocomplete="name"',s.contact)+inp("phone","fPhone",'required type="tel" minlength="6" maxlength="30" autocomplete="tel"',s.phone);
const drawAcc=()=>{const s=me.shop,el=$("accb"),form=(id,b,btn)=>`<form id="${id}" novalidate>${b}<p class="err" role="alert"></p><button class="btn cap">${t(btn)}</button></form>`;
 const bye=`<div style="display:flex;justify-content:space-between;margin-top:18px"><button type="button" class="lnk" data-out>${t("signOut")}</button><button type="button" class="lnk mute" data-del>${t("delAcc")}</button></div>${delAsk?`<div class="min" role="alert"><p>${t("delSure")}</p><div class="two cap"><button class="btn" type="button" data-delyes>${t("yesDel")}</button><button class="btn line" type="button" data-delno>${t("cancel")}</button></div></div>`:""}`;
 if(recover){el.innerHTML=`<h2>${t("newPass")}</h2>`+form("fpass",inp("password","fPass",'type="password" required minlength="8" autocomplete="new-password"'),"savePass");return}
 if(!user){if(mail){el.innerHTML=`<h2>${t("checkMail")}</h2><p>${esc(t("checkMailT",{e:mail}))}</p><button class="btn cap" type="button" data-acc="in">${t("signIn")}</button>`;return}
  el.innerHTML=`<div class="btab cap" style="padding:0 0 10px"><button type="button" class="${atab==="up"?"on":""}" data-acc="up">${t("openTrade")}</button><button type="button" class="${atab==="in"?"on":""}" data-acc="in">${t("signIn")}</button></div>`+(atab==="up"?`<p>${t("applyLead")}</p>`+form("fup",shopF(DM)+inp("email","fEmail",'type="email" required autocomplete="email" autocapitalize="none"',DM.email)+inp("password","fPass",'type="password" required minlength="8" autocomplete="new-password"',DM.pw),"sendApp"):form("fin",inp("email","fEmail",'type="email" required autocomplete="email" autocapitalize="none"',DM.email)+inp("password","fPassIn",'type="password" required autocomplete="current-password"',DM.pw),"signIn")+(CM.demo?`<p style="margin-top:12px">${t("demoIn")}</p>`:"")+`<button type="button" class="lnk" data-forgot>${t("forgot")}</button>`);return}
 if(!s){el.innerHTML=(ready?`<h2>${t("completeApp")}</h2><p>${t("applyLead")}</p>`+form("fshop",shopF((user.user_metadata||{}).shop),"sendApp"):"")+bye;return}
 const dl=`<dl class="dl">${[["fShop",s.name],["fBin",s.bin],["fCity",s.city],["fContact",s.contact],["fPhone",s.phone],["fEmail",user.email]].filter(x=>x[1]).map(([k,v])=>`<dt>${t(k).split(",")[0]}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
 if(s.status==="approved"){const o=active(),n=me.orders.length;
  el.innerHTML=`<h2>${esc(s.name)}</h2><p>${t("approved")}</p>${o?`<div class="cap" style="margin-bottom:8px">${t("activeOrder")}</div><div class="cab"><div class="hd2">${head(o)}</div>${delivery(o)}${timeline(o)}</div>`:""}<div class="two cap"><button class="btn" type="button" data-go="${n?"orders":"shop"}">${n?t("allOrders",{n}):t("newOrder")}</button>${n?`<button class="btn line" type="button" data-go="shop">${t("newOrder")}</button>`:""}${waBtn("Cashemeriano, "+s.name)}</div><details class="acc2"><summary>${t("myData")}</summary>${dl}</details>${bye}`;return}
 el.innerHTML=`<h2>${t(s.status)}</h2><p>${t(s.status+"T")}</p>${s.status==="rejected"?form("fshop",shopF(s),"sendApp"):dl}${bye}`};
const busy=(f,on)=>{const b=f.querySelector(".btn");b.disabled=on};
$("accb").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),er=f.querySelector(".err");er.textContent="";for(const k in v)if(k!=="password")v[k]=v[k].trim();
 if(v.bin!=null){v.bin=v.bin.replace(/\D/g,"");f.elements.bin.value=v.bin}if(v.email!=null)f.elements.email.value=v.email;
 if(!f.checkValidity()){er.textContent=t(f.elements.password&&f.elements.password.validity.tooShort?"e_pass":"e_fields");const bad=f.querySelector("input:invalid");if(bad)bad.focus();return}
 busy(f,true);
 try{if(f.id==="fup"){const{email,password,...shop}=v;if(!await CM.signUp(email,password,shop)){mail=email;drawAcc()}}
  if(f.id==="fin")await CM.signIn(v.email,v.password);
  if(f.id==="fshop"){me=await CM.apply(v);refresh();$("account").scrollTop=0}
  if(f.id==="fpass"){await CM.setPassword(v.password);recover=false;toast(t("passSaved"));drawAcc()}}
 catch(x){er.textContent=msg(x)}finally{if(f.isConnected)busy(f,false)}});
$("accb").addEventListener("click",async e=>{const h=s=>e.target.closest(`[${s}]`);
 try{if(h("data-forgot")){const f=$("fin"),m=f.elements.email;if(!m.value.trim()||!m.checkValidity()){m.focus();f.querySelector(".err").textContent=t("fEmail")+"?";return}await CM.reset(m.value.trim());toast(t("resetSent"))}
  if(h("data-out")){await CM.signOut()}
  if(h("data-del")){delAsk=true;drawAcc()}if(h("data-delno")){delAsk=false;drawAcc()}
  if(h("data-delyes")){await CM.del();delAsk=false;toast(t("deleted"))}}catch(x){toast(msg(x))}});
document.addEventListener("click",e=>{const a=e.target.closest("[data-acc]");if(!a)return;e.preventDefault();if(a.dataset.acc){atab=a.dataset.acc;mail=null}if($("account").classList.contains("on"))drawAcc();else openS("account")});

/* ---------- router ---------- */
const VIEWS=["home","shop","product","story","look","orders","wholesale"];
let now="",moved=false;
const show=(h,stay)=>{let v="home";
 if(/^p-/.test(h)&&byK(h.slice(2))){v="product";drawProduct(byK(h.slice(2)))}
 else if(h==="shop"||h.startsWith("shop-")){v="shop";const c=h.slice(5);drawShop(CATS.includes(c)?c:"all")}
 else if(/^look-\d+$/.test(h)&&LOOKS[+h.slice(5)]){v="look";drawLook(+h.slice(5))}
 else if(h==="story")v="story";
 else if(h==="orders"){v="orders";drawOrders()}
 else if(h==="wholesale"){v="wholesale";drawTerms()}
 else drawHome();
 now=h;if(v!=="product")document.title=t("heroLine")+" · Cashemeriano";
 VIEWS.forEach(n=>$(n).classList.toggle("on",n===v));
 $("top").hidden=v==="home";$("fv").hidden=v!=="shop";$("share").hidden=v==="orders"||v==="wholesale";$("tr").hidden=v==="shop";
 document.body.classList.toggle("noNav",v==="product"||v==="look");
 document.querySelector('.nav [data-go="home"]').classList.toggle("on",v==="home"&&!document.querySelector(".sheet.on"));
 if(!stay)window.scrollTo(0,0);bars();if(v==="home")requestAnimationFrame(sMark)};
const redraw=()=>show(now,true);
const refresh=()=>{paint();redraw();badge();drawMenu();if($("bag").classList.contains("on"))drawBag();if($("account").classList.contains("on"))drawAcc();if($("search").classList.contains("on"))drawSearch()};
const go=v=>{closeAll();zclose();if(location.hash!=="#"+v)location.hash=v;else show(v)};
window.addEventListener("hashchange",()=>{moved=true;closeAll();zclose();show(location.hash.slice(1))});
$("back").addEventListener("click",()=>{if(moved&&history.length>1)history.back();else go("home")});

/* ---------- sheets ---------- */
let opener=null;
const closeAll=()=>{inBag=false;const any=document.querySelector(".sheet.on,.pop.on");document.querySelectorAll(".sheet.on,.pop.on").forEach(s=>s.classList.remove("on"));document.querySelectorAll(".nav>button").forEach(b=>b.classList.toggle("on",b.dataset.go==="home"&&$("home").classList.contains("on")));document.body.style.overflow="";if(any&&opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null;bars()};
const openS=id=>{$("toast").classList.remove("on");const was=$(id).classList.contains("on"),b=inBag,from=document.activeElement;closeAll();inBag=b;if(was)return;opener=from;
 if(id==="bag"){inBag=false;drawBag()}if(id==="search")drawSearch();if(id==="account"){delAsk=false;drawAcc()}if(id==="menu")drawMenu();
 $(id).classList.add("on");$(id).scrollTop=0;document.body.style.overflow="hidden";
 if(id!=="size")document.querySelectorAll(".nav>button").forEach(x=>x.classList.toggle("on",x.dataset.open===id));
 bars();
 if(id==="search")setTimeout(()=>$("q").focus(),60)};
document.addEventListener("click",e=>{
 const g=e.target.closest("[data-go]");if(g){e.preventDefault();sent=null;go(g.dataset.go);return}
 const o=e.target.closest("[data-open]");if(o){if(o.dataset.open==="bag")sent=null;openS(o.dataset.open);return}
 const a=e.target.closest("[data-add]");if(a){openQ(a.dataset.add);return}
 const inf=e.target.closest("[data-info]");if(inf){toast(t(inf.dataset.info),7000);return}
 if(e.target.closest('a[href^="#"]:not([data-acc])'))closeAll();
 if(e.target.closest("[data-close]")||e.target.classList.contains("pop")){const b=inBag;closeAll();if(b)openS("bag")}});

/* ---------- photo viewer ---------- */
const zs=$("zs"),zr=$("zr"),zm=$("zoom");let zn=0;
function zset(l){zn=l.length;zs.innerHTML=l.map(s=>`<figure><img src="${esc(s)}" alt="" loading="lazy"></figure>`).join("");zr.innerHTML=l.length>1?l.map((s,i)=>`<button type="button" data-i="${i}" aria-label="${i+1}"><img src="${esc(s)}" alt=""></button>`).join(""):""}
const zidx=()=>Math.round(zs.scrollTop/Math.max(1,zs.clientHeight)),zmark=()=>[...zr.children].forEach((b,k)=>b.classList.toggle("on",k===zidx())),zgo=(i,sm)=>zs.scrollTo({top:i*zs.clientHeight,behavior:sm?"smooth":"auto"});
zs.addEventListener("scroll",zmark,{passive:true});zr.addEventListener("click",e=>{const b=e.target.closest("button");if(b)zgo(+b.dataset.i,true)});
document.addEventListener("click",e=>{const z=e.target.closest("[data-z]");if(!z)return;zm.classList.add("on");document.body.style.overflow="hidden";requestAnimationFrame(()=>{zgo(+z.dataset.z,false);zmark()});$("zx").focus()});
function zclose(){if(zm.classList.contains("on")){zm.classList.remove("on");document.body.style.overflow=""}}
$("zx").addEventListener("click",zclose);
document.addEventListener("keydown",e=>{if(e.key==="Escape"){zclose();closeAll()}if(!zm.classList.contains("on"))return;if(e.key==="ArrowDown"||e.key==="ArrowRight")zgo(Math.min(zn-1,zidx()+1),true);if(e.key==="ArrowUp"||e.key==="ArrowLeft")zgo(Math.max(0,zidx()-1),true)});

/* ---------- start ---------- */
const none=()=>({shop:null,prices:{},orders:[]});
const loadMe=async()=>{const u=user;if(!u){me=none();return}let m=await CM.myShop();
 const s=(u.user_metadata||{}).shop;if(!m.shop&&s&&s.name)try{m=await CM.apply(s)}catch(e){} // the form filled in before the email was confirmed
 if(user===u){me=m;ready=true}};
CM.onAuth(async(ev,u)=>{if(ev==="PASSWORD_RECOVERY"){user=u;recover=true;if(!$("account").classList.contains("on"))openS("account")}
 if(ev==="TOKEN_REFRESHED"||ev==="USER_UPDATED")return;const same=user&&u&&user.id&&user.id===u.id&&ready;user=u;if(!u){ready=false;me=none();refresh();return}
 if(same)return;try{await loadMe()}catch(e){toast(msg(e))}refresh()});
// A shop approved while the page was in the background sees its prices on return.
document.addEventListener("visibilitychange",async()=>{if(document.visibilityState==="visible"&&user&&!CM.demo&&!document.querySelector(".sheet.on,.pop.on"))try{await loadMe();refresh()}catch(e){}});
if(CM.demo){document.documentElement.style.setProperty("--demo","calc(44px + env(safe-area-inset-top,0px))");const d=document.createElement("div");d.id="demo";d.innerHTML=`<button type="button" aria-pressed="true" data-t="demoShop"></button><button type="button" aria-pressed="false" data-t="demoAdmin"></button>`;document.body.append(d);const sw=a=>{[...d.children].forEach((b,i)=>b.setAttribute("aria-pressed",(i===1)===a));closeAll();CM.admin(a)};d.addEventListener("click",e=>{const b=e.target.closest("button");if(b)sw(b===d.lastElementChild)});CM.onChange=async()=>{if(user){await loadMe();refresh()}}}
const h0=location.hash.slice(1);
let seen=true;try{seen=sessionStorage.getItem("cm-in");sessionStorage.setItem("cm-in","1")}catch(e){}
if(!h0&&!seen&&!window.Capacitor){const s=$("splash");s.hidden=false;setTimeout(()=>s.classList.add("out"),700);setTimeout(()=>s.remove(),1250)}else $("splash").remove();
now=h0;paint();show(h0);badge();drawMenu();
CM.catalogue().then(c=>{merge(c);if(/^p-/.test(h0)&&now===h0)show(h0,true);refresh()}).catch(e=>console.warn("catalogue",e)); // offline: the bundled collection stays
}
