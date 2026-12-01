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
  heroImage: "",
  majDistributeur: Date.now(),
  emailNotif: "yapluka.troyes@gmail.com",
  societe: "SARL CEDIM — RCS Troyes"
};

let n = 0;
const it = (o) => ({
  id: "ex" + (++n), description: "", tags: [], image: "",
  dispo: true, duJour: false, surCarte: true, auDistributeur: false,
  ordre: n, ...o
});

// Plats tirés des affiches Instagram de Yapluka. ⚠️ Prix à confirmer par la gérante.
const PLAT = 9.9;
export const DEFAULT_ITEMS = [
  // — Plats du jour (affiche du mardi 1er décembre)
  it({ nom: "Choucroute garnie", prix: PLAT, categorie: "plats", duJour: true, auDistributeur: true }),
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
  it({ nom: "Rougail de saucisses", description: "Riz et lentilles", prix: PLAT, categorie: "plats", tags: ["epice"] }),
  it({ nom: "Poulet mafé et riz", prix: PLAT, categorie: "plats" }),
  it({ nom: "Émincé de volaille à l'estragon", description: "Riz et haricots verts", prix: PLAT, categorie: "plats" }),
  it({ nom: "Boudin blanc sauce Vallée d'Auge", description: "Gratin de pommes de terre et brocolis", prix: PLAT, categorie: "plats" }),
  it({ nom: "Saumon sauce basilic", description: "Riz et brocolis", prix: PLAT, categorie: "plats" }),
  it({ nom: "Curry de légumes et semoule", prix: PLAT, categorie: "plats", tags: ["vege"] }),
  it({ nom: "Rougail végétarien", prix: PLAT, categorie: "plats", tags: ["vege"] }),
  // — Snacking, desserts, épicerie
  it({ nom: "Sandwich du jour", prix: 4.5, categorie: "snacking", auDistributeur: true }),
  it({ nom: "Salade César", prix: 7.5, categorie: "snacking", auDistributeur: true }),
  it({ nom: "Tarte aux pommes", description: "La part", prix: 3.5, categorie: "desserts", tags: ["maison"], auDistributeur: true }),
  it({ nom: "Fondant au chocolat", description: "La part", prix: 3.5, categorie: "desserts", tags: ["maison"], auDistributeur: true }),
  it({ nom: "Fromage blanc, coulis de fruits rouges", prix: 2.8, categorie: "desserts", auDistributeur: true }),
  it({ nom: "Ananas frais", prix: 2.8, categorie: "desserts", auDistributeur: true }),
  it({ nom: "Miel du Rucher de Moirey", description: "Producteur local de Dierrey-Saint-Julien (Aube). Plusieurs variétés et pollen de fleurs.", prix: 8.5, categorie: "epicerie", tags: ["local", "nouveau"] }),
  it({ nom: "Café", prix: 1.5, categorie: "boissons" })
];

let t = 0;
const tr = (o) => ({ id: "tr" + (++t), image: "", ordre: t, ...o });

export const DEFAULT_TRAITEUR = [
  tr({ nom: "Plateau-repas", description: "Entrée, plat, fromage, dessert, pain et couverts. Idéal pour les réunions et formations.", prix: 18, unite: "/ pers.", minimum: "dès 5 plateaux" }),
  tr({ nom: "Buffet froid", description: "Salades composées, assortiment de viandes froides, quiches, plateau de fromages et desserts maison.", prix: 22, unite: "/ pers.", minimum: "dès 15 pers." }),
  tr({ nom: "Petit-déjeuner d'équipe", description: "Viennoiseries, pain, confitures, jus de fruits, café et thé.", prix: 7.5, unite: "/ pers.", minimum: "dès 10 pers." }),
  tr({ nom: "Cocktail & apéritif", description: "Pièces salées et sucrées : mini-sandwichs, verrines, feuilletés, mignardises.", prix: 15, unite: "/ pers.", minimum: "dès 20 pers." })
];
