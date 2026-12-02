// Vue de face du distributeur : 6 colonnes × 6 casiers (numérotés de haut en bas, colonne par colonne)
import { euro, esc } from "./store.js";
import { iconFor } from "./icons.js";
import { ALLERGENES, TAGS } from "./seed.js";

export const COLS = 6, ROWS = 6;

// Numéro du casier en position (colonne c, ligne r), à partir de 1
export const numero = (c, r) => c * ROWS + r + 1;

// Plat rangé dans un casier (par identifiant, sinon par nom)
export function platDuCasier(state, n) {
  const c = (state.settings.casiers || {})[n];
  if (!c || !c.item) return null;
  return state.items.find(i => i.id === c.item) || state.items.find(i => i.nom === c.item) || null;
}
export const estVendu = (state, n) => !!(state.settings.casiers || {})[n]?.vendu;

// Combien de casiers pleins restent pour un plat
export function resteAuDistributeur(state, item) {
  const cs = state.settings.casiers || {};
  return Object.keys(cs).filter(n => {
    const p = platDuCasier(state, n);
    return p && p.id === item.id && !cs[n].vendu;
  }).length;
}

const court = (nom) => nom.length > 26 ? nom.slice(0, 24).trim() + "…" : nom;

export function renderMachine(state, { admin = false, pinceau = null } = {}) {
  let cols = "";
  for (let c = 0; c < COLS; c++) {
    let cells = "";
    for (let r = 0; r < ROWS; r++) {
      const n = numero(c, r);
      const p = platDuCasier(state, n), vendu = estVendu(state, n);
      const cls = !p ? "vide" : vendu ? "vendu" : "plein";
      cells += `<button class="casier ${cls} ${pinceau && p && pinceau === p.id ? "pinceau" : ""}" data-casier="${n}" aria-label="Casier ${n}${p ? " : " + esc(p.nom) : " vide"}${vendu ? ", vendu" : ""}">
        <span class="c-num">${n}</span>
        ${p ? `<span class="c-img">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : iconFor(p.categorie)}</span>
               <span class="c-nom">${esc(court(p.nom))}</span>
               <span class="c-prix">${vendu ? "Vendu" : euro(p.prix)}</span>` : `<span class="c-vide">${admin ? "+ remplir" : "vide"}</span>`}
      </button>`;
    }
    cols += `<div class="m-col">${cells}</div>`;
  }
  return `<div class="machine ${admin ? "admin" : ""}">
    <div class="m-toit"></div>
    <div class="m-corps">
      <div class="m-borne"><span class="m-ecran"></span><span class="m-cb">CB</span></div>
      <div class="m-grille">${cols}</div>
    </div>
    <div class="m-pieds"><i></i><i></i></div>
  </div>`;
}

export function ficheCasier(state, n) {
  const p = platDuCasier(state, n), vendu = estVendu(state, n);
  if (!p) return `<div class="fiche"><p class="f-num">Casier ${n}</p><h3>Casier vide</h3><p>Rien dans ce casier pour le moment.</p></div>`;
  const allerg = Array.isArray(p.allergenes) && p.allergenes.length ? p.allergenes.map(a => ALLERGENES[a]).filter(Boolean).join(", ") : "";
  return `<div class="fiche">
    <div class="f-img">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.nom)}">` : iconFor(p.categorie)}${vendu ? `<span class="f-stamp">Vendu</span>` : ""}</div>
    <p class="f-num">Casier n° ${n} · ${vendu ? "déjà vendu" : "disponible maintenant"}</p>
    <h3>${esc(p.nom)}</h3>
    ${p.description ? `<p>${esc(p.description)}</p>` : ""}
    <p class="f-prix">${euro(p.prix)}${p.poids ? `<small class="f-poids"> · ${esc(p.poids)}</small>` : ""}</p>
    ${p.tags?.length ? `<div class="f-tags">${p.tags.map(t => TAGS[t] ? `<span>${TAGS[t].emoji} ${TAGS[t].label}</span>` : "").join("")}</div>` : ""}
    ${allerg ? `<p class="f-allerg"><b>Allergènes :</b> ${esc(allerg)}</p>` : `<p class="f-allerg">Allergènes : renseignez-vous au magasin.</p>`}
    ${vendu ? "" : `<p class="f-surplace">À acheter sur place, directement à la machine.</p>`}
  </div>`;
}
