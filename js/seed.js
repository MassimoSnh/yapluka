// Données de départ (exemples à remplacer depuis l'espace gérante)

export const CATEGORIES = [
  { id: "plats", nom: "Plats cuisinés", couleur: "#F3D3D4" },
  { id: "snacking", nom: "Sandwichs & snacking", couleur: "#F4EDB8" },
  { id: "desserts", nom: "Desserts", couleur: "#EBDCCB" },
  { id: "boulangerie", nom: "Pain & viennoiseries", couleur: "#E9DFD3" },
  { id: "epicerie", nom: "Épicerie locale", couleur: "#F3E2B5" },
  { id: "boissons", nom: "Boissons & café", couleur: "#DADCE0" }
];

export const TAGS = {
  maison: { label: "Fait maison", emoji: "🏡" },
  vege: { label: "Végé", emoji: "🌱" },
  nouveau: { label: "Nouveau", emoji: "✨" },
  epice: { label: "Épicé", emoji: "🌶️" },
  local: { label: "Local", emoji: "📍" }
};

// Les 14 allergènes à déclarer obligatoirement (règlement européen INCO)
export const ALLERGENES = {
  gluten: "Gluten", crustaces: "Crustacés", oeufs: "Œufs", poissons: "Poissons",
  arachides: "Arachides", soja: "Soja", lait: "Lait", fruitsacoque: "Fruits à coque",
  celeri: "Céleri", moutarde: "Moutarde", sesame: "Sésame", sulfites: "Sulfites",
  lupin: "Lupin", mollusques: "Mollusques"
};

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// Remplissage de départ du distributeur (casier n° → plat), à refaire depuis la gestion
const REMPLISSAGE = [
  ["Choucroute garnie", 3], ["Endives au jambon", 3], ["Tagliatelles carbonara", 3], ["Tortellini au bœuf", 3],
  ["Saumon sauce ciboulette", 3], ["Pavé de grenadier sauce fruits de mer", 3], ["Nouilles chinoises aux légumes sautés", 3],
  ["Sandwich du jour", 3], ["Salade composée du jour", 2], ["Salade poulet croustillant", 2], ["Tarte aux pommes", 2],
  ["Fondant au chocolat", 2], ["Fromage blanc, coulis de fruits rouges", 2], ["Ananas frais", 1]
];
const CASIERS = {};
{ let n = 1; for (const [nom, q] of REMPLISSAGE) for (let k = 0; k < q; k++) CASIERS[n++] = { item: nom, vendu: [2, 8, 20].includes(n - 1) }; }

export const DEFAULT_SETTINGS = {
  nom: "Yapluka",
  slogan: "La solution repas, faite maison.",
  intro: "Plats cuisinés du jour, snacking, pain et café à Saint-André-les-Vergers. En magasin dès 6h, au distributeur 24h/24, en Click & Collect, ou livrés dans votre entreprise.",
  annonce: { actif: false, texte: "" },
  telephone: "03 25 78 02 86",
  email: "yapluka.troyes@gmail.com",
  adresse: "96 avenue d'Echenilly",
  ville: "10120 Saint-André-les-Vergers",
  instagram: "https://www.instagram.com/yapluka.10/",
  facebook: "https://www.facebook.com/p/Yapluka_troyes-100063899961160/",
  horaires: [
    ...JOURS.slice(0, 5).map(jour => ({ jour, ouvert: true, debut: "06:00", fin: "15:00", note: "" })),
    { jour: "Samedi", ouvert: false, debut: "08:00", fin: "12:00", note: "Retrait traiteur sur rendez-vous" },
    { jour: "Dimanche", ouvert: false, debut: "08:00", fin: "12:00", note: "" }
  ],
  distributeurTexte: "Installé devant le magasin, il vous permet de profiter des produits cuisinés Yapluka 24h/24 et 7j/7. Paiement par carte bancaire uniquement, avec ou sans contact.",
  heroImage: "img/photos/barquettes-variees.jpg",
  majDistributeur: Date.now(),
  emailNotif: "yapluka.troyes@gmail.com",
  clickCollectUrl: "https://yapluka-echenilly.tastycloud.menu/",
  casiers: CASIERS,
  societe: "SARL CEDIM — RCS Troyes",
  raisonSociale: "SARL CEDIM — Yapluka",
  siret: "",
  devisValidite: 30,
  devisConditions: "Devis valable 30 jours. Commande confirmée à réception du devis signé. Prix TTC.",
  delaiCommande: "Commandez au moins 48 h à l'avance.",
  weekendTexte: "Pour vos week-ends, repas de famille et événements : composez votre commande, on vous la prépare. Retrait le samedi sur rendez-vous."
};

