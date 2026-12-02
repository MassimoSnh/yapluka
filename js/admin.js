import { storePromise, euro, esc, byOrder } from "./store.js";
import { CATEGORIES, TAGS, ALLERGENES, CARTE_CATS, REGIMES } from "./seed.js";
import { RECETTES, SAISONS, saisonActuelle, proposerSemaine } from "./recettes.js";
import { iconFor } from "./icons.js";
import { loadMarche, trouverRef, carteMarche } from "./marche.js";
import { renderMachine, ficheCasier, platDuCasier, estVendu } from "./machine.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = await storePromise;

let S = null;            // état courant { settings, items, traiteur }
let demandes = [];
let tab = "jour";
let filterCat = "tout";
let started = false;
let MARCHE = null;
loadMarche().then(m => MARCHE = m);

const TITLES = { jour: "Bonjour 👋", carte: "La carte", distrib: "Distributeur", traiteur: "Traiteur", idees: "Idées de plats", reglages: "Réglages" };
const cats = () => (S?.settings.categories?.length ? S.settings.categories : CATEGORIES);
const catOf = (id) => cats().find(c => c.id === id) || { nom: "Autres", couleur: "#F4EBDD" };
const parsePrix = (v) => Math.round(parseFloat(String(v).replace(",", ".").replace(/[^\d.]/g, "")) * 100) / 100 || 0;

/* ───────── Toast ───────── */
let tt;
function toast(msg = "Enregistré ✓") {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 1800);
}
async function run(fn, msg) {
  try { await fn(); toast(msg); } catch (e) { console.error(e); toast("⚠️ Oups, pas enregistré. Vérifie la connexion."); }
}

/* ───────── Connexion ───────── */
if (store.mode === "demo") {
  $("#loginForm").hidden = true; $("#demoLogin").hidden = false; $("#demoBanner").hidden = false;
  $(".login p").textContent = "Mode démo : aucun mot de passe nécessaire.";
}
$("#demoLogin").onclick = () => store.login();
$("#loginForm").onsubmit = async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  $("#loginErr").textContent = "";
  try { await store.login(f.get("email"), f.get("pw")); }
  catch { $("#loginErr").textContent = "Email ou mot de passe incorrect."; }
};
$("#forgot").onclick = async () => {
  const email = $("#loginForm [name=email]").value;
  if (!email) { $("#loginErr").textContent = "Écris d'abord ton email ci-dessus."; return; }
  try { await store.resetPassword(email); $("#loginErr").textContent = "Un email de réinitialisation t'a été envoyé."; }
  catch { $("#loginErr").textContent = "Impossible d'envoyer l'email."; }
};

const _renderAll = () => { try { renderIdees(); } catch (e) {} };
store.onAuth(user => {
  $("#login").hidden = !!user; $("#app").hidden = !user;
  if (user && !started) {
    started = true;
    store.subscribe(s => { S = s; renderAll(); _renderAll(); });
    store.subscribeDemandes(d => { demandes = d; renderDemandes(); });
  }
});

/* ───────── Onglets ───────── */
$$(".tabbar button").forEach(b => b.onclick = () => setTab(b.dataset.tab));
$("#gear").onclick = () => setTab("reglages");
function setTab(t) {
  tab = t;
  $$(".tabbar button").forEach(b => b.classList.toggle("active", b.dataset.tab === t));
  $$(".view").forEach(v => v.hidden = v.dataset.view !== t);
  $("#topTitle").textContent = TITLES[t];
  $("#fab").hidden = !(t === "carte" || t === "jour" || t === "distrib");
  scrollTo(0, 0);
}
$("#topDate").textContent = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/* ───────── Rendu ───────── */
const thumb = (it) => `<div class="thumb" style="--c:${catOf(it.categorie).couleur};${it.image ? `background-image:url('${it.image}')` : ""}">${it.image ? "" : iconFor(it.categorie)}</div>`;

function row(it, right) {
  return `<li class="row ${it.dispo === false ? "out" : ""}" data-id="${it.id}">
    ${thumb(it)}
    <div class="r-main" data-edit="${it.id}">
      <div class="r-name">${esc(it.nom)}</div>
      <div class="r-sub"><span class="r-price">${euro(it.prix)}</span>
        ${it.dispo === false ? `<span class="pill red">Épuisé</span>` : ""}
        ${it.duJour ? `<span class="pill">⭐ du jour</span>` : ""}
        ${it.auDistributeur ? `<span class="pill green">Distrib.</span>` : ""}
        ${it.surCarte === false ? `<span class="pill">Hors carte</span>` : ""}
        ${!Array.isArray(it.allergenes) ? `<span class="pill warn">Allergènes à renseigner</span>` : ""}
        ${it.aVerifier ? `<span class="pill blue">Prix à vérifier</span>` : ""}
      </div>
    </div>
    <div class="r-actions">${right(it)}</div>
  </li>`;
}
const dispoSwitch = (it) => `<label class="switch" title="Disponible"><input type="checkbox" data-dispo="${it.id}" ${it.dispo !== false ? "checked" : ""}><i></i></label>`;

function renderAll() {
  if (!S) return;
  const s = S.settings;
  // Aujourd'hui
  if (document.activeElement !== $("#annonceTxt")) $("#annonceTxt").value = s.annonce?.texte || "";
  $("#annonceOn").checked = !!s.annonce?.actif;
  const jour = S.items.filter(i => i.duJour).sort(byOrder);
  $("#jourList").innerHTML = jour.length ? jour.map(i => row(i, it => `<button class="star on" data-star="${it.id}" aria-label="Retirer des plats du jour">⭐</button>${dispoSwitch(it)}`)).join("")
    : `<li class="empty">Aucun plat du jour.<br>Touche « + Choisir » pour en ajouter.</li>`;

  // Carte
  $("#catFilter").innerHTML = [`<button class="chip ${filterCat === "tout" ? "on" : ""}" data-f="tout">Tout (${S.items.length})</button>`,
    ...cats().map(c => `<button class="chip ${filterCat === c.id ? "on" : ""}" data-f="${c.id}">${esc(c.nom)}</button>`)].join("");
  renderCarte();

  // Distributeur
  renderMachineAdmin();

  // Traiteur
  $("#formuleList").innerHTML = [...S.traiteur].sort(byOrder).map(f => `
    <li class="row" data-id="${f.id}">
      <div class="thumb" style="--c:#CFE3D0;${f.image ? `background-image:url('${f.image}')` : ""}">${f.image ? "" : iconFor("traiteur")}</div>
      <div class="r-main" data-editf="${f.id}"><div class="r-name">${esc(f.nom)}</div><div class="r-sub"><span class="r-price">${euro(f.prix)}</span> ${esc(f.unite || "")}</div></div>
      <div class="r-actions"><span style="font-size:20px;color:var(--ink-2)">›</span></div>
    </li>`).join("") || `<li class="empty">Aucune formule.</li>`;

  renderCarteTraiteur();
  renderSettings();
}

function renderCarteTraiteur() {
  const link = new URL("traiteur.html", location.href).href;
  $("#carteLink").value = link;
  const carte = S.carte || [];
  $("#ctList").innerHTML = CARTE_CATS.map(c => {
    const its = carte.filter(i => i.categorie === c.id).sort(byOrder);
    return its.length ? `<li><h2 class="sec-title" style="margin:10px 0 4px;font-size:17px">${esc(c.nom)}</h2></li>` + its.map(i => `
      <li class="row ${i.dispo === false ? "out" : ""}">
        <div class="thumb" style="--c:#F3D3D4;${i.image ? `background-image:url('${i.image}')` : ""}">${i.image ? "" : iconFor("traiteur")}</div>
        <div class="r-main" data-editc="${i.id}"><div class="r-name">${esc(i.nom)}</div>
          <div class="r-sub"><span class="r-price">${euro(i.prix)}</span> ${esc(i.unite || "")}${i.min > 1 ? ` · min. ${i.min}` : ""}${i.aVerifier ? ` <span class="pill blue">Prix à vérifier</span>` : ""}</div></div>
        <div class="r-actions"><label class="switch" title="Disponible"><input type="checkbox" data-dispoc="${i.id}" ${i.dispo !== false ? "checked" : ""}><i></i></label></div>
      </li>`).join("") : "";
  }).join("") || `<li class="empty">La carte est vide.</li>`;
}

