/* ReformuBot — relais sécurisé (Cloudflare Worker).
   Rôle : garder la clé de l'API d'IA côté serveur. Le navigateur de l'enseignant n'a jamais la clé.
   Routes :
     GET  /sante                → état du relais (fournisseur, modèle, partage disponible)
     POST /reformuler           → {systeme, messages:[{role,content}], max_tokens} → {texte, modele, fournisseur}
     POST /partage              → {consigne, jours} → {id, expire}       (seulement si le stockage KV « PARTAGE » est lié)
     GET  /partage/:id          → la version élève partagée, tant qu'elle n'a pas expiré
   Variables (wrangler.toml ou tableau de bord Cloudflare) :
     FOURNISSEUR      "anthropic" | "albert" | "openai"           (défaut : anthropic)
     MODELE           ex. "claude-sonnet-5-5", "openweight-medium"
     ORIGINES         origines autorisées, séparées par des virgules (défaut : https://vinztoc.github.io)
     BASE_URL         (facultatif) adresse d'une API compatible OpenAI
     JOURS_MAX        durée maximale d'un lien de partage (défaut 90)
   Secrets (wrangler secret put …) :
     CLE_API          clé du fournisseur d'IA                   (obligatoire)
     CODE_ACCES       (facultatif) code demandé à l'enseignant dans les réglages de l'appli : limite l'usage du relais à vos collègues
   Aucune donnée n'est journalisée : le texte des consignes ne fait que transiter. */

const LIMITE_OCTETS=40000,LIMITE_PARTAGE=200000;
const compteur=new Map(); // limitation simple par adresse IP (au mieux, par instance)

function cors(req,env){const o=req.headers.get('Origin')||'',ok=(env.ORIGINES||'https://vinztoc.github.io').split(',').map(s=>s.trim()).filter(Boolean);
 const autorise=ok.includes('*')||ok.includes(o);
 return{autorise,entetes:{'Access-Control-Allow-Origin':autorise?o||ok[0]:ok[0],'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,X-RB-Code','Access-Control-Max-Age':'86400','Vary':'Origin'}}}
const json=(obj,status,h)=>new Response(JSON.stringify(obj),{status:status||200,headers:Object.assign({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},h||{})});

function limiter(ip,max){const m=Math.floor(Date.now()/60000),k=ip+'|'+m,n=(compteur.get(k)||0)+1;compteur.set(k,n);if(compteur.size>5000)compteur.clear();return n>max}

async function appelIA(env,systeme,messages,max){const f=(env.FOURNISSEUR||'anthropic').toLowerCase();
 if(!env.CLE_API)throw Object.assign(new Error('Clé API absente du relais (secret CLE_API).'),{status:500});
 const msgs=(messages||[]).filter(m=>m&&(m.role==='user'||m.role==='assistant')&&typeof m.content==='string').map(m=>({role:m.role,content:m.content.slice(0,30000)}));
 if(!msgs.length)throw Object.assign(new Error('Aucun message.'),{status:400});
 max=Math.min(Math.max(+max||4000,256),8000);
 if(f==='anthropic'){const modele=env.MODELE||'claude-sonnet-5-5';
  const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':env.CLE_API,'anthropic-version':'2023-06-01','content-type':'application/json'},
   body:JSON.stringify({model:modele,max_tokens:max,system:String(systeme||'').slice(0,8000),messages:msgs,temperature:0.3})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error('Anthropic : '+((j.error&&j.error.message)||r.status)),{status:r.status===429?429:502});
  return{texte:(j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join(''),modele:j.model||modele,fournisseur:'anthropic'}}
 const base=(env.BASE_URL||(f==='albert'?'https://albert.api.etalab.gouv.fr/v1':'https://api.openai.com/v1')).replace(/\/+$/,''),modele=env.MODELE||(f==='albert'?'openweight-medium':'gpt-4o-mini');
 const r=await fetch(base+'/chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+env.CLE_API,'Content-Type':'application/json'},
  body:JSON.stringify({model:modele,messages:[{role:'system',content:String(systeme||'').slice(0,8000)},...msgs],temperature:0.3,max_tokens:max,stream:false})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(f+' : '+((j.error&&j.error.message)||j.detail||r.status)),{status:r.status===429?429:502});
 return{texte:j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content||'',modele,fournisseur:f}}

export default{async fetch(req,env){const{autorise,entetes}=cors(req,env),url=new URL(req.url),ch=url.pathname.replace(/\/+$/,'')||'/';
 if(req.method==='OPTIONS')return new Response(null,{status:autorise?204:403,headers:entetes});
 const lecturePartage=req.method==='GET'&&ch.startsWith('/partage/');
 if(!autorise&&!lecturePartage)return json({erreur:'Origine non autorisée.'},403,entetes);
 const ip=req.headers.get('CF-Connecting-IP')||'?';
 try{
  if(lecturePartage){if(!env.PARTAGE)return json({erreur:'Partage non activé sur ce relais.'},404,entetes);
   const id=ch.split('/')[2]||'';if(!/^[A-Za-z0-9_-]{6,40}$/.test(id))return json({erreur:'Lien invalide.'},400,entetes);
   const v=await env.PARTAGE.get(id);if(!v)return json({erreur:'Ce lien a expiré ou n\'existe pas.'},404,entetes);
   return new Response(v,{headers:Object.assign({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},entetes,{'Access-Control-Allow-Origin':'*'})})}
  if(env.CODE_ACCES&&req.headers.get('X-RB-Code')!==env.CODE_ACCES)return json({erreur:'Code d\'accès du relais incorrect.'},401,entetes);
  if(req.method==='GET'&&ch==='/sante')return json({ok:true,fournisseur:(env.FOURNISSEUR||'anthropic'),modele:env.MODELE||'',partage:!!env.PARTAGE,joursMax:+env.JOURS_MAX||90},200,entetes);
  if(req.method==='POST'&&ch==='/reformuler'){if(limiter(ip,20))return json({erreur:'Trop de demandes : attendez une minute.'},429,entetes);
   const t=await req.text();if(t.length>LIMITE_OCTETS)return json({erreur:'Demande trop longue.'},413,entetes);
   let b;try{b=JSON.parse(t)}catch(e){return json({erreur:'JSON invalide.'},400,entetes)}
   return json(await appelIA(env,b.systeme,b.messages,b.max_tokens),200,entetes)}
  if(req.method==='POST'&&ch==='/partage'){if(!env.PARTAGE)return json({erreur:'Partage non activé sur ce relais (stockage KV « PARTAGE » non lié).'},404,entetes);
   if(limiter('p'+ip,30))return json({erreur:'Trop de partages : attendez une minute.'},429,entetes);
   const t=await req.text();if(t.length>LIMITE_PARTAGE)return json({erreur:'Consigne trop lourde pour le partage (images ?).'},413,entetes);
   let b;try{b=JSON.parse(t)}catch(e){return json({erreur:'JSON invalide.'},400,entetes)}
   const c=b&&b.consigne;if(!c||c.t!=='eleve')return json({erreur:'Seule une version élève peut être partagée.'},400,entetes);
   const jours=Math.min(Math.max(+b.jours||30,1),+env.JOURS_MAX||90),id=crypto.randomUUID().replace(/-/g,'').slice(0,12);
   await env.PARTAGE.put(id,JSON.stringify(c),{expirationTtl:jours*86400});
   return json({id,expire:new Date(Date.now()+jours*86400000).toISOString()},200,entetes)}
  return json({erreur:'Route inconnue.'},404,entetes)}
 catch(e){return json({erreur:e.message||'Erreur du relais.'},e.status||500,entetes)}}};