let n = 0;
const it = (o) => ({
  id: "ex" + (++n), description: "", tags: [], image: "",
  dispo: true, duJour: false, surCarte: true, auDistributeur: false, aVerifier: true,
  ordre: n, ...o
});

// Plats tirés des affiches Instagram de Yapluka. ⚠️ Prix à confirmer par la gérante.
const PLAT = 9.9;
export const DEFAULT_ITEMS = [
  // — Plats du jour (affiche du mardi 1er décembre)
  it({ nom: "Choucroute garnie", image: "img/photos/choucroute.jpg", prix: PLAT, categorie: "plats", duJour: true, auDistributeur: true }),
  it({ nom: "Endives au jambon", prix: PLAT, categorie: "plats", duJour: true, auDistributeur: true }),
  it({ nom: "Tagliatelles carbonara", prix: PLAT, categorie: "plats", duJour: true, auDistributeur: true }),
  it({ nom: "Tortellini au bœuf", description: "Sauce tomate et emmental râpé", prix: PLAT, categorie: "plats", duJour: true, auDistributeur: true }),
  it({ nom: "Saumon sauce ciboulette", description: "Riz et poêlée de légumes", prix: PLAT, categorie: "plats", duJour: true, auDistributeur: true }),
  it({ nom: "Pavé de grenadier sauce fruits de mer", description: "Riz et brocolis", prix: PLAT, categorie: "plats", duJour: true, auDistributeur: true }),
  it({ nom: "Nouilles chinoises aux légumes sautés", prix: PLAT, categorie: "plats", tags: ["vege"], duJour: true, auDistributeur: true }),
  // — Autres plats de la semaine
  it({ nom: "Chili con carne et riz", prix: PLAT, categorie: "plats" }),
  it({ nom: "Lasagnes de bœuf bolognaise", prix: PLAT, categorie: "plats" }),
  it({ nom: "Lasagnes de légumes grillés", prix: PLAT, categorie: "plats", tags: ["vege"] }),
  it({ nom: "Sot-l'y-laisse de dinde sauce poulette", description: "Penne", prix: PLAT, categorie: "plats" }),
  it({ nom: "Boulettes de bœuf sauce tomate", description: "Spaghetti", prix: PLAT, categorie: "plats" }),
  it({ nom: "Rougail de saucisses", image: "img/photos/saucisses-lentilles.jpg", description: "Riz et lentilles", prix: PLAT, categorie: "plats", tags: ["epice"] }),
  it({ nom: "Poulet mafé et riz", prix: PLAT, categorie: "plats" }),
  it({ nom: "Émincé de volaille à l'estragon", image: "img/photos/barquette-volaille.jpg", description: "Riz et haricots verts", prix: PLAT, categorie: "plats" }),
  it({ nom: "Boudin blanc sauce Vallée d'Auge", image: "img/photos/gratin.jpg", description: "Gratin de pommes de terre et brocolis", prix: PLAT, categorie: "plats" }),
  it({ nom: "Saumon sauce basilic", description: "Riz et brocolis", prix: PLAT, categorie: "plats" }),
  it({ nom: "Curry de légumes et semoule", prix: PLAT, categorie: "plats", tags: ["vege"] }),
  it({ nom: "Rougail végétarien", prix: PLAT, categorie: "plats", tags: ["vege"] }),
  it({ nom: "Bouchée à la reine", description: "Feuilleté, volaille et champignons", image: "img/photos/bouchees-reine.jpg", prix: PLAT, categorie: "plats" }),
  // — Snacking, desserts, épicerie
  it({ nom: "Sandwich du jour", prix: 4.5, categorie: "snacking", auDistributeur: true }),
  it({ nom: "Salade composée du jour", image: "img/photos/salades-composees.jpg", prix: 7.5, categorie: "snacking", auDistributeur: true }),
  it({ nom: "Salade poulet croustillant", image: "img/photos/salade-poulet.jpg", prix: 8.5, categorie: "snacking", auDistributeur: true }),
  it({ nom: "Quiche maison", description: "La part", image: "img/photos/quiches.jpg", prix: 4.5, categorie: "snacking", tags: ["maison"] }),
  it({ nom: "Friand / feuilleté", image: "img/photos/friands.jpg", prix: 3.9, categorie: "snacking" }),
  it({ nom: "Tarte aux pommes", image: "img/photos/desserts.jpg", description: "La part", prix: 3.5, categorie: "desserts", tags: ["maison"], auDistributeur: true }),
  it({ nom: "Fondant au chocolat", description: "La part", prix: 3.5, categorie: "desserts", tags: ["maison"], auDistributeur: true }),
  it({ nom: "Fromage blanc, coulis de fruits rouges", prix: 2.8, categorie: "desserts", auDistributeur: true }),
  it({ nom: "Ananas frais", prix: 2.8, categorie: "desserts", auDistributeur: true }),
  it({ nom: "Miel du Rucher de Moirey", description: "Producteur local de Dierrey-Saint-Julien (Aube). Plusieurs variétés et pollen de fleurs.", prix: 8.5, categorie: "epicerie", tags: ["local", "nouveau"] }),
  it({ nom: "Café", prix: 1.5, categorie: "boissons" })
];

