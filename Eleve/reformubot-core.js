/* reformubot-core.js v0.1 — moteur commun ReformuBot (appli prof + appli élève).
   100 % local : aucune donnée n'est envoyée sur Internet (sauf la dictée vocale de Chrome, qui passe par le service de Google).

   Une « fiche consigne » préparée par le professeur :
   { v:1, id, titre, activite, niveau, bot:{nom, avatar},
     consigne:'texte complet lu aux élèves',
     morceaux:[{id, texte, motsCles:[…], simple, etapes:[…], exemple, image, legende}],   ← passages de la consigne
     glossaire:[{mot, def, image}],                                                        ← mots difficiles
     faq:[{q, motsCles:[…], r, image}] }                                                   ← questions prévues (« combien de temps ? »…)

   API : RB.chat(element, fiche, {onLog, voixAuto}) · RB.encoder(fiche) / RB.decoder(texte) · RB.parler(texte) · RB.dictee
         RB.store (IndexedDB clé/valeur) · RB.image(file) (compression) · RB.decouper(texte) · RB.motsClesAuto(texte) · RB.exemple() */
(function(){
const RB={};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
RB.esc=esc;
RB.uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
RB.today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
RB.heure=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+':'+String(d.getSeconds()).padStart(2,'0')};

/* ---------- Texte : normalisation, mots-clés, découpage ---------- */
const STOP=new Set(('le la les l un une des du de d au aux a à et ou en dans sur sous par pour avec sans ce cet cette ces se sa son ses ton ta tes mon ma mes votre vos notre nos leur leurs '+
 'je tu il elle on nous vous ils elles me te moi toi lui y que qui quoi quand comment pourquoi est sont es suis etre être avoir as ai a ont fait faire faut doit dois '+
 'pas ne n plus moins tres très bien tout tous toute toutes chaque si alors puis donc mais car c ca ça qu s j m t comprends compris comprend veut dire signifie quoi '+
 'c\'est rien peu trop aussi encore deja déjà ici la là cela celui celle ceux').split(/\s+/));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,' ').replace(/[^a-z0-9%]+/g,' ').trim();
const racine=w=>w.length>5?w.replace(/(ements|ement|ations|ation|euses|euse|eurs|eur|ees|ee|es|ez|er|ent|s|x|e)$/,''):w.replace(/(s|x)$/,'');
const tokens=s=>norm(s).split(' ').filter(w=>w&&!STOP.has(w)&&(w.length>1||/\d/.test(w)));
RB.norm=norm;
RB.motsClesAuto=t=>[...new Set(tokens(t).filter(w=>w.length>=4||/\d/.test(w)))].slice(0,8);
RB.decouper=t=>String(t||'').replace(/\s+/g,' ').split(/(?<=[.!?;:])\s+|\s+(?=(?:puis|ensuite|et ensuite|après|enfin|si|quand|dès que)\s)/i)
 .map(s=>s.trim()).filter(s=>s.length>2);

/* ---------- Recherche du passage visé par la question de l'élève ---------- */
function score(qt,cible){ // qt = racines de la question ; cible = {cles:[], texte}
 const cles=new Set(cible.cles.flatMap(tokens).map(racine)),tx=new Set(tokens(cible.texte).map(racine));let s=0;
 for(const w of qt){if(cles.has(w))s+=2;else if(tx.has(w))s+=1;else{for(const c of cles)if(c.length>3&&(c.startsWith(w)||w.startsWith(c))){s+=1;break}}}
 return s}
RB.chercher=function(fiche,question){
 const qn=' '+norm(question)+' ',qt=tokens(question).map(racine);
 // 1. mot du glossaire cité dans la question
 for(const g of fiche.glossaire||[]){const m=norm(g.mot);if(m&&qn.includes(' '+m+' '))return{type:'mot',item:g}}
 for(const g of fiche.glossaire||[]){const m=racine(norm(g.mot));if(m&&qt.includes(m))return{type:'mot',item:g}}
 // 2. question prévue (FAQ) ou passage de la consigne
 let best=null,bs=0;
 for(const f of fiche.faq||[]){const s=score(qt,{cles:f.motsCles||[],texte:f.q})*1.2;if(s>bs){bs=s;best={type:'faq',item:f}}}
 for(const m of fiche.morceaux||[]){const s=score(qt,{cles:m.motsCles||[],texte:m.texte});if(s>bs){bs=s;best={type:'passage',item:m}}}
 return bs>=1?best:null};

