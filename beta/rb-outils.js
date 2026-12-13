/* rb-outils.js — voix, dictée, stockage local et partage de ReformuBot (identique dans les applis Prof et Élève).
   Voix : synthèse vocale du navigateur (aucun envoi de texte vers un service externe).
   Dictée : reconnaissance vocale du navigateur ; attention, sur Chrome elle passe par les serveurs de Google (signalé à l'utilisateur). */
(function(){
const O={};

/* ---------- Voix ---------- */
const sansEmoji=t=>String(t||'').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,'').replace(/\s+/g,' ').trim();
O.voixDispo='speechSynthesis'in window;
O.vitesse=0.95;
let file=[],enCours=null;
function voixPour(lang){const V=speechSynthesis.getVoices(),l=(lang||'fr-FR').toLowerCase(),c=l.slice(0,2);
 return V.find(v=>v.lang.toLowerCase().replace('_','-')===l)||V.find(v=>v.lang.toLowerCase().startsWith(c))||null}
O.voixPour=lang=>O.voixDispo?voixPour(lang):null;
/* Découpe un texte en phrases (pour réécouter une phrase précise) */
O.phrases=t=>sansEmoji(t).split(/(?<=[.!?…:;])\s+(?=\S)/).map(s=>s.trim()).filter(Boolean);
/* Lit une liste de morceaux [{texte, lang, el}] l'un après l'autre ; onMorceau(i) permet de surligner */
O.lire=function(morceaux,opt){opt=opt||{};if(!O.voixDispo)return false;O.stop();
 file=(Array.isArray(morceaux)?morceaux:[{texte:morceaux}]).map(m=>typeof m==='string'?{texte:m}:m).filter(m=>sansEmoji(m.texte));let i=0;
 const suivant=()=>{if(i>=file.length){enCours=null;opt.onFin&&opt.onFin();return}const m=file[i],u=new SpeechSynthesisUtterance(sansEmoji(m.texte));
  u.lang=m.lang||opt.lang||'fr-FR';u.rate=opt.vitesse||O.vitesse;const v=voixPour(u.lang);if(v)u.voice=v;
  const idx=i;u.onstart=()=>{opt.onMorceau&&opt.onMorceau(idx,m)};u.onend=()=>{i++;if(enCours===u)suivant()};u.onerror=()=>{i++;if(enCours===u)suivant()};
  enCours=u;speechSynthesis.speak(u)};
 suivant();return true};
O.parler=(texte,opt)=>O.lire([{texte,lang:opt&&opt.lang}],opt);
O.stop=()=>{enCours=null;file=[];if(O.voixDispo)speechSynthesis.cancel()};
O.parle=()=>O.voixDispo&&speechSynthesis.speaking;
if(O.voixDispo)speechSynthesis.getVoices();

/* ---------- Dictée ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
O.dicteeDispo=!!SR;
O.dictee=function(onTexte,onFin,lang){if(!SR)return null;const r=new SR();r.lang=lang||'fr-FR';r.interimResults=true;r.maxAlternatives=1;
 r.onresult=e=>{let t='';for(const x of e.results)t+=x[0].transcript;onTexte(t,e.results[e.results.length-1].isFinal)};
 r.onend=()=>onFin&&onFin();r.onerror=()=>onFin&&onFin();try{r.start()}catch(e){return null}return r};

/* ---------- Texte : normalisation et mots significatifs ---------- */
const STOP=new Set(('le la les l un une des du de d au aux a à et ou en dans sur sous par pour avec sans ce cet cette ces se sa son ses ton ta tes mon ma mes votre vos notre nos leur leurs je tu il elle on nous vous ils elles me te moi toi lui y que qui quoi quand comment pourquoi est sont es suis etre être avoir as ai ont fait faire faut dois doit pas ne n plus moins tres très bien tout tous toute toutes chaque si alors puis donc mais car c ca ça qu s j m t').split(/\s+/));
O.norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,' ').replace(/[^a-z0-9%]+/g,' ').trim();
O.racine=w=>w.length>5?w.replace(/(ements|ement|ations|ation|euses|euse|eurs|eur|ees|ee|es|ez|er|ent|s|x|e)$/,''):w.replace(/(s|x)$/,'');
O.mots=s=>O.norm(s).split(' ').filter(w=>w&&!STOP.has(w)&&(w.length>2||/\d/.test(w))).map(O.racine);

