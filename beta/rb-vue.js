/* rb-vue.js — affichage de la version élève d'une consigne + « Est-ce que j'ai compris ? » (identique dans les applis Prof et Élève).
   Utilisé par l'appli élève, et par l'appli prof pour l'aperçu, la projection en classe et l'export PDF.
   Accessibilité : navigation au clavier, rôles et libellés ARIA, zone aria-live pour les réponses, aucune information par la couleur seule,
   taille du texte réglable, contraste renforcé, lecture audio phrase par phrase. La vérification accompagne la compréhension : elle ne note pas. */
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const O=window.RBO,V=window.RBV,D=window.RBD;

/* ---------- Libellés de l'interface traduits (affichés sous le français quand une langue est choisie) ---------- */
const T={
 objectif:{en:'Goal',es:'Objetivo',ar:'الهدف',pt:'Objetivo',de:'Ziel',it:'Obiettivo',uk:'Мета',tr:'Hedef'},
 consigne:{en:'Instructions',es:'Consigna',ar:'التعليمات',pt:'Instrução',de:'Aufgabe',it:'Consegna',uk:'Завдання',tr:'Talimat'},
 etapes:{en:'Steps',es:'Pasos',ar:'الخطوات',pt:'Passos',de:'Schritte',it:'Passaggi',uk:'Кроки',tr:'Adımlar'},
 schema:{en:'Diagram',es:'Esquema',ar:'رسم توضيحي',pt:'Esquema',de:'Skizze',it:'Schema',uk:'Схема',tr:'Şema'},
 mots:{en:'Key words',es:'Palabras clave',ar:'كلمات مهمة',pt:'Palavras importantes',de:'Wichtige Wörter',it:'Parole importanti',uk:'Важливі слова',tr:'Önemli kelimeler'},
 criteres:{en:'How I know I succeeded',es:'Cómo sé que lo he logrado',ar:'كيف أعرف أنني نجحت',pt:'Como sei que consegui',de:'Woran ich erkenne, dass es geklappt hat',it:'Come so di esserci riuscito',uk:'Як я знаю, що вдалося',tr:'Başardığımı nasıl anlarım'},
 conseils:{en:'Tips',es:'Consejos',ar:'نصائح',pt:'Dicas',de:'Tipps',it:'Consigli',uk:'Поради',tr:'İpuçları'},
 securite:{en:'Safety',es:'Seguridad',ar:'السلامة',pt:'Segurança',de:'Sicherheit',it:'Sicurezza',uk:'Безпека',tr:'Güvenlik'},
 defis:{en:'Challenge',es:'Reto',ar:'تحدٍّ',pt:'Desafio',de:'Herausforderung',it:'Sfida',uk:'Виклик',tr:'Meydan okuma'},
 ecouter:{en:'Listen',es:'Escuchar',ar:'استمع',pt:'Ouvir',de:'Anhören',it:'Ascolta',uk:'Слухати',tr:'Dinle'},
 pascompris:{en:'I don\'t understand',es:'No entiendo',ar:'لا أفهم',pt:'Não percebo',de:'Ich verstehe nicht',it:'Non capisco',uk:'Я не розумію',tr:'Anlamadım'},
 compris:{en:'Did I understand?',es:'¿Lo he entendido?',ar:'هل فهمت؟',pt:'Será que percebi?',de:'Habe ich es verstanden?',it:'Ho capito?',uk:'Чи я зрозумів?',tr:'Anladım mı?'},
 suivant:{en:'Next',es:'Siguiente',ar:'التالي',pt:'Seguinte',de:'Weiter',it:'Avanti',uk:'Далі',tr:'Sonraki'},
 precedent:{en:'Back',es:'Anterior',ar:'السابق',pt:'Anterior',de:'Zurück',it:'Indietro',uk:'Назад',tr:'Önceki'},
 reessayer:{en:'Try again',es:'Intentar de nuevo',ar:'حاول مرة أخرى',pt:'Tentar outra vez',de:'Nochmal versuchen',it:'Riprova',uk:'Спробувати ще',tr:'Tekrar dene'},
 revoir:{en:'See the instructions again',es:'Ver la consigna otra vez',ar:'أعد قراءة التعليمات',pt:'Rever a instrução',de:'Aufgabe nochmal ansehen',it:'Rivedi la consegna',uk:'Переглянути завдання',tr:'Talimatı tekrar gör'},
 francais:{en:'Back to French',es:'Volver al francés',ar:'العودة إلى الفرنسية',pt:'Voltar ao francês',de:'Zurück zu Französisch',it:'Torna al francese',uk:'Повернутися до французької',tr:'Fransızcaya dön'},
 etape:{en:'Step',es:'Paso',ar:'الخطوة',pt:'Passo',de:'Schritt',it:'Passaggio',uk:'Крок',tr:'Adım'}
};
const tr=(k,l)=>l&&l!=='fr'&&T[k]&&T[k][l]?T[k][l]:'';
const lib=(fr,k,l)=>{const t=tr(k,l),L=l&&D.langue(l);return esc(fr)+(t?` <span class="rv-tl" lang="${l}" dir="${L?L.dir:'ltr'}">· ${esc(t)}</span>`:'')};

