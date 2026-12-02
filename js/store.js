// Couche de données : Firebase (en ligne) ou navigateur (mode démo)
import { firebaseConfig, aiModel } from "./config.js";
import { DEFAULT_SETTINGS, DEFAULT_ITEMS, DEFAULT_TRAITEUR, DEFAULT_CARTE, DISTRIB_EXEMPLE } from "./seed.js";

const DEMO = !firebaseConfig.apiKey;
const LS_KEY = "yapluka-demo-v11";
const LS_AUTH = "yapluka-demo-auth";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ── MODE DÉMO ───────────────────────────────────────────────
function demoStore() {
  const listeners = new Set();
  const demandeListeners = new Set();
  const authListeners = new Set();
  const chan = "BroadcastChannel" in window ? new BroadcastChannel("yapluka") : null;

  const load = () => {
    try {
      const d = JSON.parse(localStorage.getItem(LS_KEY));
      if (d && d.settings) return d;
    } catch (e) {}
    return { settings: { ...DEFAULT_SETTINGS }, items: DEFAULT_ITEMS.map(x => ({ ...x })), traiteur: DEFAULT_TRAITEUR.map(x => ({ ...x })), carte: DEFAULT_CARTE.map(x => ({ ...x })), demandes: [] };
  };
  let db = load();
  const emit = () => {
    db.carte ||= DEFAULT_CARTE.map(x => ({ ...x }));
    const snap = { settings: { ...DEFAULT_SETTINGS, ...db.settings }, items: [...db.items], traiteur: [...db.traiteur], carte: [...db.carte] };
    listeners.forEach(cb => cb(snap));
    demandeListeners.forEach(cb => cb([...db.demandes].sort((a, b) => b.creeLe - a.creeLe)));
  };
  const save = () => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch (e) { alert("Mémoire du navigateur pleine : utilise des photos plus légères."); }
    chan && chan.postMessage("maj");
    emit();
  };
  const reload = () => { db = load(); emit(); };
  chan && (chan.onmessage = reload);
  window.addEventListener("storage", e => e.key === LS_KEY && reload());

  const upsert = (arr, obj) => {
    const i = db[arr].findIndex(x => x.id === obj.id);
    if (!obj.id) obj.id = uid();
    if (i >= 0) db[arr][i] = obj; else db[arr].push(obj);
  };

  return {
    mode: "demo",
    subscribe(cb) { listeners.add(cb); setTimeout(emit, 0); return () => listeners.delete(cb); },
    async saveItem(item) { upsert("items", { ...item }); if (item.auDistributeur) db.settings.majDistributeur = Date.now(); save(); },
    async deleteItem(id) { db.items = db.items.filter(x => x.id !== id); save(); },
    async saveTraiteur(f) { upsert("traiteur", { ...f }); save(); },
    async deleteTraiteur(id) { db.traiteur = db.traiteur.filter(x => x.id !== id); save(); },
    async saveCarte(f) { db.carte ||= []; upsert("carte", { ...f }); save(); },
    async deleteCarte(id) { db.carte = db.carte.filter(x => x.id !== id); save(); },
    async saveDemande(d) { const o = { creeLe: Date.now(), lu: true, ...d }; upsert("demandes", o); save(); return o.id; },
    async saveSettings(p) { db.settings = { ...db.settings, ...p }; save(); },
    async touchDistributeur() { db.settings.majDistributeur = Date.now(); save(); },
    async addDemande(d) { db.demandes.push({ ...d, id: uid(), creeLe: Date.now(), lu: false }); save(); },
    subscribeDemandes(cb) { demandeListeners.add(cb); setTimeout(emit, 0); return () => demandeListeners.delete(cb); },
    async updateDemande(id, p) { db.demandes = db.demandes.map(x => x.id === id ? { ...x, ...p } : x); save(); },
    async deleteDemande(id) { db.demandes = db.demandes.filter(x => x.id !== id); save(); },
    async seed() { db = { settings: { ...DEFAULT_SETTINGS }, items: DEFAULT_ITEMS.map(x => ({ ...x })), traiteur: DEFAULT_TRAITEUR.map(x => ({ ...x })), carte: DEFAULT_CARTE.map(x => ({ ...x })), demandes: db.demandes }; save(); },
    onAuth(cb) { authListeners.add(cb); cb(localStorage.getItem(LS_AUTH) ? { email: "demo" } : null); },
    async login() { localStorage.setItem(LS_AUTH, "1"); authListeners.forEach(cb => cb({ email: "demo" })); },
    async logout() { localStorage.removeItem(LS_AUTH); authListeners.forEach(cb => cb(null)); },
    async resetPassword() {},
    async idToken() { return null; },
    async lireListe() { throw new Error("demo"); },
    // Démo : renvoie la lecture de la vraie photo de l'écran prise par la gérante
    async lireDistributeur() { await new Promise(r => setTimeout(r, 1200)); return DISTRIB_EXEMPLE.map(c => ({ ...c })); }
  };
}

