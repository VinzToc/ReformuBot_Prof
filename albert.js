/* ReformuBot Prof : assistant de reformulation via l'API Albert (DINUM / Etalab).
   Uniquement dans l'appli prof. Seul le texte de la consigne est envoyé à Albert :
   jamais de nom d'élève ni de donnée du classeur MesAppsEPS.
   La clé reste dans le navigateur du prof (localStorage ou sessionStorage), jamais dans le code. */
(function(){
const CLE='reformubot.albert',DEF_BASE='https://albert.api.etalab.gouv.fr/v1',DEF_MODELE='openweight-medium';
const MODELES_SECOURS=[['openweight-medium','Moyen (Gemma) : conseillé'],['openweight-large','Grand (gpt-oss 120b) : plus fin, plus lent'],['openweight-small','Petit (Ministral 8b) : rapide']];

function lire(){try{return JSON.parse(localStorage.getItem(CLE)||sessionStorage.getItem(CLE)||'{}')}catch(e){return{}}}
const A={
 MODELES_SECOURS,DEF_BASE,DEF_MODELE,
 cfg(){const c=lire();return{cle:c.cle||'',modele:c.modele||DEF_MODELE,base:(c.base||DEF_BASE).replace(/\/+$/,''),memo:c.memo!==false}},
 enregistrer(c){const s=JSON.stringify(c);localStorage.removeItem(CLE);sessionStorage.removeItem(CLE);(c.memo===false?sessionStorage:localStorage).setItem(CLE,s)},
 oublier(){localStorage.removeItem(CLE);sessionStorage.removeItem(CLE)},
 pret(){return!!A.cfg().cle}
};

async function appel(chemin,corps,cfg){cfg=cfg||A.cfg();if(!cfg.cle)throw new Error("Aucune clé Albert : ouvrez « 🤖 Assistant IA » pour la saisir.");
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),90000);let r;
 try{r=await fetch(cfg.base+chemin,{method:corps?'POST':'GET',signal:ctl.signal,
   headers:Object.assign({'Authorization':'Bearer '+cfg.cle},corps?{'Content-Type':'application/json'}:{}),body:corps?JSON.stringify(corps):undefined})}
 catch(e){clearTimeout(t);if(e.name==='AbortError')throw new Error("Albert n'a pas répondu en 90 secondes. Réessayez, ou choisissez un modèle plus rapide.");
  throw new Error("Impossible de joindre Albert depuis ce navigateur. Vérifiez la connexion Internet. Si le problème persiste partout, l'API refuse peut-être les appels venant d'une page web (CORS) : il faudra passer par un relais (adresse modifiable dans les réglages).")}
 clearTimeout(t);
 if(!r.ok){let d='';try{const j=await r.json();d=j.detail?(typeof j.detail==='string'?j.detail:JSON.stringify(j.detail)):(j.error&&j.error.message)||j.message||''}catch(e){}
  if(r.status===401||r.status===403)throw new Error('Clé Albert refusée ou expirée ('+r.status+'). Créez une nouvelle clé sur le Playground Albert.');
  if(r.status===429)throw new Error('Quota Albert atteint pour le moment. Réessayez dans une minute.');
  if(r.status===404&&/model/i.test(d))throw new Error('Modèle « '+cfg.modele+' » introuvable : choisissez-en un autre dans les réglages.');
  throw new Error('Erreur Albert '+r.status+(d?' : '+String(d).slice(0,200):''))}
 return r.json()}

A.modeles=async function(cfg){const j=await appel('/models',null,cfg);
 return(j.data||[]).filter(m=>!m.type||/text-generation|image-text-to-text/.test(m.type)).map(m=>({id:m.id,alias:m.aliases||[],type:m.type||''}))};

A.discuter=async function(messages,opt){opt=opt||{};const cfg=A.cfg();
 const j=await appel('/chat/completions',{model:cfg.modele,messages,temperature:opt.temperature??0.4,max_tokens:opt.max??2500,stream:false},cfg);
 const c=j.choices&&j.choices[0]&&j.choices[0].message;const txt=c&&(c.content||'');if(!txt)throw new Error("Albert a renvoyé une réponse vide. Réessayez.");return txt};

