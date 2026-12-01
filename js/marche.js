// Prix du marché autour de Yapluka (fichier data/marche.json, mis à jour chaque semaine)
const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export async function loadMarche() {
  try {
    const r = await fetch("data/marche.json?v=" + Date.now(), { cache: "no-store" });
    if (r.ok) return await r.json();
  } catch (e) {}
  return window.__MARCHE__ || null;
}

// Trouve la référence la plus proche d'un plat (mots du nom d'abord, sinon la catégorie)
export function trouverRef(marche, nom, categorie) {
  if (!marche) return null;
  const n = " " + norm(nom) + " ";
  for (const ref of marche.references) {
    if (ref.motsCles.some(m => n.includes(" " + norm(m)))) return ref;
  }
  return marche.references.find(r => r.categories.includes(categorie)) || null;
}

const eur = (n) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function carteMarche(marche, ref, prix) {
  if (!marche) return "";
  if (!ref) return `<div class="mk mk-empty">📊 Pas encore de prix de comparaison pour ce type de produit.</div>`;
  const lo = Math.min(ref.min, ref.conseilMin), hi = Math.max(ref.max, ref.conseilMax);
  const span = hi - lo || 1;
  const pct = (v) => Math.max(0, Math.min(100, ((v - lo) / span) * 100));
  let verdict = "", cls = "";
  if (prix > 0) {
    if (prix < ref.conseilMin - 0.05) { verdict = "Moins cher que le prix conseillé : tu peux sans doute augmenter un peu."; cls = "low"; }
    else if (prix > ref.conseilMax + 0.05) { verdict = prix > ref.max ? "Plus cher que tous les concurrents relevés." : "Un peu au-dessus du prix conseillé."; cls = "high"; }
    else { verdict = "Dans le prix conseillé ✓"; cls = "ok"; }
  }
  const d = new Date(marche.majLe).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  return `<div class="mk">
    <div class="mk-head"><b>📊 Prix autour de chez toi</b><small>${esc(ref.label)}</small></div>
    <div class="mk-bar">
      <span class="mk-zone" style="left:${pct(ref.conseilMin)}%;width:${Math.max(3, pct(ref.conseilMax) - pct(ref.conseilMin))}%"></span>
      ${prix > 0 ? `<span class="mk-dot ${cls}" style="left:${pct(prix)}%"></span>` : ""}
    </div>
    <div class="mk-scale"><span>${eur(lo)}</span><span class="mk-conseil">conseillé ${eur(ref.conseilMin)}${ref.conseilMax !== ref.conseilMin ? " – " + eur(ref.conseilMax) : ""}</span><span>${eur(hi)}</span></div>
    ${verdict ? `<p class="mk-verdict ${cls}">${verdict}</p>` : ""}
    ${ref.exemples.length ? `<details class="mk-ex"><summary>Voir les concurrents (${ref.exemples.length})</summary><ul>${ref.exemples.map(e => `<li><span>${esc(e.nom)}${e.detail ? ` · <i>${esc(e.detail)}</i>` : ""}</span><b>${esc(e.prix)}</b></li>`).join("")}</ul></details>` : ""}
    <small class="mk-maj">Mis à jour le ${d} · ${esc(marche.zone)}</small>
  </div>`;
}