let t = 0;
const tr = (o) => ({ id: "tr" + (++t), image: "", ordre: t, ...o });

export const DEFAULT_TRAITEUR = [
  tr({ nom: "Plateau-repas", image: "img/photos/plateau-crudites.jpg", description: "Entrée, plat, fromage, dessert, pain et couverts. Idéal pour les réunions et formations.", prix: 18, unite: "/ pers.", minimum: "dès 5 plateaux" }),
  tr({ nom: "Buffet froid", image: "img/photos/salades-composees.jpg", description: "Salades composées, assortiment de viandes froides, quiches, plateau de fromages et desserts maison.", prix: 22, unite: "/ pers.", minimum: "dès 15 pers." }),
  tr({ nom: "Petit-déjeuner d'équipe", description: "Viennoiseries, pain, confitures, jus de fruits, café et thé.", prix: 7.5, unite: "/ pers.", minimum: "dès 10 pers." }),
  tr({ nom: "Cocktail & apéritif", image: "img/photos/petits-fours-2.jpg", description: "Pièces salées et sucrées : mini-sandwichs, verrines, feuilletés, mignardises.", prix: 15, unite: "/ pers.", minimum: "dès 20 pers." })
];

// ── Carte traiteur & week-end (prix par personne / à l'unité) ──
// ⚠️ Exemples de départ : seuls le taboulé (1,50 €/pers.) et les petits fours (5 € les 10) viennent de la gérante.
export const CARTE_CATS = [
  { id: "aperitif", nom: "Apéritif & petits fours" },
  { id: "froid", nom: "Salades & entrées froides" },
  { id: "chaud", nom: "Plats chauds" },
  { id: "quiches", nom: "Quiches & tartes salées" },
  { id: "desserts", nom: "Desserts" },
  { id: "boissons", nom: "Boissons" }
];

let c = 0;
const ca = (o) => ({ id: "ca" + (++c), description: "", regimes: [], image: "", dispo: true, aVerifier: true, min: 1, pas: 1, ordre: c, ...o });