function renderCarte() {
  const q = $("#search").value.trim().toLowerCase();
  const list = S.items.filter(i => (filterCat === "tout" || i.categorie === filterCat) && (!q || i.nom.toLowerCase().includes(q)));
  const groups = (filterCat === "tout" ? [...cats(), { id: "__", nom: "Autres" }] : cats().filter(c => c.id === filterCat))
    .map(c => ({ c, its: list.filter(i => c.id === "__" ? !cats().find(x => x.id === i.categorie) : i.categorie === c.id).sort(byOrder) }))
    .filter(g => g.its.length);
  $("#carteList").innerHTML = groups.length ? groups.map(g => `
    <li><h2 class="sec-title" style="margin-top:14px">${esc(g.c.nom)}</h2></li>
    ${g.its.map(i => row(i, it => `<button class="star ${it.duJour ? "on" : ""}" data-star="${it.id}" aria-label="Plat du jour">⭐</button>${dispoSwitch(it)}`)).join("")}`).join("")
    : `<li class="empty">Aucun plat trouvé.</li>`;
}

let lastNb = null;
function renderDemandes() {
  const nb = demandes.filter(d => !d.lu).length;
  if (lastNb !== null && nb > lastNb) { toast("📩 Nouvelle demande de devis !"); navigator.vibrate?.([120, 60, 120]); }
  lastNb = nb;
  document.title = (nb ? `(${nb}) ` : "") + "Yapluka · Gestion";
  $("#badge").hidden = !nb; $("#badge").textContent = nb;
  try { majTiles(); } catch (e) {}
  const jourFr = (d) => d ? new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long" }) : "";
  $("#demandes").innerHTML = demandes.length ? demandes.map(d => {
    const type = d.type === "commande" ? `<span class="pill green">🛒 Commande en ligne</span>` : d.type === "devis" ? `<span class="pill blue">📄 Devis</span>` : `<span class="pill">✉️ Demande de devis</span>`;
    const lignes = d.devis?.lignes?.length ? d.devis.lignes : d.lignes;
    const total = d.devis?.total ?? d.total;
    return `
    <li class="demande ${d.lu ? "" : "new"}">
      <div class="d-head"><span>${esc(d.nom || "Sans nom")}${d.societe ? ` · ${esc(d.societe)}` : ""}</span><small>${new Date(d.creeLe).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</small></div>
      <div class="r-sub">${type}${d.devis?.numero ? `<span class="pill blue">${esc(d.devis.numero)}</span>` : ""}${d.devis?.envoyeLe ? `<span class="pill green">✉️ Envoyé le ${new Date(d.devis.envoyeLe).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>` : ""}</div>
      <div class="d-meta">${d.date ? `📅 ${jourFr(d.date)}${d.heure ? " à " + esc(d.heure) : ""} · ` : ""}${d.retrait ? esc(d.retrait) + " · " : ""}${d.personnes ? `👥 ${esc(d.personnes)} pers. · ` : ""}${d.formule ? esc(d.formule) : ""}${d.tel ? " · " + esc(d.tel) : ""}</div>
      ${lignes?.length ? `<ul class="d-lines">${lignes.map(l => `<li><span>${esc(l.qte)} × ${esc(l.nom)}</span><b>${euro((l.total ?? l.qte * l.prix))}</b></li>`).join("")}<li class="tot"><span>Total</span><span>${euro(total || 0)}</span></li></ul>` : ""}
      ${d.message ? `<div class="d-msg">${esc(d.message)}</div>` : ""}
      <div class="d-actions">
        <a class="btn small primary" href="devis.html?d=${encodeURIComponent(d.id)}">📄 ${d.devis ? "Voir le devis" : "Faire le devis"}</a>
        ${d.tel ? `<a class="btn small soft" href="tel:${esc(d.tel)}">📞 Appeler</a>` : ""}
        ${d.email ? `<a class="btn small soft" href="mailto:${esc(d.email)}?subject=${encodeURIComponent("Votre commande Yapluka")}">✉️ Répondre</a>` : ""}
        ${d.lu ? "" : `<button class="btn small soft" data-lu="${d.id}">Marquer traité</button>`}
        <button class="btn small danger" data-deld="${d.id}">Supprimer</button>
      </div>
    </li>`;
  }).join("") : `<li class="empty">Pas encore de commande. Elles arrivent ici quand un client commande sur la carte traiteur ou demande un devis.</li>`;
}

function renderSettings() {
  const f = $("#settingsForm"), s = S.settings;
  if (f.contains(document.activeElement) || f.dataset.dirty) return; // ne pas écraser une saisie en cours
  ["slogan", "intro", "distributeurTexte", "telephone", "email", "emailNotif", "adresse", "ville", "instagram", "facebook", "raisonSociale", "siret", "devisValidite", "devisConditions", "weekendTexte", "delaiCommande", "clickCollectUrl", "gmailScriptUrl"].forEach(k => f.elements[k].value = s[k] ?? "");
  setPhoto($("#heroPick"), s.heroImage);
  $("#horairesEdit").innerHTML = s.horaires.map((h, i) => `
    <div class="h-row ${h.ouvert ? "" : "off"}" data-i="${i}">
      <strong>${h.jour}</strong>
      <label class="switch"><input type="checkbox" data-h="ouvert" ${h.ouvert ? "checked" : ""}><i></i></label>
      <div class="times"><input type="time" data-h="debut" value="${h.debut}"> à <input type="time" data-h="fin" value="${h.fin}"></div>
      <input class="field closed-note" data-h="note" value="${esc(h.note || "")}" placeholder="Fermé (ou ex : retrait traiteur sur rdv)">
    </div>`).join("");
  $("#catsEdit").innerHTML = cats().map(c => `
    <div class="cat-row" data-id="${c.id}">
      <input type="color" value="${c.couleur}" data-c="couleur"><input class="field" value="${esc(c.nom)}" data-c="nom"><button type="button" class="x" data-delcat aria-label="Supprimer">✕</button>
    </div>`).join("");
}

/* ───────── Actions rapides ───────── */
const findItem = (id) => S.items.find(i => i.id === id);

document.addEventListener("change", e => {
  const idc = e.target.dataset.dispoc;
  if (idc) { const it = S.carte.find(x => x.id === idc); run(() => store.saveCarte({ ...it, dispo: e.target.checked }), e.target.checked ? "Disponible ✓" : "Masqué de la carte"); return; }
  const id = e.target.dataset.dispo;
  if (id) { const it = findItem(id); run(() => store.saveItem({ ...it, dispo: e.target.checked }), e.target.checked ? "Disponible ✓" : "Marqué épuisé"); }
});
document.addEventListener("click", e => {
  const t = e.target.closest("[data-star],[data-toggle],[data-edit],[data-editf],[data-editc],[data-f],[data-lu],[data-deld]");
  if (!t) return;
  const d = t.dataset;
  if (d.star) { const it = findItem(d.star); run(() => store.saveItem({ ...it, duJour: !it.duJour }), it.duJour ? "Retiré des plats du jour" : "⭐ Ajouté aux plats du jour"); }
  else if (d.toggle) { const it = findItem(d.toggle); run(() => store.saveItem({ ...it, dispo: it.dispo === false }), it.dispo === false ? "Disponible ✓" : "Marqué épuisé"); }
  else if (d.edit) openItem(findItem(d.edit));
  else if (d.editf) openFormule(S.traiteur.find(f => f.id === d.editf));
  else if (d.editc) openCarte(S.carte.find(f => f.id === d.editc));
  else if (d.f) { filterCat = d.f; renderAll(); }
  else if (d.lu) run(() => store.updateDemande(d.lu, { lu: true }), "Demande traitée ✓");
  else if (d.deld) {
    if (!t.classList.contains("armed")) { t.classList.add("armed"); t.textContent = "Confirmer ?"; setTimeout(() => { t.classList.remove("armed"); t.textContent = "Supprimer"; }, 3000); return; }
    run(() => store.deleteDemande(d.deld), "Supprimée");
  }
});
$("#search").oninput = renderCarte;

// Annonce
let annT;
$("#annonceTxt").oninput = () => { clearTimeout(annT); annT = setTimeout(() => run(() => store.saveSettings({ annonce: { actif: $("#annonceOn").checked, texte: $("#annonceTxt").value } })), 700); };
$("#annonceOn").onchange = () => run(() => store.saveSettings({ annonce: { actif: $("#annonceOn").checked, texte: $("#annonceTxt").value } }), $("#annonceOn").checked ? "Message affiché ✓" : "Message masqué");

async function bulk(fn) { for (const it of S.items) { const n = fn(it); if (n) await store.saveItem(n); } }
$("#allStock").onclick = () => run(() => bulk(it => it.dispo === false && { ...it, dispo: true }), "Tout est en stock ✓");
$("#newDay").onclick = (e) => {
  const b = e.currentTarget;
  if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Sûr ? Touche encore"; setTimeout(() => { delete b.dataset.armed; b.textContent = "🌅 Nouvelle journée"; }, 3000); return; }
  delete b.dataset.armed; b.textContent = "🌅 Nouvelle journée";
  run(async () => { await bulk(it => (it.dispo === false || it.duJour) && { ...it, dispo: true, duJour: false }); await store.touchDistributeur(); }, "Bonne journée ! ☀️");
};

/* ───────── Feuille (bottom sheet) ───────── */
function openSheet(html) {
  $("#sheetBody").innerHTML = html;
  $("#sheet").hidden = false; $("#sheetBg").hidden = false;
  document.body.style.overflow = "hidden";
  $("#sheet").scrollTop = 0;
}
function closeSheet() { $("#sheet").hidden = true; $("#sheetBg").hidden = true; document.body.style.overflow = ""; }
$("#sheetBg").onclick = closeSheet;
// glisser vers le bas pour fermer
let y0 = null;
$("#sheet").addEventListener("touchstart", e => { if ($("#sheet").scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
$("#sheet").addEventListener("touchend", e => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 120) closeSheet(); y0 = null; });

// Photos : redimensionnées et compressées dans le navigateur
function pickPhoto(max = 900) {
  return new Promise(res => {
    const inp = $("#fileInput"); inp.value = "";
    inp.onchange = () => {
      const file = inp.files[0]; if (!file) return res(null);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        res(c.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => { toast("Image illisible"); res(null); };
      img.src = URL.createObjectURL(file);
    };
    inp.click();
  });
}
function setPhoto(el, src) {
  el.classList.toggle("has", !!src);
  el.style.backgroundImage = src ? `url('${src}')` : "";
  el.querySelector("span").textContent = src ? "Changer" : "📷 Ajouter une photo";
  el.dataset.src = src || "";
}

function openItem(it, asNew = false) {
  const isNew = !it || asNew;
  it ||= { nom: "", prix: "", categorie: filterCat !== "tout" ? filterCat : cats()[0]?.id, description: "", tags: [], allergenes: [], image: "", dispo: true, duJour: tab === "jour", surCarte: true, auDistributeur: tab === "distrib", ordre: Date.now() };
  openSheet(`
    <h2>${isNew ? "Nouveau plat" : "Modifier le plat"}</h2>
    <form id="itemForm">
      <div class="photo-pick" id="itemPhoto"><span></span></div>
      <label>Nom du plat<input name="nom" required value="${esc(it.nom)}" placeholder="Ex : Hachis parmentier"></label>
      <label>Prix<div class="price-input"><input name="prix" inputmode="decimal" required value="${it.prix !== "" ? String(it.prix).replace(".", ",") : ""}" placeholder="0,00"></div></label>
      <div id="mkBox"></div>
      <label>Catégorie<div class="chips" id="catChips">${cats().map(c => `<button type="button" class="chip ${it.categorie === c.id ? "on" : ""}" data-cat="${c.id}">${esc(c.nom)}</button>`).join("")}</div></label>
      <label>Description <small>(facultatif)</small><textarea name="description" rows="2" placeholder="Ingrédients, accompagnement…">${esc(it.description)}</textarea></label>
      <label>Étiquettes<div class="chips" id="tagChips">${Object.entries(TAGS).map(([k, t]) => `<button type="button" class="chip ${it.tags?.includes(k) ? "on" : ""}" data-tag="${k}">${t.emoji} ${t.label}</button>`).join("")}</div></label>
      <label>Allergènes <small>(obligatoire : coche ceux que contient le plat)</small><div class="chips" id="allChips">${Object.entries(ALLERGENES).map(([k, n]) => `<button type="button" class="chip ${it.allergenes?.includes(k) ? "on" : ""}" data-al="${k}">${n}</button>`).join("")}</div></label>
      <div class="toggles">
        <div class="tg"><span>Disponible<small>Décoche quand c'est épuisé</small></span><label class="switch"><input type="checkbox" name="dispo" ${it.dispo !== false ? "checked" : ""}><i></i></label></div>
        <div class="tg"><span>⭐ Plat du jour<small>Mis en avant en haut du site</small></span><label class="switch"><input type="checkbox" name="duJour" ${it.duJour ? "checked" : ""}><i></i></label></div>
        <div class="tg"><span>Sur la carte</span><label class="switch"><input type="checkbox" name="surCarte" ${it.surCarte !== false ? "checked" : ""}><i></i></label></div>
        <div class="tg"><span>Au distributeur</span><label class="switch"><input type="checkbox" name="auDistributeur" ${it.auDistributeur ? "checked" : ""}><i></i></label></div>
      </div>
      <div class="sheet-actions">
        <button class="btn primary big" type="submit">${isNew ? "Ajouter le plat" : "Enregistrer"}</button>
        ${isNew ? `<button class="btn soft" type="button" id="cancel" style="grid-column:1/-1">Annuler</button>` : `<button class="btn soft" type="button" id="dup">Dupliquer</button><button class="btn danger" type="button" id="del">Supprimer</button>`}
      </div>
    </form>`);
  const ph = $("#itemPhoto"); setPhoto(ph, it.image);
  ph.onclick = async () => { const src = await pickPhoto(); if (src) setPhoto(ph, src); };
  let cat = it.categorie; const tags = new Set(it.tags || []);
  const majMarche = () => {
    const f = $("#itemForm")?.elements; if (!f) return;
    $("#mkBox").innerHTML = carteMarche(MARCHE, trouverRef(MARCHE, f.nom.value, cat), parsePrix(f.prix.value));
  };
  $("#itemForm").elements.nom.addEventListener("input", majMarche);
  $("#itemForm").elements.prix.addEventListener("input", majMarche);
  $("#catChips").onclick = e => { const b = e.target.closest("[data-cat]"); if (!b) return; cat = b.dataset.cat; $$("#catChips .chip").forEach(x => x.classList.toggle("on", x === b)); majMarche(); };
  if (!MARCHE) loadMarche().then(m => { MARCHE = m; majMarche(); }); else majMarche();
  $("#tagChips").onclick = e => { const b = e.target.closest("[data-tag]"); if (!b) return; tags.has(b.dataset.tag) ? tags.delete(b.dataset.tag) : tags.add(b.dataset.tag); b.classList.toggle("on"); };
  const alls = new Set(it.allergenes || []);
  $("#allChips").onclick = e => { const b = e.target.closest("[data-al]"); if (!b) return; alls.has(b.dataset.al) ? alls.delete(b.dataset.al) : alls.add(b.dataset.al); b.classList.toggle("on"); };
  const collect = () => {
    const f = $("#itemForm").elements;
    return { ...it, nom: f.nom.value.trim(), prix: parsePrix(f.prix.value), categorie: cat, description: f.description.value.trim(), tags: [...tags], allergenes: [...alls], aVerifier: false, image: ph.dataset.src,
      dispo: f.dispo.checked, duJour: f.duJour.checked, surCarte: f.surCarte.checked, auDistributeur: f.auDistributeur.checked };
  };
  $("#itemForm").onsubmit = e => { e.preventDefault(); const data = collect(); closeSheet(); run(() => store.saveItem(data), isNew ? "Plat ajouté ✓" : "Enregistré ✓"); };
  $("#cancel") && ($("#cancel").onclick = closeSheet);
  $("#dup") && ($("#dup").onclick = () => {
    const { id, ...c } = collect();
    closeSheet();
    openItem({ ...c, nom: c.nom + " (copie)", ordre: Date.now() }, true);
    $("#sheetBody h2").textContent = "Copie du plat";
  });
  $("#del") && ($("#del").onclick = e => {
    const b = e.currentTarget;
    if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Confirmer ?"; return; }
    closeSheet(); run(() => store.deleteItem(it.id), "Plat supprimé");
  });
}
function openPicker(kind) {
  const isJour = kind === "jour";
  const list = S.items.filter(i => isJour ? i.surCarte !== false : !i.auDistributeur).sort((a, b) => a.categorie.localeCompare(b.categorie) || byOrder(a, b));
  openSheet(`
    <h2>${isJour ? "Choisir les plats du jour" : "Ajouter au distributeur"}</h2>
    <ul class="list pick-list">${list.map(i => `
      <li class="row" data-pick="${i.id}">${thumb(i)}
        <div class="r-main"><div class="r-name">${esc(i.nom)}</div><div class="r-sub">${euro(i.prix)} · ${esc(catOf(i.categorie).nom)}</div></div>
        <div class="r-actions">${isJour ? `<span class="star ${i.duJour ? "on" : ""}">⭐</span>` : `<span class="btn small">Ajouter</span>`}</div>
      </li>`).join("") || `<li class="empty">Tous les plats y sont déjà.</li>`}</ul>
    <button class="btn primary big" id="donePick" style="margin-top:14px">Terminé</button>`);
  $("#donePick").onclick = closeSheet;
  $(".pick-list").onclick = e => {
    const r = e.target.closest("[data-pick]"); if (!r) return;
    const it = findItem(r.dataset.pick);
    if (isJour) { const on = !it.duJour; r.querySelector(".star").classList.toggle("on", on); run(() => store.saveItem({ ...it, duJour: on }), on ? "⭐ Plat du jour" : "Retiré"); }
    else { r.remove(); run(() => store.saveItem({ ...it, auDistributeur: true }), "Ajouté au distributeur ✓"); }
  };
}
$("#pickJour").onclick = () => openPicker("jour");
$("#pickDistrib").onclick = () => openPicker("distrib");

/* ───────── Distributeur vu de face ───────── */
let pinceau = null;
function renderMachineAdmin() {
  const dist = S.items.filter(i => i.auDistributeur).sort(byOrder);
  if ($("#pinceaux")) $("#pinceaux").innerHTML = dist.map(i => `<button class="chip ${pinceau === i.id ? "on" : ""}" data-pinceau="${i.id}">${esc(i.nom)}</button>`).join("")
    + `<button class="chip ${pinceau === "__vide" ? "on" : ""}" data-pinceau="__vide">🧽 Vider</button>`;
  const nomP = pinceau === "__vide" ? "vider les casiers" : pinceau ? `mettre « ${esc(S.items.find(i => i.id === pinceau)?.nom || "")} »` : "";
  $("#pinceauHint").innerHTML = pinceau ? `✋ Touche les casiers pour <b>${nomP}</b>. <a href="#" id="stopPinceau">Terminé</a>` : `Touche un casier pour voir le plat, le marquer <b>vendu</b> ou le vider.`;
  $("#machineAdmin").innerHTML = renderMachine(S, { admin: true, pinceau });
}

/* ───────── Photo de l'écran du distributeur ───────── */
const capFirst = t => { t = String(t || "").trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
function trouverPlat(c) {
  if (c.connu) { const x = S.items.find(i => i.nom === c.connu); if (x) return x; }
  const lu = norm(`${c.nom} ${c.detail || ""}`).split(" ").filter(w => w.length > 2);
  if (!lu.length) return null;
  let best = null, score = 0;
  for (const i of S.items) {
    const mots = norm(i.nom).split(" ").filter(w => w.length > 2);
    if (!mots.length) continue;
    const communs = mots.filter(m => lu.some(w => w === m || (w.length > 3 && (m.startsWith(w) || w.startsWith(m))))).length;
    const sc = communs / mots.length + (i.auDistributeur ? .05 : 0);
    if (sc > score) { score = sc; best = i; }
  }
  return score >= .6 ? best : null;
}
$("#photoDistrib").onclick = async () => {
  const btn = $("#photoDistrib"), label = btn.textContent;
  let src = null;
  if (store.mode !== "demo") { src = await pickPhoto(2000); if (!src) return; }
  btn.disabled = true; btn.textContent = "⏳ Lecture de l'écran…";
  try {
    const cases = (await store.lireDistributeur(src, S.items.map(i => i.nom))).sort((a, b) => a.n - b.n);
    if (!cases.some(c => c.nom)) throw new Error("vide");
    previewDistrib(cases);
  } catch (err) {
    console.error(err);
    toast(err.message === "vide" ? "Aucun plat trouvé. Reprends la photo bien en face de l'écran." : "La lecture n'a pas marché. Réessaie.");
  } finally { btn.disabled = false; btn.textContent = label; }
};
function previewDistrib(cases) {
  // Regroupe les casiers qui se suivent avec le même plat
  const groupes = [];
  for (const c of cases.filter(c => c.nom && !c.vide)) {
    const g = groupes[groupes.length - 1];
    if (g && norm(g.nom) === norm(c.nom) && g.prix === c.prix && g.fin === c.n - 1) { g.fin = c.n; g.ns.push(c.n); }
    else groupes.push({ ...c, debut: c.n, fin: c.n, ns: [c.n], plat: trouverPlat(c) });
  }
  const opts = (g) => `<option value="">➕ Nouveau plat : ${esc(capFirst(g.nom))}</option>` +
    [...S.items].sort((a, b) => (b.auDistributeur - a.auDistributeur) || a.nom.localeCompare(b.nom))
      .map(i => `<option value="${i.id}" ${g.plat?.id === i.id ? "selected" : ""}>${esc(i.nom)}</option>`).join("");
  openSheet(`
    <h2>Ce que j'ai lu sur l'écran</h2>
    <p class="hint" style="margin:-6px 0 12px">${store.mode === "demo" ? "Mode démo : voici la lecture de ta photo de l'écran. " : ""}Vérifie que chaque plat est le bon, puis touche « Mettre le site à jour ».</p>
    <ul class="list dist-lu">${groupes.map((g, k) => `
      <li class="row" data-g="${k}" style="display:block">
        <p class="dl-cas">${g.debut === g.fin ? `Casier ${g.debut}` : `Casiers ${g.debut} à ${g.fin}`}</p>
        <select class="dl-plat">${opts(g)}</select>
        <div class="dl-bas"><small>Lu : ${esc(g.nom)}${g.detail ? " · " + esc(g.detail) : ""}${g.poids ? " · " + esc(g.poids) : ""}</small>
        <label class="dl-prix"><input type="number" step="0.01" inputmode="decimal" value="${g.prix ?? ""}"> €</label></div>
      </li>`).join("")}</ul>
    <button class="btn primary big" id="distGo" style="width:100%;margin-top:14px">✅ Mettre le site à jour</button>
  `);
  $("#distGo").onclick = async () => {
    const cs = {};
    for (let n = 1; n <= 36; n++) cs[n] = { item: "", vendu: false, maj: Date.now() };
    try {
      for (const [k, g] of groupes.entries()) {
        const li = document.querySelector(`.dist-lu [data-g="${k}"]`);
        const id = li.querySelector(".dl-plat").value, prix = parseFloat(li.querySelector("input").value);
        let ref;
        if (id) {
          const it = S.items.find(i => i.id === id);
          const maj = { ...it, auDistributeur: true, ...(Number.isFinite(prix) ? { prix } : {}), ...(g.poids ? { poids: g.poids } : {}) };
          await store.saveItem(maj); ref = id;
        } else {
          const nom = capFirst(g.nom);
          const existe = S.items.find(i => norm(i.nom) === norm(nom));
          if (!existe) await store.saveItem({ nom, description: capFirst(g.detail), prix: Number.isFinite(prix) ? prix : 0, poids: g.poids || "", categorie: "plats", tags: [], image: "", dispo: true, duJour: false, surCarte: true, auDistributeur: true, aVerifier: true, ordre: Date.now() });
          ref = existe ? existe.id : nom;
        }
        g.ns.forEach(n => cs[n] = { item: ref, vendu: false, maj: Date.now() });
      }
      await store.saveSettings({ casiers: cs, majDistributeur: Date.now() });
      closeSheet(); toast("Distributeur à jour sur le site ✓");
    } catch (e) { console.error(e); toast("⚠️ Oups, pas enregistré. Vérifie la connexion."); }
  };
}
const casiers = () => ({ ...(S.settings.casiers || {}) });
function setCasier(n, val, msg) {
  const cs = casiers(); cs[n] = { ...(cs[n] || {}), ...val, maj: Date.now() };
  run(() => store.saveSettings({ casiers: cs, majDistributeur: Date.now() }), msg);
}
document.addEventListener("click", e => {
  const p = e.target.closest("[data-pinceau]");
  if (p) { pinceau = pinceau === p.dataset.pinceau ? null : p.dataset.pinceau; renderMachineAdmin(); return; }
  if (e.target.id === "stopPinceau") { e.preventDefault(); pinceau = null; renderMachineAdmin(); return; }
  const c = e.target.closest("#machineAdmin [data-casier]"); if (!c) return;
  const n = c.dataset.casier;
  if (pinceau === "__vide") return setCasier(n, { item: "", vendu: false }, `Casier ${n} vidé`);
  if (pinceau) return setCasier(n, { item: pinceau, vendu: false }, `Casier ${n} rempli ✓`);
  ouvrirCasierAdmin(n);
});
function ouvrirCasierAdmin(n) {
  const p = platDuCasier(S, n), vendu = estVendu(S, n);
  const dist = S.items.filter(i => i.auDistributeur).sort(byOrder);
  openSheet(`${ficheCasier(S, n)}
    <div class="sheet-actions" style="margin-top:6px">
      ${p ? `<button class="btn primary big" id="cVendu">${vendu ? "✓ Il est de nouveau dispo" : "✕ Il est vendu"}</button>` : ""}
      <label style="grid-column:1/-1">${p ? "Changer de plat" : "Mettre un plat dans ce casier"}
        <select class="field" id="cPlat"><option value="">— choisir —</option>${dist.map(i => `<option value="${i.id}" ${p && p.id === i.id ? "selected" : ""}>${esc(i.nom)}</option>`).join("")}</select></label>
      ${p ? `<button class="btn soft" id="cVider" style="grid-column:1/-1">🧽 Vider ce casier</button>` : ""}
    </div>`);
  $("#cVendu") && ($("#cVendu").onclick = () => { closeSheet(); setCasier(n, { vendu: !vendu }, vendu ? "De nouveau disponible ✓" : `Casier ${n} vendu`); });
  $("#cPlat").onchange = e => { if (!e.target.value) return; closeSheet(); setCasier(n, { item: e.target.value, vendu: false }, `Casier ${n} rempli ✓`); };
  $("#cVider") && ($("#cVider").onclick = () => { closeSheet(); setCasier(n, { item: "", vendu: false }, `Casier ${n} vidé`); });
}
$("#toutRempli").onclick = () => {
  const cs = casiers(); Object.keys(cs).forEach(k => cs[k] = { ...cs[k], vendu: false });
  run(() => store.saveSettings({ casiers: cs, majDistributeur: Date.now() }), "Tout est rempli ✓");
};
// Fonction prévue pour la lecture automatique des ventes (mail du distributeur) : casierVendu(8)
window.casierVendu = (n) => setCasier(String(n), { vendu: true }, `Casier ${n} vendu`);
$("#fab").onclick = () => openItem(null);

function openFormule(f) {
  const isNew = !f;
  f ||= { nom: "", description: "", prix: "", unite: "/ pers.", minimum: "", image: "", ordre: Date.now() };
  openSheet(`
    <h2>${isNew ? "Nouvelle formule" : "Modifier la formule"}</h2>
    <form id="fForm">
      <div class="photo-pick" id="fPhoto"><span></span></div>
      <label>Nom<input name="nom" required value="${esc(f.nom)}" placeholder="Ex : Plateau-repas"></label>
      <label>Description<textarea name="description" rows="3">${esc(f.description)}</textarea></label>
      <label>Prix « à partir de »<div class="price-input"><input name="prix" inputmode="decimal" required value="${f.prix !== "" ? String(f.prix).replace(".", ",") : ""}"></div></label>
      <div id="mkBox"></div>
      <label>Unité<input name="unite" value="${esc(f.unite)}" placeholder="/ pers."></label>
      <label>Minimum<input name="minimum" value="${esc(f.minimum)}" placeholder="dès 10 pers."></label>
      <div class="sheet-actions">
        <button class="btn primary big" type="submit">Enregistrer</button>
        ${isNew ? "" : `<button class="btn danger" type="button" id="delF" style="grid-column:1/-1">Supprimer la formule</button>`}
      </div>
    </form>`);
  const ph = $("#fPhoto"); setPhoto(ph, f.image);
  const majF = () => { const x = $("#fForm").elements; $("#mkBox").innerHTML = carteMarche(MARCHE, trouverRef(MARCHE, x.nom.value, "traiteur"), parsePrix(x.prix.value)); };
  $("#fForm").elements.nom.addEventListener("input", majF); $("#fForm").elements.prix.addEventListener("input", majF); majF();
  ph.onclick = async () => { const src = await pickPhoto(); if (src) setPhoto(ph, src); };
  $("#fForm").onsubmit = e => {
    e.preventDefault(); const x = e.target.elements;
    const data = { ...f, nom: x.nom.value.trim(), description: x.description.value.trim(), prix: parsePrix(x.prix.value), unite: x.unite.value, minimum: x.minimum.value, image: ph.dataset.src };
    closeSheet(); run(() => store.saveTraiteur(data));
  };
  $("#delF") && ($("#delF").onclick = e => {
    const b = e.currentTarget;
    if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Confirmer ?"; return; }
    closeSheet(); run(() => store.deleteTraiteur(f.id), "Formule supprimée");
  });
}
/* ───────── Import depuis une liste (photo → texte copié) ───────── */
const norm = (t) => String(t).toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function parseListe(txt) {
  return txt.split(/\n+/).map(l => l.replace(/^[\s\-–•*·>]+/, "").trim()).filter(Boolean).map(l => {
    let m = l.match(/^(.*?)[\s.…:=_\-–]*(\d{1,3})\s*€\s*(\d{2})\s*$/i)      // 9€80
         || l.match(/^(.*?)[\s.…:=_\-–]*(\d{1,3})(?:[.,](\d{1,2}))?\s*(?:€|e|eur|euros?)?\s*$/i); // 9,80 / 9.8
    if (!m || !m[1].trim()) return { nom: l, prix: null };
    const cents = m[3] ? (m[3].length === 1 ? m[3] + "0" : m[3]) : "00";
    return { nom: m[1].trim().replace(/[\s.…:]+$/, ""), prix: parseFloat(m[2] + "." + cents) };
  });
}
function openImport(fromJour) {
  openSheet(`
    <h2>Ajouter depuis une liste</h2>
    <form id="impForm">
      <button type="button" class="btn primary big" id="impPhoto" style="padding:22px">📷 Prendre la liste en photo</button>
      <p class="hint" style="margin:-4px 0 0;text-align:center">Écrite à la main ou imprimée : les plats et les prix sont lus tout seuls.</p>
      <p class="err" id="impMsg" style="text-align:center"></p>
      <label>Catégorie des nouveaux plats<div class="chips" id="impCat">${cats().map((c, i) => `<button type="button" class="chip ${i === 0 ? "on" : ""}" data-cat="${c.id}">${esc(c.nom)}</button>`).join("")}</div></label>
      <div class="toggles"><div class="tg"><span>⭐ Ce sont les plats du jour<small>Ils remplacent les plats du jour actuels</small></span><label class="switch"><input type="checkbox" name="jour" ${fromJour ? "checked" : ""}><i></i></label></div></div>
      <details><summary class="link" style="display:list-item;text-align:center">Ou taper / coller la liste</summary>
        <textarea name="txt" rows="6" style="margin-top:8px" placeholder="Hachis parmentier 9,80&#10;Salade niçoise ...... 8,50 €&#10;Tarte au citron 3€20"></textarea>
        <button class="btn soft wide" type="submit">Lire le texte</button>
      </details>
    </form>`);
  let cat = cats()[0]?.id;
  const jourOn = () => $("#impForm").elements.jour.checked;
  $("#impCat").onclick = e => { const b = e.target.closest("[data-cat]"); if (!b) return; cat = b.dataset.cat; $$("#impCat .chip").forEach(x => x.classList.toggle("on", x === b)); };
  $("#impPhoto").onclick = async () => {
    const btn = $("#impPhoto"), msg = $("#impMsg");
    if (store.mode === "demo") { msg.textContent = "La lecture de photo marche sur le site en ligne, pas en mode démo. Ici, utilise « Ou taper / coller la liste »."; return; }
    const src = await pickPhoto(1800);
    if (!src) return;
    btn.disabled = true; btn.textContent = "⏳ Lecture de la liste…"; msg.textContent = "";
    try {
      const lignes = await store.lireListe(src);
      if (!lignes.length) throw new Error("vide");
      previewImport(lignes, cat, jourOn());
    } catch (err) {
      console.error(err);
      btn.disabled = false; btn.textContent = "📷 Reprendre la photo";
      msg.textContent = err.message === "vide" ? "Aucun plat trouvé sur la photo. Essaie plus près, bien à plat et éclairé." : "La lecture n'a pas marché. Vérifie la connexion et réessaie.";
    }
  };
  $("#impForm").onsubmit = e => {
    e.preventDefault();
    const lignes = parseListe(e.target.elements.txt.value);
    if (!lignes.length) { toast("La liste est vide"); return; }
    previewImport(lignes, cat, jourOn());
  };
}
function previewImport(lignes, cat, jour) {
  const rows = lignes.map(l => ({ ...l, existant: S.items.find(i => norm(i.nom) === norm(l.nom)) }));
  openSheet(`
    <h2>Vérifie avant d'ajouter</h2>
    <p class="hint" style="margin:-6px 0 12px">Vérifie surtout les prix : corrige si un mot ou un chiffre a été mal lu. Décoche ce qui ne doit pas être ajouté.</p>
    <ul class="list" id="impList">${rows.map((r, i) => `
      <li class="row" style="grid-template-columns:auto 1fr 92px" data-i="${i}">
        <label class="switch"><input type="checkbox" ${r.prix != null ? "checked" : ""}><i></i></label>
        <div><input class="field" data-k="nom" value="${esc(r.nom)}" style="padding:9px 10px">
          <div class="r-sub" style="margin-top:4px">${r.existant ? `<span class="pill green">Mise à jour · avant ${euro(r.existant.prix)}</span>` : `<span class="pill">Nouveau</span>`}${r.prix == null ? `<span class="pill red">Prix manquant</span>` : ""}</div></div>
        <div class="price-input"><input class="field" data-k="prix" inputmode="decimal" value="${r.prix != null ? String(r.prix.toFixed(2)).replace(".", ",") : ""}" style="font-size:18px;padding:9px 26px 9px 10px"></div>
      </li>`).join("")}</ul>
    <button class="btn primary big" id="impGo" style="margin-top:14px">Valider</button>
    <button class="link" id="impBack">← Modifier la liste</button>`);
  $("#impBack").onclick = () => openImport(jour);
  $("#impGo").onclick = () => {
    const choisis = $$("#impList .row").filter(r => r.querySelector("input[type=checkbox]").checked).map(r => {
      const nom = r.querySelector("[data-k=nom]").value.trim(), prix = parsePrix(r.querySelector("[data-k=prix]").value);
      return { nom, prix, existant: S.items.find(i => norm(i.nom) === norm(nom)) };
    }).filter(x => x.nom);
    if (!choisis.length) { closeSheet(); return; }
    closeSheet();
    run(async () => {
      if (jour) for (const it of S.items) if (it.duJour && !choisis.some(c => c.existant?.id === it.id)) await store.saveItem({ ...it, duJour: false });
      let k = 0;
      for (const c of choisis) {
        const base = c.existant || { categorie: cat, description: "", tags: [], allergenes: [], image: "", surCarte: true, auDistributeur: false, ordre: Date.now() + k++ };
        await store.saveItem({ ...base, nom: c.nom, prix: c.prix, dispo: true, duJour: jour ? true : !!base.duJour });
      }
    }, `${choisis.length} plat${choisis.length > 1 ? "s" : ""} à jour ✓ Pense aux allergènes`);
  };
}
$("#importJour").onclick = () => openImport(true);
$("#importCarte").onclick = () => openImport(false);

$("#addFormule").onclick = () => openFormule(null);

/* ───────── Carte traiteur ───────── */
const UNITES = ["/ pers.", "les 10", "pièce", "la part", "le kg", "1 L"];
function openCarte(c) {
  const isNew = !c;
  c ||= { nom: "", categorie: CARTE_CATS[0].id, prix: "", unite: "/ pers.", min: 1, description: "", regimes: [], image: "", dispo: true, ordre: Date.now() };
  openSheet(`
    <h2>${isNew ? "Nouveau produit traiteur" : "Modifier le produit"}</h2>
    <form id="cForm">
      <div class="photo-pick" id="cPhoto"><span></span></div>
      <label>Nom<input name="nom" required value="${esc(c.nom)}" placeholder="Ex : Taboulé"></label>
      <label>Prix<div class="price-input"><input name="prix" inputmode="decimal" required value="${c.prix !== "" ? String(c.prix).replace(".", ",") : ""}" placeholder="0,00"></div></label>
      <label>Pour<div class="chips" id="uChips">${UNITES.map(u => `<button type="button" class="chip ${c.unite === u ? "on" : ""}" data-u="${u}">${u}</button>`).join("")}</div><input name="unite" value="${esc(c.unite)}" placeholder="ou écris l'unité (ex : le plateau de 20)"></label>
      <div id="mkBox"></div>
      <label>Quantité minimum<input name="min" inputmode="numeric" value="${c.min || 1}"></label>
      <label>Catégorie<div class="chips" id="ccChips">${CARTE_CATS.map(k => `<button type="button" class="chip ${c.categorie === k.id ? "on" : ""}" data-cc="${k.id}">${esc(k.nom)}</button>`).join("")}</div></label>
      <label>Description <small>(facultatif)</small><textarea name="description" rows="2">${esc(c.description)}</textarea></label>
      <label>Convient aux régimes<div class="chips" id="rgChips">${Object.entries(REGIMES).map(([k, r]) => `<button type="button" class="chip ${c.regimes?.includes(k) ? "on" : ""}" data-rg="${k}">${r.emoji} ${r.label}</button>`).join("")}</div></label>
      <div class="sheet-actions">
        <button class="btn primary big" type="submit">${isNew ? "Ajouter à la carte" : "Enregistrer"}</button>
        ${isNew ? "" : `<button class="btn danger" type="button" id="delC" style="grid-column:1/-1">Supprimer</button>`}
      </div>
    </form>`);
  const ph = $("#cPhoto"); setPhoto(ph, c.image);
  ph.onclick = async () => { const src = await pickPhoto(); if (src) setPhoto(ph, src); };
  const f = $("#cForm").elements;
  let cat = c.categorie; const regs = new Set(c.regimes || []);
  const majC = () => $("#mkBox").innerHTML = carteMarche(MARCHE, trouverRef(MARCHE, f.nom.value, cat === "chaud" ? "plats" : cat), parsePrix(f.prix.value));
  $("#uChips").onclick = e => { const b = e.target.closest("[data-u]"); if (!b) return; f.unite.value = b.dataset.u; $$("#uChips .chip").forEach(x => x.classList.toggle("on", x === b)); };
  $("#ccChips").onclick = e => { const b = e.target.closest("[data-cc]"); if (!b) return; cat = b.dataset.cc; $$("#ccChips .chip").forEach(x => x.classList.toggle("on", x === b)); majC(); };
  $("#rgChips").onclick = e => { const b = e.target.closest("[data-rg]"); if (!b) return; regs.has(b.dataset.rg) ? regs.delete(b.dataset.rg) : regs.add(b.dataset.rg); b.classList.toggle("on"); };
  f.nom.addEventListener("input", majC); f.prix.addEventListener("input", majC); majC();
  $("#cForm").onsubmit = e => {
    e.preventDefault();
    const data = { ...c, nom: f.nom.value.trim(), prix: parsePrix(f.prix.value), unite: f.unite.value.trim(), min: parseInt(f.min.value) || 1, categorie: cat, description: f.description.value.trim(), regimes: [...regs], image: ph.dataset.src, aVerifier: false };
    closeSheet(); run(() => store.saveCarte(data), isNew ? "Ajouté à la carte ✓" : "Enregistré ✓");
  };
  $("#delC") && ($("#delC").onclick = e => {
    const b = e.currentTarget;
    if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Confirmer ?"; return; }
    closeSheet(); run(() => store.deleteCarte(c.id), "Supprimé");
  });
}
$("#addCarte").onclick = () => openCarte(null);
$("#copyLink").onclick = async () => {
  const v = $("#carteLink").value;
  try { await navigator.clipboard.writeText(v); toast("Lien copié ✓ Colle-le dans ton message"); }
  catch { $("#carteLink").select(); toast("Sélectionné : fais Copier"); }
};

/* ───────── Idées de recettes ───────── */
let saisonF = saisonActuelle(), regF = "";
const TYPE_EMOJI = { viande: "🥩", volaille: "🍗", poisson: "🐟", vege: "🥕" };
const regBadges = (r) => r.map(k => REGIMES[k] ? `<span class="pill">${REGIMES[k].emoji} ${REGIMES[k].label}</span>` : "").join("");
const dejaCarte = (nom) => S?.items.some(i => norm(i.nom) === norm(nom));
function renderIdees() {
  $("#saisonFilter").innerHTML = Object.entries(SAISONS).map(([k, n]) => `<button class="chip ${saisonF === k ? "on" : ""}" data-sf="${k}">${n}${k === saisonActuelle() ? " (maintenant)" : ""}</button>`).join("");
  $("#regFilter").innerHTML = `<button class="chip ${!regF ? "on" : ""}" data-rf="">Tous régimes</button>` + Object.entries(REGIMES).map(([k, r]) => `<button class="chip ${regF === k ? "on" : ""}" data-rf="${k}">${r.emoji} ${r.label}</button>`).join("");
  const list = RECETTES.filter(x => x.s.includes(saisonF) && (!regF || x.r.includes(regF)));
  $("#recettes").innerHTML = list.map(x => `
    <li class="rec">
      <div class="rec-top"><b>${TYPE_EMOJI[x.t] || ""} ${esc(x.n)}</b>${dejaCarte(x.n) ? `<span class="pill green">Sur ma carte</span>` : `<button class="btn small" data-addrec="${esc(x.n)}">+ Ma carte</button>`}</div>
      ${x.d ? `<p>${esc(x.d)}</p>` : ""}
      <div class="tags">${regBadges(x.r)}</div>
      <span class="mo">📡 ${esc(x.m)}</span>
    </li>`).join("") || `<li class="empty">Aucune idée pour ce filtre.</li>`;
}
let semaine = null;
function renderSemaine() {
  if (!semaine) return;
  $("#semaine").innerHTML = semaine.map((j, i) => `
    <div class="sem-day"><h3>${j.jour}<button class="btn small" data-semjour="${i}">⭐ En plats du jour</button></h3>
      <ul>${j.plats.map(p => `<li><span>${TYPE_EMOJI[p.t] || ""} ${esc(p.n)}</span><small>${p.r.includes("vege") ? "🌱" : ""}${p.r.includes("sansPorc") ? "🐷✕" : ""}</small></li>`).join("")}</ul>
    </div>`).join("") + `<p class="hint">🌱 végé · 🐷✕ sans porc. Rappuie sur « Proposer ma semaine » pour une autre combinaison.</p>`;
}
$("#genSemaine").onclick = () => { semaine = proposerSemaine(parseInt($("#nbJour").value), saisonActuelle()); renderSemaine(); $("#genSemaine").textContent = "🔄 Autre proposition"; };
const PRIX_DEF = 9.9;
async function ajouterRecette(x, duJour = false) {
  const ex = S.items.find(i => norm(i.nom) === norm(x.n));
  if (ex) { if (duJour && !ex.duJour) await store.saveItem({ ...ex, duJour: true, dispo: true }); return; }
  const tags = x.r.includes("vege") ? ["vege"] : [];
  await store.saveItem({ nom: x.n, description: x.d, prix: PRIX_DEF, categorie: "plats", tags, image: "", dispo: true, duJour, surCarte: true, auDistributeur: true, aVerifier: true, ordre: Date.now() });
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-sf],[data-rf],[data-addrec],[data-semjour]"); if (!t) return;
  const d = t.dataset;
  if (d.sf) { saisonF = d.sf; renderIdees(); }
  else if (d.rf !== undefined) { regF = d.rf; renderIdees(); }
  else if (d.addrec) { const x = RECETTES.find(r => r.n === d.addrec); run(() => ajouterRecette(x), "Ajouté à la carte ✓ Pense au prix et aux allergènes"); }
  else if (d.semjour) {
    const j = semaine[d.semjour];
    run(async () => {
      for (const it of S.items) if (it.duJour) await store.saveItem({ ...it, duJour: false });
      for (const x of j.plats) await ajouterRecette(x, true);
    }, `⭐ Plats du ${j.jour.toLowerCase()} en ligne`);
  }
});

/* ───────── Réglages ───────── */
const sf = $("#settingsForm");
sf.addEventListener("input", () => sf.dataset.dirty = 1);
sf.addEventListener("change", e => {
  sf.dataset.dirty = 1;
  if (e.target.dataset.h === "ouvert") e.target.closest(".h-row").classList.toggle("off", !e.target.checked);
});
$("#heroPick").onclick = async () => { const src = await pickPhoto(1200); if (src) { setPhoto($("#heroPick"), src); sf.dataset.dirty = 1; } };
$("#heroRemove").onclick = () => { setPhoto($("#heroPick"), ""); sf.dataset.dirty = 1; };
$("#addCat").onclick = () => {
  $("#catsEdit").insertAdjacentHTML("beforeend", `<div class="cat-row" data-id="c${Date.now().toString(36)}"><input type="color" value="#CFE3D0" data-c="couleur"><input class="field" placeholder="Nom de la catégorie" data-c="nom"><button type="button" class="x" data-delcat>✕</button></div>`);
  sf.dataset.dirty = 1; $("#catsEdit .cat-row:last-child [data-c=nom]").focus();
};
$("#catsEdit").onclick = e => {
  const b = e.target.closest("[data-delcat]"); if (!b) return;
  const r = b.closest(".cat-row");
  if (S.items.some(i => i.categorie === r.dataset.id)) { toast("Cette catégorie contient encore des plats"); return; }
  r.remove(); sf.dataset.dirty = 1;
};
sf.onsubmit = e => {
  e.preventDefault();
  const f = sf.elements, p = {};
  ["slogan", "intro", "distributeurTexte", "telephone", "email", "emailNotif", "adresse", "ville", "instagram", "facebook", "raisonSociale", "siret", "devisConditions", "weekendTexte", "delaiCommande", "clickCollectUrl", "gmailScriptUrl"].forEach(k => p[k] = f[k].value.trim());
  p.devisValidite = parseInt(f.devisValidite.value) || 30;
  p.heroImage = $("#heroPick").dataset.src || "";
  p.horaires = $$("#horairesEdit .h-row").map((r, i) => ({
    jour: S.settings.horaires[i].jour, ouvert: r.querySelector("[data-h=ouvert]").checked,
    debut: r.querySelector("[data-h=debut]").value || "00:00", fin: r.querySelector("[data-h=fin]").value || "00:00",
    note: r.querySelector("[data-h=note]").value.trim()
  }));
  p.categories = $$("#catsEdit .cat-row").map(r => ({ id: r.dataset.id, nom: r.querySelector("[data-c=nom]").value.trim() || "Sans nom", couleur: r.querySelector("[data-c=couleur]").value }));
  delete sf.dataset.dirty; document.activeElement?.blur();
  run(() => store.saveSettings(p), "Réglages enregistrés ✓");
};
$("#logout").onclick = () => store.logout();
$("#seedBtn").onclick = e => {
  const b = e.currentTarget;
  if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Ça remplace la carte actuelle. Toucher encore pour confirmer."; return; }
  run(() => store.seed(), "Exemples remis ✓");
};

/* ───────── Accueil : gros boutons ───────── */
function openEpuise() {
  const list = S.items.filter(i => i.duJour || i.auDistributeur).sort((a, b) => (b.duJour - a.duJour) || byOrder(a, b));
  openSheet(`
    <h2>Qu'est-ce qui est fini ?</h2>
    <p class="hint" style="margin:-6px 0 12px">Touche un plat : il passe en <b>épuisé</b> (rouge). Touche encore pour le remettre.</p>
    <ul class="list big-toggles" id="epList">${list.map(i => `
      <li class="row ${i.dispo === false ? "out" : ""}" data-ep="${i.id}" style="cursor:pointer">${thumb(i)}
        <div class="r-main"><div class="r-name">${esc(i.nom)}</div></div>
        <div class="r-actions"><span class="state-btn">${i.dispo === false ? "✕ Épuisé" : "✓ Il en reste"}</span></div>
      </li>`).join("") || `<li class="empty">Aucun plat du jour pour l'instant.</li>`}</ul>
    <button class="btn primary big" id="epDone" style="margin-top:14px">Terminé</button>`);
  $("#epDone").onclick = closeSheet;
  $("#epList").onclick = e => {
    const r = e.target.closest("[data-ep]"); if (!r) return;
    const it = findItem(r.dataset.ep), out = it.dispo !== false;
    r.classList.toggle("out", out); r.querySelector(".state-btn").textContent = out ? "✕ Épuisé" : "✓ Il en reste";
    run(() => store.saveItem({ ...it, dispo: !out }), out ? "Marqué épuisé" : "Disponible ✓");
  };
}
document.querySelector(".tiles").addEventListener("click", e => {
  const t = e.target.closest("[data-go]"); if (!t) return;
  const go = t.dataset.go;
  if (go === "photo") openImport(true);
  else if (go === "jour") openPicker("jour");
  else if (go === "epuise") openEpuise();
  else if (go === "commandes") setTab("traiteur");
  else if (go === "devis") location.href = "devis.html";
  else if (go === "idees") setTab("idees");
  else if (go === "message") { const p = $("#annonceTxt"); p.scrollIntoView({ block: "center", behavior: "smooth" }); setTimeout(() => p.focus(), 400); }
});
function majTiles() {
  const nb = demandes.filter(d => !d.lu).length;
  $("#tileBadge").hidden = !nb; $("#tileBadge").textContent = nb;
  $("#tileCmd").textContent = nb ? `${nb} nouvelle${nb > 1 ? "s" : ""} !` : "Aucune nouvelle";
}

setTab("jour");

/* ───────── Mettre l'appli sur l'écran d'accueil ───────── */
{
  const btn = $("#installApp");
  const dejaInstallee = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let invite = null;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); invite = e; });
  addEventListener("appinstalled", () => { btn.hidden = true; toast("L'appli est sur ton téléphone ✓"); });
  btn.hidden = dejaInstallee;
  btn.onclick = async () => {
    if (invite) { invite.prompt(); const r = await invite.userChoice; invite = null; if (r.outcome === "accepted") btn.hidden = true; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    openSheet(ios ? `
      <h2>Mettre l'appli sur ton iPhone</h2>
      <ol class="install-steps">
        <li><b>1</b><span>En bas de l'écran, touche le bouton <b>Partager</b> <span class="ico-share">⬆︎</span> (le carré avec une flèche vers le haut).</span></li>
        <li><b>2</b><span>Descends un peu et touche <b>« Sur l'écran d'accueil »</b>.</span></li>
        <li><b>3</b><span>Touche <b>« Ajouter »</b> en haut à droite.</span></li>
      </ol>
      <p class="hint">L'icône Yapluka apparaît sur ton écran. Ensuite, tu ouvres ton appli comme les autres, sans chercher le site.</p>
      <button class="btn primary big" style="width:100%" onclick="document.getElementById('sheetBg').click()">J'ai compris</button>` : `
      <h2>Mettre l'appli sur ton téléphone</h2>
      <ol class="install-steps">
        <li><b>1</b><span>En haut à droite, touche les <b>trois petits points ⋮</b>.</span></li>
        <li><b>2</b><span>Touche <b>« Ajouter à l'écran d'accueil »</b> ou <b>« Installer l'application »</b>.</span></li>
        <li><b>3</b><span>Confirme avec <b>« Installer »</b> ou <b>« Ajouter »</b>.</span></li>
      </ol>
      <p class="hint">L'icône Yapluka apparaît sur ton écran. Ensuite, tu ouvres ton appli comme les autres, sans chercher le site.</p>
      <button class="btn primary big" style="width:100%" onclick="document.getElementById('sheetBg').click()">J'ai compris</button>`);
  };
}
