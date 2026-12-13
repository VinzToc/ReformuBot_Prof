/* rb-visuel.js — pictogrammes et schémas sportifs de ReformuBot (identique dans les applis Prof et Élève).
   Schémas : dessinés à partir d'une description exacte (terrain aux vraies dimensions en mètres + éléments placés en mètres),
   jamais au hasard. Chaque schéma produit aussi sa description en mots (pour les lecteurs d'écran et la lecture audio).
   Aucune information n'est donnée par la couleur seule : équipes = formes différentes + lettres, flèches = traits différents + légende. */
(function(){
const V={};const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Pictogrammes (24×24, trait) ---------- */
const P={
 courir:'<circle cx="15" cy="4" r="2"/><path d="M8 21l3-6 3 2v5M11 15l1-5 4 2 3-1M12 10l-4 1-2 3"/>',
 marcher:'<circle cx="12" cy="4" r="2"/><path d="M12 7v7l-3 7M12 14l3 7M9 10l3-2 3 3"/>',
 sauter:'<circle cx="12" cy="3.5" r="2"/><path d="M12 6v6M7 8l5 2 5-2M9 17l3-5 3 5M4 22h16"/>',
 lancer:'<circle cx="9" cy="5" r="2"/><path d="M9 8v7l-3 6M9 15l3 6M9 10l6-4"/><circle cx="18" cy="4" r="2"/>',
 passer:'<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path d="M8 12h8M13 9l3 3-3 3"/>',
 tirer:'<rect x="17" y="5" width="5" height="14" rx="1"/><circle cx="5" cy="12" r="2.5"/><path d="M8 12h7M12 9l3 3-3 3"/>',
 attraper:'<circle cx="12" cy="6" r="3"/><path d="M5 14c2 4 12 4 14 0M5 14l-1-4M19 14l1-4"/>',
 frapper:'<ellipse cx="9" cy="8" rx="4.5" ry="5.5" transform="rotate(-30 9 8)"/><path d="M12 12l7 8M5 6l8 5M6 10l6-6"/>',
 volley:'<circle cx="12" cy="12" r="8"/><path d="M12 4c-2 5-2 11 0 16M4.5 9c5 1 10 0 15-3M5 15c5-1 10 0 14 3"/>',
 volant:'<circle cx="12" cy="19" r="2.5"/><path d="M10 17L6 5M14 17l4-12M12 16.5V4M6 5h12"/>',
 ballon:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
 replacer:'<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/><circle cx="12" cy="12" r="1.5"/>',
 regarder:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 ecouter:'<path d="M8 18c0 2 2 3 4 3s3-2 3-3c0-3 4-4 4-9a7 7 0 0 0-14 0"/><path d="M9 9a3 3 0 0 1 6 0"/>',
 sifflet:'<circle cx="9" cy="14" r="5"/><path d="M12 10l9-3v4l-7 2M9 14h.01"/>',
 chrono:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4M12 2v3"/>',
 depart:'<path d="M5 22V3M5 4h12l-3 4 3 4H5"/>',
 arrivee:'<path d="M5 22V3"/><path d="M5 4h14v9H5z"/><path d="M5 8.5h14M9.5 4v9M14.5 4v9"/>',
 objectif:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
 reussite:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
 securite:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M12 8v5M12 16h.01"/>',
 equipe:'<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="7" r="2.5"/><circle cx="12" cy="5" r="2.5"/><path d="M3 19c0-4 2-6 4-6M21 19c0-4-2-6-4-6M8 20c0-4 2-7 4-7s4 3 4 7"/>',
 adversaire:'<path d="M12 3l8 15H4z"/><path d="M12 9v4M12 15.5h.01"/>',
 plot:'<path d="M12 3l5 16H7z"/><path d="M4 20h16M9 12h6"/>',
 tapis:'<rect x="2" y="13" width="20" height="5" rx="1"/><path d="M6 13v5M10 13v5M14 13v5M18 13v5"/>',
 roulade:'<circle cx="12" cy="11" r="6"/><path d="M12 5a6 6 0 0 1 6 6M15 3l3 2-2 3"/><path d="M3 21h18"/>',
 equilibre:'<circle cx="12" cy="4" r="2"/><path d="M12 6v8M4 9h16M12 14l-2 7M12 14l4 4"/>',
 compter:'<path d="M4 6h3v12M4 18h6M13 7c0-1 1-2 2.5-2S18 6 18 7.5c0 2-5 4-5 6.5h5"/><path d="M13 18h7"/>',
 parler:'<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
 lever:'<path d="M9 22v-8M15 22v-8M9 14h6M12 14V9M8 7l4 2 4-8"/><circle cx="12" cy="5" r="0.5"/>',
 zone:'<rect x="3" y="5" width="18" height="14" rx="2" stroke-dasharray="3 2"/><path d="M12 9v6M9 12h6"/>',
 attendre:'<path d="M6 3h12M6 21h12M7 3c0 6 10 6 10 9s-10 3-10 9M17 3c0 6-10 6-10 9"/>',
 reflechir:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
 etape:'<path d="M4 20h4v-4h4v-4h4V8h4"/>',
 defi:'<path d="M8 21h8M12 17v4M6 4h12v4a6 6 0 0 1-12 0zM6 6H3a3 3 0 0 0 3 4M18 6h3a3 3 0 0 1-3 4"/>'
};
V.PICTOS=Object.keys(P);
const NOMS={courir:'courir',marcher:'marcher',sauter:'sauter',lancer:'lancer',passer:'faire une passe',tirer:'tirer au but',attraper:'attraper',frapper:'frapper avec la raquette',volley:'ballon de volley',volant:'volant',ballon:'ballon',replacer:'se replacer',regarder:'regarder',ecouter:'écouter',sifflet:'coup de sifflet',chrono:'chronomètre',depart:'départ',arrivee:'arrivée',objectif:'objectif',reussite:'réussite',securite:'sécurité',equipe:'équipe',adversaire:'adversaire',plot:'plot',tapis:'tapis',roulade:'roulade',equilibre:'équilibre',compter:'compter',parler:'parler',lever:'lever la main',zone:'zone',attendre:'attendre',reflechir:'réfléchir',etape:'étapes',defi:'défi'};
V.nomPicto=id=>NOMS[id]||id;
V.picto=(id,taille,titre)=>P[id]?`<svg class="rb-picto" viewBox="0 0 24 24" width="${taille||28}" height="${taille||28}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${titre===false?'aria-hidden="true"':`role="img" aria-label="${esc(titre||NOMS[id]||id)}"`}>${P[id]}</svg>`:'';
/* Associe un pictogramme à un texte (premier mot-clé trouvé) */
const AUTO=[[/sifflet|siffl/,'sifflet'],[/chrono|secondes?|minutes?|temps/,'chrono'],[/s[ée]curit|attention|danger|interdit|ne (jamais|pas) /,'securite'],[/d[ée]part|starting|blocs?|pr[êe]t/,'depart'],[/arriv[ée]e|ligne d.arriv/,'arrivee'],
 [/tir(e|er|ez)?\b|tirs?\b|marqu|but\b/,'tirer'],[/passe|passer|transmet/,'passer'],[/attrap|r[ée]ceptionn|r[ée]cup[eè]r/,'attraper'],[/smash|frapp|raquette|d[ée]gag|amorti|lob|service|servir/,'frapper'],
 [/volant/,'volant'],[/manchette|touche|volley|filet/,'volley'],[/lance|lancer/,'lancer'],[/saut|bond|impulsion|appel/,'sauter'],[/roulade|rouler/,'roulade'],[/[ée]quilibre|appui tendu|chandelle|poirier/,'equilibre'],[/tapis|praticable/,'tapis'],
 [/repla|reviens|retour au centre|recul/,'replacer'],[/cour(s|ir|ez)|sprint|acc[ée]l[ée]r|vite/,'courir'],[/march|d[ée]place|avance/,'marcher'],[/regard|observe|lev(e|er) les yeux|vois/,'regarder'],[/[ée]coute|entend/,'ecouter'],
 [/compte|nombre|points?|score/,'compter'],[/plot|c[ôo]ne|rep[eè]re/,'plot'],[/zone|couloir|terrain|camp/,'zone'],[/partenaire|[ée]quipe|groupe|ensemble/,'equipe'],[/adversaire|d[ée]fenseur/,'adversaire'],
 [/attend|patiente|reste immobile|stop/,'attendre'],[/choisi|d[ée]cid|r[ée]fl[ée]ch|explique|justifi|analys/,'reflechir'],[/dis |annonce|parle|appel(le)? ton/,'parler'],[/l[eè]ve la main|demande/,'lever'],[/r[ée]ussi|gagn|objectif/,'objectif']];
V.pictoAuto=t=>{t=String(t||'').toLowerCase();for(const[re,id]of AUTO)if(re.test(t))return id;return''};

/* ---------- Terrains (dimensions réelles, en mètres) ---------- */
V.TERRAINS={
 handball:{nom:'Terrain de handball',l:40,h:20},
 badminton:{nom:'Terrain de badminton',l:13.4,h:6.1},
 volley:{nom:'Terrain de volley-ball',l:18,h:9},
 piste:{nom:'Piste d\'athlétisme (ligne droite)',l:40,h:6},
 praticable:{nom:'Praticable de gymnastique',l:12,h:12},
 libre:{nom:'Espace de travail',l:20,h:12}
};
V.TYPES_ELEMENTS={joueurA:'Joueur équipe A (rond)',joueurB:'Joueur équipe B (triangle)',ballon:'Ballon / volant',plot:'Plot',fleche:'Flèche',zone:'Zone',texte:'Texte'};
V.NATURES={deplacement:'déplacement (pointillés)',passe:'passe (trait fin)',tir:'tir ou frappe (trait épais)',course:'course (tirets longs)'};
const PAD=1.6;
function marquages(t,k){const T=V.TERRAINS[t]||V.TERRAINS.libre,L=T.l,H=T.h,s=[];const ln=(x1,y1,x2,y2,d)=>s.push(`<line x1="${x1*k}" y1="${y1*k}" x2="${x2*k}" y2="${y2*k}"${d?` stroke-dasharray="${d}"`:''}/>`);
 s.push(`<rect x="0" y="0" width="${L*k}" height="${H*k}"/>`);
 if(t==='handball'){ln(L/2,0,L/2,H);for(const g of[0,L]){const sg=g?-1:1;
   const arc=(r,d)=>s.push(`<path d="M${g*k} ${(H/2-1.5-r)*k} A${r*k} ${r*k} 0 0 ${g?0:1} ${(g+sg*r)*k} ${(H/2-1.5)*k} L${(g+sg*r)*k} ${(H/2+1.5)*k} A${r*k} ${r*k} 0 0 ${g?0:1} ${g*k} ${(H/2+1.5+r)*k}"${d?` stroke-dasharray="${d}"`:''} fill="none"/>`);
   arc(6);arc(9,'6 5');s.push(`<rect x="${(g?L:-0.8)*k}" y="${(H/2-1.5)*k}" width="${0.8*k}" height="${3*k}" class="but"/>`);ln(g+sg*7,H/2-0.5,g+sg*7,H/2+0.5)}}
 else if(t==='badminton'){ln(L/2,-0.6,L/2,H+0.6);s.push(`<line x1="${L/2*k}" y1="${-0.6*k}" x2="${L/2*k}" y2="${(H+0.6)*k}" class="filet"/>`);ln(0,0.46,L,0.46);ln(0,H-0.46,L,H-0.46);
  for(const x of[L/2-1.98,L/2+1.98])ln(x,0,x,H);ln(0.76,0,0.76,H);ln(L-0.76,0,L-0.76,H);ln(0,H/2,L/2-1.98,H/2);ln(L/2+1.98,H/2,L,H/2)}
 else if(t==='volley'){s.push(`<line x1="${L/2*k}" y1="${-0.8*k}" x2="${L/2*k}" y2="${(H+0.8)*k}" class="filet"/>`);ln(L/2-3,0,L/2-3,H);ln(L/2+3,0,L/2+3,H)}
 else if(t==='piste'){for(let i=1;i<5;i++)ln(0,i*H/5,L,i*H/5);ln(5,0,5,H);s.push(`<line x1="${35*k}" y1="0" x2="${35*k}" y2="${H*k}" class="arrivee"/>`);
  s.push(`<text x="${5*k}" y="${(H+1.1)*k}" text-anchor="middle">0 m</text><text x="${20*k}" y="${(H+1.1)*k}" text-anchor="middle">15 m</text><text x="${35*k}" y="${(H+1.1)*k}" text-anchor="middle">30 m</text>`);ln(20,H,20,H+0.35)}
 else if(t==='praticable'){ln(0,0,L,H,'4 6');ln(L,0,0,H,'4 6')}
 return s.join('')}
function etiquette(e){return e.label?String(e.label):''}
/* Rendu SVG d'un schéma {terrain, elements:[{type,x,y,label,x2,y2,nature,w,h,texte}], titre} */
V.schemaSVG=function(sc,opt){opt=opt||{};if(!sc)return'';const t=V.TERRAINS[sc.terrain]?sc.terrain:'libre',T=V.TERRAINS[t],k=opt.echelle||30,H=(T.h+2*PAD)*k;
 const x0=sc.demi==='droite'?T.l/2-PAD:-PAD,x1=sc.demi==='gauche'?T.l/2+PAD:T.l+PAD,W=(x1-x0)*k;
 const el=(sc.elements||[]).map((e,i)=>{const x=(+e.x||0)*k,y=(+e.y||0)*k,id=` data-i="${i}"`;
  if(e.type==='fleche'){const x2=(+e.x2||0)*k,y2=(+e.y2||0)*k,n=e.nature||'deplacement';return`<line${id} class="fl fl-${n}" x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" marker-end="url(#rbm-${n==='tir'?'tir':'f'})"/>`}
  if(e.type==='zone')return`<g${id}><rect class="zn" x="${x}" y="${y}" width="${(+e.w||2)*k}" height="${(+e.h||2)*k}" rx="${0.3*k}"/>${e.label?`<text x="${x+(+e.w||2)*k/2}" y="${y+(+e.h||2)*k/2}" class="znt" text-anchor="middle" dominant-baseline="middle" style="font-size:${Math.min(0.75*k,(+e.w||2)*k*0.92/(String(e.label).length*0.58))}px">${esc(e.label)}</text>`:''}</g>`;
  if(e.type==='plot')return`<path${id} class="pl" d="M${x} ${y-0.45*k}L${x+0.35*k} ${y+0.3*k}L${x-0.35*k} ${y+0.3*k}Z"/>`;
  if(e.type==='ballon')return`<circle${id} class="bl" cx="${x}" cy="${y}" r="${0.32*k}"/>`;
  if(e.type==='texte')return`<text${id} class="tx" x="${x}" y="${y}" text-anchor="middle">${esc(e.texte||e.label||'')}</text>`;
  const r=0.62*k,lab=etiquette(e);
  const forme=e.type==='joueurB'?`<path class="jB" d="M${x} ${y-r*1.15}L${x+r} ${y+r*0.75}L${x-r} ${y+r*0.75}Z"/>`:`<circle class="jA" cx="${x}" cy="${y}" r="${r}"/>`;
  const court=lab.length<=3;return`<g${id}>${forme}${lab?court?`<text x="${x}" y="${y+(e.type==='joueurB'?r*0.35:0)}" class="jt ${e.type==='joueurB'?'jtB':'jtA'}" text-anchor="middle" dominant-baseline="middle" style="font-size:${lab.length>2?0.55*k:0.7*k}px">${esc(lab)}</text>`:`<text x="${x}" y="${y+r*1.25}" class="jl" text-anchor="middle" dominant-baseline="hanging" style="font-size:${0.6*k}px">${esc(lab)}</text>`:''}</g>`}).join('');
 const desc=V.decrire(sc);
 return`<svg class="rb-schema" viewBox="${x0*k} ${-PAD*k} ${W} ${H}" role="img" aria-label="${esc(desc)}" style="font-size:${0.75*k}px">
<defs><marker id="rbm-f" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${opt.fleche||6}" markerHeight="${opt.fleche||6}" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="mk"/></marker>
<marker id="rbm-tir" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" class="mk"/></marker></defs>
<rect x="${x0*k}" y="${-PAD*k}" width="${W}" height="${H}" class="fond"/><g class="terrain">${marquages(t,k)}</g>${el}</svg>`};
/* Légende accessible (formes + traits, pas de couleur seule) */
V.legende=function(sc){if(!sc)return'';const types=new Set((sc.elements||[]).map(e=>e.type==='fleche'?'f-'+(e.nature||'deplacement'):e.type)),o=[];
 if(types.has('joueurA'))o.push('● rond = équipe A'+(sc.nomA?' ('+sc.nomA+')':''));if(types.has('joueurB'))o.push('▲ triangle = équipe B'+(sc.nomB?' ('+sc.nomB+')':''));
 if(types.has('ballon'))o.push('○ petit rond = ballon');if(types.has('plot'))o.push('▴ = plot');
 for(const n of Object.keys(V.NATURES))if(types.has('f-'+n))o.push((n==='deplacement'?'┈┈▶ ':n==='passe'?'──▶ ':n==='tir'?'━━▶ ':'— —▶ ')+V.NATURES[n].split(' (')[0]);
 return o.join(' · ')};
/* Description en mots, avec repères spatiaux (gauche/droite/haut/bas du schéma) */
function ou(x,y,T){const h=x<T.l/3?'à gauche':x>2*T.l/3?'à droite':'au milieu',v=y<T.h/3?'en haut':y>2*T.h/3?'en bas':'';return v?(h==='au milieu'?v+' au milieu':v+' '+h):h}
V.decrire=function(sc){if(!sc)return'';const t=V.TERRAINS[sc.terrain]?sc.terrain:'libre',T=V.TERRAINS[t],E=sc.elements||[];
 const nom=e=>e.label?(/^[A-Z]{1,2}\d{0,2}$/.test(e.label)?(e.type==='joueurB'?'le joueur ':e.type==='joueurA'?'le joueur ':'')+e.label:e.label):(e.type==='joueurB'?'un joueur de l\'équipe B':e.type==='joueurA'?'un joueur de l\'équipe A':V.TYPES_ELEMENTS[e.type]||e.type);
 const proche=(x,y)=>{for(const types of[['joueurA','joueurB'],['plot','ballon']]){let b=null,d=1e9;for(const e of E){if(!types.includes(e.type))continue;const dd=Math.hypot(e.x-x,e.y-y);if(dd<d){d=dd;b=e}}if(d<1.6)return b}return null};
 const du=e=>{const n=nom(e);return n.startsWith('le ')?'du '+n.slice(3):n.startsWith('un ')?'d\'un '+n.slice(3):'de '+n};
 const ph=[sc.demi?`Schéma : moitié ${sc.demi==='droite'?'droite':'gauche'} d'un ${T.nom.toLowerCase()} (${String(T.l/2).replace('.',',')} m sur ${String(T.h).replace('.',',')} m), vu de dessus.`:`Schéma : ${T.nom.toLowerCase()} de ${String(T.l).replace('.',',')} m sur ${String(T.h).replace('.',',')} m, vu de dessus.`];
 const A=E.filter(e=>e.type==='joueurA'),B=E.filter(e=>e.type==='joueurB');
 if(A.length)ph.push(`${A.length} joueur${A.length>1?'s':''} de l'équipe A (ronds) : ${A.map(e=>(e.label||'')+' '+ou(e.x,e.y,T)).join(', ')}.`);
 if(B.length)ph.push(`${B.length} joueur${B.length>1?'s':''} de l'équipe B (triangles) : ${B.map(e=>(e.label||'')+' '+ou(e.x,e.y,T)).join(', ')}.`);
 const pl=E.filter(e=>e.type==='plot');if(pl.length)ph.push(`${pl.length} plot${pl.length>1?'s':''}.`);
 for(const z of E.filter(e=>e.type==='zone'))ph.push(`Une zone${z.label?' « '+z.label+' »':''} ${ou(z.x+(z.w||2)/2,z.y+(z.h||2)/2,T)}.`);
 for(const f of E.filter(e=>e.type==='fleche')){const a=proche(f.x,f.y),b=proche(f.x2,f.y2),n=f.nature||'deplacement';
  const verbe=n==='passe'?'Passe':n==='tir'?'Tir':n==='course'?'Course':'Déplacement';
  ph.push(`${verbe}${f.label?' ('+f.label+')':''}${a?' '+du(a):', départ '+ou(f.x,f.y,T)}${b?' vers '+nom(b):', arrivée '+ou(f.x2,f.y2,T)}.`)}
 for(const x of E.filter(e=>e.type==='texte'))ph.push(`Indication : ${x.texte||x.label}.`);
 if(sc.note)ph.push(sc.note);
 return ph.join(' ')};
/* Vérifie qu'un schéma reçu (IA ou fichier) est cohérent : terrain connu, éléments dans le terrain */
V.validerSchema=function(sc){if(!sc||typeof sc!=='object')return null;const t=V.TERRAINS[sc.terrain]?sc.terrain:'libre',T=V.TERRAINS[t],ok=[],pb=[];
 const dans=(x,y)=>isFinite(x)&&isFinite(y)&&x>=-PAD&&x<=T.l+PAD&&y>=-PAD&&y<=T.h+PAD;
 for(const e of Array.isArray(sc.elements)?sc.elements:[]){if(!e||!V.TYPES_ELEMENTS[e.type]){pb.push('élément inconnu');continue}
  const x=+e.x,y=+e.y;if(!dans(x,y)||(e.type==='fleche'&&!dans(+e.x2,+e.y2))){pb.push((e.label||e.type)+' hors du terrain');continue}
  const o={type:e.type,x:Math.round(x*10)/10,y:Math.round(y*10)/10};if(e.label)o.label=String(e.label).slice(0,12);
  if(e.type==='fleche'){o.x2=Math.round(+e.x2*10)/10;o.y2=Math.round(+e.y2*10)/10;o.nature=V.NATURES[e.nature]?e.nature:'deplacement'}
  if(e.type==='zone'){o.w=Math.max(0.5,Math.min(T.l,+e.w||2));o.h=Math.max(0.5,Math.min(T.h,+e.h||2))}
  if(e.type==='texte')o.texte=String(e.texte||e.label||'').slice(0,40);ok.push(o)}
 return{schema:Object.assign({terrain:t,elements:ok,note:sc.note?String(sc.note).slice(0,200):''},['droite','gauche'].includes(sc.demi)?{demi:sc.demi}:{}),problemes:pb}};

/* Styles des pictogrammes et des schémas (pas d'information par la couleur seule) */
const st=document.createElement('style');st.textContent=`.rb-schema{width:100%;height:auto;display:block;border-radius:14px;user-select:none;-webkit-user-select:none}
.rb-schema .fond{fill:#e9f3e4}.rb-schema .terrain{fill:none;stroke:#fff;stroke-width:2.4}.rb-schema .terrain rect:first-child{fill:#cfe6c3}.rb-schema .terrain text{fill:#333;stroke:none;font-weight:700}
.rb-schema .filet{stroke:#222!important;stroke-width:5!important}.rb-schema .arrivee{stroke:#222!important;stroke-width:5!important;stroke-dasharray:6 6}.rb-schema .but{fill:#fff;stroke:#333}
.rb-schema .jA{fill:#1f63d6;stroke:#0b2b66;stroke-width:2}.rb-schema .jB{fill:#e8590c;stroke:#6b2200;stroke-width:2}.rb-schema .jt{font-weight:800;fill:#fff;pointer-events:none}.rb-schema .jl{font-weight:800;fill:#111;paint-order:stroke;stroke:#e9f3e4;stroke-width:4px;pointer-events:none}.rb-schema .jtB{fill:#fff}
.rb-schema .bl{fill:#fff;stroke:#111;stroke-width:2.5}.rb-schema .pl{fill:#ffb000;stroke:#5a3b00;stroke-width:1.6}
.rb-schema .fl{stroke:#111;stroke-width:2.6;fill:none}.rb-schema .fl-deplacement{stroke-dasharray:3 5}.rb-schema .fl-passe{stroke-width:2}.rb-schema .fl-tir{stroke-width:5}.rb-schema .fl-course{stroke-dasharray:12 6}.rb-schema .mk{fill:#111}
.rb-schema .zn{fill:#ffffff66;stroke:#333;stroke-width:2;stroke-dasharray:8 5}.rb-schema .znt,.rb-schema .tx{fill:#222;font-weight:700}
.rb-picto{vertical-align:middle;flex:none}`;document.head.appendChild(st);
window.RBV=V})();