/* ---------- Voix : lecture (synthèse) et dictée (reconnaissance) ---------- */
const sansEmoji=t=>String(t).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,'').replace(/\s+/g,' ');
RB.vitesse=0.9;
RB.parler=function(t){if(!('speechSynthesis'in window))return false;speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(sansEmoji(t));u.lang='fr-FR';u.rate=RB.vitesse;
 const v=speechSynthesis.getVoices().find(v=>/^fr(-|_)FR/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^fr/i.test(v.lang));if(v)u.voice=v;
 speechSynthesis.speak(u);return true};
RB.voixDispo='speechSynthesis'in window;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
RB.dicteeDispo=!!SR;
RB.dictee=function(onTexte,onFin){if(!SR)return null;const r=new SR();r.lang='fr-FR';r.interimResults=true;r.maxAlternatives=1;
 r.onresult=e=>{let t='';for(const x of e.results)t+=x[0].transcript;onTexte(t,e.results[e.results.length-1].isFinal)};
 r.onend=()=>onFin&&onFin();r.onerror=()=>onFin&&onFin();try{r.start()}catch(e){return null}return r};

/* ---------- Images : compression (photo du prof → JPEG ≤ 640 px) ---------- */
RB.image=file=>new Promise((ok,ko)=>{const fr=new FileReader();fr.onerror=ko;fr.onload=()=>{
 if(/svg/.test(file.type))return ok(fr.result);
 const im=new Image();im.onerror=ko;im.onload=()=>{const k=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
  ok(c.toDataURL('image/jpeg',0.7))};im.src=fr.result};fr.readAsDataURL(file)});

/* ---------- Partage : fiche → texte compact (lien / QR) et retour ---------- */
const b64u=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const u8b=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const flux=async(u,T)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
RB.encoder=async function(fiche,sansImages){let f=fiche;if(sansImages){f=JSON.parse(JSON.stringify(fiche));
  for(const l of[f.morceaux,f.glossaire,f.faq])for(const x of l||[])delete x.image}
 const u=new TextEncoder().encode(JSON.stringify(f));
 if(typeof CompressionStream!=='undefined')return'z'+b64u(await flux(u,CompressionStream));return'j'+b64u(u)};