/* ---------- Stockage local (IndexedDB clé/valeur) ---------- */
O.store=function(nomBase){let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open(nomBase,1);
  r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
 const tx=async(m,f)=>{const d=await db();return new Promise((ok,ko)=>{const t=d.transaction('kv',m),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ko(t.error)})};
 return{get:k=>tx('readonly',s=>s.get(k)),set:(k,v)=>tx('readwrite',s=>s.put(v,k)),del:k=>tx('readwrite',s=>s.delete(k)),
  all:async()=>{const d=await db();return new Promise((ok,ko)=>{const out=[],t=d.transaction('kv'),c=t.objectStore('kv').openCursor();
   c.onsuccess=()=>{const x=c.result;if(x){out.push(x.value);x.continue()}};t.oncomplete=()=>ok(out);t.onerror=()=>ko(t.error)})}}};
/* Lit une base existante sans la créer (migration des anciennes fiches) */
O.lireBaseExistante=nom=>new Promise(ok=>{if(!indexedDB.databases)return ok([]);indexedDB.databases().then(L=>{if(!L.some(d=>d.name===nom))return ok([]);
 const r=indexedDB.open(nom);r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv')){d.close();return ok([])}
  const out=[],t=d.transaction('kv'),c=t.objectStore('kv').openCursor();c.onsuccess=()=>{const x=c.result;if(x){out.push(x.value);x.continue()}};t.oncomplete=()=>{d.close();ok(out)};t.onerror=()=>ok([])};r.onerror=()=>ok([])}).catch(()=>ok([]))});

/* ---------- Partage : objet → texte compact pour lien / QR ---------- */
const b64u=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const u8b=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const flux=async(u,T)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
/* Retire les champs vides pour raccourcir les liens */
O.compacter=function c(v){if(Array.isArray(v)){const a=v.map(c).filter(x=>x!==undefined);return a.length?a:undefined}
 if(v&&typeof v==='object'){const o={};for(const[k,x]of Object.entries(v)){const y=c(x);if(y!==undefined)o[k]=y}return Object.keys(o).length?o:undefined}
 if(v===''||v==null||v===false)return undefined;return v};
O.encoder=async function(obj){const u=new TextEncoder().encode(JSON.stringify(O.compacter(obj)||{}));
 if(typeof CompressionStream!=='undefined')return'z'+b64u(await flux(u,CompressionStream));return'j'+b64u(u)};
O.decoder=async function(t){t=String(t).trim();const k=t[0],d=u8b(t.slice(1));const u=k==='z'?await flux(d,DecompressionStream):d;return JSON.parse(new TextDecoder().decode(u))};
/* Lien court via le relais (si configuré) : #p=<id>&r=<adresse du relais encodée> */
O.b64u=s=>b64u(new TextEncoder().encode(s));O.deb64u=s=>new TextDecoder().decode(u8b(s));

/* ---------- Images ---------- */
O.image=file=>new Promise((ok,ko)=>{const fr=new FileReader();fr.onerror=ko;fr.onload=()=>{
 if(/svg/.test(file.type))return ok(fr.result);
 const im=new Image();im.onerror=ko;im.onload=()=>{const k=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
  ok(c.toDataURL('image/jpeg',0.7))};im.src=fr.result};fr.readAsDataURL(file)});

O.today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
O.heure=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+':'+String(d.getSeconds()).padStart(2,'0')};
O.telecharger=(nom,contenu,type)=>{const b=contenu instanceof Blob?contenu:new Blob([contenu],{type:type||'application/octet-stream'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nom;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
O.nomFichier=s=>String(s||'consigne').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,60)||'consigne';
O.toast=(t,ms)=>{const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),ms||2800)};

window.RBO=O})();
