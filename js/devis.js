import { storePromise, euro, esc, byOrder } from "./store.js";
import { CARTE_CATS } from "./seed.js";

const $ = (s) => document.querySelector(s);
const store = await storePromise;
const params = new URLSearchParams(location.search);
let demandeId = params.get("d");
let S = null, demandes = [], loaded = false;
let D = { lignes: [] };   // devis en cours
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const num = (v) => r2(String(v).replace(",", ".").replace(/[^\d.]/g, ""));
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (iso) => iso ? new Date(iso + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";

function msg(t) { $("#msg").textContent = t; $("#msg").hidden = !t; }

store.onAuth(user => {
  if (!user) { msg("Connecte-toi d'abord à l'espace gérante pour faire un devis."); $("#page").hidden = true; return; }
  store.subscribe(s => { S = s; init(); });
  store.subscribeDemandes(d => { demandes = d; init(); });
});

function init() {
  if (!S || loaded) return;
  if (demandeId && !demandes.length) return; // attendre les demandes
  loaded = true;
  const dem = demandeId ? demandes.find(x => x.id === demandeId) : null;
  if (demandeId && !dem) msg("Demande introuvable : devis vierge.");
  const prev = dem?.devis;
  D = prev ? structuredClone(prev) : {
    numero: "", date: today(),
    client: { nom: dem?.nom || "", societe: dem?.societe || "", tel: dem?.tel || "", email: dem?.email || "" },
    event: { date: dem?.date || "", heure: dem?.heure || "", retrait: dem?.retrait || "" },
    lignes: (dem?.lignes || []).map(l => ({ nom: l.nom, qte: l.qte, unite: l.unite, prix: l.prix })),
    notes: dem?.message || ""
  };
  if (dem && !dem.lignes?.length && dem.personnes && !prev) {
    D.notes = [dem.formule ? `Formule souhaitée : ${dem.formule}` : "", `${dem.personnes} personnes`, dem.message].filter(Boolean).join(" · ");
  }
  fill(); $("#page").hidden = false;
}

function fill() {
  const s = S.settings;
  $("#entreprise").innerHTML = `<b>${esc(s.raisonSociale || s.nom)}</b><br>${esc(s.adresse)}<br>${esc(s.ville)}<br>${esc(s.telephone)} · ${esc(s.email)}${s.siret ? `<br>SIRET ${esc(s.siret)}` : ""}`;
  $("#numero").textContent = D.numero || "(numéro à l'enregistrement)";
  $("#barTitle").textContent = D.numero ? `Devis ${D.numero}` : "Nouveau devis";
  $("#dateDevis").textContent = fmtDate(D.date);
  const v = new Date(D.date + "T12:00"); v.setDate(v.getDate() + (Number(s.devisValidite) || 30));
  $("#validite").textContent = v.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  $("#cNom").value = D.client.nom; $("#cSociete").value = D.client.societe; $("#cTel").value = D.client.tel; $("#cEmail").value = D.client.email;
  $("#eDate").value = D.event.date; $("#eHeure").value = D.event.heure; $("#eRetrait").value = D.event.retrait;
  $("#notes").value = D.notes || "";
  $("#conditions").textContent = s.devisConditions || "";
  $("#addSelect").innerHTML = `<option value="">＋ Ajouter un produit de la carte…</option>` +
    CARTE_CATS.map(c => {
      const its = S.carte.filter(i => i.categorie === c.id).sort(byOrder);
      return its.length ? `<optgroup label="${esc(c.nom)}">${its.map(i => `<option value="${i.id}">${esc(i.nom)} — ${euro(i.prix)} ${esc(i.unite || "")}</option>`).join("")}</optgroup>` : "";
    }).join("") +
    `<optgroup label="Plats du jour / carte">${S.items.filter(i => i.surCarte !== false).sort(byOrder).map(i => `<option value="it:${i.id}">${esc(i.nom)} — ${euro(i.prix)}</option>`).join("")}</optgroup>`;
  renderLines();
}

function renderLines() {
  $("#lines").innerHTML = D.lignes.map((l, i) => `
    <tr data-i="${i}">
      <td><input data-k="nom" value="${esc(l.nom)}" placeholder="Désignation"></td>
      <td class="n"><input class="n" data-k="qte" inputmode="decimal" value="${String(l.qte).replace(".", ",")}"><span class="u">${esc(l.unite || "")}</span></td>
      <td class="n"><input class="n" data-k="prix" inputmode="decimal" value="${r2(l.prix).toFixed(2).replace(".", ",")}"></td>
      <td class="n tot">${euro(r2(l.qte * l.prix))}</td>
      <td class="no-print"><button class="del" title="Supprimer">✕</button></td>
    </tr>`).join("") || `<tr><td colspan="5" style="padding:16px;color:#888;text-align:center">Ajoute des produits avec le menu ci-dessous.</td></tr>`;
  $("#total").textContent = euro(D.lignes.reduce((a, l) => a + r2(l.qte * l.prix), 0));
}

$("#lines").addEventListener("input", e => {
  const tr = e.target.closest("tr"); if (!tr) return;
  const l = D.lignes[tr.dataset.i], k = e.target.dataset.k;
  l[k] = k === "nom" ? e.target.value : num(e.target.value);
  tr.querySelector(".tot").textContent = euro(r2(l.qte * l.prix));
  $("#total").textContent = euro(D.lignes.reduce((a, x) => a + r2(x.qte * x.prix), 0));
});
$("#lines").addEventListener("click", e => {
  if (!e.target.classList.contains("del")) return;
  D.lignes.splice(e.target.closest("tr").dataset.i, 1); renderLines();
});
$("#addSelect").addEventListener("change", e => {
  const v = e.target.value; if (!v) return;
  const it = v.startsWith("it:") ? S.items.find(i => i.id === v.slice(3)) : S.carte.find(i => i.id === v);
  if (it) D.lignes.push({ nom: it.nom, qte: it.min || 1, unite: it.unite || "", prix: it.prix });
  e.target.value = ""; renderLines();
});
$("#addFree").onclick = () => { D.lignes.push({ nom: "", qte: 1, unite: "", prix: 0 }); renderLines(); document.querySelector("#lines tr:last-child input")?.focus(); };

function collect() {
  D.client = { nom: $("#cNom").value.trim(), societe: $("#cSociete").value.trim(), tel: $("#cTel").value.trim(), email: $("#cEmail").value.trim() };
  D.event = { date: $("#eDate").value, heure: $("#eHeure").value, retrait: $("#eRetrait").value.trim() };
  D.notes = $("#notes").value.trim();
  D.total = r2(D.lignes.reduce((a, l) => a + r2(l.qte * l.prix), 0));
}

async function save() {
  collect();
  if (!D.numero) {
    const n = (Number(S.settings.devisCompteur) || 0) + 1;
    D.numero = `D-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`;
    await store.saveSettings({ devisCompteur: n });
  }
  const base = demandeId ? demandes.find(x => x.id === demandeId) || {} : { type: "devis", nom: D.client.nom, societe: D.client.societe, tel: D.client.tel, email: D.client.email, date: D.event.date };
  const id = await store.saveDemande({ ...base, id: demandeId || undefined, devis: D, statut: "devis", lu: true });
  if (!demandeId && id) { demandeId = id; history.replaceState(null, "", "?d=" + id); }
  $("#numero").textContent = D.numero; $("#barTitle").textContent = `Devis ${D.numero}`;
  msg("Devis enregistré ✓"); setTimeout(() => msg(""), 1800);
}
$("#save").onclick = () => save().catch(err => { console.error(err); msg("⚠️ Pas enregistré, vérifie la connexion."); });
$("#print").onclick = async () => { try { await save(); } catch (e) {} document.title = `Devis ${D.numero || ""} ${D.client.nom || ""}`.trim(); window.print(); };


/* ───────── Envoi au client, PDF joint ───────── */
const modal = (html) => { $("#modalBox").innerHTML = html; $("#modal").hidden = false; };
const closeModal = () => { $("#modal").hidden = true; };
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });

