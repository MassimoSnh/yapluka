import { storePromise, euro, esc, byOrder } from "./store.js";
import { CATEGORIES, TAGS, ALLERGENES } from "./seed.js";
import { iconFor } from "./icons.js";
import { renderMachine, ficheCasier } from "./machine.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const JS_DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

let state = null;
let activeCat = "tout";

/* ───────── Rendu ───────── */
const cats = () => (state.settings.categories?.length ? state.settings.categories : CATEGORIES);
const catOf = (id) => cats().find(c => c.id === id) || { nom: "Autres", couleur: "#F4EBDD" };

function media(it, cls = "") {
  const c = catOf(it.categorie).couleur;
  const inner = it.image ? `<img src="${esc(it.image)}" alt="${esc(it.nom)}" loading="lazy">` : iconFor(it.categorie);
  const out = it.dispo === false ? `<div class="badge-out"><span>Épuisé</span></div>` : "";
  return `<div class="media ${cls}" style="--c:${c}">${inner}${out}</div>`;
}
const allerg = (it) => it.allergenes?.length
  ? `<p class="allerg"><b>Allergènes :</b> ${it.allergenes.map(a => ALLERGENES[a]).filter(Boolean).join(", ")}</p>` : "";
const tags = (it) => it.tags?.length ? `<div class="tags">${it.tags.map(t => TAGS[t] ? `<span class="tag">${TAGS[t].emoji} ${TAGS[t].label}</span>` : "").join("")}</div>` : "";

