/* rb-ia.js — moteur de reformulation de ReformuBot Prof.
   Fournisseurs :
   - « relais »  : relais sécurisé (Cloudflare Worker, dossier relais/) qui garde la clé API côté serveur (Claude d'Anthropic, Albert, ou API compatible OpenAI).
                   C'est la configuration recommandée : aucune clé dans le navigateur ni dans le code.
   - « albert »  : clé Albert personnelle de l'enseignant, gardée dans CE navigateur (jamais dans le code, jamais dans les fiches partagées).
   - « demo »    : exemples prédéfinis, clairement signalés comme tels. Aucune génération n'est simulée.
   Données envoyées : uniquement la situation pédagogique (APSA, objectif, consigne, critères, sécurité, besoins décrits de façon générale, modes, langue).
   Jamais de nom d'élève, jamais de donnée du classeur MesAppsEPS. */
(function(){
const D=window.RBD,V=window.RBV;
const CLE='reformubot.ia',CLE_ALBERT='reformubot.albert';
const lire=k=>{try{return JSON.parse(localStorage.getItem(k)||sessionStorage.getItem(k)||'{}')}catch(e){return{}}};
const IA={};
IA.ALBERT_BASE='https://albert.api.etalab.gouv.fr/v1';
IA.ALBERT_MODELES=[['openweight-medium','Moyen : conseillé'],['openweight-large','Grand : plus fin, plus lent'],['openweight-small','Petit : rapide']];
IA.cfg=function(){const c=lire(CLE),a=lire(CLE_ALBERT);
 return{fournisseur:c.fournisseur||(a.cle?'albert':'demo'),relais:{url:(c.relais&&c.relais.url||'').replace(/\/+$/,''),code:c.relais&&c.relais.code||''},
  partage:{actif:!!(c.partage&&c.partage.actif),jours:+(c.partage&&c.partage.jours)||30},
  albert:{cle:a.cle||'',modele:a.modele||'openweight-medium',base:(a.base||IA.ALBERT_BASE).replace(/\/+$/,''),memo:a.memo!==false}}};
IA.enregistrer=function(c){const cur=IA.cfg();const n=Object.assign({},cur,c);
 localStorage.setItem(CLE,JSON.stringify({fournisseur:n.fournisseur,relais:n.relais,partage:n.partage}));
 if(c.albert){const a=Object.assign({},cur.albert,c.albert);localStorage.removeItem(CLE_ALBERT);sessionStorage.removeItem(CLE_ALBERT);(a.memo===false?sessionStorage:localStorage).setItem(CLE_ALBERT,JSON.stringify(a))}};
IA.oublierAlbert=()=>{localStorage.removeItem(CLE_ALBERT);sessionStorage.removeItem(CLE_ALBERT)};
IA.pret=function(){const c=IA.cfg();return c.fournisseur==='relais'?!!c.relais.url:c.fournisseur==='albert'?!!c.albert.cle:false};
IA.libelle=function(){const c=IA.cfg();if(c.fournisseur==='relais')return c.relais.url?'Relais sécurisé':'Relais non configuré';if(c.fournisseur==='albert')return c.albert.cle?'Albert ('+c.albert.modele+')':'Albert : clé manquante';return'Démonstration'};

/* ---------- Prompt système (cahier des charges, §7) ---------- */
IA.SYSTEME=`Tu es un assistant pédagogique expert de l'Éducation Physique et Sportive.

Ta mission est d'aider un enseignant à rendre ses consignes accessibles à différents profils d'élèves.

Tu dois respecter impérativement les règles suivantes :
1. Conserver l'objectif pédagogique initial.
2. Ne pas modifier arbitrairement les règles de l'activité.
3. Ne pas supprimer une information indispensable à la sécurité.
4. Adapter le vocabulaire et la syntaxe aux besoins identifiés.
5. Ne pas infantiliser les élèves.
6. Ne pas confondre simplification linguistique et simplification systématique de la tâche motrice.
7. Proposer des adaptations cohérentes avec les besoins du profil.
8. Favoriser la compréhension et l'autonomie.
9. Signaler à l'enseignant les informations manquantes ou les éventuelles ambiguïtés.
10. Ne jamais considérer un diagnostic comme une description exhaustive des capacités d'un élève.

Pour chaque reformulation, produire une structure exploitable par l'application.
La consigne doit être compréhensible, concrète, directement utilisable en cours d'EPS et fidèle à l'intention pédagogique de l'enseignant.
En cas d'incompatibilité entre une demande de simplification et une exigence de sécurité, préserver impérativement la sécurité et signaler le problème.

Format : tu t'adresses à l'élève en le tutoyant. Tu réponds UNIQUEMENT par un objet JSON valide, sans texte avant ni après, sans balise markdown.`;

const TERRAINS_AIDE=`Schéma (champ "schema") : coordonnées en MÈTRES, x dans la longueur (de 0 à L), y dans la largeur (de 0 à H), vue de dessus. Terrains et repères exacts :
- "handball" L=40 H=20 : buts en x=0 et x=40 entre y=8,5 et y=11,5 ; zone des 6 m jusqu'à x=6 et x=34 ; ligne des 9 m à x=9 et x=31 ; ligne médiane x=20. Pour une situation sur un demi-terrain, attaquer vers x=40 et ajouter "demi":"droite" au schéma.
- "badminton" L=13,4 H=6,1 : filet en x=6,7 ; lignes de service courtes à x=4,72 et x=8,68 ; couloirs de simple à y=0,46 et y=5,64.
- "volley" L=18 H=9 : filet en x=9 ; lignes d'attaque à x=6 et x=12.
- "piste" L=40 H=6 : 5 couloirs de 1,2 m (centres y=0,6 ; 1,8 ; 3 ; 4,2 ; 5,4) ; départ x=5 ; 30 m = x=35.
- "praticable" L=12 H=12 ; "libre" L=20 H=12.
Éléments : {"type":"joueurA"|"joueurB"|"ballon"|"plot"|"zone"|"texte"|"fleche","x":..,"y":..,"label":"≤12 caractères"} ; flèche : ajouter "x2","y2","nature":"deplacement"|"passe"|"tir"|"course" ; zone : ajouter "w","h". Équipe de l'élève = joueurA, adversaires = joueurB.
Les positions et les déplacements doivent correspondre EXACTEMENT à la situation décrite (nombre de joueurs, côté du but, distances). Si la situation ne se prête pas à un schéma fiable, mets "schema": null.`;

/* ---------- Contenu envoyé (strict nécessaire) ---------- */
IA.demande=function(c){const besoins=(c.profils||[]).map(id=>{const p=D.profil(id),par=c.parametres&&c.parametres[id]||{};
  return{besoin:p.nom+' ('+p.sous+')',objectif:p.objectif,adaptations:p.parametres.filter(([k])=>par[k]!==false).map(([,l])=>l),restitution_attendue:p.restitution,
   ...(id==='dv'&&c.variante?{precision:(p.variantes.find(v=>v[0]===c.variante)||[])[1]}:{}),...(p.prudence?{prudence:p.prudence}:{})}});
 const modes=(c.modes||[]).map(id=>{const m=D.mode(id);return m.nom+' : '+m.desc});
 const L=c.langue&&c.langue!=='fr'&&D.langue(c.langue);
 return{situation:{apsa:c.apsa||'EPS',type:c.typeSituation||'',niveau:c.niveau||'',titre:c.titre||'',objectif_pedagogique:c.objectif||'',consigne_initiale:c.consigneInitiale||'',
   criteres_de_reussite:c.criteresInitiaux||[],contraintes:c.contraintes||[],securite:c.securiteInitiale||[],precisions_enseignant:c.precisions||''},
  besoins_d_accessibilite:besoins.length?besoins:[{besoin:'Aucun besoin particulier précisé',adaptations:['Clarifier la consigne']}],
  modes_de_reformulation:modes.length?modes:['Simplifier','Décomposer'],langue_de_traduction:L?L.nom+' ('+L.code+')':null};
};
IA.messageUtilisateur=function(c){const d=IA.demande(c),L=c.langue&&c.langue!=='fr'&&D.langue(c.langue),illus=(c.modes||[]).includes('illustrer')||(c.profils||[]).some(p=>p==='tdc'||p==='dv');
 return`Voici la situation et les besoins (aucune donnée personnelle d'élève) :
${JSON.stringify(d,null,1)}

Réponds avec ce JSON exactement (toutes les clés, listes vides si rien) :
{"titre":"titre court de la situation",
"consigne":"la consigne reformulée pour l'élève, adaptée aux besoins et aux modes",
"etapes":[{"texte":"une action par étape, dans l'ordre","simple":"la même étape dite autrement, plus simplement","exemple":"un exemple concret pendant la séance","repere":"repère spatial ou corporel s'il y en a un","picto":"un identifiant parmi : ${V.PICTOS.join(', ')} ou \\"\\""}],
"mots":[{"mot":"mot technique ou important de la consigne","def":"définition simple"}],
"criteres":["critères de réussite observables, formulés pour l'élève"],
"conseils":["conseils éventuels"],
"securite":["TOUTES les consignes de sécurité de la situation, reformulées sans perte de sens"],
"defis":["défis supplémentaires (surtout si le mode Enrichir ou le besoin « Aller plus loin » est demandé), sinon liste vide"],
"questions":[{"type":"qcm","question":"question de vérification de compréhension (ex. Que dois-tu faire en premier ?)","choix":["bonne réponse","réponse plausible mais fausse","autre réponse fausse"],"bonne":0,"cible":"etape:1","aide":"explication complémentaire si l'élève se trompe"},{"type":"courte","question":"question ouverte courte","attendus":["mots attendus dans la réponse"],"cible":"criteres","aide":"..."}],
"schema":${illus?'{"terrain":"…","elements":[…],"note":"phrase qui résume le schéma"}':'null'},
"descriptionSchema":"${illus?'description orale complète du schéma avec repères spatiaux (devant toi, à ta gauche…) pour un élève qui ne le voit pas':''}",
"traduction":${L?`{"langue":"${L.code}","titre":"…","consigne":"…","etapes":["une traduction par étape, même ordre"],"mots":[{"mot":"mot français","trad":"traduction","def":"définition dans la langue"}],"criteres":["…"],"securite":["…"],"conseils":["…"],"defis":["…"]}`:'null'},
"adaptations":["liste des adaptations effectuées et pourquoi, pour l'enseignant"],
"alertes":["informations manquantes, ambiguïtés ou conflits avec la sécurité à signaler à l'enseignant ; liste vide sinon"]}

Contraintes : "cible" vaut "etape:N" (N à partir de 1), "objectif", "criteres", "securite" ou "consigne". 1 à 3 questions, de types variés. ${(c.profils||[]).includes('expert')?'Pour le besoin « Aller plus loin », enrichis la réflexion (choix, justification, analyse) sans augmenter artificiellement la difficulté motrice. ':''}${(c.profils||[]).includes('dv')?'Pour la déficience visuelle, donne des repères spatiaux et sonores explicites et rappelle que les aménagements matériels et humains restent nécessaires. ':''}
${illus?TERRAINS_AIDE:''}`};

/* ---------- Appels ---------- */
async function http(url,init,delai){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),delai||120000);
 try{return await fetch(url,Object.assign({},init,{signal:ctl.signal}))}catch(e){if(e.name==='AbortError')throw new Error("Pas de réponse en "+Math.round((delai||120000)/1000)+" secondes. Réessayez.");throw new Error("Connexion impossible au service d'IA ("+e.message+"). Vérifiez Internet et l'adresse configurée.")}finally{clearTimeout(t)}}