/* Extrait le premier objet JSON de la réponse (Albert peut ajouter ```json … ``` ou une phrase). */
A.json=function(txt){let s=String(txt).replace(/<think>[\s\S]*?<\/think>/g,'').replace(/```(?:json)?/gi,'');const a=s.indexOf('{'),b=s.lastIndexOf('}');
 if(a<0||b<a)throw new Error("Réponse d'Albert illisible. Réessayez.");s=s.slice(a,b+1);
 try{return JSON.parse(s)}catch(e){try{return JSON.parse(s.replace(/,\s*([}\]])/g,'$1'))}catch(e2){throw new Error("Réponse d'Albert illisible. Réessayez.")}}};

const SYSTEME=f=>`Tu es un professeur d'EPS expérimenté, spécialiste de la différenciation pédagogique et du langage facile à lire et à comprendre (FALC). Tu aides un collègue à préparer des reformulations d'une consigne pour des élèves${f.niveau?' de '+f.niveau:''}${f.activite?' en '+f.activite:''}, dont certains ont des difficultés de compréhension (dys, allophones, troubles de l'attention).
Règles : tutoie l'élève ; phrases courtes (15 mots maximum) ; mots du quotidien ; un verbe d'action par phrase ; pas de métaphore ni d'ironie ; reste fidèle à la consigne sans rien inventer de contraire ; vocabulaire précis de l'EPS expliqué simplement ; français correct.
Tu réponds UNIQUEMENT par un objet JSON valide, sans aucun texte avant ou après.`;
const contexte=f=>`Titre : ${f.titre||''}\nActivité : ${f.activite||'EPS'}\nNiveau : ${f.niveau||'collège/lycée'}\nConsigne complète : « ${f.consigne||f.morceaux.map(m=>m.texte).join(' ')} »`;

A.reformuler=async function(f,m){const txt=await A.discuter([{role:'system',content:SYSTEME(f)},{role:'user',content:`${contexte(f)}

Passage à reformuler : « ${m.texte} »

Réponds avec ce JSON :
{"simple":"la même idée en 1 ou 2 phrases très simples (25 mots maximum)",
 "etapes":["3 à 5 petites actions dans l'ordre, une par élément, à l'impératif"],
 "exemple":"une situation concrète pendant la séance qui montre ce qu'il faut faire (1 ou 2 phrases, avec des nombres si utile)",
 "motsCles":["6 à 10 mots ou petites expressions qu'un élève pourrait écrire ou dire pour parler de ce passage, en minuscules, y compris des mots familiers ou mal orthographiés"]}`}]);
 const r=A.json(txt);const str=v=>typeof v==='string'?v.trim():'';
 return{simple:str(r.simple),etapes:(Array.isArray(r.etapes)?r.etapes:[]).map(String).map(s=>s.replace(/^\s*(\d+[.)]|[-•*])\s*/,'').trim()).filter(Boolean),
  exemple:str(r.exemple),motsCles:(Array.isArray(r.motsCles)?r.motsCles:[]).map(s=>String(s).toLowerCase().trim()).filter(Boolean)}};

A.glossaire=async function(f){const deja=(f.glossaire||[]).map(g=>g.mot).filter(Boolean);
 const txt=await A.discuter([{role:'system',content:SYSTEME(f)},{role:'user',content:`${contexte(f)}

Repère dans cette consigne 3 à 6 mots ou expressions qu'un élève en difficulté risque de ne pas comprendre (vocabulaire technique, sigles, mots rares).${deja.length?' Ne reprends pas : '+deja.join(', ')+'.':''}
Réponds avec ce JSON : {"mots":[{"mot":"le mot tel qu'il est écrit dans la consigne","def":"explication très simple en 1 ou 2 phrases, avec un exemple de la séance"}]}`}]);
 const r=A.json(txt);const bas=new Set(deja.map(x=>x.toLowerCase()));
 return(Array.isArray(r.mots)?r.mots:[]).filter(g=>g&&g.mot&&g.def&&!bas.has(String(g.mot).toLowerCase())).map(g=>({mot:String(g.mot).trim(),def:String(g.def).trim()}))};

A.faq=async function(f){const deja=(f.faq||[]).map(q=>q.q).filter(Boolean);
 const txt=await A.discuter([{role:'system',content:SYSTEME(f)},{role:'user',content:`${contexte(f)}

Propose 3 à 5 questions que des élèves posent souvent face à cette consigne (sécurité, règles, cas particuliers : « est-ce que je peux… ? », « et si… ? »), avec une réponse courte qui respecte la consigne. Si la consigne ne permet pas de répondre, la réponse est : « Demande à ton prof. »${deja.length?' Ne reprends pas : '+deja.join(' / ')+'.':''}
Réponds avec ce JSON : {"questions":[{"q":"la question comme un élève la poserait","r":"réponse simple en 1 ou 2 phrases","motsCles":["3 à 6 mots-clés en minuscules"]}]}`}]);
 const r=A.json(txt);
 return(Array.isArray(r.questions)?r.questions:[]).filter(x=>x&&x.q&&x.r).map(x=>({q:String(x.q).trim(),r:String(x.r).trim(),motsCles:(Array.isArray(x.motsCles)?x.motsCles:[]).map(s=>String(s).toLowerCase().trim()).filter(Boolean)}))};

window.Albert=A})();