const nomFichier = () => `Devis-${D.numero || "Yapluka"}${D.client.nom ? "-" + D.client.nom.replace(/[^\p{L}\d]+/gu, "-") : ""}.pdf`;

function texteMail() {
  const s = S.settings, prenom = D.client.nom ? " " + D.client.nom : "";
  const quand = D.event.date ? ` pour le ${fmtDate(D.event.date)}` : "";
  return {
    subject: `Votre devis Yapluka ${D.numero}${quand}`,
    body: `Bonjour${prenom},\n\nVeuillez trouver ci-joint votre devis ${D.numero}${quand}, d'un montant de ${euro(D.total)} TTC.\n\nPour le valider, il suffit de répondre à ce mail ou de nous appeler au ${s.telephone}.\n\nÀ très bientôt,\nL'équipe ${s.nom}\n${s.adresse}, ${s.ville}`
  };
}

async function fabriquerPDF() {
  for (let i = 0; i < 50 && !window.html2pdf; i++) await new Promise(r => setTimeout(r, 100));
  if (!window.html2pdf) throw new Error("pdf");
  document.body.classList.add("pdf-mode");
  const ev = $(".d-event"); ev.style.display = ($("#eDate").value || $("#eRetrait").value) ? "" : "none";
  try {
    return await window.html2pdf().set({
      margin: [8, 8, 8, 8], filename: nomFichier(),
      image: { type: "jpeg", quality: 0.92 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["avoid-all"] }
    }).from($("#page")).outputPdf("blob");
  } finally { document.body.classList.remove("pdf-mode"); ev.style.display = ""; }
}
const blobBase64 = (b) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = ko; r.readAsDataURL(b); });

async function marquerEnvoye(via) {
  D.envoyeLe = Date.now(); D.envoyeVia = via;
  await store.saveDemande({ id: demandeId, devis: D, statut: "envoyé" });
}