async function erreurHttp(r,qui){let d='';try{const j=await r.json();d=j.erreur||j.detail||(j.error&&(j.error.message||j.error))||j.message||'';if(typeof d!=='string')d=JSON.stringify(d)}catch(e){}
 if(r.status===401||r.status===403)return new Error(qui+' : accès refusé ('+r.status+'). '+(d||'Vérifiez la clé ou le code d\'accès.'));
 if(r.status===429)return new Error(qui+' : trop de demandes pour le moment. Réessayez dans une minute.');
 return new Error(qui+' : erreur '+r.status+(d?' : '+String(d).slice(0,240):''))}
IA.appelRelais=async function(messages,opt){const c=IA.cfg().relais;if(!c.url)throw new Error("Aucun relais configuré : ouvrez ⚙️ Réglages IA.");
 const r=await http(c.url+'/reformuler',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},c.code?{'X-RB-Code':c.code}:{}),body:JSON.stringify({systeme:IA.SYSTEME,messages,max_tokens:opt&&opt.max||6000})});
 if(!r.ok)throw await erreurHttp(r,'Relais');const j=await r.json();if(!j.texte)throw new Error('Le relais a renvoyé une réponse vide.');return{texte:j.texte,modele:j.modele||'',fournisseur:j.fournisseur||'relais'}};
