/**
 * Yapluka — Envoi des devis par mail depuis la boîte Gmail de la gérante.
 *
 * Installation (une seule fois, connecté au compte Gmail de Yapluka) :
 *  1. Aller sur https://script.google.com → « Nouveau projet », coller tout ce fichier.
 *  2. Remplir les 2 réglages ci-dessous (clé Firebase et emails autorisés).
 *  3. « Déployer » → « Nouveau déploiement » → type « Application Web »
 *       - Exécuter en tant que : Moi
 *       - Qui a accès : Tout le monde
 *     Autoriser l'accès à Gmail quand Google le demande.
 *  4. Copier l'URL qui finit par /exec et la coller dans la gestion :
 *     ⚙️ Réglages → « Service d'envoi des devis ».
 *
 * Sécurité : le script n'envoie un mail que si la demande vient d'une personne
 * connectée à l'espace gérante (vérifié auprès de Firebase).
 */

// ── Réglages ─────────────────────────────────────────────
const FIREBASE_API_KEY = "COLLER_ICI_LA_apiKey_DE_js/config.js";
const EMAILS_AUTORISES = ["yapluka.troyes@gmail.com"];
const NOM_EXPEDITEUR = "Yapluka";
// ─────────────────────────────────────────────────────────

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const qui = verifierConnexion_(d.idToken);
    if (!qui) return repondre_({ ok: false, erreur: "Non autorisé" });

    if (!d.to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.to)) return repondre_({ ok: false, erreur: "Adresse du client invalide" });
    const pdf = Utilities.newBlob(Utilities.base64Decode(d.pdfBase64), "application/pdf", d.filename || "devis.pdf");

    GmailApp.sendEmail(d.to, d.subject || "Votre devis Yapluka", d.body || "", {
      name: NOM_EXPEDITEUR,
      attachments: [pdf],
      replyTo: EMAILS_AUTORISES[0]
    });
    return repondre_({ ok: true, envoyeA: d.to });
  } catch (err) {
    return repondre_({ ok: false, erreur: String(err) });
  }
}

function doGet() {
  return repondre_({ ok: true, message: "Service d'envoi des devis Yapluka en marche." });
}

// Vérifie le jeton de connexion Firebase et renvoie l'email si autorisé
function verifierConnexion_(idToken) {
  if (!idToken) return null;
  const r = UrlFetchApp.fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_API_KEY,
    { method: "post", contentType: "application/json", payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true }
  );
  if (r.getResponseCode() !== 200) return null;
  const users = JSON.parse(r.getContentText()).users || [];
  const email = users[0] && users[0].email;
  return email && EMAILS_AUTORISES.indexOf(email.toLowerCase()) >= 0 ? email : null;
}

function repondre_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
