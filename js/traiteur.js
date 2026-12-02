import { storePromise, euro, esc, byOrder } from "./store.js";
import { CARTE_CATS, REGIMES } from "./seed.js";
import { iconFor } from "./icons.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PANIER_KEY = "yapluka-panier";

let state = null, cat = "tout", regime = "";
let panier = {};
try { panier = JSON.parse(localStorage.getItem(PANIER_KEY)) || {}; } catch (e) {}
const savePanier = () => { try { localStorage.setItem(PANIER_KEY, JSON.stringify(panier)); } catch (e) {} };

const catIcon = { aperitif: "snacking", froid: "salades", chaud: "plats", quiches: "snacking", desserts: "desserts", boissons: "boissons" };
const catColor = { aperitif: "#F4EDB8", froid: "#DDEFE1", chaud: "#F3D3D4", quiches: "#EBDCCB", desserts: "#EBDCCB", boissons: "#DADCE0" };

function visible() {
  return state.carte.filter(i => i.dispo !== false && (!regime || i.regimes?.includes(regime)));
}

function render() {
  const s = state.settings;
  $("#weekendTexte").textContent = s.weekendTexte || "";
  $("#delai").textContent = s.delaiCommande || "";
  document.querySelectorAll(".cc-link").forEach(a => a.href = s.clickCollectUrl || "index.html");
  $("#footerInfo").textContent = `${s.nom} · ${s.adresse}, ${s.ville} · ${s.telephone}`;

  $("#regimeFilter").innerHTML = `<button class="chip-f ${!regime ? "on" : ""}" data-reg="">Tout</button>` +
    Object.entries(REGIMES).map(([k, r]) => `<button class="chip-f ${regime === k ? "on" : ""}" data-reg="${k}">${r.emoji} ${r.label}</button>`).join("");

  const list = visible();
  const cats = CARTE_CATS.filter(c => list.some(i => i.categorie === c.id));
  if (cat !== "tout" && !cats.find(c => c.id === cat)) cat = "tout";
  $("#tabs").innerHTML = [`<button class="tab ${cat === "tout" ? "active" : ""}" data-cat="tout">Tout</button>`,
    ...cats.map(c => `<button class="tab ${cat === c.id ? "active" : ""}" data-cat="${c.id}">${esc(c.nom)}</button>`)].join("");

  $("#list").innerHTML = cats.filter(c => cat === "tout" || c.id === cat).map(c => `
    <div class="t-cat"><h2>${esc(c.nom)}</h2><div class="t-grid">
    ${list.filter(i => i.categorie === c.id).sort(byOrder).map(i => {
      const q = panier[i.id] || 0;
      return `<article class="t-item ${q ? "in" : ""}" data-id="${i.id}">
        <div class="media" style="--c:${catColor[c.id] || "#E7E5E1"}">${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.nom)}" loading="lazy">` : iconFor(catIcon[c.id])}</div>
        <div>
          <h3>${esc(i.nom)}</h3>
          ${i.description ? `<p>${esc(i.description)}</p>` : ""}
          <div class="t-price"><b>${euro(i.prix)}</b><small>${esc(i.unite || "")}</small>${i.min > 1 ? `<span class="t-min">· min. ${i.min}</span>` : ""}</div>
          ${i.regimes?.length ? `<div class="t-reg">${i.regimes.map(r => REGIMES[r] ? `<span>${REGIMES[r].emoji} ${REGIMES[r].label}</span>` : "").join("")}</div>` : ""}
          <div class="stepper"><button type="button" class="minus" aria-label="Moins">−</button><input type="number" min="0" inputmode="numeric" value="${q}" aria-label="Quantité"><button type="button" class="plus" aria-label="Plus">+</button></div>
        </div>
      </article>`;
    }).join("")}
    </div></div>`).join("") || `<p class="empty">Aucun produit pour ce choix.</p>`;
  renderPanier();
}

function lignes() {
  return Object.entries(panier).map(([id, q]) => {
    const i = state.carte.find(x => x.id === id);
    return i && q > 0 ? { id, nom: i.nom, qte: q, prix: i.prix, unite: i.unite || "", min: i.min || 1, total: Math.round(q * i.prix * 100) / 100 } : null;
  }).filter(Boolean);
}

function renderPanier() {
  const l = lignes();
  const total = l.reduce((a, x) => a + x.total, 0);
  $("#basket").hidden = !l.length;
  $("#commande").hidden = !l.length;
  $("#count").textContent = l.reduce((a, x) => a + x.qte, 0);
  $("#total").textContent = euro(total);
  $("#total2").textContent = euro(total);
  $("#recap").innerHTML = l.map(x => `<li><span>${x.qte} × ${esc(x.nom)} <small>(${euro(x.prix)} ${esc(x.unite)})</small>${x.qte < x.min ? `<span class="warn">Minimum ${x.min} pour ce produit</span>` : ""}</span><b>${euro(x.total)}</b></li>`).join("");
}