IA.appelAlbert=async function(messages,opt){const a=IA.cfg().albert;if(!a.cle)throw new Error("Aucune clé Albert : ouvrez ⚙️ Réglages IA.");
 const r=await http(a.base+'/chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+a.cle,'Content-Type':'application/json'},
  body:JSON.stringify({model:a.modele,messages:[{role:'system',content:IA.SYSTEME},...messages],temperature:0.3,max_tokens:opt&&opt.max||6000,stream:false})});
 if(!r.ok)throw await erreurHttp(r,'Albert');const j=await r.json(),t=j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
 if(!t)throw new Error('Albert a renvoyé une réponse vide.');return{texte:t,modele:a.modele,fournisseur:'albert'}};
IA.testerRelais=async function(url,code){const r=await http(url.replace(/\/+$/,'')+'/sante',{headers:code?{'X-RB-Code':code}:{}},15000);if(!r.ok)throw await erreurHttp(r,'Relais');return r.json()};
IA.modelesAlbert=async function(a){const r=await http(a.base+'/models',{headers:{'Authorization':'Bearer '+a.cle}},20000);if(!r.ok)throw await erreurHttp(r,'Albert');const j=await r.json();
 return(j.data||[]).filter(m=>!m.type||/text-generation|image-text-to-text/.test(m.type)).map(m=>m.id)};

