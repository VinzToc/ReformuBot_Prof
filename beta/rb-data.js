/* rb-data.js — ReformuBot v1 : référentiels et modèle de données (identique dans les applis Prof et Élève).
   - 5 profils de besoins (aides à la personnalisation, jamais des catégories rigides ni des diagnostics nominatifs)
   - 6 modes de reformulation
   - langues (ajouter une langue = ajouter une ligne dans RBD.LANGUES)
   - modèle « consigne » v2, version élève (sans aucune donnée sur l'élève ni sur les besoins), migration des fiches v1
   Aucune donnée personnelle : une consigne décrit une situation et des besoins d'accessibilité, jamais un élève. */
(function(){
const RBD={VERSION:2};

/* ---------- Profils de besoins ---------- */
RBD.PROFILS=[
 {id:'tdl',icone:'💬',nom:'Comprendre la langue',sous:'Dysphasie / TDL',couleur:'#2f9bff',
  objectif:'Faciliter la compréhension linguistique.',
  parametres:[['phrases','Phrases courtes'],['vocab','Vocabulaire courant'],['uneaction','Une seule action par phrase'],['concret','Pas de formulation abstraite'],
   ['negations','Pas de double négation'],['repeter','Répéter les informations essentielles'],['decomposer','Décomposer les consignes complexes'],['mots','Expliquer les mots techniques'],['lent','Lecture audio lente']],
  restitution:'Une consigne courte, explicite, organisée en étapes numérotées.',
  affichage:{vitesse:0.75,etapeParEtape:true}},
 {id:'tdc',icone:'🧭',nom:'Organiser son geste',sous:'Dyspraxie / TDC',couleur:'#a35bff',
  objectif:'Faciliter l\'organisation et la planification de l\'action motrice.',
  parametres:[['actions','Décomposer les actions motrices'],['chrono','Ordre chronologique explicite'],['placements','Placements du corps précis'],['reperes','Repères spatiaux (plots, lignes, murs)'],
   ['quoi','Nommer l\'action à réaliser'],['schema','Schéma explicatif'],['pictos','Pictogrammes'],['limiter','Une information à la fois'],['successif','Étapes affichées une par une']],
  restitution:'Une succession d\'étapes motrices, avec une représentation spatiale quand c\'est pertinent.',
  prudence:'Tous les élèves présentant une dyspraxie n\'ont pas les mêmes besoins : ajustez les paramètres.',
  affichage:{etapeParEtape:true,schemaDabord:true}},
 {id:'allo',icone:'🌍',nom:'Comprendre en français',sous:'Élève allophone',couleur:'#18a058',
  objectif:'Accéder au sens de la consigne malgré une maîtrise encore limitée du français.',
  parametres:[['fsimple','Français simplifié'],['phrases','Phrases courtes'],['vocabsport','Expliquer le vocabulaire sportif'],['traduire','Traduction dans la langue choisie'],
   ['illustrer','Associer les mots à des illustrations'],['definitions','Définir les termes techniques'],['audiofr','Lecture audio en français'],['verifier','Vérifier la compréhension']],
  restitution:'Une consigne en français simplifié, traduite, avec le vocabulaire sportif illustré.',
  avecLangue:true,affichage:{pictos:true}},
 {id:'expert',icone:'🚀',nom:'Aller plus loin',sous:'Élève expert',couleur:'#ff8a1f',
  objectif:'Enrichir la consigne et augmenter le niveau de réflexion et d\'engagement.',
  parametres:[['technique','Vocabulaire technique de l\'APSA'],['tactique','Contraintes tactiques supplémentaires'],['defis','Défis évolutifs'],['solutions','Recherche de solutions'],
   ['decision','Prise de décision'],['justifier','Justifier ses choix'],['analyse','Analyser sa performance'],['autonomie','Développer l\'autonomie']],
  restitution:'Une consigne enrichie d\'un défi supplémentaire, sans augmenter artificiellement la difficulté motrice.',
  affichage:{}},
 {id:'dv',icone:'👁️',nom:'Accéder sans la vue',sous:'Déficience visuelle',couleur:'#d6336c',
  objectif:'Rendre les informations accessibles autrement que par la vue.',
  parametres:[['audio','Lecture audio intégrale'],['oral','Description orale des situations'],['reperes','Repères spatiaux explicites (devant, à ta gauche, à 3 pas)'],['decrire','Décrire les schémas et illustrations'],
   ['lecteur','Compatible lecteur d\'écran'],['contraste','Contrastes renforcés'],['taille','Grande taille de caractères'],['clavier','Navigation au clavier'],['couleur','Aucune information donnée seulement par la couleur']],
  restitution:'Une consigne entièrement audible, avec des repères spatiaux et le schéma décrit en mots.',
  prudence:'Une reformulation numérique ne remplace jamais les aménagements matériels et humains nécessaires à la sécurité (guide, balisage sonore, ballon sonore, binôme).',
  variantes:[['malvoyant','Élève malvoyant : agrandissement, contrastes, schéma simplifié et décrit'],['aveugle','Élève aveugle : tout passe par l\'audio et le toucher, le schéma est remplacé par sa description']],
  affichage:{taille:2,contraste:true,audioAuto:false,securiteDabord:true}}
];
RBD.profil=id=>RBD.PROFILS.find(p=>p.id===id);

/* ---------- Modes de reformulation ---------- */
RBD.MODES=[
 {id:'simplifier',icone:'✂️',nom:'Simplifier',desc:'Phrases simples, vocabulaire accessible, informations essentielles conservées, sans ambiguïté.'},
 {id:'decomposer',icone:'👣',nom:'Décomposer',desc:'Étapes successives dans l\'ordre chronologique : d\'abord, ensuite, enfin.'},
 {id:'illustrer',icone:'🗺️',nom:'Illustrer',desc:'Pictogrammes, schéma du terrain avec positions et trajectoires cohérentes.'},
 {id:'traduire',icone:'🌐',nom:'Traduire',desc:'Traduction fidèle dans la langue choisie, termes sportifs expliqués, retour au français possible.'},
 {id:'oraliser',icone:'🔊',nom:'Oraliser',desc:'Texte pensé pour être écouté : lecture étape par étape, vitesse réglable.'},
 {id:'enrichir',icone:'⭐',nom:'Enrichir',desc:'Contraintes, défis, choix tactiques, réflexion, critères plus exigeants.'}
];
RBD.mode=id=>RBD.MODES.find(m=>m.id===id);
/* Modes conseillés pour chaque profil (l'enseignant peut les changer) */
RBD.MODES_CONSEILLES={tdl:['simplifier','decomposer','oraliser'],tdc:['decomposer','illustrer'],allo:['simplifier','traduire','illustrer','oraliser'],expert:['enrichir'],dv:['oraliser','decomposer']};

/* ---------- Langues ---------- */
RBD.LANGUES=[
 {code:'fr',nom:'Français',natif:'Français',drapeau:'🇫🇷',dir:'ltr',voix:'fr-FR'},
 {code:'en',nom:'Anglais',natif:'English',drapeau:'🇬🇧',dir:'ltr',voix:'en-GB'},
 {code:'es',nom:'Espagnol',natif:'Español',drapeau:'🇪🇸',dir:'ltr',voix:'es-ES'},
 {code:'ar',nom:'Arabe',natif:'العربية',drapeau:'🇸🇦',dir:'rtl',voix:'ar-SA'},
 {code:'pt',nom:'Portugais',natif:'Português',drapeau:'🇵🇹',dir:'ltr',voix:'pt-PT'},
 {code:'de',nom:'Allemand',natif:'Deutsch',drapeau:'🇩🇪',dir:'ltr',voix:'de-DE'},
 {code:'it',nom:'Italien',natif:'Italiano',drapeau:'🇮🇹',dir:'ltr',voix:'it-IT'},
 {code:'uk',nom:'Ukrainien',natif:'Українська',drapeau:'🇺🇦',dir:'ltr',voix:'uk-UA'},
 {code:'tr',nom:'Turc',natif:'Türkçe',drapeau:'🇹🇷',dir:'ltr',voix:'tr-TR'}
 /* Ajouter une langue : {code:'ro',nom:'Roumain',natif:'Română',drapeau:'🇷🇴',dir:'ltr',voix:'ro-RO'} */
];
RBD.langue=c=>RBD.LANGUES.find(l=>l.code===c);

/* ---------- Types de situation ---------- */
RBD.TYPES=[['apprentissage','Apprentissage','📘'],['entrainement','Entraînement','🔁'],['defi','Défi','🏆'],['cooperation','Coopération','🤝'],
 ['opposition','Opposition','⚔️'],['performance','Performance','⏱️'],['creation','Création','🎨'],['evaluation','Évaluation','📝']];

/* ---------- Grille d'évaluation des reformulations (banc d'essai) ---------- */
RBD.CRITERES_EVAL=[['comprehension','Compréhension','La consigne est-elle comprise par l\'élève visé ?'],['fidelite','Fidélité à l\'objectif','L\'intention d\'apprentissage est-elle conservée ?'],
 ['accessibilite','Accessibilité','Les besoins du profil sont-ils pris en compte ?'],['agir','Capacité à agir','L\'élève sait-il quoi faire tout de suite ?'],
 ['autonomie','Autonomie','L\'élève peut-il agir sans aide de l\'adulte ?'],['securite','Sécurité','Les consignes de sécurité sont-elles intactes ?']];
RBD.NIVEAUX_EVAL=[[0,'—','Non évalué'],[1,'Insuffisant','Insuffisant'],[2,'Fragile','Fragile'],[3,'Satisfaisant','Satisfaisant'],[4,'Très satisfaisant','Très satisfaisant']];

/* ---------- Outils ---------- */
RBD.uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
RBD.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const str=v=>typeof v==='string'?v.trim():(v==null?'':String(v).trim());
const liste=v=>(Array.isArray(v)?v:v?[v]:[]).map(x=>typeof x==='string'?x.trim():x).filter(x=>x&&(typeof x!=='string'||x.length));
RBD.str=str;RBD.liste=liste;

/* Résultat d'une reformulation (ce que l'IA, la démo ou l'enseignant produisent) */
RBD.resultatVide=()=>({titre:'',consigne:'',etapes:[],mots:[],criteres:[],conseils:[],securite:[],defis:[],questions:[],schema:null,descriptionSchema:'',adaptations:[],alertes:[],traduction:null});
RBD.normaliserResultat=function(r){r=r||{};const o=RBD.resultatVide();
 o.titre=str(r.titre);o.consigne=str(r.consigne||r.consigne_reformulee);
 o.etapes=liste(r.etapes).map(e=>typeof e==='string'?{texte:e}:e).filter(e=>e&&str(e.texte)).map(e=>({texte:str(e.texte),simple:str(e.simple||e.autrement),exemple:str(e.exemple),repere:str(e.repere),picto:str(e.picto)}));
 o.mots=liste(r.mots||r.mots_importants).map(m=>typeof m==='string'?{mot:m,def:''}:m).filter(m=>m&&str(m.mot)).map(m=>({mot:str(m.mot),def:str(m.def||m.definition),picto:str(m.picto)}));
 for(const k of['criteres','conseils','securite','defis','adaptations','alertes'])o[k]=liste(r[k]).map(x=>typeof x==='string'?x:str(x&&(x.texte||x.text))).filter(Boolean);
 o.questions=liste(r.questions||(r.question?[r.question]:[])).map(RBD.normaliserQuestion).filter(Boolean);
 o.schema=r.schema&&typeof r.schema==='object'&&Array.isArray(r.schema.elements)?r.schema:null;
 o.descriptionSchema=str(r.descriptionSchema||r.description_schema);
 const t=r.traduction;if(t&&typeof t==='object'&&str(t.langue)){o.traduction={langue:str(t.langue),titre:str(t.titre),consigne:str(t.consigne),etapes:liste(t.etapes).map(x=>typeof x==='string'?x:str(x&&x.texte)),
  mots:liste(t.mots).map(m=>typeof m==='string'?{mot:m,trad:'',def:''}:{mot:str(m.mot),trad:str(m.trad||m.traduction),def:str(m.def)}).filter(m=>m.mot),criteres:liste(t.criteres),securite:liste(t.securite),conseils:liste(t.conseils),defis:liste(t.defis)}}
 return o};
/* Question de vérification : qcm | courte | image (choix parmi des pictogrammes) */
RBD.normaliserQuestion=function(q){if(!q)return null;if(typeof q==='string')q={question:q,type:'courte'};
 const t=['qcm','courte','image'].includes(q.type)?q.type:(Array.isArray(q.choix)&&q.choix.length?'qcm':'courte');
 const o={id:q.id||RBD.uid(),type:t,question:str(q.question),cible:str(q.cible)||'consigne',aide:str(q.aide||q.explication)};
 if(!o.question)return null;
 if(t==='qcm'||t==='image'){o.choix=liste(q.choix).map(c=>typeof c==='string'?{texte:c}:c).filter(c=>c&&str(c.texte||c.picto)).map(c=>({texte:str(c.texte),picto:str(c.picto)}));
  let b=q.bonne;if(typeof b==='string'){const i=o.choix.findIndex(c=>c.texte===b);b=i<0?0:i}o.bonne=Math.max(0,Math.min(o.choix.length-1,+b||0));if(o.choix.length<2)return null}
 else o.attendus=liste(q.attendus||q.motsAttendus||q.mots_attendus).map(s=>String(s).toLowerCase());
 return o};

/* Consigne complète (côté prof) */
RBD.nouvelle=function(p){p=p||{};const now=new Date().toISOString();
 return{v:2,id:RBD.uid(),cree:now,maj:now,apsa:p.apsa||'',typeSituation:p.typeSituation||'',niveau:p.niveau||'',titre:p.titre||'',objectif:p.objectif||'',
  consigneInitiale:p.consigneInitiale||'',criteresInitiaux:liste(p.criteresInitiaux),contraintes:liste(p.contraintes),securiteInitiale:liste(p.securiteInitiale),precisions:p.precisions||'',
  profils:liste(p.profils),parametres:p.parametres||{},variante:p.variante||'',langue:p.langue||'',modes:liste(p.modes),
  resultat:p.resultat?RBD.normaliserResultat(p.resultat):RBD.resultatVide(),source:p.source||'',sourceDetail:p.sourceDetail||'',relu:!!p.relu,images:p.images||{},
  affichage:p.affichage||null,evaluation:p.evaluation||null,origine:p.origine||''}};

/* Préréglages d'affichage pour l'élève, déduits des besoins choisis (seuls ces réglages partent vers l'élève, jamais le profil) */
RBD.affichageDepuis=function(c){const a={vitesse:0.95,etapeParEtape:false,taille:1,contraste:false,audioAuto:false,pictos:false,schemaDabord:false,schemaMasque:false,securiteDabord:false,langue:''};
 for(const id of c.profils||[]){const p=RBD.profil(id);if(p)Object.assign(a,Object.fromEntries(Object.entries(p.affichage||{}).map(([k,v])=>[k,typeof v==='number'&&typeof a[k]==='number'&&k!=='vitesse'?Math.max(a[k],v):v])))}
 if((c.profils||[]).includes('tdl')&&c.parametres?.tdl?.lent===false)a.vitesse=0.95;
 if((c.profils||[]).includes('dv')&&c.variante==='aveugle'){a.audioAuto=true;a.schemaMasque=true;a.taille=2;a.contraste=true}
 if((c.profils||[]).includes('allo')&&c.langue&&c.langue!=='fr')a.langue=c.langue;
 return Object.assign(a,c.affichage||{})};

/* Version élève : ce qui est partagé par QR / lien / PDF. Aucune donnée sur l'élève, ni profil, ni diagnostic, ni paramètres IA. */
RBD.versionEleve=function(c){const r=RBD.normaliserResultat(c.resultat);
 return{v:2,t:'eleve',id:c.id,apsa:c.apsa,titre:r.titre||c.titre,objectif:c.objectif,consigne:r.consigne||c.consigneInitiale,
  etapes:r.etapes,mots:r.mots,criteres:r.criteres.length?r.criteres:c.criteresInitiaux,conseils:r.conseils,securite:r.securite.length?r.securite:c.securiteInitiale,
  defis:r.defis,questions:r.questions,schema:r.schema,descriptionSchema:r.descriptionSchema,traductions:r.traduction?{[r.traduction.langue]:r.traduction}:{},
  images:c.images||{},affichage:RBD.affichageDepuis(c),date:(c.maj||'').slice(0,10)}};
RBD.estEleve=f=>f&&f.v===2&&f.t==='eleve';
RBD.validerEleve=function(f){if(!RBD.estEleve(f))throw new Error("Ce n'est pas une consigne ReformuBot.");
 const r=RBD.normaliserResultat(Object.assign({},f,{traduction:null}));
 return Object.assign({v:2,t:'eleve',id:str(f.id)||RBD.uid(),apsa:str(f.apsa),objectif:str(f.objectif),traductions:f.traductions&&typeof f.traductions==='object'?f.traductions:{},
  images:f.images&&typeof f.images==='object'?f.images:{},affichage:Object.assign(RBD.affichageDepuis({}),f.affichage||{}),date:str(f.date)},
  {titre:r.titre,consigne:r.consigne,etapes:r.etapes,mots:r.mots,criteres:r.criteres,conseils:r.conseils,securite:r.securite,defis:r.defis,questions:r.questions,schema:r.schema,descriptionSchema:r.descriptionSchema})};

/* Migration d'une fiche ReformuBot v0.x (chatbot à passages) vers une consigne v2 */
RBD.migrerV1=function(f){const c=RBD.nouvelle({apsa:f.activite||'',niveau:f.niveau||'',titre:f.titre||'',consigneInitiale:f.consigne||(f.morceaux||[]).map(m=>m.texte).join(' '),source:'manuel',origine:'v1',relu:true});
 c.id='v1-'+(f.id||RBD.uid());c.images={};
 c.resultat=RBD.normaliserResultat({titre:f.titre,consigne:f.consigne,
  etapes:(f.morceaux||[]).map((m,i)=>{if(m.image)c.images['etape'+i]={src:m.image,alt:m.legende||''};return{texte:m.texte,simple:[m.simple,...(m.etapes||[]).filter(Boolean)].filter(Boolean).join(' '),exemple:m.exemple}}),
  mots:(f.glossaire||[]).map(g=>({mot:g.mot,def:g.def})),conseils:(f.faq||[]).map(q=>q.q+' → '+q.r)});
 return c};

window.RBD=RBD})();
