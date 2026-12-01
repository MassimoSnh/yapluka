// ─────────────────────────────────────────────────────────────
//  CONFIGURATION YAPLUKA
//  Tant que apiKey est vide, le site tourne en MODE DÉMO :
//  tout est enregistré dans le navigateur (pratique pour tester).
//  Pour la mise en ligne, colle ici la config de ton projet Firebase
//  (Console Firebase → Paramètres du projet → Vos applications → Web).
// ─────────────────────────────────────────────────────────────
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

// Modèle Gemini utilisé pour lire la photo d'une liste de plats (Firebase AI Logic,
// offre gratuite). Si la console Firebase conseille un autre modèle, change-le ici.
export const aiModel = "gemini-4-hydrogen";