function setQ(id, q) {
  q = Math.max(0, Math.min(999, parseInt(q) || 0));
  if (q) panier[id] = q; else delete panier[id];
  savePanier();
  const el = $(`.t-item[data-id="${id}"]`);
  if (el) { el.classList.toggle("in", q > 0); el.querySelector("input").value = q; }
  renderPanier();
}

document.addEventListener("click", e => {
  const t = e.target;
  if (t.dataset.cat) { cat = t.dataset.cat; render(); return; }
  if (t.dataset.reg !== undefined) { regime = t.dataset.reg; render(); return; }
  const item = t.closest(".t-item"); if (!item) return;
  const i = state.carte.find(x => x.id === item.dataset.id);
  const cur = panier[i.id] || 0;
  if (t.classList.contains("plus")) setQ(i.id, cur === 0 ? Math.max(1, i.min || 1) : cur + (i.pas || 1));
  if (t.classList.contains("minus")) setQ(i.id, cur - (i.pas || 1) < (i.min || 1) ? 0 : cur - (i.pas || 1));
});
document.addEventListener("change", e => { const item = e.target.closest(".t-item"); if (item && e.target.matches("input")) setQ(item.dataset.id, e.target.value); });

$("#orderForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector("button[type=submit]");
  const l = lignes(); if (!l.length) return;
  const champs = Object.fromEntries(new FormData(f));
  if (champs.retrait === "Livraison" && champs.adresse) champs.retrait = `Livraison : ${champs.adresse.trim()}`;
  delete champs.adresse;
  const data = { type: "devis", ...champs, lignes: l.map(({ min, ...x }) => x), total: Math.round(l.reduce((a, x) => a + x.total, 0) * 100) / 100 };
  btn.disabled = true; btn.textContent = "Envoi…";
  try {
    const store = await storePromise;
    await store.addDemande(data);
    notifier(store.mode, data);
    panier = {}; savePanier(); f.reset();
    $("#orderOk").hidden = false; render(); $("#commande").hidden = false;
    $("#recap").innerHTML = ""; $("#orderOk").scrollIntoView({ block: "center" });
  } catch (err) {
    const s = state.settings;
    location.href = `mailto:${s.email}?subject=${encodeURIComponent("Demande de devis traiteur")}&body=${encodeURIComponent(l.map(x => `${x.qte} x ${x.nom}`).join("\n") + "\n\n" + Object.entries(Object.fromEntries(new FormData(f))).map(([k, v]) => `${k} : ${v}`).join("\n"))}`;
  }
  btn.disabled = false; btn.textContent = "Demander mon devis";
});

function notifier(mode, d) {
  const to = state.settings.emailNotif;
  if (mode !== "firebase" || !to) return;
  fetch("https://formsubmit.co/ajax/" + encodeURIComponent(to), {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      _subject: `Nouvelle demande de devis traiteur : ${d.nom} (${euro(d.total)})`, _template: "table", _captcha: "false", _replyto: d.email || undefined,
      Nom: d.nom, Entreprise: d.societe, Téléphone: d.tel, Email: d.email, Pour_le: `${d.date} ${d.heure || ""}`, Retrait: d.retrait,
      Demande: d.lignes.map(x => `${x.qte} × ${x.nom} = ${euro(x.total)}`).join(" | "), Total: euro(d.total), Message: d.message
    })
  }).catch(() => {});
}

storePromise.then(store => store.subscribe(s => { state = s; render(); }));

// Traiteur : on ne peut pas choisir une date à moins de 15 jours
{ const d = new Date(); d.setDate(d.getDate() + 15); const min = d.toISOString().slice(0, 10);
  document.querySelectorAll("input.date-15").forEach(i => { i.min = min; i.addEventListener("invalid", () => i.setCustomValidity(i.validity.rangeUnderflow ? "Pour le traiteur, il faut commander au moins 15 jours avant." : "")); i.addEventListener("input", () => i.setCustomValidity("")); }); }

// Livraison : un champ adresse apparaît
{ const sel = document.getElementById("retraitChoix"), wrap = document.getElementById("adresseWrap"), adr = document.getElementById("adresseLiv");
  const maj = () => { const liv = sel.value === "Livraison"; wrap.hidden = !liv; adr.required = liv; if (liv) adr.focus(); };
  sel.addEventListener("change", maj); }
