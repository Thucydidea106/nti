// Page d'édition du site (nti-coaching.com/edition).
// Une zone est modifiable seulement si le HTML du site porte data-edit="nom" (texte)
// ou data-edit-img="nom" (image). Le même nom sur plusieurs pages = modifié partout.
// Tout le reste (tarifs, avis, CGV, mentions légales, menu) est verrouillé.
(() => {
'use strict';

const DEPOT = 'Thucydidea106/nti', BRANCHE = 'main';
const PAGES = { 'index.html': 'Accueil', 'services.html': 'Services & tarifs', 'conseils.html': 'Conseils', 'qui-suis-je.html': 'Qui suis-je ?' };
const MARQUE = 'Édition : ', RETOUR = 'Retour en arrière : ';
const ESSAI = window.ESSAI || null; // version d'essai : rien n'est envoyé
const CLE = 'nti-cle-edition';

// ---------- Interface, isolée des styles du site ----------
const hote = document.getElementById('edition');
const ui = hote.attachShadow({ mode: 'open' });
ui.innerHTML = `<style>
*{box-sizing:border-box}
:host{font:16px/1.45 Inter,Arial,sans-serif;color:#25210f}
[hidden]{display:none!important}
.barre{position:fixed;z-index:50;inset:auto 0 0;background:#25210f;color:#fff;padding:10px max(12px,calc((100% - 1160px)/2));display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;box-shadow:0 -4px 18px #0004}
#etat{flex:1 1 220px;font-size:15px}
button,select,input{font:inherit;min-height:44px;border-radius:10px}
button{border:0;padding:8px 18px;font-weight:700;cursor:pointer;background:#fff;color:#25210f}
button.fort{background:#aac4d4}
button.discret{background:none;color:inherit;border:1px solid currentColor;font-weight:400}
button:disabled{opacity:.4;cursor:default}
select{border:1px solid #fff8;background:#25210f;color:#fff;padding:8px;max-width:100%}
:focus-visible{outline:3px solid #e0a37f;outline-offset:2px}
dialog{border:0;border-radius:18px;padding:26px;width:min(560px,calc(100% - 24px));max-height:calc(100dvh - 24px);overflow:auto;color:#25210f;background:#fefcf8}
dialog::backdrop{background:#25210fb0}
h2{margin:0 0 12px;font-size:23px;line-height:1.2}
label{display:block;margin-top:16px;font-weight:700}
label.case{font-weight:400;display:flex;gap:10px;align-items:center}
label.case input{width:22px;min-height:22px}
input:not([type=checkbox]):not([type=range]){width:100%;border:1px solid #8a8069;padding:8px 12px;background:#fff;color:inherit}
input[type=range]{width:100%}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
dialog button{background:#e9e1d5}dialog button.fort{background:#4c683c;color:#fff}
.erreur{color:#9b1c1c;font-weight:700}
canvas{width:100%;max-height:46vh;object-fit:contain;touch-action:none;cursor:grab;display:block;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/20px 20px}
ul{padding-left:20px;overflow-wrap:anywhere}li{margin-block:10px}del{color:#8a3b2a}ins{color:#33552a;text-decoration:none;font-weight:700}
small{font-size:14px}
@media(max-width:600px){#etat{flex-basis:100%;order:-1;font-size:14px}.barre button{padding:8px 11px;font-size:15px}.barre select{flex:1 1 90px;width:0;min-width:90px}}
</style>
<div class="barre" id="barre" hidden>
  <select id="choix" aria-label="Page à modifier"></select>
  <span id="etat" role="status"></span>
  <button id="modifier" class="fort">Modifier</button>
  <button id="annuler" class="discret" hidden>Tout annuler</button>
  <button id="enregistrer" class="fort" hidden disabled>Enregistrer</button>
  <button id="retour" class="discret">Revenir en arrière</button>
</div>
<dialog id="connexion"><form>
  <h2>Modifier le site</h2>
  <p>Collez votre clé d’accès GitHub. Elle n’est demandée qu’une fois sur cet appareil.</p>
  <label for="cle">Clé d’accès</label>
  <input id="cle" type="password" autocomplete="current-password" placeholder="github_pat_…" required>
  <label class="case"><input id="garder" type="checkbox" checked> Retenir la clé sur cet appareil (jamais sur un ordinateur partagé)</label>
  <p><small>Pas de clé, ou clé expirée : <a href="https://github.com/settings/personal-access-tokens/new?name=Edition+nti-coaching&expires_in=366&contents=write" target="_blank" rel="noopener">en créer une</a> avec le compte GitHub de Camille. Choisir « Only select repositories », cocher « nti », puis « Generate token ».</small></p>
  <p class="erreur" id="erreur-cle" role="alert"></p>
  <div class="actions"><button class="fort">Ouvrir</button></div>
</form></dialog>
<dialog id="message"><h2></h2><div class="corps"></div><div class="actions"></div></dialog>
<dialog id="image"><form>
  <h2>Remplacer l’image</h2>
  <input id="fichier" type="file" accept="image/*" aria-label="Choisir une image">
  <div id="cadre" hidden>
    <p><small>Faites glisser l’image pour la recadrer.</small></p>
    <canvas id="toile"></canvas>
    <label for="zoom">Zoom</label><input id="zoom" type="range" min="1" max="3" step="0.01" value="1">
    <label for="alt">Que voit-on sur l’image ? <small>(lu aux personnes malvoyantes)</small></label><input id="alt" type="text" maxlength="150">
    <p><small>N’utilisez que des images qui vous appartiennent ou libres de droits, avec l’accord des personnes visibles.</small></p>
  </div>
  <p class="erreur" id="erreur-image" role="alert"></p>
  <div class="actions"><button class="fort" id="utiliser" disabled>Utiliser cette image</button><button type="button" id="fermer-image">Annuler</button></div>
</form></dialog>`;
const $ = id => ui.getElementById(id);

const style = document.createElement('style');
style.textContent = `body{padding-bottom:130px}
.en-edition [data-edit]{outline:2px dashed #b87552;outline-offset:5px;cursor:text;min-width:1em}
.en-edition [data-edit]:focus{outline:3px solid #2f6788;background:#fffc;color:#25210f}
.en-edition [data-edit-img]{outline:3px dashed #2f6788;outline-offset:-3px;cursor:pointer}
.modifie{outline-style:solid!important}`;
document.head.append(style);

function dire(texte) { $('etat').textContent = texte; }

// Boîte de dialogue ; corps = noeud ou texte ; rend l'indice du bouton choisi
function demander(titre, corps, boutons = ['OK']) {
  const d = $('message');
  d.querySelector('h2').textContent = titre;
  d.querySelector('.corps').replaceChildren(corps);
  return new Promise(fini => {
    d.querySelector('.actions').replaceChildren(...boutons.map((t, i) => {
      const b = document.createElement('button');
      b.textContent = t;
      if (!i) b.className = 'fort';
      b.addEventListener('click', () => { d.returnValue = String(i); d.close(String(i)); });
      return b;
    }));
    d.returnValue = '';
    d.addEventListener('close', () => fini(d.returnValue === '' ? -1 : +d.returnValue), { once: true });
    d.showModal();
  });
}

// ---------- GitHub ----------
let cle = '';
async function api(chemin, corps, methode) {
  let r;
  try {
    r = await fetch(`https://api.github.com/repos/${DEPOT}/${chemin}`, {
      method: methode || (corps ? 'POST' : 'GET'), cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cle}` },
      body: corps && JSON.stringify(corps),
    });
  } catch { throw Object.assign(new Error('Pas de connexion à GitHub. Vérifiez Internet et réessayez.'), { code: 0 }); }
  if (r.ok) return r.json();
  const texte = {
    401: 'Clé refusée : elle est mal copiée ou a expiré. Il faut en créer une nouvelle.',
    403: 'La clé n’a pas le droit de modifier le site (« Contents : Read and write »), ou trop d’essais : réessayez dans une heure.',
    404: 'La clé ne donne pas accès au dépôt du site.',
  }[r.status] || `GitHub a répondu par une erreur (${r.status}). Réessayez plus tard.`;
  throw Object.assign(new Error(texte), { code: r.status });
}
const versTexte = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

async function lireSite() {
  if (ESSAI) return { sha: 'essai', sources: { ...ESSAI.pages } };
  const sha = (await api(`git/ref/heads/${BRANCHE}`)).object.sha;
  const commit = await api(`git/commits/${sha}`);
  const arbre = await api(`git/trees/${commit.tree.sha}`);
  const sources = {};
  await Promise.all(Object.keys(PAGES).map(async p => {
    const f = arbre.tree.find(x => x.path === p);
    if (!f) throw new Error(`Page introuvable : ${p}`);
    sources[p] = versTexte((await api(`git/blobs/${f.sha}`)).content);
  }));
  return { sha, sources, commit, arbre: commit.tree.sha };
}

async function envoyer(base, arbre, message) {
  const c = await api('git/commits', { message, tree: arbre, parents: [base] });
  await api(`git/refs/heads/${BRANCHE}`, { sha: c.sha, force: false }, 'PATCH');
  return c.sha;
}

// ---------- Modification du code source, zone par zone ----------
const echap = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
const echapAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Texte saisi -> HTML sûr : gras, italique, retour à la ligne et « uni » (mots insécables) seulement
function propre(noeud) {
  let s = '';
  for (const n of noeud.childNodes) {
    if (n.nodeType === 3) { s += echap(n.data.replace(/[ \t\r\n]+/g, ' ')); continue; }
    if (n.nodeType !== 1) continue;
    const t = n.tagName.toLowerCase(), d = propre(n);
    if (t === 'br') s += '<br>';
    else if ((t === 'b' || t === 'strong') && d.trim()) s += `<b>${d}</b>`;
    else if ((t === 'i' || t === 'em') && d.trim()) s += `<i>${d}</i>`;
    else if (t === 'span' && n.className === 'uni' && d.trim()) s += `<span class="uni">${d}</span>`;
    else s += (t === 'div' || t === 'p') && s ? `<br>${d}` : d;
  }
  return s;
}
const serialiser = el => propre(el).replace(/^(\s|<br>)+|(\s|<br>)+$/g, '');

const zoneTexte = nom => new RegExp(`(<(\\w+)\\b[^>]*\\sdata-edit="${nom}"[^>]*>)([\\s\\S]*?)(</\\2>)`);
const zoneImage = nom => new RegExp(`<img\\b[^>]*\\sdata-edit-img="${nom}"[^>]*>`);

function appliquer(source, textes, images) {
  for (const [nom, html] of Object.entries(textes))
    source = source.replace(zoneTexte(nom), (_, debut, _t, _c, fin) => debut + html + fin);
  for (const [nom, im] of Object.entries(images))
    source = source.replace(zoneImage(nom), balise => balise
      .replace(/\ssrc="[^"]*"/, () => ` src="${im.chemin}"`)
      .replace(/\salt="[^"]*"/, () => ` alt="${echapAttr(im.alt)}"`));
  return source;
}

// ---------- État ----------
let site, page = 'index.html', edition = false, occupe = false;
let textes = {}, images = {}, origine = {};
const apercus = {};          // chemin d'une image nouvelle -> adresse locale
const nb = () => Object.keys(textes).length + Object.keys(images).length;

function relever() { // valeur de départ de chaque zone
  origine = {};
  for (const src of Object.values(site.sources)) {
    const doc = new DOMParser().parseFromString(src, 'text/html');
    for (const el of doc.querySelectorAll('[data-edit]')) origine[el.dataset.edit] = serialiser(el);
  }
}

function afficher(ancre) {
  const doc = new DOMParser().parseFromString(appliquer(site.sources[page], textes, images), 'text/html');
  doc.querySelectorAll('script').forEach(s => s.remove());
  for (const im of doc.querySelectorAll('img')) {
    const chemin = im.getAttribute('src');
    if (apercus[chemin]) im.setAttribute('src', apercus[chemin]);
    else if (ESSAI) im.setAttribute('src', ESSAI.images[chemin] || chemin);
  }
  const racine = document.getElementById('page');
  racine.replaceChildren(...[...doc.body.childNodes].map(n => document.adoptNode(n)));
  for (const im of racine.querySelectorAll('img')) im.addEventListener('error', () => {
    // image tout juste publiée, pas encore servie par le site
    const chemin = im.getAttribute('src');
    if (/^img\//.test(chemin) && !ESSAI) im.src = `https://raw.githubusercontent.com/${DEPOT}/${site.sha}/${chemin}`;
  }, { once: true });
  const bouton = racine.querySelector('#ouvre-menu');
  if (bouton) {
    bouton.hidden = false;
    racine.querySelector('header').classList.add('repliable');
    bouton.addEventListener('click', () => {
      const ouvert = racine.querySelector('#menu').classList.toggle('ouvert');
      bouton.setAttribute('aria-expanded', ouvert);
      bouton.textContent = ouvert ? 'Fermer' : 'Menu';
    });
  }
  racine.classList.toggle('en-edition', edition);
  for (const el of racine.querySelectorAll('[data-edit]')) {
    el.classList.toggle('modifie', el.dataset.edit in textes);
    if (edition) { el.contentEditable = 'true'; el.spellcheck = true; }
  }
  if (edition) for (const el of racine.querySelectorAll('[data-edit-img]')) {
    el.tabIndex = 0; el.setAttribute('role', 'button'); el.title = 'Remplacer cette image';
  }
  $('choix').value = page;
  if (ancre !== undefined) (ancre && racine.querySelector('#' + CSS.escape(ancre)) || document.documentElement).scrollIntoView();
  barre();
}

function barre() {
  const n = nb();
  $('modifier').hidden = edition;
  $('retour').hidden = edition;
  $('annuler').hidden = $('enregistrer').hidden = !edition;
  $('enregistrer').disabled = !n || occupe;
  $('annuler').disabled = $('modifier').disabled = $('retour').disabled = $('choix').disabled = occupe;
  $('annuler').textContent = n ? 'Tout annuler' : 'Terminer';
  if (occupe) return;
  if (edition) dire(n ? `${n} modification${n > 1 ? 's' : ''} à enregistrer` : 'Cliquez sur un texte ou une image encadrés. Le reste est verrouillé.');
}

// ---------- Édition des textes ----------
const racine = document.getElementById('page');
const zone = e => e.target.closest && e.target.closest('[data-edit]');

racine.addEventListener('input', e => {
  const el = zone(e); if (!el) return;
  const nom = el.dataset.edit, html = serialiser(el);
  if (html === origine[nom]) delete textes[nom]; else textes[nom] = html;
  el.classList.toggle('modifie', nom in textes);
  barre();
});
racine.addEventListener('keydown', e => {
  const im = e.target.closest('[data-edit-img]');
  if (im && edition && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ouvrirImage(im); }
});
racine.addEventListener('beforeinput', e => {
  const el = zone(e); if (!el) return;
  if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') {
    e.preventDefault();
    if (el.tagName === 'P') document.execCommand('insertLineBreak');
  }
}, true);
racine.addEventListener('paste', e => {
  if (!zone(e)) return;
  e.preventDefault();
  document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s+/g, ' '));
});
racine.addEventListener('drop', e => e.preventDefault());