$("#send").onclick = async () => {
  try { await save(); } catch (e) { msg("⚠️ Pas enregistré, vérifie la connexion."); return; }
  if (!D.lignes.length) { modal(`<div class="ic">🧾</div><h2>Devis vide</h2><p>Ajoute au moins un produit avant d'envoyer.</p><button class="b no" id="mx">OK</button>`); $("#mx").onclick = closeModal; return; }
  const peutGmail = store.mode === "firebase" && S.settings.gmailScriptUrl;
  if (!D.client.email) {
    modal(`<div class="ic">✉️</div><h2>Adresse du client ?</h2><p>Ce client n'a pas laissé d'email.</p>
      <input id="mEmail" type="email" placeholder="email du client" autocomplete="off">
      <button class="b ok" id="mOk">Continuer</button>
      <button class="b no" id="mPartage">Envoyer autrement (WhatsApp, SMS…)</button>
      <button class="b no" id="mx">Annuler</button>`);
    $("#mx").onclick = closeModal;
    $("#mPartage").onclick = () => partager();
    $("#mOk").onclick = () => { const v = $("#mEmail").value.trim(); if (!v) return; $("#cEmail").value = v; D.client.email = v; confirmer(peutGmail); };
    return;
  }
  confirmer(peutGmail);
};

function confirmer(peutGmail) {
  modal(`<div class="ic">✉️</div><h2>Envoyer le devis ?</h2>
    <p>Devis <b>${esc(D.numero)}</b> · ${euro(D.total)}</p>
    <p>à <span class="to">${esc(D.client.email)}</span></p>
    <p style="font-size:13px">${peutGmail ? "Le PDF est joint automatiquement." : "Le PDF sera prêt à joindre."}</p>
    <button class="b ok" id="mOk">Envoyer</button>
    <button class="b no" id="mx">Annuler</button>`);
  $("#mx").onclick = closeModal;
  $("#mOk").onclick = () => peutGmail ? envoyerGmail() : partager();
}

async function envoyerGmail() {
  modal(`<div class="spin"></div><h2>Envoi en cours…</h2><p>Préparation du PDF et envoi au client.</p>`);
  try {
    const pdf = await fabriquerPDF();
    const t = texteMail();
    const r = await fetch(S.settings.gmailScriptUrl, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ idToken: await store.idToken(), to: D.client.email, subject: t.subject, body: t.body, filename: nomFichier(), pdfBase64: await blobBase64(pdf) })
    });
    const res = await r.json();
    if (!res.ok) throw new Error(res.erreur || "envoi");
    await marquerEnvoye("gmail");
    modal(`<div class="ic">✅</div><h2>Devis envoyé !</h2><p>Le client a reçu son devis à <span class="to">${esc(D.client.email)}</span>.</p><p style="font-size:13px">Il est aussi dans tes « Messages envoyés » Gmail.</p><button class="b ok" id="mx">Super</button>`);
    $("#mx").onclick = closeModal;
  } catch (err) {
    console.error(err);
    modal(`<div class="ic">⚠️</div><h2>L'envoi n'a pas marché</h2><p>Tu peux l'envoyer autrement, le PDF sera prêt.</p><button class="b ok" id="mPartage">Envoyer autrement</button><button class="b no" id="mx">Fermer</button>`);
    $("#mx").onclick = closeModal; $("#mPartage").onclick = () => partager();
  }
}

// Secours : menu « Partager » du téléphone avec le PDF joint, sinon PDF téléchargé + mail pré-rempli
async function partager() {
  modal(`<div class="spin"></div><h2>Préparation du PDF…</h2>`);
  try {
    const pdf = await fabriquerPDF();
    const t = texteMail();
    const file = new File([pdf], nomFichier(), { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      closeModal();
      await navigator.share({ files: [file], title: t.subject, text: t.body });
      await marquerEnvoye("partage");
      return;
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(pdf); a.download = nomFichier(); a.click();
    modal(`<div class="ic">📎</div><h2>Le PDF est téléchargé</h2><p>Le mail au client va s'ouvrir : il reste à <b>joindre le PDF</b> qui vient d'être téléchargé, puis envoyer.</p><button class="b ok" id="mMail">Ouvrir le mail</button><button class="b no" id="mx">Fermer</button>`);
    $("#mx").onclick = closeModal;
    $("#mMail").onclick = async () => { location.href = `mailto:${encodeURIComponent(D.client.email || "")}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(t.body)}`; await marquerEnvoye("mail"); closeModal(); };
  } catch (err) {
    if (err?.name === "AbortError") return;
    console.error(err);
    modal(`<div class="ic">⚠️</div><h2>Le PDF n'a pas pu être créé</h2><p>Utilise « Imprimer » puis « Enregistrer en PDF ».</p><button class="b no" id="mx">Fermer</button>`);
    $("#mx").onclick = closeModal;
  }
}
