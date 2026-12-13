/* prof.js — ReformuBot Prof v1 (tableau de bord, création, bibliothèque, banc d'essai des 25 cas, retours, réglages IA, partage). */
'use strict';
const D=RBD,O=RBO,V=RBV,IA=RBIA,esc=D.esc,$=s=>document.querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const APP_ID='reformubot';
const DB=O.store('ReformuBotProf2'),DBS=O.store('ReformuBotProf2_situations');
/* Adresse de l'appli élève : même chemin, dépôt « ReformuBot_Eleve » (fonctionne pour /beta/ comme à la racine) */
const URL_ELEVE=(()=>{const u=location.href.split('#')[0].split('?')[0].replace(/index\.html$/,'');
 if(/ReformuBot_Prof/i.test(u))return u.replace(/ReformuBot_Prof/i,'ReformuBot_Eleve');return'https://vinztoc.github.io/ReformuBot_Eleve/beta/'})();
let cur=null,timer=null,perso=[];const toast=O.toast;

/* ---------- Outils d'interface ---------- */
function modal(html,opt){opt=opt||{};const prec=document.activeElement,m=document.createElement('div');m.className='modal'+(opt.large?' large':'');m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
 if(opt.titre)m.setAttribute('aria-label',opt.titre);m.innerHTML=`<div class="card">${html}</div>`;document.body.appendChild(m);
 const fermer=()=>{O.stop();m.remove();prec&&prec.focus&&prec.focus();opt.onFermer&&opt.onFermer()};
 m.addEventListener('click',e=>{if(e.target===m)fermer()});m.addEventListener('keydown',e=>{if(e.key==='Escape')fermer();
  if(e.key==='Tab'){const f=$$('button,a[href],input,select,textarea,[tabindex="0"]',m).filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1];
   if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
 $$('[data-fermer]',m).forEach(b=>b.onclick=fermer);setTimeout(()=>{const f=m.querySelector('[autofocus],button,input,select,textarea');f&&f.focus()},30);return{el:m,fermer}}
const confirmer=(txt,oui)=>new Promise(ok=>{const m=modal(`<p style="font-size:1.05rem">${esc(txt)}</p><div class="row sb"><button class="btn sec" data-r="0">Annuler</button><button class="btn ${oui&&/suppr|effac|rempla/i.test(oui)?'ko':''}" data-r="1">${esc(oui||'Confirmer')}</button></div>`,{titre:'Confirmation',onFermer:()=>ok(false)});
 $$('[data-r]',m.el).forEach(b=>b.onclick=()=>{const r=b.dataset.r==='1';m.el.remove();ok(r)})});
async function occupe(btn,txt,fn){const old=btn.innerHTML;btn.disabled=true;btn.innerHTML='<span class="spin" aria-hidden="true">⏳</span> '+esc(txt);btn.setAttribute('aria-busy','true');
 try{return await fn()}finally{btn.disabled=false;btn.innerHTML=old;btn.removeAttribute('aria-busy')}}
const lignes=t=>String(t||'').split('\n').map(s=>s.trim()).filter(Boolean);
const badgeSource=c=>c.source==='ia'?`<span class="pill ok" title="${esc(c.sourceDetail)}">🤖 IA · ${esc(c.sourceDetail)}</span>`:c.source==='demo'?'<span class="pill demo">🎭 Exemple prédéfini (pas une génération IA)</span>':c.source==='manuel'?'<span class="pill">✍️ Rédigé à la main</span>':'<span class="pill warn">Pas encore de version adaptée</span>';
const profilsIcones=c=>(c.profils||[]).map(id=>{const p=D.profil(id);return p?`<span title="${esc(p.nom)}" aria-label="${esc(p.nom)}">${p.icone}</span>`:''}).join(' ');
const aUnResultat=c=>!!(c.resultat&&(c.resultat.consigne||c.resultat.etapes.length));
function majPill(){const p=$('#ia-pill span');const f=IA.cfg().fournisseur;p.textContent=IA.libelle();$('#ia-pill').className='pill '+(IA.pret()?'ok':f==='demo'?'demo':'warn')}

/* ---------- Données ---------- */
async function sauver(c){c.maj=new Date().toISOString();await DB.set(c.id,c)}
async function toutes(){return(await DB.all()).filter(c=>c&&c.v===2).sort((a,b)=>(b.maj||'').localeCompare(a.maj||''))}
async function chargerPerso(){perso=(await DBS.all())||[]}
const situations=()=>[...RB_BIBLIO,...perso.filter(s=>s.kind==='situation')];
const apsas=()=>[...new Set([...RB_APSA,...perso.filter(s=>s.kind==='apsa').map(s=>s.nom),...perso.filter(s=>s.kind==='situation').map(s=>s.apsa)])];
async function migrer(){try{if(localStorage.getItem('rb2_migre'))return;const L=await O.lireBaseExistante('ReformuBotProf');let n=0;
  for(const f of L)if(f&&Array.isArray(f.morceaux)&&f.id!=='exemple-demi-fond'){await DB.set('v1-'+f.id,D.migrerV1(f));n++}
  localStorage.setItem('rb2_migre','1');if(n)toast(n+' fiche(s) de l\'ancienne version importée(s).')}catch(e){}}

/* ---------- Navigation ---------- */
const VUES=['accueil','creer','biblio','tester','retours','reglages'];
async function route(){let v=(location.hash.slice(1)||'accueil').split('/')[0];if(!VUES.includes(v))v='accueil';
 for(const x of VUES)$('#v-'+x).hidden=x!==v;$$('.tabs a').forEach(a=>a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 O.stop();await({accueil:vAccueil,creer:vCreer,biblio:vBiblio,tester:vTester,retours:vRetours,reglages:vReglages})[v]();
 const t=$('#v-'+v+' h2');if(t&&document.activeElement&&document.activeElement.closest('.tabs')){t.setAttribute('tabindex','-1');t.focus()}}
window.addEventListener('hashchange',route);
function ouvrirConsigne(c){cur=c;if(location.hash==='#creer')vCreer();else location.hash='creer'}

/* ======================= ACCUEIL (tableau de bord) ======================= */
async function vAccueil(){const L=await toutes(),mes=L.filter(c=>!c.test),tests=L.filter(c=>c.test),ev=tests.filter(c=>c.evaluation&&Object.values(c.evaluation.notes||{}).some(n=>n>0));
 $('#v-accueil').innerHTML=`<div class="card"><h2 id="t-accueil">🏠 Tableau de bord</h2>
  <div class="kpi"><div><b>${mes.length}</b>consigne${mes.length>1?'s':''} dans ma bibliothèque</div><div><b>${mes.filter(aUnResultat).length}</b>versions adaptées</div><div><b>${tests.filter(aUnResultat).length}/25</b>cas de test générés</div><div><b>${ev.length}/25</b>cas évalués</div></div>
  <div class="row" style="margin-top:12px"><button class="btn" id="a-new">✍️ Nouvelle consigne</button><a class="btn sec" href="#biblio">📚 Partir d'une situation</a><a class="btn sec" href="#tester">🧪 Tester ReformuBot</a></div>
  ${IA.cfg().fournisseur==='demo'?`<div class="info">🎭 <b>Mode démonstration</b> : aucun moteur d'IA n'est configuré. Les exemples prédéfinis sont signalés comme tels. Vous pouvez aussi rédiger les versions adaptées vous-même. <a href="#reglages">Configurer l'IA</a></div>`:''}</div>
  <div class="card"><div class="row sb"><h2>🕘 Dernières consignes</h2><input id="a-rech" type="search" placeholder="Rechercher (titre, APSA…)" aria-label="Rechercher une consigne" style="max-width:300px"></div>
  <div class="cartes" id="a-liste"></div>
  <div class="row" style="margin-top:12px"><button class="btn sec sm" id="a-exp">💾 Sauvegarder ma bibliothèque (.json)</button><button class="btn sec sm" id="a-imp">📂 Importer (.json)</button><input type="file" id="a-f" accept=".json,application/json" hidden></div></div>`;
 const liste=q=>{q=O.norm(q||'');const F=mes.filter(c=>!q||O.norm([c.titre,c.apsa,c.typeSituation,c.consigneInitiale].join(' ')).includes(q));
  $('#a-liste').innerHTML=F.length?F.map(c=>`<article class="carte"><h3>${esc(c.titre||'Sans titre')}</h3><div class="meta">${esc([c.apsa,(D.TYPES.find(t=>t[0]===c.typeSituation)||[])[1],c.niveau].filter(Boolean).join(' · '))} · modifiée le ${new Date(c.maj).toLocaleDateString('fr-FR')}</div>
   <div>${profilsIcones(c)} ${badgeSource(c)}</div><div class="row"><button class="btn sm" data-o="${c.id}">✏️ Ouvrir</button>${aUnResultat(c)?`<button class="btn sm sec" data-p="${c.id}">📲 Partager</button>`:''}<button class="btn sm sec" data-d="${c.id}" aria-label="Dupliquer ${esc(c.titre)}">⧉</button><button class="btn sm ko" data-s="${c.id}" aria-label="Supprimer ${esc(c.titre)}">🗑</button></div></article>`).join('')
   :`<p class="muted">${mes.length?'Aucun résultat.':'Aucune consigne pour l\'instant. Créez-en une, ou partez d\'une situation de la bibliothèque.'}</p>`;
  $$('[data-o]',$('#a-liste')).forEach(b=>b.onclick=async()=>ouvrirConsigne(await DB.get(b.dataset.o)));
  $$('[data-p]',$('#a-liste')).forEach(b=>b.onclick=async()=>partager(await DB.get(b.dataset.p)));
  $$('[data-d]',$('#a-liste')).forEach(b=>b.onclick=async()=>{const c=JSON.parse(JSON.stringify(await DB.get(b.dataset.d)));c.id=D.uid();c.titre=(c.titre||'')+' (copie)';c.cree=new Date().toISOString();await sauver(c);vAccueil()});
  $$('[data-s]',$('#a-liste')).forEach(b=>b.onclick=async()=>{const c=await DB.get(b.dataset.s);if(await confirmer('Supprimer « '+(c.titre||'Sans titre')+' » ?','Supprimer')){await DB.del(c.id);if(cur&&cur.id===c.id)cur=null;vAccueil()}})};
 liste();$('#a-rech').oninput=e=>liste(e.target.value);
 $('#a-new').onclick=()=>{cur=D.nouvelle();sauver(cur).then(()=>location.hash='creer')};
 $('#a-exp').onclick=async()=>O.telecharger('ReformuBot_bibliotheque_'+O.today()+'.json',JSON.stringify({reformubot:2,consignes:await toutes(),situations:perso},null,1),'application/json');
 $('#a-imp').onclick=()=>$('#a-f').click();$('#a-f').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const j=JSON.parse(await f.text());let n=0;if(j.reformubot===2){for(const c of j.consignes||[])if(c&&c.v===2){await DB.set(c.id,c);n++}for(const s of j.situations||[])await DBS.set(s.id,s);await chargerPerso()}
   else if(Array.isArray(j.morceaux)){await sauver(D.migrerV1(j));n=1}else if(D.estEleve(j)){const c=D.nouvelle({titre:j.titre,apsa:j.apsa,objectif:j.objectif,consigneInitiale:j.consigne,source:'manuel',relu:true});c.resultat=D.normaliserResultat(j);await sauver(c);n=1}
   else throw new Error('format inconnu');toast(n+' consigne(s) importée(s)');vAccueil()}catch(x){toast('Fichier non reconnu : '+x.message)}}}

/* ======================= CRÉER / MODIFIER ======================= */
function modif(){const s=$('#c-etat');if(s)s.textContent='…';clearTimeout(timer);timer=setTimeout(async()=>{if(!cur)return;await sauver(cur);const s=$('#c-etat');if(s)s.textContent='✔ Enregistré sur cet appareil'},400)}
async function vCreer(){if(!cur){const L=await toutes();cur=L.find(c=>!c.test)||null;if(!cur){cur=D.nouvelle();await sauver(cur)}}
 const c=cur,T=c.test;
 $('#v-creer').innerHTML=`<div class="card"><div class="row sb"><h2 id="t-creer">✍️ ${T?'Cas de test : ':''}${esc(c.titre||'Nouvelle consigne')}</h2><span class="muted" id="c-etat" role="status">✔ Enregistré sur cet appareil</span></div>
  ${T?`<div class="info">Ce cas appartient au banc d'essai. <a href="#tester">Revenir au banc d'essai</a></div>`:''}
  <div class="row"><button class="btn sec sm" id="c-new">➕ Nouvelle consigne</button><a class="btn sec sm" href="#biblio">📚 Partir de la bibliothèque</a></div></div>
 <div class="card" id="c-sit"><h2>1 · La situation</h2>
  <div class="grid3"><div><label class="l" for="c-apsa">APSA</label><input id="c-apsa" data-k="apsa" list="c-apsas" value="${esc(c.apsa)}" placeholder="ex. Handball, Danse, Escalade…"><datalist id="c-apsas">${apsas().map(a=>`<option value="${esc(a)}">`).join('')}</datalist></div>
   <div><label class="l" for="c-type">Type de situation</label><select id="c-type" data-k="typeSituation"><option value="">—</option>${D.TYPES.map(([k,n,i])=>`<option value="${k}" ${c.typeSituation===k?'selected':''}>${i} ${n}</option>`).join('')}</select></div>
   <div><label class="l" for="c-niv">Niveau / classe</label><input id="c-niv" data-k="niveau" value="${esc(c.niveau)}" placeholder="ex. 5e, 2nde"></div></div>
  <label class="l" for="c-titre">Titre</label><input id="c-titre" data-k="titre" value="${esc(c.titre)}">
  <label class="l" for="c-obj">🎯 Objectif pédagogique (ce que l'élève doit apprendre)</label><textarea id="c-obj" data-k="objectif" rows="2">${esc(c.objectif)}</textarea>
  <label class="l" for="c-ci">📋 Consigne initiale (saisie ou collée)</label><textarea id="c-ci" data-k="consigneInitiale" rows="5">${esc(c.consigneInitiale)}</textarea>
  <div class="grid3"><div><label class="l" for="c-cr">✅ Critères de réussite <span class="muted">(un par ligne)</span></label><textarea id="c-cr" data-l="criteresInitiaux" rows="4">${esc(c.criteresInitiaux.join('\n'))}</textarea></div>
   <div><label class="l" for="c-co">🔒 Contraintes <span class="muted">(une par ligne)</span></label><textarea id="c-co" data-l="contraintes" rows="4">${esc(c.contraintes.join('\n'))}</textarea></div>
   <div><label class="l" for="c-se">⚠️ Sécurité <span class="muted">(une par ligne)</span></label><textarea id="c-se" data-l="securiteInitiale" rows="4">${esc(c.securiteInitiale.join('\n'))}</textarea></div></div>
  <label class="l" for="c-pr">💬 Précisions pour la reformulation (facultatif)</label><textarea id="c-pr" data-k="precisions" rows="2" placeholder="ex. le matériel disponible, une règle locale, ce qui pose souvent problème…">${esc(c.precisions)}</textarea></div>
 <div class="card"><h2>2 · Les besoins d'accessibilité</h2>
  <p class="info">🔒 Vous décrivez des <b>besoins</b>, jamais un élève : aucun nom n'est demandé ni enregistré. Les profils sont des points de départ : cochez ou décochez les adaptations, et combinez plusieurs besoins si nécessaire.</p>
  <div class="profils" role="group" aria-label="Besoins">${D.PROFILS.map(p=>`<button type="button" class="profil" data-p="${p.id}" aria-pressed="${c.profils.includes(p.id)}"><span class="ic" aria-hidden="true">${p.icone}</span><b>${esc(p.nom)}</b><small>${esc(p.sous)}</small></button>`).join('')}</div>
  <div id="c-regl"></div></div>
 <div class="card"><h2>3 · Les modes de reformulation</h2>
  <div class="row" role="group" aria-label="Modes">${D.MODES.map(m=>`<button type="button" class="chip" data-m="${m.id}" aria-pressed="${c.modes.includes(m.id)}" title="${esc(m.desc)}"><span aria-hidden="true">${m.icone}</span> ${esc(m.nom)}</button>`).join('')}
   <button type="button" class="btn sec sm" id="c-conseil">✨ Modes conseillés pour ces besoins</button></div>
  <div id="c-lang"></div></div>
 <div class="card"><h2>4 · Générer la version adaptée</h2><div id="c-gen"></div></div>
 <div id="c-res"></div>`;
 /* champs simples */
 $$('#v-creer [data-k]').forEach(i=>i.oninput=()=>{c[i.dataset.k]=i.value;if(i.dataset.k==='titre'||i.dataset.k==='apsa'){}modif()});
 $$('#v-creer [data-l]').forEach(i=>i.oninput=()=>{c[i.dataset.l]=lignes(i.value);modif()});
 $('#c-new').onclick=async()=>{cur=D.nouvelle();await sauver(cur);vCreer();scrollTo(0,0)};
 $$('#v-creer .profil').forEach(b=>b.onclick=()=>{const id=b.dataset.p,i=c.profils.indexOf(id);i<0?c.profils.push(id):c.profils.splice(i,1);b.setAttribute('aria-pressed',i<0);
  if(i<0)for(const m of D.MODES_CONSEILLES[id]||[])if(!c.modes.includes(m))c.modes.push(m);modif();majModes();rReglages();rLangue();rGen()});
 $$('#v-creer .chip[data-m]').forEach(b=>b.onclick=()=>{const id=b.dataset.m,i=c.modes.indexOf(id);i<0?c.modes.push(id):c.modes.splice(i,1);b.setAttribute('aria-pressed',i<0);modif();rLangue();rGen()});
 $('#c-conseil').onclick=()=>{c.modes=[...new Set(c.profils.flatMap(p=>D.MODES_CONSEILLES[p]||[]))];if(!c.modes.length)c.modes=['simplifier','decomposer'];majModes();modif();rLangue();rGen()};
 function majModes(){$$('#v-creer .chip[data-m]').forEach(b=>b.setAttribute('aria-pressed',c.modes.includes(b.dataset.m)))}
 function rReglages(){$('#c-regl').innerHTML=c.profils.map(id=>{const p=D.profil(id),par=c.parametres[id]||{};
   return`<fieldset class="reglp"><legend><b>${p.icone} ${esc(p.nom)}</b> <span class="muted">· ${esc(p.objectif)}</span></legend>
    ${p.parametres.map(([k,l])=>`<label><input type="checkbox" data-pp="${id}|${k}" ${par[k]===false?'':'checked'}> ${esc(l)}</label>`).join('')}
    ${p.variantes?`<div class="row" role="radiogroup" aria-label="Précision" style="margin-top:6px">${p.variantes.map(([k,l])=>`<label style="flex:1 1 260px"><input type="radio" name="var" value="${k}" ${c.variante===k?'checked':''}> ${esc(l)}</label>`).join('')}</div>`:''}
    <p class="muted" style="margin:6px 0 0">Restitution : ${esc(p.restitution)}${p.prudence?` <br><b>⚠️ ${esc(p.prudence)}</b>`:''}</p></fieldset>`}).join('');
  $$('[data-pp]').forEach(x=>x.onchange=()=>{const[id,k]=x.dataset.pp.split('|');c.parametres[id]=c.parametres[id]||{};c.parametres[id][k]=x.checked;modif()});
  $$('input[name=var]').forEach(x=>x.onchange=()=>{c.variante=x.value;modif()})}
 function rLangue(){const besoin=c.profils.includes('allo')||c.modes.includes('traduire');
  $('#c-lang').innerHTML=besoin?`<label class="l" for="c-langue">🌐 Langue de traduction</label><select id="c-langue" style="max-width:320px"><option value="">— choisir —</option>${D.LANGUES.filter(l=>l.code!=='fr').map(l=>`<option value="${l.code}" ${c.langue===l.code?'selected':''}>${l.drapeau} ${esc(l.nom)} · ${esc(l.natif)}</option>`).join('')}</select>`:'';
  const s=$('#c-langue');if(s)s.onchange=()=>{c.langue=s.value;if(c.langue&&!c.modes.includes('traduire')){c.modes.push('traduire');majModes()}modif();rGen()}}
 function rGen(){const f=IA.cfg().fournisseur,demoOk=IA.demoDispo(c);
  $('#c-gen').innerHTML=`<div class="row"><span class="pill ${IA.pret()?'ok':f==='demo'?'demo':'warn'}">Moteur : ${esc(IA.libelle())}</span>${f!=='demo'&&IA.pret()?'':'<a href="#reglages" class="muted">changer</a>'}</div>
   ${f==='demo'?`<p class="info">🎭 Mode démonstration : ${demoOk?'un <b>exemple prédéfini</b> existe pour cette situation et ce besoin. Il sera affiché comme exemple, pas comme une génération.':'pas d\'exemple prédéfini pour cette combinaison (les exemples couvrent le sprint de 30 m et l\'attaque à 3 contre 2, avec un seul besoin). Configurez un moteur IA, ou rédigez la version adaptée vous-même.'}</p>`
    :`<p class="info">📤 Seront envoyés à ${f==='relais'?'votre relais, puis au fournisseur d\'IA configuré':'Albert (DINUM)'} : la situation (APSA, objectif, consigne, critères, contraintes, sécurité, précisions), les besoins décrits de façon générale, les modes et la langue. <b>Aucun nom ni aucune donnée d'élève.</b> Le fournisseur peut traiter ces textes selon ses propres conditions.</p>`}
   <details><summary class="muted">Voir exactement ce qui sera envoyé</summary><div class="pre">${esc(JSON.stringify(IA.demande(c),null,1))}</div></details>
   <div class="row" style="margin-top:10px"><button class="btn ia" id="c-go" ${(f==='demo'&&!demoOk)?'disabled':''}>✨ ${f==='demo'?'Charger l\'exemple prédéfini':'Générer la version adaptée'}</button>
    <button class="btn sec" id="c-main">✍️ Rédiger moi-même</button></div><div id="c-msg" role="status" aria-live="polite"></div>`;
  $('#c-go').onclick=e=>generer(e.target);$('#c-main').onclick=async()=>{if(aUnResultat(c)&&!await confirmer('Remplacer la version adaptée actuelle par une copie de la consigne initiale ?','Remplacer'))return;
   c.resultat=D.normaliserResultat({titre:c.titre,consigne:c.consigneInitiale,etapes:O.phrases(c.consigneInitiale).map(t=>({texte:t,picto:V.pictoAuto(t)})),criteres:c.criteresInitiaux,securite:c.securiteInitiale,
    schema:(situations().find(s=>s.id===c.origine)||{}).schema||null});c.source='manuel';c.sourceDetail='';c.relu=false;await sauver(c);rRes();$('#c-res').scrollIntoView({behavior:'smooth'})}}
 async function generer(btn){if(!c.consigneInitiale.trim())return $('#c-msg').innerHTML='<p class="alerte">Saisissez d\'abord la consigne initiale.</p>';
  if(aUnResultat(c)&&!await confirmer('Remplacer la version adaptée actuelle (vos modifications seront perdues) ?','Remplacer'))return;
  $('#c-msg').innerHTML='';
  try{await occupe(btn,IA.cfg().fournisseur==='demo'?'Chargement…':'Génération en cours (jusqu\'à 1 minute)…',async()=>{const r=await IA.generer(c);c.resultat=r.resultat;c.source=r.source;c.sourceDetail=r.sourceDetail;c.relu=false;
   if(!c.titre&&r.resultat.titre)c.titre=r.resultat.titre;await sauver(c)});rRes();$('#c-msg').innerHTML='<p>✅ Version adaptée prête : relisez-la et corrigez-la ci-dessous avant de la partager.</p>';$('#c-res').scrollIntoView({behavior:'smooth'})}
  catch(x){$('#c-msg').innerHTML=`<p class="alerte">❌ ${esc(x.message)}</p><p class="muted">Rien n'a été modifié. Vous pouvez réessayer, changer de moteur, ou rédiger vous-même.</p>`}}
 rReglages();rLangue();rGen();rRes()}

/* ---------- Résultat : édition, comparaison, version élève ---------- */
function rRes(){const c=cur,r=c.resultat,z=$('#c-res');if(!aUnResultat(c)){z.innerHTML='';return}
 const pOpts=sel=>`<option value="">(auto)</option>`+V.PICTOS.map(p=>`<option value="${p}" ${sel===p?'selected':''}>${esc(V.nomPicto(p))}</option>`).join('');
 const cibles=sel=>[['consigne','La consigne'],['objectif','L\'objectif'],['criteres','Les critères'],['securite','La sécurité'],...r.etapes.map((e,i)=>['etape:'+(i+1),'Étape '+(i+1)])].map(([v,l])=>`<option value="${v}" ${sel===v?'selected':''}>${esc(l)}</option>`).join('');
 z.innerHTML=`<div class="card"><div class="row sb"><h2>5 · Relire et modifier</h2>${badgeSource(c)}</div>
  ${r.alertes.length?`<div class="alerte" role="note"><b>À vérifier :</b><ul>${r.alertes.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>`:''}
  ${r.adaptations.length?`<details class="info"><summary><b>Adaptations effectuées (${r.adaptations.length})</b></summary><ul>${r.adaptations.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></details>`:''}
  <label class="l" for="r-titre">Titre pour l'élève</label><input id="r-titre" data-r="titre" value="${esc(r.titre)}">
  <label class="l" for="r-cons">📋 Consigne reformulée</label><textarea id="r-cons" data-r="consigne" rows="4">${esc(r.consigne)}</textarea>
  <h3>👣 Étapes</h3><div id="r-etapes">${r.etapes.map((e,i)=>`<div class="ligne"><div class="n" aria-hidden="true">${i+1}</div><div>
   <label class="l" for="e-t${i}">Étape ${i+1}</label><textarea id="e-t${i}" data-e="${i}|texte" rows="2">${esc(e.texte)}</textarea>
   <div class="grid2"><div><label class="l" for="e-s${i}">Dit autrement (si l'élève ne comprend pas)</label><textarea id="e-s${i}" data-e="${i}|simple" rows="2">${esc(e.simple)}</textarea></div>
    <div><label class="l" for="e-x${i}">Exemple concret</label><textarea id="e-x${i}" data-e="${i}|exemple" rows="2">${esc(e.exemple)}</textarea></div></div>
   <div class="grid2"><div><label class="l" for="e-r${i}">📍 Repère spatial ou corporel</label><input id="e-r${i}" data-e="${i}|repere" value="${esc(e.repere)}"></div>
    <div><label class="l" for="e-p${i}">Pictogramme</label><div class="row" style="flex-wrap:nowrap"><span aria-hidden="true">${V.picto(e.picto||V.pictoAuto(e.texte),36,false)||'—'}</span><select id="e-p${i}" data-e="${i}|picto">${pOpts(e.picto)}</select></div></div></div>
   <div class="row" style="margin-top:6px">${c.images['etape'+i]?`<img src="${esc(c.images['etape'+i].src)}" alt="" style="max-height:70px;border-radius:8px;background:#fff"><input aria-label="Description de l'image de l'étape ${i+1}" data-ia="${i}" value="${esc(c.images['etape'+i].alt||'')}" placeholder="Description de l'image (lue aux élèves qui ne la voient pas)" style="flex:1"><button class="btn sm ko" data-imgdel="${i}">Retirer</button>`
    :`<label class="btn sm sec">📷 Ajouter une photo ou un schéma<input type="file" accept="image/*" data-img="${i}" hidden></label>`}</div></div>
   <div class="act"><button class="btn sm sec" data-mv="${i}|-1" aria-label="Monter l'étape ${i+1}" ${i?'':'disabled'}>⬆</button><button class="btn sm sec" data-mv="${i}|1" aria-label="Descendre l'étape ${i+1}" ${i<r.etapes.length-1?'':'disabled'}>⬇</button><button class="btn sm ko" data-rm="${i}" aria-label="Supprimer l'étape ${i+1}">🗑</button></div></div>`).join('')}</div>
  <button class="btn sec sm" id="r-adde">➕ Ajouter une étape</button>
  <h3>📖 Mots importants</h3><div id="r-mots">${r.mots.map((m,i)=>`<div class="grid3" style="margin:6px 0"><input aria-label="Mot ${i+1}" data-mo="${i}|mot" value="${esc(m.mot)}" placeholder="Mot"><input aria-label="Définition du mot ${i+1}" data-mo="${i}|def" value="${esc(m.def)}" placeholder="Définition simple"><div class="row" style="flex-wrap:nowrap"><select aria-label="Pictogramme du mot ${i+1}" data-mo="${i}|picto">${pOpts(m.picto)}</select><button class="btn sm ko" data-rmo="${i}" aria-label="Supprimer le mot ${i+1}">🗑</button></div></div>`).join('')}</div>
  <button class="btn sec sm" id="r-addm">➕ Ajouter un mot</button>
  <div class="grid2"><div><label class="l" for="r-crit">✅ Critères de réussite (un par ligne)</label><textarea id="r-crit" data-rl="criteres" rows="4">${esc(r.criteres.join('\n'))}</textarea></div>
   <div><label class="l" for="r-sec">⚠️ Sécurité (une par ligne)</label><textarea id="r-sec" data-rl="securite" rows="4">${esc(r.securite.join('\n'))}</textarea></div>
   <div><label class="l" for="r-cons2">💡 Conseils (un par ligne)</label><textarea id="r-cons2" data-rl="conseils" rows="3">${esc(r.conseils.join('\n'))}</textarea></div>
   <div><label class="l" for="r-def">🚀 Défis supplémentaires (un par ligne)</label><textarea id="r-def" data-rl="defis" rows="3">${esc(r.defis.join('\n'))}</textarea></div></div>
  <h3>🤔 Questions « Est-ce que j'ai compris ? »</h3><p class="muted">Si vous n'en mettez pas, l'appli élève en crée à partir des étapes et des critères. Elles ne notent pas l'élève : une erreur déclenche une aide sur la partie concernée.</p>
  <div id="r-q">${r.questions.map((q,i)=>`<fieldset class="reglp"><legend><b>Question ${i+1}</b></legend><div class="grid3">
   <div><label class="l" for="q-t${i}">Type</label><select id="q-t${i}" data-q="${i}|type"><option value="qcm" ${q.type==='qcm'?'selected':''}>Choix multiples</option><option value="courte" ${q.type==='courte'?'selected':''}>Réponse courte (écrite ou orale)</option><option value="image" ${q.type==='image'?'selected':''}>Choisir une image</option></select></div>
   <div><label class="l" for="q-c${i}">Partie vérifiée</label><select id="q-c${i}" data-q="${i}|cible">${cibles(q.cible)}</select></div><div style="align-self:end;text-align:right"><button class="btn sm ko" data-rmq="${i}">🗑 Supprimer</button></div></div>
   <label class="l" for="q-q${i}">Question</label><input id="q-q${i}" data-q="${i}|question" value="${esc(q.question)}">
   ${q.type==='courte'?`<label class="l" for="q-a${i}">Mots attendus dans la réponse (séparés par des virgules)</label><input id="q-a${i}" data-q="${i}|attendus" value="${esc((q.attendus||[]).join(', '))}">`
   :q.type==='image'?`<p class="muted">Images proposées (la première de la liste ou celle cochée est la bonne réponse)</p>${(q.choix.length?q.choix:[{picto:''},{picto:''},{picto:''}]).map((ch,j)=>`<div class="row" style="flex-wrap:nowrap;margin:4px 0"><input type="radio" name="qb${i}" aria-label="Bonne réponse ${j+1}" data-qb="${i}|${j}" ${q.bonne===j?'checked':''}>${V.picto(ch.picto,32,false)}<select aria-label="Image ${j+1}" data-qi="${i}|${j}">${pOpts(ch.picto).replace('(auto)','—')}</select></div>`).join('')}`
   :`<label class="l" for="q-ch${i}">Réponses proposées (une par ligne)</label><textarea id="q-ch${i}" data-qch="${i}" rows="3">${esc(q.choix.map(x=>x.texte).join('\n'))}</textarea>
    <label class="l" for="q-b${i}">Bonne réponse</label><select id="q-b${i}" data-q="${i}|bonne">${q.choix.map((x,j)=>`<option value="${j}" ${q.bonne===j?'selected':''}>${j+1}. ${esc(x.texte.slice(0,60))}</option>`).join('')}</select>`}
   <label class="l" for="q-h${i}">Explication complémentaire si l'élève se trompe</label><input id="q-h${i}" data-q="${i}|aide" value="${esc(q.aide)}"></fieldset>`).join('')}</div>
  <button class="btn sec sm" id="r-addq">➕ Ajouter une question</button>
  <h3>🗺️ Schéma</h3><div id="r-schema"></div>
  <h3>🌐 Traduction</h3><div id="r-trad"></div>
  <label class="row" style="margin-top:14px;font-weight:800"><input type="checkbox" id="r-relu" ${c.relu?'checked':''}> J'ai relu cette version adaptée et je la valide pour mes élèves</label></div>
 <div class="card"><h2>6 · Comparer</h2>${comparer(c)}</div>
 <div class="card"><h2>7 · Version élève et partage</h2><p class="muted">La version élève ne contient ni les besoins choisis, ni les adaptations, ni vos précisions : seulement ce que l'élève doit lire.</p>
  <div class="row"><button class="btn" id="r-apercu">👀 Aperçu élève</button><button class="btn sec" id="r-proj">📺 Afficher en classe</button><button class="btn sec" id="r-part">📲 Partager (QR, lien, PDF, texte)</button></div></div>`;
 const R=c.resultat;
 $$('[data-r]',z).forEach(i=>i.oninput=()=>{R[i.dataset.r]=i.value;modif()});
 $$('[data-rl]',z).forEach(i=>i.oninput=()=>{R[i.dataset.rl]=lignes(i.value);modif()});
 $$('[data-e]',z).forEach(i=>{const[k,f]=i.dataset.e.split('|');i.oninput=i.onchange=()=>{R.etapes[+k][f]=i.value;modif();if(f==='picto'){const s=i.parentNode.firstElementChild;s.innerHTML=V.picto(i.value||V.pictoAuto(R.etapes[+k].texte),36,false)||'—'}}});
 $$('[data-mv]',z).forEach(b=>b.onclick=()=>{const[i,d]=b.dataset.mv.split('|').map(Number);[R.etapes[i],R.etapes[i+d]]=[R.etapes[i+d],R.etapes[i]];const im=c.images;[im['etape'+i],im['etape'+(i+d)]]=[im['etape'+(i+d)],im['etape'+i]];if(!im['etape'+i])delete im['etape'+i];if(!im['etape'+(i+d)])delete im['etape'+(i+d)];modif();rRes()});
 $$('[data-rm]',z).forEach(b=>b.onclick=()=>{const i=+b.dataset.rm;R.etapes.splice(i,1);const im={};Object.entries(c.images).forEach(([k,v])=>{const n=+k.slice(5);if(n<i)im[k]=v;else if(n>i)im['etape'+(n-1)]=v});c.images=im;if(R.traduction)R.traduction.etapes.splice(i,1);modif();rRes()});
 $('#r-adde').onclick=()=>{R.etapes.push({texte:'',simple:'',exemple:'',repere:'',picto:''});modif();rRes()};
 $$('[data-img]',z).forEach(i=>i.onchange=async()=>{try{c.images['etape'+i.dataset.img]={src:await O.image(i.files[0]),alt:''};modif();rRes()}catch(e){toast('Image illisible')}});
 $$('[data-ia]',z).forEach(i=>i.oninput=()=>{c.images['etape'+i.dataset.ia].alt=i.value;modif()});
 $$('[data-imgdel]',z).forEach(b=>b.onclick=()=>{delete c.images['etape'+b.dataset.imgdel];modif();rRes()});
 $$('[data-mo]',z).forEach(i=>{const[k,f]=i.dataset.mo.split('|');i.oninput=i.onchange=()=>{R.mots[+k][f]=i.value;modif()}});
 $$('[data-rmo]',z).forEach(b=>b.onclick=()=>{R.mots.splice(+b.dataset.rmo,1);modif();rRes()});$('#r-addm').onclick=()=>{R.mots.push({mot:'',def:'',picto:''});modif();rRes()};
 $$('[data-q]',z).forEach(i=>{const[k,f]=i.dataset.q.split('|');i.oninput=i.onchange=()=>{const q=R.questions[+k];
  if(f==='attendus')q.attendus=i.value.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);else if(f==='bonne')q.bonne=+i.value;
  else if(f==='type'){q.type=i.value;if(q.type!=='courte'&&!(q.choix&&q.choix.length))q.choix=[{texte:'',picto:''},{texte:'',picto:''},{texte:'',picto:''}];if(q.type==='image')q.choix=q.choix.map(x=>({texte:V.nomPicto(x.picto)||x.texte,picto:x.picto}));q.bonne=q.bonne||0;modif();return rRes()}
  else q[f]=i.value;modif()}});
 $$('[data-qch]',z).forEach(i=>i.oninput=()=>{const q=R.questions[+i.dataset.qch];q.choix=lignes(i.value).map(t=>({texte:t}));if(q.bonne>=q.choix.length)q.bonne=0;modif()});
 $$('[data-qch]',z).forEach(i=>i.onchange=()=>rRes());
 $$('[data-qi]',z).forEach(s=>s.onchange=()=>{const[k,j]=s.dataset.qi.split('|').map(Number),q=R.questions[k];q.choix=q.choix.length?q.choix:[{},{},{}];q.choix[j]={picto:s.value,texte:V.nomPicto(s.value)};modif();rRes()});
 $$('[data-qb]',z).forEach(s=>s.onchange=()=>{const[k,j]=s.dataset.qb.split('|').map(Number);R.questions[k].bonne=j;modif()});
 $$('[data-rmq]',z).forEach(b=>b.onclick=()=>{R.questions.splice(+b.dataset.rmq,1);modif();rRes()});
 $('#r-addq').onclick=()=>{R.questions.push({id:D.uid(),type:'qcm',question:'Que dois-tu faire en premier ?',choix:[{texte:''},{texte:''},{texte:''}],bonne:0,cible:'etape:1',aide:''});modif();rRes()};
 $('#r-relu').onchange=e=>{c.relu=e.target.checked;modif()};
 $('#r-apercu').onclick=()=>apercu(c);$('#r-proj').onclick=()=>projeter(c);$('#r-part').onclick=()=>partager(c);
 editeurSchema($('#r-schema'),c);rTrad()}

function comparer(c){const r=c.resultat,li=a=>a&&a.length?`<ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="muted">—</p>';
 return`<div class="cmp"><div><h3>Consigne initiale</h3><p>${esc(c.consigneInitiale)}</p><b>Critères</b>${li(c.criteresInitiaux)}<b>Sécurité</b>${li(c.securiteInitiale)}</div>
  <div><h3>Version adaptée ${profilsIcones(c)}</h3><p>${esc(r.consigne)}</p>${r.etapes.length?`<b>Étapes</b><ol>${r.etapes.map(e=>`<li>${esc(e.texte)}</li>`).join('')}</ol>`:''}<b>Critères</b>${li(r.criteres)}<b>Sécurité</b>${li(r.securite)}
   ${r.defis.length?`<b>Défis</b>${li(r.defis)}`:''}${r.mots.length?`<p><b>Mots expliqués :</b> ${r.mots.map(m=>esc(m.mot)).join(', ')}</p>`:''}</div></div>
  <p class="muted">Longueur : ${O.phrases(c.consigneInitiale).length} phrase(s), ${c.consigneInitiale.split(/\s+/).filter(Boolean).length} mots → ${O.phrases(r.consigne).length} phrase(s), ${r.consigne.split(/\s+/).filter(Boolean).length} mots${r.etapes.length?' + '+r.etapes.length+' étapes':''}.</p>`}

/* ---------- Traduction (éditable, IA facultative) ---------- */
function rTrad(){const c=cur,R=c.resultat,z=$('#r-trad'),t=R.traduction;
 z.innerHTML=`<div class="row"><select id="t-lang" aria-label="Langue de la traduction" style="max-width:280px"><option value="">— aucune —</option>${D.LANGUES.filter(l=>l.code!=='fr').map(l=>`<option value="${l.code}" ${(t?t.langue:c.langue)===l.code?'selected':''}>${l.drapeau} ${esc(l.nom)}</option>`).join('')}</select>
  <button class="btn sm ia" id="t-ia">🌐 ${t?'Retraduire':'Traduire'} avec l'IA</button>${t?'<button class="btn sm ko" id="t-del">Supprimer la traduction</button>':'<button class="btn sm sec" id="t-main">✍️ Saisir à la main</button>'}</div><div id="t-msg" role="status"></div>
  ${t?(()=>{const L=D.langue(t.langue)||{dir:'ltr'};const f=(k,lab,rows,val)=>`<label class="l" for="t-${k}">${lab}</label><textarea id="t-${k}" data-t="${k}" rows="${rows}" dir="${L.dir}" lang="${t.langue}">${esc(val)}</textarea>`;
   return`<div class="grid2">${f('titre','Titre',1,t.titre)}${f('consigne','Consigne',3,t.consigne)}${f('etapes','Étapes (une par ligne, même ordre : '+R.etapes.length+')',4,t.etapes.join('\n'))}${f('criteres','Critères (un par ligne)',3,t.criteres.join('\n'))}
    ${f('securite','Sécurité (une par ligne)',3,t.securite.join('\n'))}${f('mots','Mots : mot français = traduction = définition (un par ligne)',3,t.mots.map(m=>[m.mot,m.trad,m.def].join(' = ')).join('\n'))}${f('conseils','Conseils',2,t.conseils.join('\n'))}${f('defis','Défis',2,t.defis.join('\n'))}</div>`})():''}`;
 $('#t-lang').onchange=e=>{c.langue=e.target.value;if(R.traduction&&c.langue)R.traduction.langue=c.langue;modif();rTrad()};
 const vide=l=>({langue:l,titre:'',consigne:'',etapes:R.etapes.map(()=>''),mots:R.mots.map(m=>({mot:m.mot,trad:'',def:''})),criteres:[],securite:[],conseils:[],defis:[]});
 if($('#t-main'))$('#t-main').onclick=()=>{const l=$('#t-lang').value;if(!l)return $('#t-msg').innerHTML='<p class="alerte">Choisissez une langue.</p>';R.traduction=vide(l);modif();rTrad()};
 if($('#t-del'))$('#t-del').onclick=()=>{R.traduction=null;modif();rTrad()};
 $('#t-ia').onclick=e=>{const l=$('#t-lang').value;if(!l)return $('#t-msg').innerHTML='<p class="alerte">Choisissez une langue.</p>';
  occupe(e.target,'Traduction…',async()=>{try{const x=await IA.traduire(c,l);R.traduction=x.traduction;R.alertes=[...R.alertes.filter(a=>!/^Traduction|⚠️ Traduction/.test(a)),...x.alertes];c.langue=l;c.relu=false;await sauver(c);rRes();toast('Traduction ajoutée : faites-la relire si possible')}
   catch(x){$('#t-msg').innerHTML=`<p class="alerte">❌ ${esc(x.message)}</p>`}})};
 $$('[data-t]',z).forEach(i=>i.oninput=()=>{const k=i.dataset.t;if(['titre','consigne'].includes(k))t[k]=i.value;else if(k==='mots')t.mots=lignes(i.value).map(s=>{const[a,b,d]=s.split('=').map(x=>(x||'').trim());return{mot:a,trad:b,def:d}});
  else if(k==='etapes')t.etapes=i.value.split('\n').map(s=>s.trim());else t[k]=lignes(i.value);modif()})}

/* ---------- Éditeur de schéma (positions en mètres, terrains aux vraies dimensions) ---------- */
function editeurSchema(z,c){const R=c.resultat;let outil='deplacer',nature='passe',sel=-1,depart=null,glisse=null;
 const lib=(situations().find(s=>s.id===c.origine)||{}).schema;
 function compteur(t){return R.schema.elements.filter(e=>e.type===t).length+1}
 function rendre(){const sc=R.schema;
  z.innerHTML=`<div class="schema-ed">${sc?`<div class="outils" role="toolbar" aria-label="Outils du schéma">
    ${[['deplacer','✋ Déplacer'],['joueurA','● Joueur A'],['joueurB','▲ Joueur B'],['ballon','○ Ballon'],['plot','▴ Plot'],['zone','▭ Zone'],['fleche','➝ Flèche'],['texte','T Texte'],['gomme','🧽 Effacer']].map(([k,l])=>`<button type="button" class="btn sm sec" data-o="${k}" aria-pressed="${outil===k}">${l}</button>`).join('')}
    <select id="s-nat" aria-label="Type de flèche" style="width:auto">${Object.entries(V.NATURES).map(([k,l])=>`<option value="${k}" ${nature===k?'selected':''}>${esc(l)}</option>`).join('')}</select>
    <select id="s-ter" aria-label="Terrain" style="width:auto">${Object.entries(V.TERRAINS).map(([k,t])=>`<option value="${k}" ${sc.terrain===k?'selected':''}>${esc(t.nom)}</option>`).join('')}</select>
    <select id="s-demi" aria-label="Partie du terrain affichée" style="width:auto"><option value="">Terrain entier</option><option value="droite" ${sc.demi==='droite'?'selected':''}>Moitié droite</option><option value="gauche" ${sc.demi==='gauche'?'selected':''}>Moitié gauche</option></select></div>
   <div id="s-svg">${V.schemaSVG(sc)}</div><p class="muted" style="margin:4px 0">${esc(V.legende(sc))}</p>
   <p class="muted" id="s-aide" role="status">${outil==='fleche'?(depart?'Cliquez l\'arrivée de la flèche.':'Cliquez le départ de la flèche.'):outil==='deplacer'?'Faites glisser un élément pour le déplacer. Cliquez un élément pour changer son étiquette.':outil==='gomme'?'Cliquez l\'élément à effacer.':'Cliquez sur le terrain pour placer l\'élément.'}</p>
   <label class="l" for="s-desc">Description en mots (lue aux élèves qui ne voient pas le schéma)</label><textarea id="s-desc" rows="3">${esc(R.descriptionSchema||V.decrire(sc))}</textarea>
   <div class="row"><button class="btn sm sec" id="s-auto">🔄 Description automatique</button>${lib?'<button class="btn sm sec" id="s-lib">📚 Schéma de la bibliothèque</button>':''}<button class="btn sm ko" id="s-del">Supprimer le schéma</button></div>`
   :`<div class="row"><select id="s-ter" aria-label="Terrain" style="width:auto">${Object.entries(V.TERRAINS).map(([k,t])=>`<option value="${k}">${esc(t.nom)}</option>`).join('')}</select><button class="btn sm sec" id="s-cree">➕ Créer un schéma</button>${lib?'<button class="btn sm sec" id="s-lib">📚 Schéma de la bibliothèque</button>':''}</div>`}</div>`;
  if(!sc){$('#s-cree').onclick=()=>{R.schema={terrain:$('#s-ter').value,elements:[]};modif();rendre()};if($('#s-lib'))$('#s-lib').onclick=()=>{R.schema=JSON.parse(JSON.stringify(lib));R.descriptionSchema='';modif();rendre()};return}
  $$('[data-o]',z).forEach(b=>b.onclick=()=>{outil=b.dataset.o;depart=null;rendre()});$('#s-nat').onchange=e=>nature=e.target.value;
  $('#s-ter').onchange=e=>{sc.terrain=e.target.value;modif();rendre()};$('#s-demi').onchange=e=>{if(e.target.value)sc.demi=e.target.value;else delete sc.demi;majDesc();modif();rendre()};
  $('#s-desc').oninput=e=>{R.descriptionSchema=e.target.value;modif()};$('#s-auto').onclick=()=>{R.descriptionSchema=V.decrire(sc);modif();rendre()};
  $('#s-del').onclick=async()=>{if(await confirmer('Supprimer le schéma ?','Supprimer')){R.schema=null;R.descriptionSchema='';modif();rendre()}};
  if($('#s-lib'))$('#s-lib').onclick=()=>{R.schema=JSON.parse(JSON.stringify(lib));R.descriptionSchema='';modif();rendre()};
  const svg=z.querySelector('svg'),k=30;if(sel>=0){const s=svg.querySelector(`[data-i="${sel}"]`);s&&s.classList.add('sel')}
  const pt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return{x:Math.round(q.x/k*10)/10,y:Math.round(q.y/k*10)/10}};
  const cible=e=>{const g=e.target.closest('[data-i]');return g?+g.dataset.i:-1};
  svg.onpointerdown=e=>{const p=pt(e),i=cible(e);
   if(outil==='gomme'){if(i>=0){sc.elements.splice(i,1);majDesc();modif();rendre()}return}
   if(outil==='deplacer'){if(i>=0){sel=i;glisse={i,x:p.x,y:p.y,o:JSON.parse(JSON.stringify(sc.elements[i]))};svg.setPointerCapture(e.pointerId)}return}
   if(outil==='fleche'){if(!depart){depart=p;rendre();return}sc.elements.push({type:'fleche',x:depart.x,y:depart.y,x2:p.x,y2:p.y,nature});depart=null;majDesc();modif();rendre();return}
   const n={type:outil,x:p.x,y:p.y};if(outil==='joueurA')n.label='A'+compteur('joueurA');if(outil==='joueurB')n.label='D'+compteur('joueurB');
   if(outil==='zone'){n.w=3;n.h=2;n.x=p.x-1.5;n.y=p.y-1;n.label=''}if(outil==='texte'){const t=prompt('Texte à afficher (40 caractères max)');if(!t)return;n.texte=t.slice(0,40)}
   sc.elements.push(n);majDesc();modif();rendre()};
  svg.onpointermove=e=>{if(!glisse)return;const p=pt(e),el=sc.elements[glisse.i],dx=p.x-glisse.x,dy=p.y-glisse.y;el.x=Math.round((glisse.o.x+dx)*10)/10;el.y=Math.round((glisse.o.y+dy)*10)/10;
   if(el.type==='fleche'){el.x2=Math.round((glisse.o.x2+dx)*10)/10;el.y2=Math.round((glisse.o.y2+dy)*10)/10}$('#s-svg').innerHTML=V.schemaSVG(sc);const s=z.querySelector('svg');Object.assign(s,{onpointerdown:svg.onpointerdown});};
  svg.onpointerup=e=>{if(!glisse)return;const p=pt(e),moved=Math.hypot(p.x-glisse.x,p.y-glisse.y)>0.2,el=sc.elements[glisse.i];glisse=null;
   if(!moved&&['joueurA','joueurB','zone','fleche'].includes(el.type)){const t=prompt('Étiquette (12 caractères max) :',el.label||'');if(t!==null)el.label=t.slice(0,12)}majDesc();modif();rendre()}}
 function majDesc(){if(R.schema)R.descriptionSchema=V.decrire(R.schema)}
 rendre()}

/* ---------- Aperçu élève, projection, partage, PDF ---------- */
function apercu(c){const ve=D.versionEleve(c);const m=modal(`<div class="row sb"><h2 style="margin:0">👀 Aperçu de la version élève</h2><button class="btn sm sec" data-fermer>✕ Fermer</button></div><p class="muted">C'est exactement ce que l'élève verra (l'appli élève ajoute seulement la liste de ses consignes).</p><div class="vue" id="m-vue"></div>`,{large:true,titre:'Aperçu élève'});
 RBVue.afficher(m.el.querySelector('#m-vue'),ve,{mode:'apercu'})}
function projeter(c){const ve=D.versionEleve(c),z=document.createElement('div');z.id='projection';z.setAttribute('role','dialog');z.setAttribute('aria-label','Affichage en classe');
 z.innerHTML=`<div class="row sb" style="max-width:1200px;margin:0 auto 8px"><b>📺 Affichage en classe</b><button class="btn sec" id="p-x">✕ Quitter (Échap)</button></div><div class="vue" id="p-vue"></div>`;document.body.appendChild(z);
 RBVue.afficher(z.querySelector('#p-vue'),ve,{mode:'projection',reglages:{taille:2}});const fin=()=>{O.stop();z.remove();document.removeEventListener('keydown',k);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
 const k=e=>{if(e.key==='Escape')fin()};document.addEventListener('keydown',k);z.querySelector('#p-x').onclick=fin;z.requestFullscreen&&z.requestFullscreen().catch(()=>{})}
function qrCanvas(text,size){const q=qrcode(0,'L');q.addData(text);q.make();const n=q.getModuleCount(),mg=4,px=Math.max(2,Math.floor(size/(n+2*mg))),w=(n+2*mg)*px,cv=document.createElement('canvas');
 cv.width=cv.height=w;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#000';for(let r=0;r<n;r++)for(let j=0;j<n;j++)if(q.isDark(r,j))x.fillRect((j+mg)*px,(r+mg)*px,px,px);return cv}
const QR_MAX=2900;
async function liens(c){const ve=D.versionEleve(c),avec=URL_ELEVE+'#c='+await O.encoder(ve),sansImg=URL_ELEVE+'#c='+await O.encoder(Object.assign({},ve,{images:{}}));return{ve,avec,sansImg,images:Object.keys(ve.images).length>0}}
function texteBrut(ve){const L=[ve.titre.toUpperCase(),ve.apsa,''];if(ve.objectif)L.push('🎯 Objectif : '+ve.objectif,'');L.push('📋 '+ve.consigne,'');
 if(ve.etapes.length){L.push('👣 Étapes :');ve.etapes.forEach((e,i)=>L.push((i+1)+'. '+e.texte+(e.repere?' (repère : '+e.repere+')':'')));L.push('')}
 if(ve.mots.length){L.push('📖 Mots importants :');ve.mots.forEach(m=>L.push('- '+m.mot+' : '+m.def));L.push('')}
 if(ve.criteres.length){L.push('✅ J\'ai réussi si :');ve.criteres.forEach(x=>L.push('- '+x));L.push('')}
 if(ve.securite.length){L.push('⚠️ Sécurité :');ve.securite.forEach(x=>L.push('- '+x));L.push('')}
 if(ve.defis.length){L.push('🚀 Défi en plus :');ve.defis.forEach(x=>L.push('- '+x))}if(ve.schema)L.push('','🗺️ '+(ve.descriptionSchema||V.decrire(ve.schema)));return L.join('\n').trim()}
async function partager(c){if(!aUnResultat(c))return toast('Générez ou rédigez d\'abord la version adaptée.');
 const{ve,avec,sansImg,images}=await liens(c),cfg=IA.cfg();let lien=avec.length<=QR_MAX?avec:sansImg;
 const m=modal(`<div class="row sb"><h2 style="margin:0">📲 Partager « ${esc(ve.titre)} »</h2><button class="btn sm sec" data-fermer>✕</button></div>
  ${c.relu?'':`<p class="alerte">Cette version n'est pas encore marquée comme relue. ${c.source==='ia'?'Une version générée par IA doit être relue avant d\'être donnée aux élèves.':''}</p>`}
  <p class="info">🔒 Le lien et le QR code contiennent <b>uniquement la version élève</b> : pas de nom, pas de profil, pas de diagnostic, pas vos réglages.</p>
  <div class="grid2"><div><h3>QR code</h3><div id="s-qr" style="text-align:center"></div><p class="muted" id="s-qri"></p></div>
  <div><h3>Lien</h3><div class="lien" id="s-lien" tabindex="0" aria-label="Lien de partage"></div><div class="row" style="margin-top:6px"><button class="btn sm" id="s-copy">📋 Copier le lien</button><a class="btn sm sec" id="s-ouvrir" target="_blank" rel="noopener">↗ Ouvrir</a></div>
   ${cfg.fournisseur==='relais'&&cfg.relais.url&&cfg.partage.actif?`<button class="btn sm sec" id="s-court" style="margin-top:8px">🔗 Créer un lien court (valable ${cfg.partage.jours} jours)</button>`:''}
   <h3>Autres façons</h3><div class="row"><button class="btn sm sec" id="s-pdf">🖨️ PDF / imprimer</button><button class="btn sm sec" id="s-proj">📺 Afficher en classe</button><button class="btn sm sec" id="s-txt">📄 Copier le texte</button><button class="btn sm sec" id="s-json">💾 Fichier (.json)</button></div>
   <p class="muted">Le fichier .json s'ouvre dans ReformuBot Élève avec « Ouvrir un fichier » (avec les images).</p></div></div>`,{large:true,titre:'Partager'});
 const maj=()=>{const el=m.el;el.querySelector('#s-lien').textContent=lien;el.querySelector('#s-ouvrir').href=lien;const zq=el.querySelector('#s-qr'),info=el.querySelector('#s-qri');
  if(lien.length<=QR_MAX){const cv=qrCanvas(lien,420);cv.setAttribute('role','img');cv.setAttribute('aria-label','QR code de la consigne');zq.innerHTML='<div class="qr"></div>';zq.firstChild.appendChild(cv);cv.style.cursor='zoom-in';cv.onclick=()=>cv.requestFullscreen&&cv.requestFullscreen();
   info.textContent=(images&&lien===sansImg?'Les photos sont trop lourdes pour le QR : il contient la consigne sans les photos (les schémas restent). ':'')+(lien.length>1800?'QR dense : projetez-le en grand (touchez-le pour le plein écran). ':'')+'Les élèves le scannent avec l\'appareil photo.'}
  else{zq.innerHTML='';info.textContent='Consigne trop longue pour un QR code : utilisez le lien, le PDF, le fichier'+(cfg.fournisseur==='relais'?' ou un lien court (Réglages IA → partage par lien court).':'.')}};maj();
 m.el.querySelector('#s-copy').onclick=async()=>{try{await navigator.clipboard.writeText(lien);toast('Lien copié')}catch(e){prompt('Copiez le lien :',lien)}};
 m.el.querySelector('#s-txt').onclick=async()=>{const t=texteBrut(ve);try{await navigator.clipboard.writeText(t);toast('Texte copié')}catch(e){prompt('Copiez le texte :',t)}};
 m.el.querySelector('#s-json').onclick=()=>O.telecharger('ReformuBot_'+O.nomFichier(ve.titre)+'.json',JSON.stringify(ve),'application/json');
 m.el.querySelector('#s-pdf').onclick=()=>imprimer(c,lien.length<=QR_MAX?lien:'');m.el.querySelector('#s-proj').onclick=()=>{m.fermer();projeter(c)};
 const bc=m.el.querySelector('#s-court');if(bc)bc.onclick=()=>occupe(bc,'Création…',async()=>{try{const r=await fetch(cfg.relais.url+'/partage',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},cfg.relais.code?{'X-RB-Code':cfg.relais.code}:{}),body:JSON.stringify({consigne:ve,jours:cfg.partage.jours})});
  const j=await r.json();if(!r.ok)throw new Error(j.erreur||r.status);lien=URL_ELEVE+'#p='+j.id+'&r='+O.b64u(cfg.relais.url);maj();toast('Lien court valable jusqu\'au '+new Date(j.expire).toLocaleDateString('fr-FR'))}catch(e){toast('Lien court impossible : '+e.message)}})}
function imprimer(c,lien){const ve=D.versionEleve(c),z=$('#impression');let qr='';if(lien){const cv=qrCanvas(lien,300);qr=`<div style="display:flex;gap:12px;align-items:center"><img src="${cv.toDataURL()}" alt="QR code" style="width:110px;height:110px"><p>Scanne ce QR code pour écouter la consigne et vérifier que tu as compris (ReformuBot Élève).</p></div>`}
 RBVue.afficher(z,ve,{mode:'impression',qr});document.body.classList.add('imprime');z.removeAttribute('aria-hidden');
 const fin=()=>{document.body.classList.remove('imprime');z.innerHTML='';z.setAttribute('aria-hidden','true');window.removeEventListener('afterprint',fin)};window.addEventListener('afterprint',fin);setTimeout(()=>window.print(),150)}

/* ======================= BIBLIOTHÈQUE ======================= */
let filtreA='',filtreT='',filtreQ='';
async function vBiblio(){await chargerPerso();const S=situations(),A=apsas();
 $('#v-biblio').innerHTML=`<div class="card"><h2 id="t-biblio">📚 Bibliothèque de situations</h2><p class="muted">${RB_BIBLIO.length} situations fournies (5 APSA × 8 types), plus les vôtres. « Utiliser » crée une consigne prête à adapter.</p>
  <div class="row" role="group" aria-label="Filtrer par APSA"><button class="chip" data-a="" aria-pressed="${!filtreA}">Toutes</button>${A.map(a=>`<button class="chip" data-a="${esc(a)}" aria-pressed="${filtreA===a}">${esc(a)}</button>`).join('')}</div>
  <div class="grid3" style="margin-top:8px"><div><label class="l" for="b-t">Type</label><select id="b-t"><option value="">Tous</option>${D.TYPES.map(([k,n,i])=>`<option value="${k}" ${filtreT===k?'selected':''}>${i} ${n}</option>`).join('')}</select></div>
   <div><label class="l" for="b-q">Recherche</label><input id="b-q" type="search" value="${esc(filtreQ)}"></div><div style="align-self:end" class="row"><button class="btn sec" id="b-adds">➕ Ajouter une situation</button><button class="btn sec" id="b-adda">➕ Ajouter une APSA</button></div></div></div>
  <div class="cartes" id="b-liste"></div>`;
 const L=S.filter(s=>(!filtreA||s.apsa===filtreA)&&(!filtreT||s.type===filtreT)&&(!filtreQ||O.norm([s.titre,s.objectif,s.consigne].join(' ')).includes(O.norm(filtreQ))));
 $('#b-liste').innerHTML=L.length?L.map(s=>{const t=D.TYPES.find(x=>x[0]===s.type)||['','',''];return`<article class="carte"><div class="meta">${esc(s.apsa)} · ${t[2]} ${esc(t[1])}${s.test?' · 🧪 situation de test':''}${s.kind?' · ✍️ ajoutée par vous':''}</div><h3>${esc(s.titre)}</h3>
  <p style="margin:0">🎯 ${esc(s.objectif)}</p><details><summary class="muted">Voir la consigne, les critères et la sécurité</summary><p>${esc(s.consigne)}</p><b>Critères</b><ul>${s.criteres.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${s.contraintes.length?`<b>Contraintes</b><ul>${s.contraintes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}<b>Sécurité</b><ul>${s.securite.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${s.schema?V.schemaSVG(s.schema):''}</details>
  <div class="row"><button class="btn sm" data-u="${esc(s.id)}">✍️ Utiliser</button>${s.kind?`<button class="btn sm sec" data-e="${esc(s.id)}">Modifier</button><button class="btn sm ko" data-x="${esc(s.id)}" aria-label="Supprimer ${esc(s.titre)}">🗑</button>`:''}</div></article>`}).join(''):'<p class="muted">Aucune situation.</p>';
 $$('#v-biblio [data-a]').forEach(b=>b.onclick=()=>{filtreA=b.dataset.a;vBiblio()});$('#b-t').onchange=e=>{filtreT=e.target.value;vBiblio()};
 $('#b-q').oninput=e=>{filtreQ=e.target.value;clearTimeout(timer);timer=setTimeout(()=>{vBiblio().then(()=>{const q=$('#b-q');q.focus();q.setSelectionRange(q.value.length,q.value.length)})},350)};
 $$('#v-biblio [data-u]').forEach(b=>b.onclick=async()=>{const s=S.find(x=>x.id===b.dataset.u);cur=depuisSituation(s);await sauver(cur);location.hash='creer'});
 $$('#v-biblio [data-x]').forEach(b=>b.onclick=async()=>{if(await confirmer('Supprimer cette situation ?','Supprimer')){await DBS.del(b.dataset.x);vBiblio()}});
 $$('#v-biblio [data-e]').forEach(b=>b.onclick=()=>formSituation(perso.find(x=>x.id===b.dataset.e)));
 $('#b-adds').onclick=()=>formSituation();
 $('#b-adda').onclick=()=>{const m=modal(`<h2>➕ Ajouter une APSA</h2><label class="l" for="n-a">Nom de l'activité</label><input id="n-a" placeholder="ex. Escalade, Acrosport, Danse, Course d'orientation…"><div class="row sb" style="margin-top:10px"><button class="btn sec" data-fermer>Annuler</button><button class="btn" id="n-ok">Ajouter</button></div>`,{titre:'Ajouter une APSA'});
  m.el.querySelector('#n-ok').onclick=async()=>{const n=m.el.querySelector('#n-a').value.trim();if(!n)return;await DBS.set('apsa-'+D.uid(),{id:'apsa-'+D.uid(),kind:'apsa',nom:n});m.fermer();filtreA=n;vBiblio()}}}
function depuisSituation(s){return D.nouvelle({apsa:s.apsa,typeSituation:s.type,titre:s.titre,objectif:s.objectif,consigneInitiale:s.consigne,criteresInitiaux:s.criteres,contraintes:s.contraintes,securiteInitiale:s.securite,origine:s.id})}
function formSituation(s){s=s||{};const m=modal(`<h2>${s.id?'Modifier':'Ajouter'} une situation</h2>
 <div class="grid2"><div><label class="l" for="f-apsa">APSA</label><input id="f-apsa" list="f-apsas" value="${esc(s.apsa||filtreA)}"><datalist id="f-apsas">${apsas().map(a=>`<option value="${esc(a)}">`).join('')}</datalist></div>
 <div><label class="l" for="f-type">Type</label><select id="f-type">${D.TYPES.map(([k,n,i])=>`<option value="${k}" ${s.type===k?'selected':''}>${i} ${n}</option>`).join('')}</select></div></div>
 <label class="l" for="f-titre">Titre</label><input id="f-titre" value="${esc(s.titre)}"><label class="l" for="f-obj">Objectif d'apprentissage</label><textarea id="f-obj" rows="2">${esc(s.objectif)}</textarea>
 <label class="l" for="f-cons">Consigne initiale</label><textarea id="f-cons" rows="4">${esc(s.consigne)}</textarea>
 <div class="grid3"><div><label class="l" for="f-cr">Critères (un par ligne)</label><textarea id="f-cr" rows="3">${esc((s.criteres||[]).join('\n'))}</textarea></div><div><label class="l" for="f-co">Contraintes</label><textarea id="f-co" rows="3">${esc((s.contraintes||[]).join('\n'))}</textarea></div><div><label class="l" for="f-se">Sécurité</label><textarea id="f-se" rows="3">${esc((s.securite||[]).join('\n'))}</textarea></div></div>
 <div class="row sb" style="margin-top:10px"><button class="btn sec" data-fermer>Annuler</button><button class="btn" id="f-ok">Enregistrer</button></div>`,{large:true,titre:'Situation'});
 m.el.querySelector('#f-ok').onclick=async()=>{const g=id=>m.el.querySelector(id).value.trim();if(!g('#f-titre')||!g('#f-apsa'))return toast('Titre et APSA obligatoires');
  const n={id:s.id||'perso-'+D.uid(),kind:'situation',apsa:g('#f-apsa'),type:g('#f-type'),titre:g('#f-titre'),objectif:g('#f-obj'),consigne:g('#f-cons'),criteres:lignes(g('#f-cr')),contraintes:lignes(g('#f-co')),securite:lignes(g('#f-se'))};
  await DBS.set(n.id,n);m.fermer();vBiblio();toast('Situation enregistrée sur cet appareil')}}

/* ======================= BANC D'ESSAI : 25 CAS ======================= */
const idTest=(s,p)=>'test-'+s+'-'+p;let casOuvert=null,stopLot=false;
const moyenne=c=>{const n=Object.values((c&&c.evaluation&&c.evaluation.notes)||{}).filter(x=>x>0);return n.length?n.reduce((a,b)=>a+b,0)/n.length:0};
async function vTester(){const tous=Object.fromEntries((await toutes()).filter(c=>c.test).map(c=>[c.id,c]));
 const f=IA.cfg().fournisseur;
 $('#v-tester').innerHTML=`<div class="card"><h2 id="t-tester">🧪 Tester ReformuBot : 5 situations × 5 besoins</h2>
  <p class="muted">Chaque case est un cas de test : générez la reformulation, comparez-la à la consigne de référence, corrigez-la si besoin, puis évaluez-la sur 6 critères.</p>
  ${f==='demo'?'<p class="info">🎭 Mode démonstration : 10 cas sur 25 ont un exemple prédéfini (sprint et handball). Pour les autres, configurez un moteur IA ou rédigez la version adaptée.</p>':''}
  <div class="scroll"><table class="grille"><caption class="muted" style="text-align:left;caption-side:bottom">Case bleue : version adaptée prête. Case verte : évaluée (moyenne sur 4).</caption><thead><tr><th scope="col">Situation</th>${D.PROFILS.map(p=>`<th scope="col">${p.icone}<br>${esc(p.nom)}</th>`).join('')}</tr></thead><tbody>
  ${RB_TESTS.map(s=>`<tr><th scope="row">${esc(s.apsa)}<br><span class="muted" style="text-transform:none;font-weight:600">${esc(s.titre)}</span></th>${D.PROFILS.map(p=>{const c=tous[idTest(s.id,p.id)],mo=moyenne(c),g=c&&aUnResultat(c);
   return`<td><button class="cas ${mo?'eval':g?'gen':''} ${casOuvert===idTest(s.id,p.id)?'on':''}" data-cas="${s.id}|${p.id}"><span class="sr">${esc(s.apsa)}, ${esc(p.nom)} : </span>${mo?'★ '+mo.toFixed(1)+'<span class="sr"> sur 4, évalué</span>':g?'✔ généré':'—<span class="sr"> à générer</span>'}${c&&c.source==='demo'?'<br><small>exemple</small>':''}</button></td>`}).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="row" style="margin-top:10px"><button class="btn ia" id="t-lot">✨ Générer les cas manquants</button><button class="btn sec" id="t-stop" hidden>⏹ Arrêter</button><span id="t-prog" role="status" class="muted"></span></div></div>
  <div id="t-cas"></div><div class="card" id="t-synth"></div>`;
 $$('#v-tester [data-cas]').forEach(b=>b.onclick=()=>{const[s,p]=b.dataset.cas.split('|');casOuvert=idTest(s,p);vTester().then(()=>{$('#t-cas').scrollIntoView({behavior:'smooth'})})});
 $('#t-lot').onclick=()=>lot(tous);$('#t-stop').onclick=()=>{stopLot=true};
 if(casOuvert)rCas(tous);synthese(tous)}
async function casTest(sid,pid,tous){const id=idTest(sid,pid);let c=tous&&tous[id]||await DB.get(id);
 if(!c){const s=RB_TESTS.find(x=>x.id===sid);c=depuisSituation(s);c.id=id;c.test=true;c.profils=[pid];c.modes=(D.MODES_CONSEILLES[pid]||[]).slice();if(pid==='allo')c.langue='en';if(pid==='dv')c.variante='malvoyant'}return c}
async function lot(tous){const f=IA.cfg().fournisseur;stopLot=false;$('#t-stop').hidden=false;const b=$('#t-lot');b.disabled=true;let ok=0,err=0,saut=0,n=0;
 for(const s of RB_TESTS)for(const p of D.PROFILS){if(stopLot)break;const c=await casTest(s.id,p.id,tous);n++;if(aUnResultat(c))continue;
  if(f==='demo'&&!IA.demoDispo(c)){saut++;continue}$('#t-prog').textContent=`⏳ ${s.apsa} · ${p.nom} (${n}/25)`;
  try{const r=await IA.generer(c);c.resultat=r.resultat;c.source=r.source;c.sourceDetail=r.sourceDetail;c.relu=false;await sauver(c);ok++}catch(e){err++;$('#t-prog').textContent='❌ '+e.message;if(/accès|clé|code|connexion/i.test(e.message))break}}
 $('#t-stop').hidden=true;b.disabled=false;const msg=`✅ ${ok} cas générés${saut?' · '+saut+' sans exemple en mode démonstration':''}${err?' · ❌ '+err+' erreur(s)':''}`;await vTester();$('#t-prog').textContent=msg}
async function rCas(tous){const[,sid,pid]=casOuvert.match(/^test-(.+)-([a-z]+)$/)||[];if(!sid)return;const c=await casTest(sid,pid,tous),s=RB_TESTS.find(x=>x.id===sid),p=D.profil(pid),z=$('#t-cas'),g=aUnResultat(c);
 c.evaluation=c.evaluation||{notes:{},commentaire:''};
 z.innerHTML=`<div class="card"><div class="row sb"><h2>${p.icone} ${esc(p.nom)} · ${esc(s.apsa)} : ${esc(s.titre)}</h2>${g?badgeSource(c):''}</div>
  <div class="row"><button class="btn ia" id="k-gen">✨ ${g?'Régénérer':'Générer'}</button><button class="btn sec" id="k-edit">✏️ ${g?'Modifier dans l\'éditeur':'Rédiger dans l\'éditeur'}</button>${g?'<button class="btn sec" id="k-ap">👀 Aperçu élève</button>':''}<span id="k-msg" role="status"></span></div>
  ${g?`${c.resultat.alertes.length?`<div class="alerte"><b>À vérifier :</b><ul>${c.resultat.alertes.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>`:''}
   ${c.resultat.adaptations.length?`<div class="info"><b>Adaptations effectuées :</b><ul>${c.resultat.adaptations.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>`:''}${comparer(c)}
   <h3>Évaluation de la reformulation</h3><div class="eval-g" role="group" aria-label="Grille d'évaluation"><div></div>${D.NIVEAUX_EVAL.slice(1).map(n=>`<div class="h">${esc(n[1])}</div>`).join('')}
   ${D.CRITERES_EVAL.map(([k,l,d])=>`<div class="crit"><b>${esc(l)}</b><br><small class="muted">${esc(d)}</small></div>${D.NIVEAUX_EVAL.slice(1).map(([v,n])=>`<label><input type="radio" name="ev-${k}" value="${v}" ${c.evaluation.notes[k]===v?'checked':''} aria-label="${esc(l)} : ${esc(n)}"><span aria-hidden="true">${v}</span></label>`).join('')}`).join('')}</div>
   <label class="l" for="k-com">Commentaire</label><textarea id="k-com" rows="2">${esc(c.evaluation.commentaire)}</textarea>`:'<p class="muted">Pas encore de version adaptée pour ce cas.</p>'}</div>`;
 $('#k-gen').onclick=e=>occupe(e.target,'Génération…',async()=>{try{const r=await IA.generer(c);c.resultat=r.resultat;c.source=r.source;c.sourceDetail=r.sourceDetail;c.relu=false;await sauver(c);vTester()}catch(x){$('#k-msg').innerHTML=`<span class="alerte">❌ ${esc(x.message)}</span>`}});
 $('#k-edit').onclick=async()=>{await sauver(c);ouvrirConsigne(c)};if($('#k-ap'))$('#k-ap').onclick=()=>apercu(c);
 $$('#t-cas input[type=radio]').forEach(r=>r.onchange=async()=>{c.evaluation.notes[r.name.slice(3)]=+r.value;c.evaluation.date=new Date().toISOString();await sauver(c);synthese(Object.assign(tous||{},{[c.id]:c}));
  const b=$(`[data-cas="${sid}|${pid}"]`);if(b){const mo=moyenne(c);b.className='cas eval on';b.innerHTML='★ '+mo.toFixed(1)}});
 if($('#k-com'))$('#k-com').oninput=e=>{c.evaluation.commentaire=e.target.value;clearTimeout(timer);timer=setTimeout(()=>sauver(c),400)}}
function synthese(tous){const C=Object.values(tous||{}).filter(c=>c.evaluation&&Object.values(c.evaluation.notes||{}).some(x=>x>0));
 const moy=(L,k)=>{const v=L.map(c=>c.evaluation.notes[k]).filter(x=>x>0);return v.length?(v.reduce((a,b)=>a+b,0)/v.length):0};
 const cell=v=>v?`<td>${v.toFixed(1)}<div class="bar" style="height:6px;background:#ffffff1a;border-radius:4px"><i style="display:block;height:100%;width:${v/4*100}%;background:var(--c1);border-radius:4px"></i></div></td>`:'<td class="muted">—</td>';
 const tab=(titre,groupes)=>`<h3>${titre}</h3><div class="scroll"><table class="grille"><thead><tr><th><span class="sr">Groupe</span></th>${D.CRITERES_EVAL.map(x=>`<th>${esc(x[1])}</th>`).join('')}<th>Moyenne</th><th>Cas</th></tr></thead><tbody>
  ${groupes.map(([n,L])=>`<tr><th scope="row">${esc(n)}</th>${D.CRITERES_EVAL.map(([k])=>cell(moy(L,k))).join('')}${cell(L.length?L.reduce((a,c)=>a+moyenne(c),0)/L.length:0)}<td>${L.length}</td></tr>`).join('')}</tbody></table></div>`;
 $('#t-synth').innerHTML=`<h2>📈 Synthèse des tests (${C.length}/25 évalués)</h2>${C.length?tab('Par besoin',D.PROFILS.map(p=>[p.icone+' '+p.nom,C.filter(c=>c.profils[0]===p.id)]))+tab('Par activité',RB_TESTS.map(s=>[s.apsa,C.filter(c=>c.origine===s.id)]))+tab('Ensemble',[['Tous les cas évalués',C]])
  +`<h3>Points faibles relevés</h3><ul>${C.flatMap(c=>D.CRITERES_EVAL.filter(([k])=>c.evaluation.notes[k]>0&&c.evaluation.notes[k]<=2).map(([k,l])=>`<li>${esc(c.apsa)} · ${esc(D.profil(c.profils[0]).nom)} : ${esc(l)} (${c.evaluation.notes[k]}/4)${c.evaluation.commentaire?' : '+esc(c.evaluation.commentaire):''}</li>`)).join('')||'<li>Aucun critère jugé insuffisant ou fragile.</li>'}</ul>
  <button class="btn sec sm" id="t-csv">💾 Exporter les résultats (.csv)</button>`:'<p class="muted">Aucun cas évalué pour l\'instant.</p>'}`;
 const b=$('#t-csv');if(b)b.onclick=()=>{const L=[['Activité','Situation','Besoin','Source',...D.CRITERES_EVAL.map(x=>x[1]),'Moyenne','Commentaire'].join(';')];
  for(const c of C)L.push([c.apsa,c.titre,D.profil(c.profils[0]).nom,c.source==='demo'?'exemple prédéfini':c.sourceDetail||c.source,...D.CRITERES_EVAL.map(([k])=>c.evaluation.notes[k]||''),moyenne(c).toFixed(2).replace('.',','),(c.evaluation.commentaire||'').replace(/[;\n]/g,' ')].join(';'));
  O.telecharger('ReformuBot_tests_'+O.today()+'.csv','﻿'+L.join('\n'),'text/csv')}}

/* ======================= RETOURS ÉLÈVES ======================= */
async function vRetours(){$('#v-retours').innerHTML=`<div class="card"><h2 id="t-retours">📊 Retours des élèves</h2>
 <p class="muted">Facultatif. Un élève qui s'est identifié dans ReformuBot Élève peut vous remettre son fichier « Mes_donnees_EPS_….xlsx » : vous y voyez les parties de consignes qui ont demandé de l'aide. Aucun profil ni besoin n'y figure. Importez-le ici ou dans le portail MesAppsEPS Prof (feuille « reformubot »).</p>
 <div class="row"><button class="btn" id="x-imp">📥 Importer des fichiers élèves (.xlsx)</button><input type="file" id="x-f" accept=".xlsx" multiple hidden><select id="x-cl" style="width:auto" aria-label="Classe"></select></div><div id="x-msg" class="muted" role="status"></div></div><div id="x-res"></div>`;
 $('#x-imp').onclick=()=>$('#x-f').click();
 $('#x-f').onchange=async e=>{let n=0;const orph=[],err=[];for(const f of e.target.files){try{await EPS.importXLSX(await f.arrayBuffer(),f.name,{orphelins:orph});n++}catch(x){err.push(f.name+' : '+x.message)}}e.target.value='';
  const inc=[...new Set(orph.map(o=>o.prenom+' '+o.nom))];$('#x-msg').textContent=n+' fichier(s) importé(s).'+(inc.length?' Élève(s) absent(s) de votre liste MesAppsEPS : '+inc.join(', ')+'.':'')+(err.length?' Erreurs : '+err.join(' ; '):'');rRetours()};
 $('#x-cl').onchange=rRetours;rRetours()}
async function rRetours(){let L=[];try{for(const e of await EPS.all()){const d=e.ext&&e.ext[APP_ID];for(const l of(d&&d.lignes)||[])L.push({e,l})}}catch(x){}
 const s=$('#x-cl'),v=s.value,cl=[...new Set(L.map(x=>x.e.classe).filter(Boolean))].sort();s.innerHTML='<option value="">Toutes les classes</option>'+cl.map(c=>`<option ${c===v?'selected':''}>${esc(c)}</option>`).join('');
 const F=L.filter(x=>!s.value||x.e.classe===s.value);if(!F.length){$('#x-res').innerHTML='<div class="card muted">Aucun retour pour l\'instant.</div>';return}
 const par={};for(const{e,l}of F){const c=l.Consigne||'?',p=l.Partie||l.Passage||'?';par[c]=par[c]||{};const o=par[c][p]=par[c][p]||{n:0,non:0,el:new Set()};o.n++;if(l.Compris==='non')o.non++;o.el.add(e.id)}
 $('#x-res').innerHTML=Object.entries(par).map(([c,ps])=>`<div class="card"><h3>${esc(c)}</h3><div class="scroll"><table><thead><tr><th>Partie</th><th>Élèves</th><th>Demandes</th><th>« Pas compris »</th></tr></thead><tbody>${Object.entries(ps).sort((a,b)=>b[1].non-a[1].non).map(([p,o])=>`<tr><td>${esc(p)}</td><td>${o.el.size}</td><td>${o.n}</td><td>${o.non}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}

/* ======================= RÉGLAGES IA ======================= */
async function vReglages(){const c=IA.cfg();
 $('#v-reglages').innerHTML=`<div class="card"><h2 id="t-reglages">⚙️ Moteur de reformulation</h2>
 <div class="profils" role="radiogroup" aria-label="Fournisseur">${[['relais','🛡️','Relais sécurisé (recommandé)','Claude, Albert ou autre, via votre relais : la clé reste sur le serveur.'],['albert','🇫🇷','Albert (clé personnelle)','IA de l\'État. Votre clé est gardée dans ce navigateur.'],['demo','🎭','Démonstration','Exemples prédéfinis, aucune IA.']]
  .map(([k,i,n,d])=>`<button type="button" class="profil" role="radio" data-f="${k}" aria-checked="${c.fournisseur===k}"><span class="ic" aria-hidden="true">${i}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>
 <div id="g-detail"></div></div>
 <div class="card"><h2>🔒 Confidentialité (RGPD)</h2><ul>
  <li>Les consignes, la bibliothèque et les évaluations sont enregistrées <b>sur cet appareil</b> uniquement.</li>
  <li>Les besoins sont choisis comme des besoins d'accessibilité : aucun nom d'élève n'est associé à un profil.</li>
  <li>Avec un moteur d'IA, seul le texte de la situation part vers le fournisseur (voir « ce qui sera envoyé » dans l'éditeur). ReformuBot ne peut pas garantir l'absence de transfert : le fournisseur traite ces textes selon ses conditions.</li>
  <li>L'appli élève n'utilise pas l'IA et ne demande pas de compte. L'identification de l'élève y est facultative.</li>
  <li>La lecture audio utilise la voix du navigateur, sans envoi. La dictée vocale (Chrome) passe par les serveurs de Google : elle est facultative.</li></ul></div>
 <div class="card"><h2>🧠 Prompt système</h2><details><summary>Afficher le prompt système envoyé au moteur</summary><div class="pre">${esc(IA.SYSTEME)}</div></details></div>`;
 $$('#v-reglages [data-f]').forEach(b=>b.onclick=()=>{IA.enregistrer({fournisseur:b.dataset.f});majPill();vReglages()});
 const z=$('#g-detail');
 if(c.fournisseur==='relais')z.innerHTML=`<h3>Relais sécurisé</h3><p class="muted">Le relais est un petit service (Cloudflare Worker, gratuit) qui garde la clé de l'API d'IA. Voir le guide « relais/README.md » du dépôt. Une même adresse peut servir à toute l'équipe EPS.</p>
  <label class="l" for="g-url">Adresse du relais</label><input id="g-url" value="${esc(c.relais.url)}" placeholder="https://reformubot-relais.votre-compte.workers.dev" inputmode="url">
  <label class="l" for="g-code">Code d'accès (si le relais en demande un)</label><input id="g-code" type="password" value="${esc(c.relais.code)}" autocomplete="off">
  <label class="row" style="margin-top:10px"><input type="checkbox" id="g-part" ${c.partage.actif?'checked':''}> Partage par lien court (nécessite le stockage KV sur le relais) · durée : <select id="g-jours" style="width:auto">${[1,7,30,90].map(j=>`<option value="${j}" ${c.partage.jours===j?'selected':''}>${j} jour${j>1?'s':''}</option>`).join('')}</select></label>
  <div class="row" style="margin-top:10px"><button class="btn" id="g-ok">Enregistrer</button><button class="btn sec" id="g-test">🔌 Tester la connexion</button></div><div id="g-msg" role="status"></div>`;
 else if(c.fournisseur==='albert')z.innerHTML=`<h3>Albert (clé personnelle)</h3><p class="muted">Créez une clé sur le <a href="https://albert.playground.etalab.gouv.fr/" target="_blank" rel="noopener">Playground Albert</a> (connexion ProConnect), page « API Keys ». La clé reste dans ce navigateur : elle n'est jamais dans le code, ni dans les consignes partagées. Pour une équipe, préférez le relais sécurisé.</p>
  <label class="l" for="g-cle">Clé d'API Albert</label><input id="g-cle" type="password" value="${esc(c.albert.cle)}" autocomplete="off" placeholder="sk-…">
  <label class="l" for="g-mod">Modèle</label><select id="g-mod">${IA.ALBERT_MODELES.map(([k,l])=>`<option value="${k}" ${c.albert.modele===k?'selected':''}>${esc(l)}</option>`).join('')}${IA.ALBERT_MODELES.some(x=>x[0]===c.albert.modele)?'':`<option selected>${esc(c.albert.modele)}</option>`}</select>
  <label class="row" style="margin-top:8px"><input type="checkbox" id="g-memo" ${c.albert.memo?'checked':''}> Mémoriser la clé sur cet appareil (sinon, effacée à la fermeture de l'onglet)</label>
  <div class="row" style="margin-top:10px"><button class="btn" id="g-ok">Enregistrer</button><button class="btn sec" id="g-test">🔌 Tester</button><button class="btn ko" id="g-del">Effacer la clé</button></div><div id="g-msg" role="status"></div>`;
 else z.innerHTML=`<p class="info">🎭 Mode démonstration : la génération n'utilise aucune IA. Les 10 exemples prédéfinis (sprint de 30 m et attaque à 3 contre 2, un par besoin) s'affichent comme des exemples. Vous pouvez toujours rédiger les versions adaptées vous-même, les partager et les tester.</p>`;
 const msg=t=>$('#g-msg').innerHTML=t;
 if(c.fournisseur==='relais'){$('#g-ok').onclick=()=>{IA.enregistrer({relais:{url:$('#g-url').value.trim().replace(/\/+$/,''),code:$('#g-code').value},partage:{actif:$('#g-part').checked,jours:+$('#g-jours').value}});majPill();msg('<p>✅ Enregistré.</p>')};
  $('#g-test').onclick=e=>occupe(e.target,'Test…',async()=>{try{const j=await IA.testerRelais($('#g-url').value.trim(),$('#g-code').value);msg(`<p>✅ Relais joignable : ${esc(j.fournisseur)}${j.modele?' · '+esc(j.modele):''}${j.partage?' · partage par lien court disponible':''}.</p>`)}catch(x){msg(`<p class="alerte">❌ ${esc(x.message)}</p>`)}})}
 if(c.fournisseur==='albert'){const lu=()=>({cle:$('#g-cle').value.trim(),modele:$('#g-mod').value,memo:$('#g-memo').checked,base:c.albert.base});
  $('#g-ok').onclick=()=>{IA.enregistrer({albert:lu()});majPill();msg('<p>✅ Enregistré.</p>')};$('#g-del').onclick=()=>{IA.oublierAlbert();$('#g-cle').value='';majPill();msg('<p>Clé effacée de cet appareil.</p>')};
  $('#g-test').onclick=e=>occupe(e.target,'Test…',async()=>{try{const L=await IA.modelesAlbert(lu());msg(`<p>✅ Clé acceptée. ${L.length} modèle(s) disponible(s).</p>`)}catch(x){msg(`<p class="alerte">❌ ${esc(x.message)}</p>`)}})}}

/* ======================= DÉMARRAGE ======================= */
(async()=>{majPill();await migrer();await chargerPerso();route()})();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