racine.addEventListener('click', e => {
  const im = e.target.closest('[data-edit-img]');
  if (im && edition) { e.preventDefault(); ouvrirImage(im); return; }
  const a = e.target.closest('a'); if (!a) return;
  e.preventDefault();
  if (edition && zone(e)) return;
  const [p, ancre] = a.getAttribute('href').split('#');
  if (occupe) return;
  if (p in PAGES) { page = p; afficher(ancre || ''); }
  else if (!p) { const c = racine.querySelector('#' + CSS.escape(ancre)); if (c) c.scrollIntoView(); }
  else dire(/^https?:|^mailto:|^tel:/.test(p) ? 'Les liens vers l’extérieur sont désactivés ici.' : 'Cette page est verrouillée : écrivez à Pap pour la modifier.');
});

// ---------- Images ----------
let cadrage = null;
function ouvrirImage(el) {
  $('image').querySelector('form').reset();
  $('cadre').hidden = true; $('utiliser').disabled = true; $('erreur-image').textContent = '';
  cadrage = { nom: el.dataset.editImg, l: +el.getAttribute('width'), h: +el.getAttribute('height'), x: .5, y: .5, zoom: 1 };
  $('alt').value = '';
  $('image').showModal();
}
function dessiner(toile, l) {
  const { photo, x, y, zoom } = cadrage, ratio = cadrage.l / cadrage.h;
  toile.width = l; toile.height = Math.round(l / ratio);
  const pl = photo.naturalWidth, ph = photo.naturalHeight;
  const sl = Math.min(pl, ph * ratio) / zoom, sh = sl / ratio;
  cadrage.sl = sl; cadrage.sh = sh;
  toile.getContext('2d').drawImage(photo, (pl - sl) * x, (ph - sh) * y, sl, sh, 0, 0, toile.width, toile.height);
}
$('fichier').addEventListener('change', () => {
  const f = $('fichier').files[0]; if (!f) return;
  $('erreur-image').textContent = '';
  const photo = new Image(), url = URL.createObjectURL(f);
  photo.onload = () => {
    if (!photo.naturalWidth) return photo.onerror();
    Object.assign(cadrage, { photo, x: .5, y: .5, zoom: 1 });
    $('zoom').value = 1; $('cadre').hidden = false; $('utiliser').disabled = false;
    dessiner($('toile'), 800);
    if (cadrage.sl < cadrage.l * .8) $('erreur-image').textContent = 'Image un peu petite : elle risque d’être floue.';
  };
  photo.onerror = () => {
    URL.revokeObjectURL(url);
    $('cadre').hidden = true; $('utiliser').disabled = true;
    $('erreur-image').textContent = 'Ce fichier ne s’ouvre pas. Utilisez une image JPEG ou PNG.';
  };
  photo.src = url;
});
$('zoom').addEventListener('input', () => { cadrage.zoom = +$('zoom').value; dessiner($('toile'), 800); });
$('toile').addEventListener('pointerdown', e => { $('toile').setPointerCapture(e.pointerId); cadrage.prise = [e.clientX, e.clientY]; });
$('toile').addEventListener('pointermove', e => {
  if (!cadrage.prise) return;
  const { photo, sl, sh, prise } = cadrage, echelle = sl / $('toile').clientWidth;
  const borne = v => Math.min(1, Math.max(0, v));
  const jeuX = photo.naturalWidth - sl, jeuY = photo.naturalHeight - sh;
  if (jeuX > 1) cadrage.x = borne(cadrage.x - (e.clientX - prise[0]) * echelle / jeuX);
  if (jeuY > 1) cadrage.y = borne(cadrage.y - (e.clientY - prise[1]) * echelle / jeuY);
  cadrage.prise = [e.clientX, e.clientY];
  dessiner($('toile'), 800);
});
for (const t of ['pointerup', 'pointercancel']) $('toile').addEventListener(t, () => { cadrage.prise = null; });
$('fermer-image').addEventListener('click', () => $('image').close());
$('image').querySelector('form').addEventListener('submit', async e => {
  e.preventDefault();
  const alt = $('alt').value.trim();
  if (!alt) { $('erreur-image').textContent = 'Décrivez l’image en quelques mots.'; $('alt').focus(); return; }
  const toile = document.createElement('canvas');
  // deux fois la taille d'affichage au plus, sans agrandir l'original
  dessiner(toile, Math.round(Math.min(cadrage.l * 2, 1600, Math.max(cadrage.sl, 50))));
  const enBlob = type => new Promise(r => toile.toBlob(r, type, .84));
  let blob = await enBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') { // Safari
    const c = toile.getContext('2d'); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#fefcf8'; c.fillRect(0, 0, toile.width, toile.height);
    blob = await enBlob('image/jpeg');
  }
  const url = await new Promise(r => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(blob); });
  const chemin = `img/${cadrage.nom}-${Date.now().toString(36)}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
  apercus[chemin] = url;
  images[cadrage.nom] = { chemin, alt, b64: url.split(',')[1] };
  $('image').close();
  afficher();
});

// ---------- Enregistrement ----------
const enClair = html => { const d = new DOMParser().parseFromString(html.replace(/<br>/g, ' / '), 'text/html'); return d.body.textContent; };
const portee = attr => Object.keys(PAGES).filter(p => site.sources[p].includes(attr)).map(p => PAGES[p]).join(', ');

function resume() {
  const ul = document.createElement('ul');
  const ligne = (ou, ...reste) => { const li = document.createElement('li'); li.append(ou + ' : ', ...reste); ul.append(li); };
  const balise = (t, s) => { const x = document.createElement(t); x.textContent = s; return x; };
  for (const [nom, html] of Object.entries(textes))
    ligne(portee(`data-edit="${nom}"`), balise('del', enClair(origine[nom])), document.createElement('br'), balise('ins', enClair(html)));
  for (const [nom, im] of Object.entries(images))
    ligne(portee(`data-edit-img="${nom}"`), balise('ins', `nouvelle image (${im.alt})`));
  return ul;
}

$('enregistrer').addEventListener('click', async () => {
  if (Object.values(textes).some(t => !enClair(t).trim())) return demander('Texte vide', 'Un texte a été entièrement effacé. Remettez quelques mots, ou écrivez à Pap pour supprimer le bloc.');
  if (Object.entries(textes).some(([n, t]) => /€|\beuros?\b/i.test(enClair(t)) && !/€|\beuros?\b/i.test(origine[n])))
    return demander('Pas de prix ici', 'Les prix figurent à plusieurs endroits (tarifs, boutons, CGV). Pour en changer un, écrivez à Pap.');
  if (await demander('Mettre en ligne ?', resume(), ['Mettre en ligne', 'Continuer à modifier']) !== 0) return;
  occupe = true; barre(); dire('Envoi en cours…');
  try {
    const zones = Object.keys(textes).length, n = nb();
    if (ESSAI) for (const p in site.sources) site.sources[p] = appliquer(site.sources[p], textes, images);
    else {
      const frais = await lireSite();
      if (frais.sha !== site.sha) { // le site a changé entre-temps : on reporte, sauf si la même zone a bougé
        const avant = site.sources;
        const lire = (s, re) => (s.match(re) || [''])[0];
        const heurt = [...Object.keys(textes).map(zoneTexte), ...Object.keys(images).map(zoneImage)]
          .some(re => Object.keys(PAGES).some(p => lire(avant[p], re) !== lire(frais.sources[p], re)));
        if (heurt) throw new Error('Le même passage a été modifié ailleurs entre-temps. Copiez votre texte, rechargez la page et recommencez.');
      }
      const arbre = [];
      for (const im of Object.values(images)) {
        const b = await api('git/blobs', { content: im.b64, encoding: 'base64' });
        arbre.push({ path: im.chemin, mode: '100644', type: 'blob', sha: b.sha });
      }
      const nouvelles = {};
      for (const p in PAGES) {
        nouvelles[p] = appliquer(frais.sources[p], textes, images);
        if (nouvelles[p] !== frais.sources[p]) arbre.push({ path: p, mode: '100644', type: 'blob', content: nouvelles[p] });
      }
      const t = await api('git/trees', { base_tree: frais.arbre, tree: arbre });
      const quoi = [zones && `${zones} texte${zones > 1 ? 's' : ''}`, n - zones && `${n - zones} image${n - zones > 1 ? 's' : ''}`].filter(Boolean).join(', ');
      const sha = await envoyer(frais.sha, t.sha, MARQUE + quoi);
      site = { sha, sources: nouvelles };
    }
    textes = {}; images = {}; edition = false; occupe = false;
    relever(); afficher();
    suivre();
  } catch (err) {
    occupe = false; barre(); dire('Rien n’a été mis en ligne.');
    await demander('Enregistrement impossible', err.code === 422 || err.code === 409 ? 'Le site vient de changer. Réessayez dans un instant : vos modifications sont toujours là.' : err.message);
  }
});

// Attend que le site public serve la nouvelle version
async function suivre() {
  if (ESSAI) return dire('Essai : enregistré ici seulement, rien n’a été mis en ligne.');
  const vise = site.sha, attendu = { ...site.sources };
  dire('Enregistré. En ligne dans une à deux minutes…');
  for (let i = 0; i < 24; i++) {
    await new Promise(r => setTimeout(r, 10000));
    if (site.sha !== vise) return;
    try {
      const pages = await Promise.all(Object.keys(PAGES).map(async p => (await (await fetch(`${p}?v=${Date.now()}`, { cache: 'no-store' })).text()) === attendu[p]));
      if (pages.every(Boolean)) { if (!edition) dire('C’est en ligne.'); return; }
    } catch { /* on réessaie */ }
  }
  if (!edition) dire('Enregistré, mais pas encore visible. Si rien ne change d’ici une heure, écrivez à Pap.');
}

$('retour').addEventListener('click', async () => {
  if (ESSAI) return demander('Revenir en arrière', 'Sur le vrai site, ce bouton annule la dernière mise en ligne faite depuis cette page. Dans l’essai, rechargez la page pour tout remettre.');
  occupe = true; barre(); dire('Vérification…');
  try {
    const frais = await lireSite(), c = frais.commit;
    if (!c.message.startsWith(MARQUE)) { await demander('Rien à annuler', 'La dernière mise en ligne ne vient pas de cette page, ou a déjà été annulée.'); return; }
    const quoi = c.message.slice(MARQUE.length).split('\n')[0], date = new Date(c.committer.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
    if (await demander('Revenir en arrière ?', `Annuler la mise en ligne du ${date} (${quoi}) et remettre la version précédente.`, ['Remettre la version précédente', 'Ne rien changer']) !== 0) return;
    const parent = await api(`git/commits/${c.parents[0].sha}`);
    await envoyer(frais.sha, parent.tree.sha, RETOUR + quoi);
    site = await lireSite(); relever(); afficher(); suivre();
  } catch (err) { await demander('Retour impossible', err.message); }
  finally { occupe = false; const t = $('etat').textContent; barre(); dire(t === 'Vérification…' ? '' : t); }
});

$('modifier').addEventListener('click', () => { edition = true; afficher(); });
$('annuler').addEventListener('click', async () => {
  if (nb() && await demander('Tout annuler ?', 'Vos modifications non enregistrées seront perdues.', ['Tout annuler', 'Continuer à modifier']) !== 0) return;
  textes = {}; images = {}; edition = false; afficher(); dire('');
});
$('choix').append(...Object.entries(PAGES).map(([p, t]) => new Option(t, p)));
$('choix').addEventListener('change', () => { page = $('choix').value; afficher(''); });
addEventListener('beforeunload', e => { if (nb()) e.preventDefault(); });

// ---------- Ouverture ----------
const memoire = { lire() { try { return localStorage.getItem(CLE) || ''; } catch { return ''; } }, ecrire(v) { try { v ? localStorage.setItem(CLE, v) : localStorage.removeItem(CLE); } catch { /* navigation privée */ } } };

async function ouvrir() {
  site = await lireSite();
  relever(); $('barre').hidden = false; afficher(); dire(ESSAI ? 'Version d’essai : rien n’est mis en ligne.' : '');
}
function connexion(erreur = '') { $('erreur-cle').textContent = erreur; $('connexion').showModal(); }
$('connexion').addEventListener('cancel', e => e.preventDefault());
$('connexion').querySelector('form').addEventListener('submit', async e => {
  e.preventDefault();
  cle = $('cle').value.trim(); $('erreur-cle').textContent = 'Vérification…';
  try {
    await api('git/blobs', { content: 'essai', encoding: 'utf-8' }); // vérifie le droit d'écrire, sans rien changer au site
    await ouvrir();
    if ($('garder').checked) memoire.ecrire(cle);
    $('cle').value = ''; $('connexion').close();
  } catch (err) { $('erreur-cle').textContent = err.message; }
});

(async () => {
  if (ESSAI) return ouvrir();
  cle = memoire.lire();
  if (!cle) return connexion();
  try { await ouvrir(); } catch (err) { if (err.code === 401) memoire.ecrire(''); connexion(err.message); }
})();
})();