/* Extrait le JSON de la réponse (le modèle peut ajouter ```json … ``` ou une phrase) */
IA.json=function(txt){let s=String(txt).replace(/<think>[\s\S]*?<\/think>/g,'').replace(/```(?:json)?/gi,'');const a=s.indexOf('{'),b=s.lastIndexOf('}');
 if(a<0||b<a)throw new Error("La réponse de l'IA n'est pas au format attendu.");s=s.slice(a,b+1);
 try{return JSON.parse(s)}catch(e){try{return JSON.parse(s.replace(/,\s*([}\]])/g,'$1'))}catch(e2){throw new Error("La réponse de l'IA n'est pas un JSON valide.")}}};

/* ---------- Contrôles après génération : la sécurité et l'objectif ne doivent jamais disparaître ---------- */
IA.controler=function(c,r){r=D.normaliserResultat(r);const al=r.alertes.slice();
 if(!r.consigne)throw new Error("L'IA n'a pas produit de consigne reformulée.");
 if(!r.etapes.length&&(c.modes||[]).includes('decomposer'))al.push('⚠️ ReformuBot : le mode « Décomposer » était demandé mais aucune étape n\'a été produite.');
 if((c.securiteInitiale||[]).length&&!r.securite.length){r.securite=c.securiteInitiale.slice();al.push('⚠️ ReformuBot : l\'IA n\'a pas repris les consignes de sécurité. Les consignes d\'origine ont été remises telles quelles.')}
 else if((c.securiteInitiale||[]).length>r.securite.length)al.push('⚠️ ReformuBot : la version adaptée contient moins de consignes de sécurité ('+r.securite.length+') que l\'originale ('+c.securiteInitiale.length+'). Vérifiez qu\'aucune n\'a été perdue.');
 if(!r.criteres.length&&(c.criteresInitiaux||[]).length){r.criteres=c.criteresInitiaux.slice();al.push('ReformuBot : critères de réussite d\'origine repris (l\'IA n\'en a pas proposé).')}
 if(r.schema){const v=V.validerSchema(r.schema);if(v.problemes.length)al.push('Schéma : éléments retirés car incohérents ('+v.problemes.join(', ')+'). Vérifiez le schéma.');r.schema=v.schema.elements.length?v.schema:null;
  if(r.schema&&!r.descriptionSchema)r.descriptionSchema=V.decrire(r.schema)}
 if(c.langue&&c.langue!=='fr'){if(!r.traduction)al.push('⚠️ Traduction demandée mais absente de la réponse.');else{if(r.traduction.langue!==c.langue)r.traduction.langue=c.langue;
  if(r.traduction.etapes.length!==r.etapes.length)al.push('Traduction : le nombre d\'étapes traduites ('+r.traduction.etapes.length+') ne correspond pas aux étapes ('+r.etapes.length+'). À vérifier.')}}
 r.questions=r.questions.filter(q=>!/^etape:(\d+)$/.test(q.cible)||+q.cible.split(':')[1]<=r.etapes.length);
 for(const e of r.etapes)if(e.picto&&!V.PICTOS.includes(e.picto))e.picto='';
 r.alertes=al;return r};

/* ---------- Génération ---------- */
IA.generer=async function(c){const cfg=IA.cfg();if(cfg.fournisseur==='demo')return IA.demo(c);
 const appel=cfg.fournisseur==='relais'?IA.appelRelais:cfg.fournisseur==='albert'?IA.appelAlbert:null;if(!appel)throw new Error('Fournisseur IA inconnu.');
 const msgs=[{role:'user',content:IA.messageUtilisateur(c)}];let rep=await appel(msgs),brut;
 try{brut=IA.json(rep.texte)}catch(e){msgs.push({role:'assistant',content:rep.texte.slice(0,4000)},{role:'user',content:'Ta réponse n\'est pas un objet JSON valide. Renvoie uniquement l\'objet JSON demandé, complet, sans aucun texte autour.'});rep=await appel(msgs);brut=IA.json(rep.texte)}
 return{resultat:IA.controler(c,brut),source:'ia',sourceDetail:(rep.fournisseur||cfg.fournisseur)+(rep.modele?' · '+rep.modele:'')}};

/* Mode démonstration : uniquement des exemples rédigés à l'avance, jamais présentés comme une génération */
IA.demoDispo=c=>!!IA.demoCle(c);
IA.demoCle=function(c){const D2=window.RB_DEMO||{},s=D2[c.origine];if(!s||(c.profils||[]).length!==1)return null;return s[c.profils[0]]?c.origine+'|'+c.profils[0]:null};
IA.demo=function(c){const k=IA.demoCle(c);
 if(!k)throw new Error("Mode démonstration : aucun exemple prédéfini pour cette combinaison. Les exemples existent pour « Réaliser un sprint de 30 mètres » et « Construire une attaque en supériorité numérique » avec un seul besoin sélectionné. Configurez un moteur IA (⚙️ Réglages IA) ou rédigez la version adaptée vous-même.");
 const[s,p]=k.split('|');const r=JSON.parse(JSON.stringify(window.RB_DEMO[s][p]));
 return{resultat:IA.controler(Object.assign({},c,{langue:r.traduction?r.traduction.langue:''}),r),source:'demo',sourceDetail:'Exemple prédéfini (pas une génération IA)'}};

window.RBIA=IA})();
/* Traduction seule d'une version déjà relue (ajout ou changement de langue) */
(function(){const IA=window.RBIA,D=window.RBD;
IA.traduire=async function(c,langue){const L=D.langue(langue);if(!L||langue==='fr')throw new Error('Choisissez une langue.');const cfg=IA.cfg();
 if(cfg.fournisseur==='demo')throw new Error('Mode démonstration : la traduction automatique demande un moteur IA (⚙️ Réglages IA). Vous pouvez saisir la traduction à la main.');
 const r=D.normaliserResultat(c.resultat);
 const src={titre:r.titre,consigne:r.consigne,etapes:r.etapes.map(e=>e.texte),mots:r.mots.map(m=>({mot:m.mot,def:m.def})),criteres:r.criteres,securite:r.securite,conseils:r.conseils,defis:r.defis};
 const msg=`Traduis cette consigne d'EPS destinée à un élève allophone en ${L.nom} (${L.code}). Conserve exactement le sens, le tutoiement et toutes les consignes de sécurité. Pour chaque mot important, donne sa traduction et une définition simple dans la langue cible.
Texte (JSON) : ${JSON.stringify(src)}
Réponds uniquement par ce JSON : {"traduction":{"langue":"${L.code}","titre":"…","consigne":"…","etapes":["même nombre et même ordre"],"mots":[{"mot":"mot français","trad":"…","def":"…"}],"criteres":["…"],"securite":["…"],"conseils":["…"],"defis":["…"]},"alertes":["termes difficiles à traduire, s'il y en a"]}`;
 const appel=cfg.fournisseur==='relais'?IA.appelRelais:IA.appelAlbert,rep=await appel([{role:'user',content:msg}]),j=IA.json(rep.texte);
 const n=D.normaliserResultat({consigne:'x',traduction:j.traduction});if(!n.traduction)throw new Error("L'IA n'a pas renvoyé de traduction.");n.traduction.langue=langue;
 const al=D.liste(j.alertes).map(String);if(n.traduction.etapes.length!==r.etapes.length)al.push('Traduction : nombre d\'étapes différent ('+n.traduction.etapes.length+' au lieu de '+r.etapes.length+'). À vérifier.');
 if(n.traduction.securite.length<r.securite.length)al.push('⚠️ Traduction : des consignes de sécurité semblent manquer. À vérifier.');
 return{traduction:n.traduction,alertes:al,detail:(rep.fournisseur||'')+(rep.modele?' · '+rep.modele:'')}};
})();