// ── MODE FIREBASE ───────────────────────────────────────────
async function firebaseStore() {
  const V = "13.4.0";
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const fs = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const au = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
  const app = initializeApp(firebaseConfig);
  const db = fs.getFirestore(app);
  const auth = au.getAuth(app);
  const { doc, collection, onSnapshot, setDoc, deleteDoc, addDoc, updateDoc, writeBatch, serverTimestamp, query, orderBy } = fs;
  const settingsRef = doc(db, "site", "settings");

  return {
    mode: "firebase",
    subscribe(cb) {
      const state = { settings: { ...DEFAULT_SETTINGS }, items: [], traiteur: [], carte: [] };
      const flags = {};
      const check = () => {
        if (flags.s && flags.i && flags.t && flags.c) cb({ settings: state.settings, items: [...state.items], traiteur: [...state.traiteur], carte: [...state.carte] });
      };
      const u1 = onSnapshot(settingsRef, s => { state.settings = { ...DEFAULT_SETTINGS, ...(s.data() || {}) }; flags.s = 1; check(); });
      const u2 = onSnapshot(collection(db, "items"), s => { state.items = s.docs.map(d => ({ ...d.data(), id: d.id })); flags.i = 1; check(); });
      const u3 = onSnapshot(collection(db, "traiteur"), s => { state.traiteur = s.docs.map(d => ({ ...d.data(), id: d.id })); flags.t = 1; check(); });
      const u4 = onSnapshot(collection(db, "carte"), s => { state.carte = s.docs.map(d => ({ ...d.data(), id: d.id })); flags.c = 1; check(); });
      return () => { u1(); u2(); u3(); u4(); };
    },
    async saveItem(item) {
      const { id, ...data } = item;
      const ref = id ? doc(db, "items", id) : doc(collection(db, "items"));
      await setDoc(ref, data);
      if (item.auDistributeur) await setDoc(settingsRef, { majDistributeur: Date.now() }, { merge: true });
    },
    async deleteItem(id) { await deleteDoc(doc(db, "items", id)); },
    async saveTraiteur(f) {
      const { id, ...data } = f;
      await setDoc(id ? doc(db, "traiteur", id) : doc(collection(db, "traiteur")), data);
    },
    async deleteTraiteur(id) { await deleteDoc(doc(db, "traiteur", id)); },
    async saveCarte(f) {
      const { id, ...data } = f;
      await setDoc(id ? doc(db, "carte", id) : doc(collection(db, "carte")), data);
    },
    async deleteCarte(id) { await deleteDoc(doc(db, "carte", id)); },
    async saveDemande(d) {
      const { id, ...data } = d;
      const ref = id ? doc(db, "demandes", id) : doc(collection(db, "demandes"));
      await setDoc(ref, { creeLe: Date.now(), lu: true, ...data }, { merge: true });
      return ref.id;
    },
    async saveSettings(p) { await setDoc(settingsRef, p, { merge: true }); },
    async touchDistributeur() { await setDoc(settingsRef, { majDistributeur: Date.now() }, { merge: true }); },
    async addDemande(d) { await addDoc(collection(db, "demandes"), { ...d, creeLe: Date.now(), lu: false }); },
    subscribeDemandes(cb) {
      return onSnapshot(query(collection(db, "demandes"), orderBy("creeLe", "desc")), s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))));
    },
    async updateDemande(id, p) { await updateDoc(doc(db, "demandes", id), p); },
    async deleteDemande(id) { await deleteDoc(doc(db, "demandes", id)); },
    async seed() {
      const b = writeBatch(db);
      b.set(settingsRef, { ...DEFAULT_SETTINGS }, { merge: true });
      DEFAULT_ITEMS.forEach(({ id, ...x }) => b.set(doc(collection(db, "items")), x));
      DEFAULT_TRAITEUR.forEach(({ id, ...x }) => b.set(doc(collection(db, "traiteur")), x));
      DEFAULT_CARTE.forEach(({ id, ...x }) => b.set(doc(collection(db, "carte")), x));
      await b.commit();
    },
    onAuth(cb) { au.onAuthStateChanged(auth, cb); },
    async login(email, pw) { await au.signInWithEmailAndPassword(auth, email, pw); },
    async logout() { await au.signOut(auth); },
    async resetPassword(email) { await au.sendPasswordResetEmail(auth, email); },
    async idToken() { return auth.currentUser ? await auth.currentUser.getIdToken() : null; },
    // Lit une photo de liste de plats avec Gemini et renvoie [{ nom, prix }]
    async lireListe(dataUrl) {
      const { getAI, getGenerativeModel, GoogleAIBackend } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`);
      const ai = getAI(app, { backend: new GoogleAIBackend() });
      const model = getGenerativeModel(ai, { model: aiModel, generationConfig: { responseMimeType: "application/json", temperature: 0 } });
      const [head, data] = dataUrl.split(",");
      const prompt = `Cette photo montre une liste de plats d'un restaurant-traiteur français, souvent écrite à la main, avec un prix à côté de chaque plat.
Recopie chaque plat avec son prix. Corrige l'orthographe évidente des noms de plats, mais n'invente rien.
Réponds uniquement en JSON : {"plats":[{"nom":"Hachis parmentier","prix":9.8}]}. Le prix est un nombre en euros (9,80 € → 9.8). Si un prix est illisible ou absent, mets null. Ignore les titres, dates et lignes qui ne sont pas des plats.`;
      const res = await model.generateContent([prompt, { inlineData: { data, mimeType: head.match(/:(.*?);/)[1] } }]);
      const json = JSON.parse(res.response.text().replace(/^```json|```$/g, "").trim());
      return (json.plats || []).filter(p => p && p.nom).map(p => ({ nom: String(p.nom).trim(), prix: typeof p.prix === "number" ? p.prix : null }));
    },
    // Photo de l'écran du distributeur : 36 casiers (6 colonnes de 6), numéro en bas à gauche de chaque case
    async lireDistributeur(dataUrl, platsConnus = []) {
      const { getAI, getGenerativeModel, GoogleAIBackend } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`);
      const ai = getAI(app, { backend: new GoogleAIBackend() });
      const model = getGenerativeModel(ai, { model: aiModel, generationConfig: { responseMimeType: "application/json", temperature: 0 } });
      const [head, data] = dataUrl.split(",");
      const prompt = `Cette photo montre l'écran tactile d'un distributeur automatique de plats cuisinés (restaurant français).
L'écran est une grille de casiers : en général 6 colonnes de 6 cases. Chaque case contient le nom du plat en majuscules (souvent coupé au début ou à la fin), une ligne de détail plus petite, le poids (ex. 0.60 Kg), le prix (ex. 8.00 €) et, en bas à gauche, le numéro du casier.
Les noms coupés se complètent souvent grâce aux cases voisines qui contiennent le même plat.
Voici les plats que la gérante a déjà dans son application : ${JSON.stringify(platsConnus)}.
Pour chaque case, donne : n (numéro du casier), nom (le nom complet le plus probable, en minuscules avec majuscule au début), detail, prix (nombre en euros), poids (texte, ex. "0,60 kg"), connu (le nom EXACT d'un plat de la liste ci-dessus si c'est clairement le même plat, sinon null), vide (true si la case est vide ou sans plat).
N'invente rien : si un élément est illisible, mets null.
Réponds uniquement en JSON : {"casiers":[{"n":1,"nom":"Œufs à la florentine","detail":"végétarien","prix":8,"poids":"0,60 kg","connu":null,"vide":false}]}`;
      const res = await model.generateContent([prompt, { inlineData: { data, mimeType: head.match(/:(.*?);/)[1] } }]);
      const json = JSON.parse(res.response.text().replace(/^```json|```$/g, "").trim());
      return (json.casiers || []).filter(c => c && Number.isFinite(+c.n)).map(c => ({
        n: +c.n, nom: c.vide ? "" : String(c.nom || "").trim(), detail: c.detail || "", prix: typeof c.prix === "number" ? c.prix : null,
        poids: c.poids || "", connu: c.connu || null, vide: !!c.vide
      }));
    }
  };
}

export const storePromise = DEMO ? Promise.resolve(demoStore()) : firebaseStore();

// ── Utilitaires partagés ────────────────────────────────────
export const euro = (n) => (Number(n) || 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const byOrder = (a, b) => (a.ordre ?? 0) - (b.ordre ?? 0);