/* ---------- Rendu ---------- */
const V2={};
/* opt : {mode:'eleve'|'apercu'|'projection'|'impression', reglages:{taille,contraste,vitesse,langue,etapeParEtape}, onReglages(r), onLog(o), qr:'html'} */
V2.afficher=function(el,c,opt){opt=opt||{};const A=Object.assign({},c.affichage||{});
 const R=Object.assign({taille:A.taille||1,contraste:!!A.contraste,vitesse:A.vitesse||0.95,langue:A.langue||'',etapeParEtape:!!A.etapeParEtape},opt.reglages||{});
 let etapeCour=0;const nbE=(c.etapes||[]).length,imp=opt.mode==='impression';
 const trad=()=>R.langue&&R.langue!=='fr'&&c.traductions&&c.traductions[R.langue]?c.traductions[R.langue]:null;
 const langues=Object.keys(c.traductions||{}).filter(D.langue);
 function sauver(){opt.onReglages&&opt.onReglages(Object.assign({},R))}
 function appliquer(){el.classList.toggle('rv-contraste',!!R.contraste);el.dataset.taille=R.taille;O.vitesse=R.vitesse}
 /* Texte français + traduction éventuelle */
 const bloc=(fr,t,cls)=>{const Tt=trad(),L=Tt&&D.langue(R.langue);
  return Tt&&t?`<div class="${cls||''} rv-bi"><div class="rv-tr" lang="${R.langue}" dir="${L.dir}">${esc(t)}</div><div class="rv-fr" lang="fr">${esc(fr)}</div></div>`:`<div class="${cls||''}" lang="fr">${esc(fr)}</div>`};
 const phrasesFR=t=>O.phrases(t).map(p=>`<span class="rv-ph" tabindex="0" role="button" aria-label="Réécouter : ${esc(p)}">${esc(p)}</span>`).join(' ');
 const hp=(texte,lang,lab)=>O.voixDispo&&!imp?`<button type="button" class="rv-hp" data-dire="${esc(texte)}" data-lang="${esc(lang||'fr-FR')}" aria-label="${esc(lab||'Écouter')}" title="${esc(lab||'Écouter')}">🔊</button>`:'';
 const voixL=()=>{const L=trad()&&D.langue(R.langue);return L?L.voix:'fr-FR'};
 const sec=(id,ic,k,titre,corps,extra)=>corps?`<section class="rv-sec rv-s-${id}" aria-labelledby="rv-h-${id}"><h2 id="rv-h-${id}"><span aria-hidden="true">${ic}</span> ${lib(titre,k,R.langue)}${extra||''}</h2>${corps}</section>`:'';
 const liste=(fr,t)=>fr&&fr.length?`<ul class="rv-liste">${fr.map((x,i)=>`<li>${bloc(x,t&&t[i])}</li>`).join('')}</ul>`:'';
 function etapeHTML(e,i){const Tt=trad(),t=Tt&&Tt.etapes&&Tt.etapes[i],p=e.picto||V.pictoAuto(e.texte),img=c.images&&c.images['etape'+i];
  return`<li class="rv-etape" data-i="${i}"><div class="rv-num" aria-hidden="true">${i+1}</div><div class="rv-ec">
   <div class="rv-et">${p?`<span class="rv-pi">${V.picto(p,40)}</span>`:''}${bloc(e.texte,t,'rv-txt')}${hp(t||e.texte,t?voixL():'fr-FR','Écouter l\'étape '+(i+1))}</div>
   ${e.repere?`<p class="rv-rep"><span aria-hidden="true">📍</span> ${esc(e.repere)}</p>`:''}
   ${img?`<figure><img src="${esc(img.src)}" alt="${esc(img.alt||'Illustration de l\'étape '+(i+1))}"></figure>`:''}
   ${imp?(e.simple?`<p class="rv-alt">Autrement dit : ${esc(e.simple)}</p>`:''):`<div class="rv-aide" data-i="${i}" aria-live="polite"></div><button type="button" class="rv-pc" data-i="${i}"><span aria-hidden="true">🤔</span> ${lib('Je ne comprends pas cette étape','pascompris',R.langue)}</button>`}</div></li>`}
 function rendre(){appliquer();const Tt=trad(),L=Tt&&D.langue(R.langue);
  const barre=imp?'':`<div class="rv-barre" role="toolbar" aria-label="Réglages de lecture">
   ${O.voixDispo?`<button type="button" class="rv-b rv-tout" aria-label="Écouter toute la consigne">🔊 <span>Écouter</span></button><button type="button" class="rv-b rv-stop" aria-label="Arrêter la lecture">⏹</button>
   <label class="rv-sel"><span class="rv-sr">Vitesse de lecture</span><select class="rv-vit" aria-label="Vitesse de lecture"><option value="0.7">🐢 Lente</option><option value="0.95">Normale</option><option value="1.15">🐇 Rapide</option></select></label>`:''}
   <button type="button" class="rv-b rv-taille" aria-label="Aa : taille du texte ${R.taille} sur 3">Aa</button>
   <button type="button" class="rv-b rv-ctr" aria-pressed="${R.contraste}" aria-label="Contraste renforcé">◐ <span>Contraste</span></button>
   ${nbE>1?`<button type="button" class="rv-b rv-pap" aria-pressed="${R.etapeParEtape}" aria-label="1 par 1 : étapes une par une">👣 <span>1 par 1</span></button>`:''}
   ${langues.length?`<label class="rv-sel"><span class="rv-sr">Langue</span><select class="rv-lang" aria-label="Langue de la consigne"><option value="">🇫🇷 Français</option>${langues.map(l=>{const x=D.langue(l);return`<option value="${l}" ${R.langue===l?'selected':''}>${x.drapeau} ${esc(x.natif)}</option>`}).join('')}</select></label>`:''}
  </div>`;
  const sch=c.schema?`<div class="rv-sch">${A.schemaMasque&&!imp?`<p class="rv-desc">${esc(c.descriptionSchema||V.decrire(c.schema))}</p><details><summary>Afficher le schéma</summary>${V.schemaSVG(c.schema)}<p class="rv-leg">${esc(V.legende(c.schema))}</p></details>`
   :`${V.schemaSVG(c.schema)}<p class="rv-leg">${esc(V.legende(c.schema))}</p><details ${imp?'open':''}><summary>Description du schéma</summary><p class="rv-desc">${esc(c.descriptionSchema||V.decrire(c.schema))} ${hp(c.descriptionSchema||V.decrire(c.schema),'fr-FR','Écouter la description du schéma')}</p></details>`}</div>`:'';
  const E=c.etapes||[],pap=R.etapeParEtape&&!imp&&nbE>1;
  const etapes=E.length?`${pap?`<p class="rv-prog" aria-live="polite">${lib('Étape','etape',R.langue)} ${etapeCour+1} / ${nbE}</p>`:''}<ol class="rv-etapes">${(pap?[E[etapeCour]]:E).map((e,j)=>etapeHTML(e,pap?etapeCour:j)).join('')}</ol>
   ${pap?`<div class="rv-nav"><button type="button" class="rv-b rv-prec" ${etapeCour?'':'disabled'}>◀ ${lib('Précédent','precedent',R.langue)}</button><button type="button" class="rv-b rv-suiv" ${etapeCour<nbE-1?'':'disabled'}>${lib('Suivant','suivant',R.langue)} ▶</button></div>`:''}`:'';
  const mots=(c.mots||[]).length?`<dl class="rv-mots">${c.mots.map(m=>{const tm=Tt&&(Tt.mots||[]).find(x=>D.str(x.mot).toLowerCase()===m.mot.toLowerCase()),p=m.picto||V.pictoAuto(m.mot);
    return`<div class="rv-mot"><dt>${p?V.picto(p,30):''} <b>${esc(m.mot)}</b>${tm&&tm.trad?` <span lang="${R.langue}" dir="${L.dir}" class="rv-trm">(${esc(tm.trad)})</span>`:''}${hp(m.mot+'. '+m.def,'fr-FR','Écouter : '+m.mot)}</dt><dd>${bloc(m.def,tm&&tm.def)}</dd></div>`}).join('')}</dl>`:'';
  el.innerHTML=`${barre}<article class="rv-doc" ${Tt?`data-langue="${R.langue}"`:''}>
   <header class="rv-tete"><p class="rv-apsa">${esc(c.apsa||'EPS')}</p><h1 class="rv-titre">${Tt&&Tt.titre?`<span lang="${R.langue}" dir="${L.dir}">${esc(Tt.titre)}</span><br><small lang="fr">${esc(c.titre)}</small>`:esc(c.titre||'Consigne')}</h1>
    ${Tt?`<button type="button" class="rv-b rv-fr-btn">🇫🇷 ${esc(tr('francais',R.langue))} · Revenir au français</button>`:''}</header>
   <div class="rv-vivant rv-sr" aria-live="polite"></div>
   ${(c.securite||[]).length&&A.securiteDabord?sec('securite','⚠️','securite','Sécurité',liste(c.securite,Tt&&Tt.securite)):''}
   ${sec('objectif','🎯','objectif','Ton objectif',c.objectif?bloc(c.objectif,'','rv-obj'):'')}
   ${A.schemaDabord?sec('schema','🗺️','schema','Le schéma',sch):''}
   ${sec('consigne','📋','consigne','La consigne',Tt&&Tt.consigne?bloc(c.consigne,Tt.consigne,'rv-cons'):`<p class="rv-cons" lang="fr">${imp?esc(c.consigne):phrasesFR(c.consigne)}</p>`,hp(Tt&&Tt.consigne||c.consigne,Tt&&Tt.consigne?voixL():'fr-FR','Écouter la consigne'))}
   ${sec('etapes','👣','etapes','Les étapes',etapes)}
   ${A.schemaDabord?'':sec('schema','🗺️','schema','Le schéma',sch)}
   ${sec('mots','📖','mots','Les mots importants',mots)}
   ${sec('criteres','✅','criteres','J\'ai réussi si…',liste(c.criteres,Tt&&Tt.criteres))}
   ${sec('conseils','💡','conseils','Conseils',liste(c.conseils,Tt&&Tt.conseils))}
   ${(c.securite||[]).length&&!A.securiteDabord?sec('securite','⚠️','securite','Sécurité',liste(c.securite,Tt&&Tt.securite)):''}
   ${sec('defis','🚀','defis','Défi en plus',liste(c.defis,Tt&&Tt.defis))}
   ${imp&&opt.qr?`<section class="rv-sec rv-s-qr">${opt.qr}</section>`:''}
   ${imp?'':`<div class="rv-fin"><button type="button" class="rv-verif"><span aria-hidden="true">🤔</span> EST-CE QUE J'AI COMPRIS ?${tr('compris',R.langue)?`<small lang="${R.langue}">${esc(tr('compris',R.langue))}</small>`:''}</button>
    <div class="rv-check" hidden></div><button type="button" class="rv-b rv-haut">🔁 ${lib('Revoir la consigne','revoir',R.langue)}</button></div>`}
  </article>`;
  lier()}
 const dire=(t,lang)=>O.lire([{texte:t,lang}],{vitesse:R.vitesse});
 function toutLire(){const Tt=trad(),l=voixL(),m=[];const add=(fr,t)=>{if(t)m.push({texte:t,lang:l});else if(fr)m.push({texte:fr,lang:'fr-FR'})};
  add(c.titre,Tt&&Tt.titre);if(c.objectif)add('Ton objectif : '+c.objectif);(c.securite||[]).length&&A.securiteDabord&&add('Sécurité : '+c.securite.join('. '),Tt&&Tt.securite&&Tt.securite.join('. '));
  for(const p of O.phrases(c.consigne))m.push({texte:p,lang:'fr-FR'});if(Tt&&Tt.consigne)m.push({texte:Tt.consigne,lang:l});
  (c.etapes||[]).forEach((e,i)=>add('Étape '+(i+1)+' : '+e.texte+(e.repere?'. Repère : '+e.repere:''),Tt&&Tt.etapes&&Tt.etapes[i]));
  if(c.schema)m.push({texte:c.descriptionSchema||V.decrire(c.schema),lang:'fr-FR'});
  if((c.criteres||[]).length)add('Tu as réussi si : '+c.criteres.join('. '),Tt&&Tt.criteres&&Tt.criteres.join('. '));
  if((c.securite||[]).length&&!A.securiteDabord)add('Sécurité : '+c.securite.join('. '),Tt&&Tt.securite&&Tt.securite.join('. '));
  if((c.defis||[]).length)add('Défi en plus : '+c.defis.join('. '),Tt&&Tt.defis&&Tt.defis.join('. '));
  const phs=[...el.querySelectorAll('.rv-ph')];
  O.lire(m,{vitesse:R.vitesse,onMorceau:(i,x)=>{phs.forEach(p=>p.classList.toggle('lu',p.textContent===x.texte))},onFin:()=>phs.forEach(p=>p.classList.remove('lu'))})}
 function lier(){const q=s=>el.querySelector(s);
  el.querySelectorAll('[data-dire]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();dire(b.dataset.dire,b.dataset.lang)});
  el.querySelectorAll('.rv-ph').forEach(p=>{p.onclick=()=>dire(p.textContent,'fr-FR');p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();p.click()}}});
  if(q('.rv-tout'))q('.rv-tout').onclick=toutLire;if(q('.rv-stop'))q('.rv-stop').onclick=()=>O.stop();
  if(q('.rv-vit')){const s=q('.rv-vit');s.value=String([0.7,0.95,1.15].reduce((a,b)=>Math.abs(b-R.vitesse)<Math.abs(a-R.vitesse)?b:a));s.onchange=()=>{R.vitesse=+s.value;O.vitesse=R.vitesse;sauver()}}
  if(q('.rv-taille'))q('.rv-taille').onclick=()=>{R.taille=R.taille%3+1;sauver();rendre();el.querySelector('.rv-taille').focus()};
  if(q('.rv-ctr'))q('.rv-ctr').onclick=()=>{R.contraste=!R.contraste;sauver();rendre();el.querySelector('.rv-ctr').focus()};
  if(q('.rv-pap'))q('.rv-pap').onclick=()=>{R.etapeParEtape=!R.etapeParEtape;etapeCour=0;sauver();rendre();el.querySelector('.rv-pap').focus()};
  if(q('.rv-lang'))q('.rv-lang').onchange=e=>{R.langue=e.target.value;sauver();rendre();el.querySelector('.rv-lang').focus()};
  if(q('.rv-fr-btn'))q('.rv-fr-btn').onclick=()=>{R.langue='';sauver();rendre()};
  if(q('.rv-prec'))q('.rv-prec').onclick=()=>{etapeCour--;rendre();focusEtape()};if(q('.rv-suiv'))q('.rv-suiv').onclick=()=>{etapeCour++;rendre();focusEtape()};
  el.querySelectorAll('.rv-pc').forEach(b=>{let n=0;b.onclick=()=>{const i=+b.dataset.i,e=c.etapes[i],z=el.querySelector(`.rv-aide[data-i="${i}"]`);n++;
   const niv=[e.simple&&['Dit autrement',e.simple],e.exemple&&['Par exemple',e.exemple],e.repere&&n>2&&['Repère',e.repere]].filter(Boolean);
   const x=niv[n-1];opt.onLog&&opt.onLog({partie:'Étape '+(i+1),aide:x?x[0]:'prof',compris:'non',type:'je ne comprends pas'});
   if(x){z.insertAdjacentHTML('beforeend',`<p class="rv-alt"><b>${esc(x[0])} :</b> ${esc(x[1])} ${hp(x[1],'fr-FR','Écouter')}</p>`);z.querySelectorAll('[data-dire]').forEach(bb=>bb.onclick=()=>dire(bb.dataset.dire,'fr-FR'));dire(x[1],'fr-FR')}
   else{z.insertAdjacentHTML('beforeend','<p class="rv-alt rv-prof"><span aria-hidden="true">🙋</span> Lève la main : ton prof ou un camarade va te montrer. C\'est normal de demander !</p>');b.disabled=true}}});
  if(q('.rv-verif'))q('.rv-verif').onclick=()=>{const z=q('.rv-check');z.hidden=false;V2.verifier(z,c,{langue:R.langue,vitesse:R.vitesse,onLog:opt.onLog,onRevoir:()=>{el.scrollIntoView({behavior:'smooth'});(el.querySelector('.rv-titre')||el).focus?.()}});z.scrollIntoView({behavior:'smooth',block:'start'})};
  if(q('.rv-haut'))q('.rv-haut').onclick=()=>{const t=el.querySelector('.rv-titre');t.setAttribute('tabindex','-1');t.focus();el.scrollIntoView({behavior:'smooth'})}}
 function focusEtape(){const e=el.querySelector('.rv-etape .rv-txt');if(e){e.setAttribute('tabindex','-1');e.focus()}}
 rendre();
 return{reglages:()=>Object.assign({},R),rendre,arreter:()=>O.stop()}};