function renderSettings(s) {
  const a = $("#annonce");
  a.hidden = !(s.annonce?.actif && s.annonce?.texte);
  a.textContent = s.annonce?.texte || "";

  // Titre du hero avec mots animés (le dernier mot en couleur)
  const title = $("#heroTitle");
  if (title.dataset.txt !== s.slogan) {
    title.dataset.txt = s.slogan;
    const words = s.slogan.split(" ");
    title.innerHTML = words.map((w, i) =>
      `<span class="w"><span class="${i === words.length - 1 ? "hl" : ""}" style="transition-delay:${0.08 * i}s">${esc(w)}</span></span>`).join(" ");
    requestAnimationFrame(() => requestAnimationFrame(() => title.classList.add("in")));
  }
  $("#heroIntro").textContent = s.intro;
  const hero = s.heroImage || "img/photos/barquettes-variees.jpg";
  if ($("#heroImg").getAttribute("src") !== hero) $("#heroImg").src = hero;

  $("#distribTexte").textContent = s.distributeurTexte;
  $("#distribAdresse").textContent = `${s.adresse}, ${s.ville}`;
  $("#adresse").innerHTML = `${esc(s.adresse)}<br>${esc(s.ville)}`;
  const tel = "tel:" + s.telephone.replace(/\s/g, "");
  $("#telBtn").href = tel; $("#telBtn").textContent = "Appeler · " + s.telephone;
  $("#devisTel").href = tel; $("#devisTel").textContent = s.telephone;
  const q = encodeURIComponent(`Yapluka ${s.adresse} ${s.ville}`);
  $("#itiBtn").href = `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  const mf = $("#mapFrame");
  const src = `https://maps.google.com/maps?q=${q}&z=15&output=embed`;
  if (mf.src !== src) mf.src = src;
  document.querySelectorAll(".cc-link").forEach(a => a.href = s.clickCollectUrl || "#jour");
  $("#barTel").href = tel; $("#barIti").href = $("#itiBtn").href;
  $("#igLink").href = s.instagram; $("#fbLink").href = s.facebook; $("#mailLink").href = "mailto:" + s.email;
  $("#footerSociete").textContent = `© ${new Date().getFullYear()} ${s.nom} · ${s.societe || ""}`;

  // Horaires
  const today = JS_DAYS[new Date().getDay()];
  $("#horaires").innerHTML = s.horaires.map(h =>
    `<tr class="${h.jour === today ? "today" : ""} ${h.ouvert ? "" : "ferme"}"><td>${h.jour}</td><td>${h.ouvert ? `${h.debut.replace(":", "h")} – ${h.fin.replace(":", "h")}` : esc(h.note || "Fermé")}</td></tr>`).join("");
  updateStatus();

  // Mise à jour distributeur
  const ago = Date.now() - (s.majDistributeur || Date.now());
  const min = Math.round(ago / 60000);
  $("#distribMaj").textContent = min < 2 ? "Stock mis à jour à l'instant" : min < 60 ? `Stock mis à jour il y a ${min} min` : min < 1440 ? `Stock mis à jour il y a ${Math.round(min / 60)} h` : "Stock mis à jour " + new Date(s.majDistributeur).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

function updateStatus() {
  if (!state) return;
  const now = new Date();
  const h = state.settings.horaires.find(x => x.jour === JS_DAYS[now.getDay()]);
  const m = now.getHours() * 60 + now.getMinutes();
  const toMin = (t) => { const [a, b] = t.split(":").map(Number); return a * 60 + b; };
  const pill = $("#statusPill");
  let txt, open = false;
  if (h?.ouvert && m >= toMin(h.debut) && m < toMin(h.fin)) { open = true; txt = "Ouvert · jusqu'à " + h.fin.replace(":", "h"); }
  else if (h?.ouvert && m < toMin(h.debut)) txt = "Ouvre à " + h.debut.replace(":", "h");
  else txt = "Fermé · distributeur 24h/24";
  pill.className = "status " + (open ? "open" : "closed");
  pill.querySelector("span").textContent = txt;
}

function renderJour(items) {
  const now = new Date();
  $("#jourDate").textContent = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  $("#jourNom").textContent = JS_DAYS[now.getDay()].toLowerCase();
  const jour = items.filter(i => i.duJour && i.surCarte !== false).sort((a, b) => (a.dispo === false) - (b.dispo === false) || byOrder(a, b));
  $("#jourGrid").innerHTML = jour.length ? jour.map((i, k) => `
    <article class="dish reveal ${i.dispo === false ? "out" : ""}" style="--d:${Math.min(k, 4) * 0.08}s">
      <div class="dish-img" style="--c:${catOf(i.categorie).couleur}">
        ${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.nom)}" loading="lazy">` : iconFor(i.categorie)}
        ${i.dispo === false ? `<span class="dish-out">Épuisé</span>` : ""}
      </div>
      <div class="dish-body">
        <h3>${esc(i.nom)}</h3>
        ${i.description ? `<p>${esc(i.description)}</p>` : ""}
        <div class="dish-foot"><b class="dish-price">${euro(i.prix)}</b>${tags(i)}</div>
        ${allerg(i)}
      </div>
    </article>`).join("") : `<div class="empty">Les plats du jour arrivent très vite. En attendant, jetez un œil à la carte !</div>`;
  $$(".rail-btn").forEach(b => b.hidden = jour.length < 3);
}

function renderTabs(items) {
  const used = cats().filter(c => items.some(i => i.categorie === c.id && i.surCarte !== false));
  if (activeCat !== "tout" && !used.find(c => c.id === activeCat)) activeCat = "tout";
  $("#tabs").innerHTML = [`<button class="tab ${activeCat === "tout" ? "active" : ""}" data-cat="tout">Tout</button>`,
    ...used.map(c => `<button class="tab ${activeCat === c.id ? "active" : ""}" data-cat="${c.id}">${esc(c.nom)}</button>`)].join("");
}

function renderCarte(items, animate = false) {
  const list = items.filter(i => i.surCarte !== false);
  const groups = cats().map(c => ({ c, its: list.filter(i => i.categorie === c.id).sort(byOrder) }))
    .filter(g => g.its.length && (activeCat === "tout" || g.c.id === activeCat));
  const others = list.filter(i => !cats().find(c => c.id === i.categorie));
  if (others.length && activeCat === "tout") groups.push({ c: { nom: "Autres" }, its: others });
  $("#carteGrid").innerHTML = groups.map(g => `
    ${activeCat === "tout" ? `<h3 class="cat-title">${esc(g.c.nom)}</h3>` : ""}
    ${g.its.map(i => `
      <article class="item ${i.dispo === false ? "out" : ""}">
        ${media(i)}
        <div>
          <div class="item-top"><h3>${esc(i.nom)}</h3><span class="price">${euro(i.prix)}</span></div>
          ${i.description ? `<p>${esc(i.description)}</p>` : ""}${tags(i)}${allerg(i)}
        </div>
      </article>`).join("")}`).join("") || `<div class="empty">La carte arrive bientôt.</div>`;
  if (animate && !reduceMotion) {
    $$("#carteGrid .item").forEach((el, k) => el.animate(
      [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
      { duration: 500, delay: Math.min(k, 10) * 35, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
  }
}

function renderDistrib() {
  $("#machine").innerHTML = renderMachine(state);
}

function ouvrirCasier(n) {
  const bg = document.createElement("div");
  bg.className = "zoom-bg";
  bg.innerHTML = `<div class="zoom" role="dialog" aria-modal="true"><button class="zoom-x" aria-label="Fermer">✕</button>${ficheCasier(state, n)}</div>`;
  const close = () => bg.remove();
  bg.addEventListener("click", e => { if (e.target === bg || e.target.closest(".zoom-x")) close(); });
  document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
  document.body.appendChild(bg);
}
document.addEventListener("click", e => { const c = e.target.closest("#machine [data-casier]"); if (c) ouvrirCasier(c.dataset.casier); });

function renderTraiteur(list) {
  const f = [...list].sort(byOrder);
  $("#formules").innerHTML = f.map((x, k) => `
    <article class="formule reveal" style="--d:${k * 0.08}s">
      <div class="media" style="--c:${["#CFE3D0", "#F6C9C0", "#F7DFA8", "#F3D1E2"][k % 4]}">${x.image ? `<img src="${esc(x.image)}" alt="${esc(x.nom)}" loading="lazy">` : iconFor("traiteur")}</div>
      <div class="body">
        <h3>${esc(x.nom)}</h3>
        <p>${esc(x.description)}</p>
        <div class="prix"><small>à partir de</small><b>${euro(x.prix)}</b><small>${esc(x.unite || "")}</small></div>
        ${x.minimum ? `<span class="min">${esc(x.minimum)}</span>` : ""}
      </div>
    </article>`).join("");
  const sel = $("#devisFormule"), cur = sel.value;
  sel.innerHTML = `<option value="">Je ne sais pas encore</option>` + f.map(x => `<option>${esc(x.nom)}</option>`).join("");
  sel.value = cur;
}

function render(s) {
  const first = !state;
  state = s;
  renderSettings(s.settings);
  renderJour(s.items);
  renderTabs(s.items);
  renderCarte(s.items);
  renderDistrib();
  renderTraiteur(s.traiteur);
  observeReveals();
  if (first) setupScroll();
}

/* ───────── Animations au scroll ───────── */
let io;
function observeReveals() {
  if (reduceMotion || !("IntersectionObserver" in window)) { $$(".reveal").forEach(e => e.classList.add("in")); return; }
  io ||= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$(".reveal:not(.in)").forEach(e => io.observe(e));
}

function setupScroll() {
  const nav = $("#nav");
  const hero = $("#hero"), heroImg = $("#heroImg"), heroContent = $(".hero2-content");
  const pin = $("#pin");
  const titles = $$(".pin-title"), texts = $$(".pin-text"), cards = $$(".pin-card"), dots = $$(".pin-dots i");
  const sections = $$("main section[id]");
  const links = $$(".nav-links a");

  // Phrase découpée en mots qui s'éclairent au fil du défilement
  const st = $("#statementText");
  st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(" ");
  const words = $$("#statementText span");

  let current = -1, ticking = false;
  const frame = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    const heroH = hero.offsetHeight;
    const navH = nav.offsetHeight;
    if (hero._navH !== navH) { hero._navH = navH; hero.style.marginTop = -navH + "px"; }
    nav.classList.toggle("scrolled", y > 10);
    nav.classList.toggle("on-hero", y < heroH - 80);

    if (!reduceMotion && y < heroH) {
      const p = y / heroH;
      heroImg.style.transform = `scale(${1.08 - p * 0.08}) translateY(${y * 0.25}px)`;
      heroContent.style.transform = `translateY(${y * 0.35}px)`;
      heroContent.style.opacity = String(Math.max(0, 1 - p * 1.6));
    }

    // Mots de la phrase
    const r0 = st.getBoundingClientRect();
    const prog = reduceMotion ? 1 : Math.min(1, Math.max(0, (vh * 0.92 - r0.top) / (r0.height + vh * 0.15)));
    const lit = Math.round(prog * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < lit));

    // Section épinglée « trois façons »
    const r = pin.getBoundingClientRect();
    const total = pin.offsetHeight - vh;
    const p = Math.min(1, Math.max(0, -r.top / total));
    const idx = Math.min(2, Math.floor(p * 3));
    if (idx !== current) {
      current = idx;
      [titles, texts, cards].forEach(g => g.forEach((el, i) => el.classList.toggle("is-active", i === idx)));
    }
    dots.forEach((d, i) => d.style.setProperty("--p", Math.min(1, Math.max(0, p * 3 - i))));

    // Lien actif dans le menu
    let act = "";
    sections.forEach(s => { if (s.getBoundingClientRect().top < vh * 0.4) act = s.id; });
    links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + act));
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener("resize", frame);
  frame();
  requestAnimationFrame(() => hero.classList.add("ready"));
}

// Flèches du carrousel des plats du jour
document.addEventListener("click", e => {
  const b = e.target.closest(".rail-btn"); if (!b) return;
  const rail = $("#jourGrid"), card = rail.querySelector(".dish");
  const step = card ? card.offsetWidth + 18 : rail.clientWidth * 0.8;
  rail.scrollBy({ left: step * Number(b.dataset.dir), behavior: reduceMotion ? "auto" : "smooth" });
});

/* ───────── Interactions ───────── */
$("#tabs").addEventListener("click", e => {
  const b = e.target.closest(".tab"); if (!b) return;
  activeCat = b.dataset.cat;
  renderTabs(state.items); renderCarte(state.items, true);
  const top = $("#carte").getBoundingClientRect().top + scrollY + 60;
  if (scrollY > top + 200) scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
});

// La barre du bas se cache pendant la saisie du formulaire (clavier ouvert)
const bar = $(".bottombar");
$("#devis").addEventListener("focusin", () => bar.classList.add("hide"));
$("#devis").addEventListener("focusout", () => bar.classList.remove("hide"));

$("#burger").addEventListener("click", () => $("#nav").classList.toggle("open"));
$$(".nav-links a").forEach(a => a.addEventListener("click", () => $("#nav").classList.remove("open")));

$("#devis").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector("button");
  const data = Object.fromEntries(new FormData(f));
  btn.disabled = true; btn.textContent = "Envoi…";
  try {
    const store = await storePromise;
    await store.addDemande(data);
    notifier(store.mode, data);
    f.reset(); $("#devisOk").hidden = false;
  } catch (err) {
    // Secours : ouvre la messagerie si l'enregistrement en ligne échoue
    const s = state.settings;
    location.href = `mailto:${s.email}?subject=${encodeURIComponent("Demande de devis traiteur")}&body=${encodeURIComponent(Object.entries(data).map(([k, v]) => `${k} : ${v}`).join("\n"))}`;
  }
  btn.disabled = false; btn.textContent = "Envoyer ma demande";
});

// Email à la gérante à chaque demande (service gratuit FormSubmit, uniquement sur le vrai site)
function notifier(mode, d) {
  const to = state.settings.emailNotif;
  if (mode !== "firebase" || !to) return;
  fetch("https://formsubmit.co/ajax/" + encodeURIComponent(to), {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      _subject: `Nouvelle demande de devis : ${d.nom}${d.societe ? " (" + d.societe + ")" : ""}`,
      _template: "table", _captcha: "false", _replyto: d.email,
      Nom: d.nom, Entreprise: d.societe, Email: d.email, Téléphone: d.tel,
      Date: d.date, Personnes: d.personnes, Formule: d.formule || "À définir", Message: d.message
    })
  }).catch(() => {});
}

setInterval(() => { updateStatus(); state && renderSettings(state.settings); }, 60000);

storePromise.then(store => store.subscribe(render));