export const DEFAULT_CARTE = [
  ca({ nom: "Petits fours salés", description: "Mini-quiches, feuilletés, cakes… assortiment du moment", prix: 5, unite: "les 10", categorie: "aperitif", image: "img/photos/petits-fours-3.jpg", aVerifier: false }),
  ca({ nom: "Plateau de crudités & sauces", description: "Légumes croquants de saison et 3 sauces maison", prix: 3, unite: "/ pers.", categorie: "aperitif", min: 6, regimes: ["vege", "sansGluten", "sansPorc"], image: "img/photos/plateau-crudites-2.jpg" }),
  ca({ nom: "Feuilletés apéritif", prix: 5, unite: "les 10", categorie: "aperitif", image: "img/photos/petits-fours.jpg" }),
  ca({ nom: "Taboulé", prix: 1.5, unite: "/ pers.", categorie: "froid", regimes: ["vege", "sansPorc"], aVerifier: false }),
  ca({ nom: "Salade de pâtes", prix: 1.5, unite: "/ pers.", categorie: "froid", regimes: ["vege", "sansPorc"], image: "img/photos/salades-pates.jpg" }),
  ca({ nom: "Salade piémontaise", prix: 1.8, unite: "/ pers.", categorie: "froid", regimes: ["sansGluten"] }),
  ca({ nom: "Carottes râpées", prix: 1.2, unite: "/ pers.", categorie: "froid", regimes: ["vege", "sansGluten", "sansPorc"] }),
  ca({ nom: "Salade composée", description: "Selon la saison", prix: 2.5, unite: "/ pers.", categorie: "froid", image: "img/photos/salades-composees.jpg" }),
  ca({ nom: "Bouchée à la reine", prix: 7.5, unite: "/ pers.", categorie: "chaud", min: 6, regimes: ["sansPorc"], image: "img/photos/bouchees-reine.jpg" }),
  ca({ nom: "Lasagnes de bœuf", prix: 7, unite: "/ pers.", categorie: "chaud", min: 6, regimes: ["sansPorc"] }),
  ca({ nom: "Choucroute garnie", prix: 9.5, unite: "/ pers.", categorie: "chaud", min: 6, image: "img/photos/choucroute.jpg" }),
  ca({ nom: "Hachis parmentier", prix: 6.5, unite: "/ pers.", categorie: "chaud", min: 6, regimes: ["sansGluten", "sansPorc"], image: "img/photos/gratin.jpg" }),
  ca({ nom: "Curry de légumes & riz", prix: 6.5, unite: "/ pers.", categorie: "chaud", min: 6, regimes: ["vege", "sansGluten", "sansPorc"] }),
  ca({ nom: "Quiche lorraine entière", description: "8 parts", prix: 18, unite: "pièce", categorie: "quiches", image: "img/photos/quiches.jpg" }),
  ca({ nom: "Quiche aux légumes entière", description: "8 parts", prix: 18, unite: "pièce", categorie: "quiches", regimes: ["vege", "sansPorc"] }),
  ca({ nom: "Tarte aux pommes", prix: 2.5, unite: "/ pers.", categorie: "desserts", regimes: ["vege", "sansPorc"], image: "img/photos/desserts.jpg" }),
  ca({ nom: "Fondant au chocolat", prix: 2.5, unite: "/ pers.", categorie: "desserts", regimes: ["vege", "sansPorc"] }),
  ca({ nom: "Salade de fruits frais", prix: 2.5, unite: "/ pers.", categorie: "desserts", regimes: ["vege", "sansGluten", "sansPorc"] }),
  ca({ nom: "Fromage blanc, coulis de fruits rouges", prix: 2, unite: "/ pers.", categorie: "desserts", regimes: ["vege", "sansGluten", "sansPorc"] }),
  ca({ nom: "Jus de fruits", prix: 3.5, unite: "1 L", categorie: "boissons" }),
  ca({ nom: "Eau minérale", prix: 1.5, unite: "1,5 L", categorie: "boissons" }),
  ca({ nom: "Thermos de café", description: "10 tasses, sucre et gobelets fournis", prix: 12, unite: "pièce", categorie: "boissons" })
];

export const REGIMES = {
  vege: { label: "Végé", emoji: "🌱" },
  vegan: { label: "Vegan", emoji: "🌿" },
  sansGluten: { label: "Sans gluten", emoji: "🌾" },
  sansPorc: { label: "Sans porc", emoji: "🐷" },
  sansLactose: { label: "Sans lactose", emoji: "🥛" }
};