RB.decoder=async function(t){t=String(t).trim().replace(/^.*#f=/,'');const k=t[0],d=u8b(t.slice(1));
 const u=k==='z'?await flux(d,DecompressionStream):d;return RB.valider(JSON.parse(new TextDecoder().decode(u)))};
RB.valider=function(f){if(!f||typeof f!=='object'||!Array.isArray(f.morceaux))throw new Error("Ce n'est pas une fiche ReformuBot.");
 f.id=f.id||RB.uid();f.bot=f.bot||{nom:'ReformuBot',avatar:'🤖'};f.glossaire=f.glossaire||[];f.faq=f.faq||[];
 for(const m of f.morceaux){m.id=m.id||RB.uid();m.motsCles=m.motsCles||[];m.etapes=m.etapes||[]}return f};

/* ---------- Petite base locale clé/valeur (fiches, avec leurs images) ---------- */
RB.store=function(nomBase){let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open(nomBase,1);
  r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
 const tx=async(m,f)=>{const d=await db();return new Promise((ok,ko)=>{const t=d.transaction('kv',m),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ko(t.error)})};
 return{get:k=>tx('readonly',s=>s.get(k)),set:(k,v)=>tx('readwrite',s=>s.put(v,k)),del:k=>tx('readwrite',s=>s.delete(k)),
  all:async()=>{const d=await db();return new Promise((ok,ko)=>{const out=[],t=d.transaction('kv'),c=t.objectStore('kv').openCursor();
   c.onsuccess=()=>{const x=c.result;if(x){out.push(x.value);x.continue()}};t.oncomplete=()=>ok(out);t.onerror=()=>ko(t.error)})}}};

/* ---------- Le chatbot ---------- */
const NIV=['','Plus simple','Étape par étape','Exemple et image','Aide du prof'];
RB.NIV=NIV;
RB.chat=function(el,fiche,opt){opt=opt||{};let voixAuto=!!opt.voixAuto,courant=null,niveau=0,attente=false;
 const bot=fiche.bot||{};const avatar=esc(bot.avatar||'🤖');
 el.classList.add('rb-chat');
 el.innerHTML=`<div class="rb-fil" aria-live="polite"></div><div class="rb-choix"></div>
  <form class="rb-saisie"><button type="button" class="rb-micro" title="Dicter ma question" ${RB.dicteeDispo?'':'hidden'}>🎤</button>
  <input placeholder="Écris ce que tu n'as pas compris…" aria-label="Ta question"><button class="rb-envoi" title="Envoyer">➤</button></form>`;
 const fil=el.querySelector('.rb-fil'),choix=el.querySelector('.rb-choix'),form=el.querySelector('form'),inp=form.querySelector('input'),mic=form.querySelector('.rb-micro');
 const defile=()=>requestAnimationFrame(()=>{fil.scrollTop=fil.scrollHeight;el.scrollIntoView&&0});
 function bulle(qui,html,{texte,image,legende}={}){const d=document.createElement('div');d.className='rb-msg rb-'+qui;
  d.innerHTML=(qui==='bot'?`<span class="rb-av">${avatar}</span>`:'')+`<div class="rb-b">${html}${image?`<figure><img src="${esc(image)}" alt="${esc(legende||'Illustration')}" loading="lazy">${legende?`<figcaption>${esc(legende)}</figcaption>`:''}</figure>`:''}${qui==='bot'&&RB.voixDispo&&texte?'<button type="button" class="rb-hp" title="Écouter">🔊</button>':''}</div>`;
  const hp=d.querySelector('.rb-hp');if(hp)hp.onclick=()=>RB.parler(texte);
  const img=d.querySelector('img');if(img)img.onclick=()=>zoom(image,legende);
  fil.appendChild(d);defile();if(qui==='bot'&&voixAuto&&texte)RB.parler(texte);return d}
 function zoom(src,leg){const o=document.createElement('div');o.className='rb-zoom';o.innerHTML=`<img src="${esc(src)}" alt=""><p>${esc(leg||'')}</p><button>✕ Fermer</button>`;o.onclick=()=>o.remove();document.body.appendChild(o)}
 function boutons(liste){choix.innerHTML='';for(const[lab,fn,cl]of liste){const b=document.createElement('button');b.type='button';b.className='rb-c '+(cl||'');b.textContent=lab;
  b.onclick=()=>{if(attente)return;bulle('moi',esc(lab.replace(/^\S+\s/,'')));choix.innerHTML='';fn()};choix.appendChild(b)}defile()}
 const log=o=>{try{opt.onLog&&opt.onLog(Object.assign({fiche:fiche.titre||'Consigne'},o))}catch(e){}};
 // Accueil : consigne d'origine découpée en passages cliquables
 function accueil(){courant=null;niveau=0;
  const t=`Bonjour ! Je suis ${bot.nom||'ReformuBot'}. Voici la consigne : ${fiche.consigne||fiche.morceaux.map(m=>m.texte).join(' ')}`;
  bulle('bot',`Bonjour ! Je suis <b>${esc(bot.nom||'ReformuBot')}</b>. Voici la consigne de ton prof :<blockquote>${esc(fiche.consigne||fiche.morceaux.map(m=>m.texte).join(' '))}</blockquote>Touche le passage que tu n'as pas compris, ou écris ta question en bas.`,{texte:t});
  menuPassages()}
 function menuPassages(){boutons([...fiche.morceaux.map(m=>['❓ '+m.texte,()=>ouvrir(m)]),
  ...(fiche.glossaire.length?[['📖 Un mot que je ne connais pas',menuMots,'rb-sec']]:[]),
  ...(fiche.faq.length?[['💬 J\'ai une autre question',menuFaq,'rb-sec']]:[]),['✅ J\'ai tout compris !',fin,'rb-ok']])}
 function menuMots(){bulle('bot','Quel mot ?',{texte:'Quel mot ?'});boutons([...fiche.glossaire.map(g=>['📖 '+g.mot,()=>mot(g)]),['↩️ Revenir à la consigne',retour,'rb-sec']])}
 function menuFaq(){bulle('bot','Choisis ta question, ou écris-la en bas.',{texte:'Choisis ta question, ou écris-la en bas.'});boutons([...fiche.faq.map(f=>['💬 '+f.q,()=>faq(f)]),['↩️ Revenir à la consigne',retour,'rb-sec']])}
 function retour(){courant=null;bulle('bot','Quel autre passage veux-tu que je t\'explique ?',{texte:'Quel autre passage veux-tu que je t\'explique ?'});menuPassages()}
 function mot(g){log({passage:'Mot : '+g.mot,niveau:1,compris:'?'});
  bulle('bot',`<b>${esc(g.mot)}</b> : ${esc(g.def)}`,{texte:g.mot+' : '+g.def,image:g.image});
  boutons([['👍 Merci, j\'ai compris',()=>{log({passage:'Mot : '+g.mot,niveau:1,compris:'oui'});encore()},'rb-ok'],['🤔 Toujours pas',()=>prof('le mot « '+g.mot+' »',{passage:'Mot : '+g.mot,niveau:2})],['↩️ Revenir à la consigne',retour,'rb-sec']])}
 function faq(f){bulle('bot',esc(f.r),{texte:f.r,image:f.image});
  boutons([['👍 Merci, j\'ai compris',()=>{log({passage:'Question : '+f.q,niveau:1,compris:'oui'});encore()},'rb-ok'],['🤔 Toujours pas',()=>prof('cette question',{passage:'Question : '+f.q,niveau:2})],['↩️ Revenir à la consigne',retour,'rb-sec']])}
 // Niveaux d'aide d'un passage : 1 plus simple → 2 étape par étape → 3 exemple + image → 4 aide du prof
 const dispo=(m,n)=>n===1?!!m.simple:n===2?m.etapes.filter(Boolean).length>0:n===3?!!(m.exemple||m.image):n===4;
 function ouvrir(m){courant=m;niveau=0;suivant()}
 function suivant(){const m=courant;do{niveau++}while(niveau<4&&!dispo(m,niveau));
  if(niveau>=4)return prof('« '+m.texte+' »',{passage:m.texte,niveau:4});
  attente=true;setTimeout(()=>{attente=false;
   if(niveau===1)bulle('bot',`Dit autrement : <b>${esc(m.simple)}</b>`,{texte:'Dit autrement : '+m.simple});
   else if(niveau===2){const e=m.etapes.filter(Boolean);bulle('bot',`On découpe en petites étapes :<ol>${e.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol>`,{texte:'On découpe en petites étapes. '+e.map((x,i)=>'Étape '+(i+1)+' : '+x).join('. ')})}
   else bulle('bot',m.exemple?`Par exemple : ${esc(m.exemple)}`:'Regarde cette image :',{texte:m.exemple?'Par exemple : '+m.exemple:'Regarde cette image.',image:m.image,legende:m.legende});
   boutons([['👍 J\'ai compris',()=>{log({passage:m.texte,niveau,compris:'oui'});encore()},'rb-ok'],
    ['🤔 Explique autrement',()=>{log({passage:m.texte,niveau,compris:'non'});suivant()}],
    ...(m.image&&niveau<3?[['🖼️ Montre-moi en image',()=>{bulle('bot','Regarde :',{texte:m.legende||'Regarde cette image.',image:m.image,legende:m.legende})}]]:[]),
    ['↩️ Un autre passage',retour,'rb-sec']])},450)}
 function prof(quoi,l){log(Object.assign({compris:'non'},l));
  bulle('bot',`Je n'ai pas réussi à mieux t'expliquer ${esc(quoi)}. 🙋 Lève la main : ton prof (ou un camarade qui a compris) va te montrer. Ce n'est pas grave, c'est normal de demander !`,{texte:'Je n\'ai pas réussi à mieux t\'expliquer. Lève la main : ton prof, ou un camarade qui a compris, va te montrer. C\'est normal de demander !'});
  boutons([['↩️ Un autre passage',retour,'rb-sec'],['✅ C\'est bon maintenant',fin,'rb-ok']])}
 function encore(){bulle('bot','Super ! 💪 Autre chose ?',{texte:'Super ! Autre chose ?'});menuPassages()}
 function fin(){courant=null;bulle('bot','Bravo ! 🎉 Tu peux te mettre au travail. Reviens me voir si besoin.',{texte:'Bravo ! Tu peux te mettre au travail. Reviens me voir si besoin.'});log({passage:'(consigne entière)',niveau:0,compris:'oui'});
  boutons([['↩️ Revoir la consigne',accueil,'rb-sec']])}
 // Question libre (écrite ou dictée)
 function question(q){q=q.trim();if(!q)return;bulle('moi',esc(q));choix.innerHTML='';
  const qn=norm(q);
  if(courant&&/^(non|pas compris|toujours pas|j ?comprends? pas|autrement|encore)/.test(qn)){log({passage:courant.texte,niveau,compris:'non',question:q});return suivant()}
  if(courant&&/^(oui|ok|d accord|compris|merci|c est bon)/.test(qn)){log({passage:courant.texte,niveau,compris:'oui'});return encore()}
  const r=RB.chercher(fiche,q);
  if(!r){log({passage:'(non reconnu)',niveau:0,compris:'?',question:q});bulle('bot','Je ne suis pas sûr de comprendre ta question. Quel passage de la consigne te pose problème ?',{texte:'Je ne suis pas sûr de comprendre ta question. Quel passage de la consigne te pose problème ?'});return menuPassages()}
  if(r.type==='mot'){log({passage:'Mot : '+r.item.mot,niveau:1,compris:'?',question:q});return mot(r.item)}
  if(r.type==='faq'){log({passage:'Question : '+r.item.q,niveau:1,compris:'?',question:q});return faq(r.item)}
  log({passage:r.item.texte,niveau:0,compris:'?',question:q});
  bulle('bot',`Tu parles de ce passage : « <i>${esc(r.item.texte)}</i> »`,{texte:'Tu parles de ce passage : '+r.item.texte});ouvrir(r.item)}
 form.onsubmit=e=>{e.preventDefault();const q=inp.value;inp.value='';question(q)};
 let rec=null;mic.onclick=()=>{if(rec){rec.stop();return}speechSynthesis&&speechSynthesis.cancel();mic.classList.add('on');inp.placeholder='Je t\'écoute…';
  rec=RB.dictee((t,fin)=>{inp.value=t;if(fin){rec&&rec.stop()}},()=>{mic.classList.remove('on');inp.placeholder='Écris ce que tu n\'as pas compris…';rec=null;if(inp.value.trim()){const q=inp.value;inp.value='';question(q)}});
  if(!rec){mic.classList.remove('on');alert('La dictée n\'est pas disponible sur ce navigateur.')}};
 accueil();
 return{setVoixAuto(v){voixAuto=v;if(!v&&window.speechSynthesis)speechSynthesis.cancel()},redemarrer(){fil.innerHTML='';accueil()}}};

/* ---------- Styles du chat (s'adaptent aux variables CSS de l'appli) ---------- */
const css=`.rb-chat{display:flex;flex-direction:column;gap:8px;min-height:0}
.rb-fil{display:flex;flex-direction:column;gap:10px;overflow-y:auto;padding:6px 2px;flex:1;min-height:200px}
.rb-msg{display:flex;gap:8px;align-items:flex-end;max-width:92%;animation:rbIn .25s ease}
.rb-bot{align-self:flex-start}.rb-moi{align-self:flex-end}
.rb-av{font-size:1.7rem;line-height:1;flex:none}
.rb-b{position:relative;padding:10px 14px;border-radius:18px;font-size:var(--rb-fs,1.05rem);line-height:1.5}
.rb-bot .rb-b{background:var(--rb-bot,#ffffff14);border:1px solid var(--bd,#ffffff26);border-bottom-left-radius:4px;padding-right:38px}
.rb-moi .rb-b{background:var(--rb-moi,linear-gradient(135deg,#1f8bff,#0040d0));color:#fff;border-bottom-right-radius:4px}
.rb-b blockquote{margin:8px 0;padding:8px 12px;border-left:4px solid var(--c1,#c8ff2e);background:#0002;border-radius:8px;font-style:italic}
.rb-b ol{margin:6px 0;padding-left:22px}.rb-b li{margin:3px 0}
.rb-b figure{margin:8px 0 0}.rb-b img{max-width:100%;max-height:260px;border-radius:12px;display:block;background:#fff;cursor:zoom-in}
.rb-b figcaption{font-size:.85em;opacity:.8;margin-top:4px}
.rb-hp{position:absolute;top:6px;right:6px;border:0;background:#0003;color:inherit;border-radius:50%;width:28px;height:28px;cursor:pointer;font-size:.9rem}
.rb-choix{display:flex;flex-wrap:wrap;gap:6px}
.rb-c{border:2px solid var(--c1,#c8ff2e);background:transparent;color:var(--tx,#fff);border-radius:14px;padding:8px 12px;font-size:.95rem;font-weight:600;cursor:pointer;text-align:left}
.rb-c:hover{background:#ffffff14}.rb-c.rb-ok{border-color:var(--ok,#6ff0a0)}.rb-c.rb-sec{border-color:var(--bd,#ffffff40);font-weight:500}
.rb-saisie{display:flex;gap:6px}
.rb-saisie input{flex:1;min-width:0;padding:12px 14px;border-radius:16px;border:2px solid var(--bd,#ffffff30);background:#0003;color:var(--tx,#fff);font-size:1rem}
.rb-saisie button{border:0;border-radius:50%;width:48px;height:48px;flex:none;font-size:1.25rem;cursor:pointer;background:var(--rb-moi,linear-gradient(135deg,#1f8bff,#0040d0));color:#fff}
.rb-micro.on{background:#e0304a!important;animation:rbPulse 1s infinite}
.rb-zoom{position:fixed;inset:0;z-index:9999;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;color:#fff;gap:10px}
.rb-zoom img{max-width:100%;max-height:78vh;border-radius:12px;background:#fff}.rb-zoom button{border:0;border-radius:12px;padding:10px 18px;font-weight:700}
@keyframes rbIn{from{opacity:0;transform:translateY(6px)}}@keyframes rbPulse{50%{transform:scale(1.08)}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- Fiche d'exemple (demi-fond) ---------- */
const svgPiste=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"><rect width="400" height="240" fill="#f4fbf2"/><rect x="40" y="40" width="320" height="160" rx="80" fill="none" stroke="#c96a3a" stroke-width="22"/><rect x="40" y="40" width="320" height="160" rx="80" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 6"/>
<g font-family="Arial" font-size="15" font-weight="bold">${[[120,40],[280,40],[280,200],[120,200]].map(([x,y],i)=>`<polygon points="${x-9},${y+10} ${x+9},${y+10} ${x},${y-12}" fill="#ff7a14" stroke="#7a3200"/><text x="${x}" y="${y<100?y-18:y+32}" text-anchor="middle" fill="#333">plot ${i+1}</text>`).join('')}
<text x="200" y="30" text-anchor="middle" fill="#1f63d6">30 s</text><text x="372" y="125" text-anchor="middle" fill="#1f63d6">30 s</text><text x="200" y="232" text-anchor="middle" fill="#1f63d6">30 s</text><text x="26" y="125" text-anchor="middle" fill="#1f63d6">30 s</text></g>
<text x="200" y="112" text-anchor="middle" font-family="Arial" font-size="17" fill="#333">Coup de sifflet toutes les 30 s</text><text x="200" y="138" text-anchor="middle" font-family="Arial" font-size="15" fill="#333">→ je dois être pile sur un plot</text></svg>`;
const svgAvance=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160"><rect width="400" height="160" fill="#fff8ef"/><line x1="20" y1="110" x2="380" y2="110" stroke="#c96a3a" stroke-width="14"/>
<polygon points="291,118 309,118 300,92" fill="#ff7a14" stroke="#7a3200"/><text x="300" y="140" text-anchor="middle" font-family="Arial" font-size="14">plot</text>
<circle cx="340" cy="86" r="12" fill="#1f63d6"/><text x="340" y="60" text-anchor="middle" font-family="Arial" font-size="14" fill="#1f63d6">toi : déjà passé</text>
<text x="200" y="30" text-anchor="middle" font-family="Arial" font-size="17" font-weight="bold" fill="#c0392b">Pas de sifflet et tu as dépassé le plot ?</text><text x="200" y="52" text-anchor="middle" font-family="Arial" font-size="16" fill="#333">→ tu cours trop vite : ralentis</text></svg>`;
const dataSvg=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
RB.exemple=()=>RB.valider({v:1,id:'exemple-demi-fond',titre:'Demi-fond : courir à allure régulière',activite:'Demi-fond',niveau:'3e',bot:{nom:'Coach Reformu',avatar:'🏃'},
 consigne:'Courez 6 minutes à 80 % de votre VMA. Vous devez passer à chaque plot au coup de sifflet, toutes les 30 secondes. Si vous êtes en avance, ralentissez.',
 morceaux:[
  {texte:'Courez 6 minutes à 80 % de votre VMA.',motsCles:['courir','6 minutes','80','vma','vitesse','pourcentage','combien'],
   simple:'Tu cours pendant 6 minutes sans t\'arrêter, un peu moins vite que ta vitesse maximale.',
   etapes:['Regarde ta VMA sur ta fiche (par exemple 12 km/h).','80 %, c\'est un peu plus des trois quarts : tu cours assez vite, mais pas à fond.','Tu dois tenir cette vitesse pendant 6 minutes.'],
   exemple:'Si ta VMA est 12 km/h, tu cours à environ 9,5 km/h : tu peux encore dire une petite phrase en courant, mais c\'est difficile.'},
  {texte:'Vous devez passer à chaque plot au coup de sifflet, toutes les 30 secondes.',motsCles:['plot','sifflet','30 secondes','passer','siffle','cone'],
   simple:'Quand le prof siffle, tu dois être juste à côté d\'un plot.',
   etapes:['Le prof siffle toutes les 30 secondes.','À chaque coup de sifflet, tu dois arriver à un plot.','Les plots sont placés pour TA vitesse : regarde bien lesquels sont les tiens.'],
   exemple:'Coup de sifflet → tu es au plot 1. Nouveau coup de sifflet 30 s après → tu es au plot 2, et ainsi de suite.',
   image:dataSvg(svgPiste),legende:'Un plot toutes les 30 secondes : au sifflet, tu dois être pile sur un plot.'},
  {texte:'Si vous êtes en avance, ralentissez.',motsCles:['avance','ralentir','ralentissez','trop vite','retard','en avance'],
   simple:'Si tu arrives au plot avant le coup de sifflet, tu cours trop vite : cours moins vite.',
   etapes:['Tu arrives au plot et le prof n\'a pas encore sifflé ?','Ça veut dire que tu es en avance.','Alors, sur le morceau suivant, tu cours un peu moins vite.'],
   exemple:'Être en avance, ce n\'est pas gagner : le but est d\'être régulier, comme un métronome.',image:dataSvg(svgAvance),legende:'En avance = tu as passé le plot avant le sifflet → ralentis.'}],
 glossaire:[{mot:'VMA',def:'Vitesse Maximale Aérobie : c\'est la vitesse la plus rapide que tu peux tenir environ 6 minutes. On l\'a mesurée au test de début d\'année.'},
  {mot:'plot',def:'Un petit cône en plastique posé au bord de la piste, qui sert de repère.'},
  {mot:'allure',def:'La vitesse à laquelle tu cours.'}],
 faq:[{q:'Est-ce que je peux marcher ?',motsCles:['marcher','arreter','pause','fatigue','stop'],r:'Essaie de ne pas t\'arrêter. Si tu es trop essoufflé, ralentis un peu au lieu de marcher.'},
  {q:'Comment je sais quels plots sont les miens ?',motsCles:['quel','mes plots','couleur','distance','lesquels'],r:'Ta fiche indique la couleur de tes plots selon ta VMA. Suis seulement les plots de ta couleur.'}]});

window.RB=RB})();