/* ---------- Vérification de la compréhension ---------- */
const POOL=['sauter','lancer','attendre','roulade','tapis','volant','plot','courir','passer','frapper'];
function melanger(a,graine){const r=a.slice();let s=graine||7;for(let i=r.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r}
V2.questionsAuto=function(c){const E=c.etapes||[],Q=[];
 if(E.length>=2){const ch=melanger([0,1,E.length-1].filter((v,i,a)=>a.indexOf(v)===i),E.length);Q.push({id:'auto-1',type:'qcm',question:'Que dois-tu faire en premier ?',choix:ch.map(i=>({texte:E[i].texte})),bonne:ch.indexOf(0),cible:'etape:1',auto:true})}
 const p0=E[0]&&(E[0].picto||V.pictoAuto(E[0].texte));
 if(p0){const autres=POOL.filter(p=>p!==p0&&!E.some(e=>(e.picto||V.pictoAuto(e.texte))===p)).slice(0,2),ch=melanger([p0,...autres],3);
  Q.push({id:'auto-img',type:'image',question:'Quelle image montre ce que tu fais en premier ?',choix:ch.map(p=>({picto:p,texte:V.nomPicto(p)})),bonne:ch.indexOf(p0),cible:'etape:1',auto:true})}
 if((c.criteres||[]).length)Q.push({id:'auto-crit',type:'courte',question:'Comment sais-tu que tu as réussi ?',attendus:[],cible:'criteres',auto:true});
 if(E.length>=3){const ch=melanger([1,2,0],5);Q.push({id:'auto-2',type:'qcm',question:`Après « ${E[0].texte} », que fais-tu ?`,choix:ch.map(i=>({texte:E[i].texte})),bonne:ch.indexOf(1),cible:'etape:2',auto:true})}
 if(c.objectif)Q.push({id:'auto-obj',type:'courte',question:'Quel est ton objectif ?',attendus:[],cible:'objectif',auto:true});
 return Q};
function texteCible(c,cible){if(/^etape:\d+/.test(cible)){const e=(c.etapes||[])[+cible.split(':')[1]-1];return e?e.texte+' '+(e.simple||''):''}
 if(cible==='criteres')return(c.criteres||[]).join(' ');if(cible==='objectif')return c.objectif||'';if(cible==='securite')return(c.securite||[]).join(' ');return c.consigne||''}
function nomCible(c,cible){if(/^etape:\d+/.test(cible))return'l\'étape '+cible.split(':')[1];return{criteres:'ce qui montre que tu as réussi',objectif:'ton objectif',securite:'les règles de sécurité',consigne:'la consigne'}[cible]||'la consigne'}
/* Réponse courte : on cherche les mots importants attendus (ou ceux du passage visé) dans la réponse de l'élève */
V2.evaluerCourte=function(c,q,rep){const m=new Set(O.mots(rep));if(!m.size)return false;
 const att=(q.attendus&&q.attendus.length?q.attendus:O.mots(texteCible(c,q.cible))).map(a=>O.mots(a)).flat();if(!att.length)return m.size>0;
 let n=0;for(const a of new Set(att))if(m.has(a)||[...m].some(w=>w.length>3&&a.length>3&&(w.startsWith(a)||a.startsWith(w))))n++;
 return n>=Math.min(q.attendus&&q.attendus.length?1:2,new Set(att).size)};
/* Partie à revoir : seulement celle qui pose problème, dite autrement */
V2.remediation=function(c,q){const cb=q.cible||'consigne',o=[];if(q.aide)o.push(['Explication',q.aide]);
 if(/^etape:\d+/.test(cb)){const i=+cb.split(':')[1]-1,e=(c.etapes||[])[i];if(e){o.push(['Étape '+(i+1),e.texte]);if(e.simple)o.push(['Dit autrement',e.simple]);if(e.exemple)o.push(['Par exemple',e.exemple]);if(e.repere)o.push(['Repère',e.repere])}}
 else if(cb==='criteres')(c.criteres||[]).forEach(x=>o.push(['Tu as réussi si',x]));else if(cb==='objectif'){o.push(['Ton objectif',c.objectif||''])}
 else if(cb==='securite')(c.securite||[]).forEach(x=>o.push(['Sécurité',x]));else o.push(['La consigne',c.consigne||'']);
 return o.filter(x=>x[1])};
V2.verifier=function(el,c,opt){opt=opt||{};const prof=(c.questions||[]).map(D.normaliserQuestion).filter(Boolean),auto=V2.questionsAuto(c);
 const toutes=[...prof,...auto.filter(a=>!prof.some(p=>p.cible===a.cible&&p.type===a.type))];let tour=0,aRevoir=[],deja=new Set();
 const dire=t=>O.lire([{texte:t,lang:'fr-FR'}],{vitesse:opt.vitesse||O.vitesse});
 if(!toutes.length){el.innerHTML='<p>Pas encore de question pour cette consigne. Explique la consigne à un camarade avec tes mots !</p>';return}
 function choisir(){let L=[];if(aRevoir.length){for(const cb of aRevoir){const x=toutes.find(q=>q.cible===cb&&!deja.has(q.id))||toutes.find(q=>q.cible===cb);if(x&&!L.includes(x))L.push(x)}}
  for(const q of toutes)if(L.length<2&&!deja.has(q.id)&&!L.includes(q))L.push(q);if(L.length<2)for(const q of toutes)if(L.length<2&&!L.includes(q))L.push(q);
  L=L.slice(0,2);L.forEach(q=>deja.add(q.id));return L}
 function poser(){tour++;const L=choisir(),rep=new Array(L.length);
  el.innerHTML=`<h2 class="rv-ck-t" tabindex="-1">🤔 Est-ce que j'ai compris ?</h2><p class="rv-ck-i">Ce n'est pas une note : c'est pour t'aider à bien démarrer.</p>
   ${L.map((q,k)=>`<fieldset class="rv-q" data-k="${k}"><legend>${L.length>1?`<span class="rv-qn">Question ${k+1}</span> `:''}${esc(q.question)} ${O.voixDispo?`<button type="button" class="rv-hp" data-q="${k}" aria-label="Écouter la question">🔊</button>`:''}</legend>
    ${q.type==='courte'?`<div class="rv-court"><label class="rv-sr" for="rv-r${tour}-${k}">Ta réponse</label><input id="rv-r${tour}-${k}" class="rv-rep-in" autocomplete="off" placeholder="Écris ta réponse avec tes mots…">${O.dicteeDispo?`<button type="button" class="rv-b rv-mic" data-k="${k}" aria-label="Répondre à l'oral">🎤</button>`:''}</div>`
    :`<div class="rv-choix ${q.type==='image'?'rv-img':''}" role="radiogroup">${q.choix.map((ch,j)=>`<label class="rv-ch"><input type="radio" name="rv-q${tour}-${k}" value="${j}"><span>${q.type==='image'&&ch.picto?V.picto(ch.picto,64,ch.texte):''}<span class="${q.type==='image'?'rv-sr':''}">${esc(ch.texte)}</span></span></label>`).join('')}</div>`}</fieldset>`).join('')}
   <button type="button" class="rv-verif rv-valider">Valider mes réponses</button><div class="rv-bilan" aria-live="polite"></div>`;
  el.querySelector('.rv-ck-t').focus();
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=L[+b.dataset.q];dire(q.question+(q.type!=='courte'?'. '+q.choix.map((x,j)=>'Réponse '+(j+1)+' : '+x.texte).join('. '):''))});
  el.querySelectorAll('.rv-mic').forEach(b=>b.onclick=()=>{const inp=b.parentNode.querySelector('input');b.classList.add('on');b.setAttribute('aria-label','Je t\'écoute');
   const r=O.dictee(t=>{inp.value=t},()=>{b.classList.remove('on');b.setAttribute('aria-label','Répondre à l\'oral')});if(!r)b.classList.remove('on')});
  el.querySelector('.rv-valider').onclick=()=>{const res=L.map((q,k)=>{const f=el.querySelector(`.rv-q[data-k="${k}"]`);
    if(q.type==='courte'){const v=f.querySelector('input').value.trim();return{q,repondu:!!v,ok:!!v&&V2.evaluerCourte(c,q,v),rep:v}}
    const x=f.querySelector('input:checked');return{q,repondu:!!x,ok:!!x&&+x.value===q.bonne,rep:x?q.choix[+x.value].texte:''}});
   if(res.some(r=>!r.repondu)){el.querySelector('.rv-bilan').innerHTML='<p class="rv-warn">Réponds à toutes les questions (à l\'écrit, à l\'oral ou en choisissant).</p>';return}
   bilan(res)}}
 function bilan(res){aRevoir=[...new Set(res.filter(r=>!r.ok).map(r=>r.q.cible))];
  const etiq=cb=>/^etape:\d+/.test(cb)?'Étape '+cb.split(':')[1]:{criteres:'Critères de réussite',objectif:'Objectif',securite:'Sécurité',consigne:'Consigne'}[cb]||'Consigne';
  for(const r of res)opt.onLog&&opt.onLog({partie:etiq(r.q.cible),compris:r.ok?'oui':'non',type:'vérification '+r.q.type});
  el.querySelectorAll('input,.rv-valider,.rv-mic').forEach(x=>x.disabled=true);
  res.forEach((r,k)=>{const f=el.querySelector(`.rv-q[data-k="${k}"]`);f.classList.add(r.ok?'ok':'ko');f.insertAdjacentHTML('beforeend',`<p class="rv-fb">${r.ok?'<span aria-hidden="true">✔️</span> Bien compris':'<span aria-hidden="true">↻</span> À revoir ensemble'}</p>`);
   if(r.q.type!=='courte'){const j=r.q.bonne;f.querySelectorAll('.rv-ch')[j]?.classList.add('bonne')}});
  const ok=res.filter(r=>r.ok),ko=res.filter(r=>!r.ok);
  const z=el.querySelector('.rv-bilan');
  z.innerHTML=`${ok.length?`<div class="rv-bien"><h3><span aria-hidden="true">✔️</span> Tu as compris</h3><ul>${ok.map(r=>`<li>${esc(nomCible(c,r.q.cible).replace(/^./,x=>x.toUpperCase()))}</li>`).join('')}</ul></div>`:''}
   ${ko.length?`<div class="rv-revoir"><h3><span aria-hidden="true">↻</span> Regardons ensemble ${esc([...new Set(ko.map(r=>nomCible(c,r.q.cible)))].join(' et '))}</h3>
    ${ko.map(r=>V2.remediation(c,r.q).map(([t,x])=>`<p class="rv-rem"><b>${esc(t)} :</b> ${esc(x)} ${O.voixDispo?`<button type="button" class="rv-hp" data-d="${esc(x)}" aria-label="Écouter">🔊</button>`:''}</p>`).join('')).join('')}</div>`
    :'<p class="rv-bravo"><span aria-hidden="true">🎉</span> Tu peux te mettre au travail !</p>'}
   <div class="rv-nav"><button type="button" class="rv-b rv-re">🔁 ${ko.length?'Réessayer':'Une autre question'}</button><button type="button" class="rv-b rv-rv">📋 Revoir la consigne</button></div>`;
  z.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>dire(b.dataset.d));
  z.querySelector('.rv-re').onclick=poser;z.querySelector('.rv-rv').onclick=()=>opt.onRevoir&&opt.onRevoir();
  const h=z.querySelector('h3,.rv-bravo');if(h){h.setAttribute('tabindex','-1');h.focus()}
  if(ko.length){const t=ko.map(r=>V2.remediation(c,r.q).map(x=>x[0]+' : '+x[1]).join('. ')).join('. ');if(opt.voixAuto)dire(t)}}
 poser()};

/* ---------- Styles de la vue élève ---------- */
const st=document.createElement('style');st.textContent=`
.rv-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
[data-taille="2"]{font-size:1.2rem}[data-taille="3"]{font-size:1.42rem}
.rv-barre{position:sticky;top:0;z-index:20;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;margin:-4px -4px 10px;border-radius:16px;background:var(--bg,#0a1428);border:1px solid var(--bd,#ffffff26)}
.rv-b{min-height:44px;min-width:44px;border:2px solid var(--bd,#ffffff40);background:#ffffff12;color:inherit;border-radius:14px;padding:6px 12px;font:inherit;font-weight:700;cursor:pointer}
.rv-b[aria-pressed="true"]{background:var(--c1,#c8ff2e);color:#111;border-color:var(--c1,#c8ff2e)}.rv-b:disabled{opacity:.45;cursor:default}
.rv-sel select{min-height:44px;border-radius:14px;border:2px solid var(--bd,#ffffff40);background:#0006;color:inherit;font:inherit;padding:4px 8px}
.rv-doc{line-height:1.55}.rv-tete{margin:4px 0 12px}.rv-apsa{margin:0;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.8em;color:var(--c1,#c8ff2e)}
.rv-titre{margin:2px 0 8px;font-size:1.6em;line-height:1.2}.rv-titre small{font-size:.6em;opacity:.8}
.rv-sec{background:var(--glass,#ffffff10);border:1px solid var(--bd,#ffffff26);border-radius:18px;padding:12px 14px;margin:10px 0}
.rv-sec h2{display:flex;align-items:center;gap:8px;font-size:1.08em;margin:0 0 8px;flex-wrap:wrap}.rv-tl{font-weight:600;opacity:.85;font-size:.92em}
.rv-s-securite{border:3px solid #ffb000}.rv-s-securite h2{color:#ffcf4d}.rv-s-objectif .rv-obj{font-weight:700;font-size:1.08em}
.rv-ph{cursor:pointer;border-radius:6px}.rv-ph:hover,.rv-ph:focus{background:#ffffff22;outline:2px solid var(--c1,#c8ff2e)}.rv-ph.lu{background:#ffe06655;outline:2px solid #ffe066}
.rv-etapes{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px}
.rv-etape{display:flex;gap:12px;align-items:flex-start;background:#0002;border-radius:14px;padding:10px}
.rv-num{flex:none;width:2.1em;height:2.1em;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;background:var(--c1,#c8ff2e);color:#111;font-size:1.1em}
.rv-ec{flex:1;min-width:0}.rv-et{display:flex;gap:10px;align-items:flex-start}.rv-et .rv-txt{flex:1;font-weight:600}.rv-pi{color:var(--c1,#c8ff2e)}
.rv-rep{margin:6px 0 0;font-size:.95em}.rv-etape figure{margin:8px 0 0}.rv-etape img{max-width:100%;max-height:240px;border-radius:12px;background:#fff}
.rv-pc{margin-top:8px;border:2px dashed var(--bd,#ffffff55);background:transparent;color:inherit;border-radius:12px;padding:6px 10px;font:inherit;font-size:.92em;cursor:pointer;min-height:44px}
.rv-alt{margin:8px 0 0;padding:8px 10px;border-left:4px solid var(--c1,#c8ff2e);background:#ffffff10;border-radius:8px}.rv-prof{border-left-color:#ffb000}
.rv-hp{flex:none;border:0;background:#ffffff22;color:inherit;border-radius:50%;width:40px;height:40px;cursor:pointer;font-size:1rem}
.rv-prog{font-weight:800;margin:0 0 6px}.rv-nav{display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;margin-top:10px}
.rv-bi .rv-tr{font-weight:700}.rv-bi .rv-fr{font-size:.88em;opacity:.8;margin-top:2px}.rv-bi .rv-fr::before{content:'🇫🇷 '}
.rv-liste{margin:0;padding-left:1.3em}.rv-liste li{margin:4px 0}
.rv-mots{margin:0;display:grid;gap:8px}.rv-mot{background:#0002;border-radius:12px;padding:8px 10px}.rv-mot dt{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.rv-mot dd{margin:4px 0 0}
.rv-sch svg{max-height:420px}.rv-leg{font-size:.9em;margin:6px 0}.rv-sch summary{cursor:pointer;font-weight:700;display:flex;align-items:center;gap:8px;min-height:44px}.rv-desc{margin:6px 0}
.rv-fin{margin:18px 0;display:flex;flex-direction:column;gap:12px;align-items:stretch}
.rv-verif{min-height:64px;border:0;border-radius:20px;padding:12px 18px;font:inherit;font-size:1.2em;font-weight:900;cursor:pointer;color:#111;background:linear-gradient(135deg,var(--c1,#c8ff2e),var(--c3,#ffb347));display:flex;flex-direction:column;align-items:center;gap:2px}
.rv-verif small{font-size:.75em;font-weight:700}
.rv-check{background:var(--glass,#ffffff10);border:2px solid var(--c1,#c8ff2e);border-radius:18px;padding:12px 14px}.rv-ck-t{margin:0 0 4px;font-size:1.2em}.rv-ck-i{margin:0 0 10px;opacity:.85}
.rv-q{border:1px solid var(--bd,#ffffff30);border-radius:14px;margin:0 0 10px;padding:10px}.rv-q legend{font-weight:800;padding:0 4px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rv-q.ok{border:3px solid #3ddc84}.rv-q.ko{border:3px dashed #ffb000}.rv-fb{font-weight:800;margin:6px 0 0}
.rv-choix{display:flex;flex-direction:column;gap:6px}.rv-choix.rv-img{flex-direction:row;flex-wrap:wrap}
.rv-ch{display:flex;align-items:center;gap:8px;border:2px solid var(--bd,#ffffff40);border-radius:12px;padding:8px 10px;cursor:pointer;min-height:44px}
.rv-ch input{width:22px;height:22px;flex:none}.rv-img .rv-ch{flex-direction:column;padding:10px 14px;background:#fff;color:#111}.rv-ch.bonne{border:3px solid #3ddc84}.rv-ch.bonne::after{content:'✔️'}
.rv-ch:has(input:checked){border-color:var(--c1,#c8ff2e);background:#ffffff1a}.rv-img .rv-ch:has(input:checked){background:#fff;outline:4px solid var(--c1,#c8ff2e)}
.rv-court{display:flex;gap:6px}.rv-rep-in{flex:1;min-height:48px;border-radius:12px;border:2px solid var(--bd,#ffffff40);background:#0004;color:inherit;font:inherit;padding:8px 10px}
.rv-mic.on{background:#e0304a;color:#fff}.rv-warn{font-weight:700;color:#ffcf4d}
.rv-bien,.rv-revoir{border-radius:14px;padding:8px 12px;margin:10px 0}.rv-bien{background:#3ddc8422;border:2px solid #3ddc84}.rv-revoir{background:#ffb00022;border:2px dashed #ffb000}
.rv-bien h3,.rv-revoir h3{margin:2px 0 6px;font-size:1.05em}.rv-rem{margin:8px 0;line-height:1.5}.rv-rem .rv-hp{width:34px;height:34px;vertical-align:middle;margin-left:4px}.rv-bravo{font-size:1.2em;font-weight:800}
.rv-contraste{--bg:#000;--tx:#fff;--glass:#000;--bd:#fff;--c1:#ffe600;--c3:#ffe600;background:#000!important;color:#fff!important}
.rv-contraste .rv-sec,.rv-contraste .rv-etape,.rv-contraste .rv-mot,.rv-contraste .rv-check{background:#000;border-color:#fff}
.rv-contraste .rv-alt{background:#000;border-left-color:#ffe600}.rv-contraste .rv-b,.rv-contraste .rv-ch,.rv-contraste .rv-rep-in{border-color:#fff}
.rv-doc :focus-visible,.rv-barre :focus-visible,.rv-check :focus-visible{outline:4px solid #ffe600;outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
@media print{.rv-barre,.rv-fin,.rv-hp,.rv-pc{display:none!important}.rv-sec{break-inside:avoid;border:1.5px solid #333;background:#fff!important;color:#000}.rv-apsa{color:#333}.rv-num{background:#ddd!important;color:#000}.rv-pi{color:#000}.rv-s-securite{border:3px solid #000}.rv-s-securite h2{color:#000}}`;
document.head.appendChild(st);
window.RBVue=V2})();
