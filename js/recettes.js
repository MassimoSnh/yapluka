// Banque d'idées de plats cuisinés à emporter : de saison, adaptés aux régimes,
// et choisis parce qu'ils se réchauffent bien au micro-ondes.
// s = saisons (h hiver, p printemps, e été, a automne) · r = régimes · t = type
// Régimes : vege, vegan, sansGluten, sansPorc, sansLactose
// m = conseil de réchauffage affiché à la gérante

const SAUCE = "Plat en sauce : idéal au micro-ondes, 2–3 min à 800 W en remuant à mi-temps.";
const GRATIN = "Gratin : 3 min à 800 W couvercle entrouvert, laisser reposer 1 min.";
const POISSON = "Poisson : réchauffer doucement (600 W, 2–3 min) pour qu'il reste moelleux.";
const RIZ = "Riz / céréales : ajouter une cuillère d'eau avant de réchauffer.";
const SOUPE = "Soupe : 2–3 min à 800 W, remuer avant de servir.";
const TIEDE = "Se mange froid ou tiède : 1 min suffit.";

export const RECETTES = [
  { n: "Hachis parmentier", d: "Bœuf mijoté, purée maison gratinée", s: "ah", t: "viande", r: ["sansGluten", "sansPorc"], m: GRATIN },
  { n: "Parmentier de patate douce aux lentilles", d: "Lentilles corail aux épices douces, purée de patate douce", s: "ah", t: "vege", r: ["vege", "vegan", "sansGluten", "sansPorc", "sansLactose"], m: GRATIN },
  { n: "Bœuf bourguignon & pommes vapeur", d: "Mijoté au vin rouge, carottes, champignons", s: "ah", t: "viande", r: ["sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Bœuf aux carottes & purée", d: "Cuisson longue, sauce brune", s: "ah", t: "viande", r: ["sansGluten", "sansPorc"], m: SAUCE },
  { n: "Pot-au-feu & légumes du bouillon", d: "Bœuf, carottes, poireaux, navets, pommes de terre", s: "h", t: "viande", r: ["sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Potée champenoise", d: "Le classique du coin : chou, lard, saucisse, légumes", s: "h", t: "viande", r: ["sansGluten", "sansLactose"], m: SAUCE },
  { n: "Andouillette de Troyes, sauce moutarde & purée", d: "Spécialité locale", s: "ah", t: "viande", r: ["sansGluten"], m: SAUCE },
  { n: "Tartiflette", d: "Pommes de terre, lardons, oignons, reblochon", s: "h", t: "viande", r: ["sansGluten"], m: GRATIN },
  { n: "Petit salé aux lentilles", d: "Lentilles vertes, carottes, petit salé", s: "ah", t: "viande", r: ["sansGluten", "sansLactose"], m: SAUCE },
  { n: "Gratin de chou-fleur au jambon", d: "Béchamel légère, emmental", s: "ah", t: "viande", r: [], m: GRATIN },
  { n: "Blanquette de volaille & riz", d: "Sauce crémée, champignons, carottes", s: "ah", t: "volaille", r: ["sansGluten", "sansPorc"], m: SAUCE },
  { n: "Poulet basquaise & riz", d: "Poivrons, tomates, piment d'Espelette", s: "pea", t: "volaille", r: ["sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Tajine de poulet aux citrons & semoule", d: "Olives, citron confit, épices douces", s: "pah", t: "volaille", r: ["sansPorc", "sansLactose"], m: SAUCE },
  { n: "Poulet tikka masala & riz basmati", d: "Sauce tomate épicée au yaourt", s: "peah", t: "volaille", r: ["sansGluten", "sansPorc"], m: SAUCE },
  { n: "Sauté de dinde au curry & riz", d: "Lait de coco, légumes", s: "peah", t: "volaille", r: ["sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Paëlla au poulet", d: "Riz safrané, poivrons, petits pois", s: "e", t: "volaille", r: ["sansGluten", "sansPorc", "sansLactose"], m: RIZ },
  { n: "Couscous poulet-merguez", d: "Légumes, pois chiches, semoule", s: "peah", t: "volaille", r: ["sansPorc", "sansLactose"], m: SAUCE },
  { n: "Navarin d'agneau printanier", d: "Petits légumes nouveaux", s: "p", t: "viande", r: ["sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Moussaka", d: "Aubergines, bœuf, sauce tomate, béchamel", s: "ea", t: "viande", r: ["sansPorc"], m: GRATIN },
  { n: "Légumes farcis & riz", d: "Tomates et courgettes farcies au bœuf", s: "e", t: "viande", r: ["sansGluten", "sansPorc", "sansLactose"], m: RIZ },
  { n: "Émincé de bœuf aux oignons & riz", d: "Sauce soja-miel", s: "peah", t: "viande", r: ["sansPorc", "sansLactose"], m: SAUCE },
  { n: "Chili con carne & riz", d: "Haricots rouges, bœuf, épices", s: "ah", t: "viande", r: ["sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Saumon, fondue de poireaux & riz", d: "Sauce crème citronnée", s: "ah", t: "poisson", r: ["sansGluten", "sansPorc"], m: POISSON },
  { n: "Cabillaud à la provençale & riz", d: "Tomates, olives, herbes", s: "pe", t: "poisson", r: ["sansGluten", "sansPorc", "sansLactose"], m: POISSON },
  { n: "Brandade de morue", d: "Morue, pommes de terre, ail, huile d'olive", s: "ah", t: "poisson", r: ["sansGluten", "sansPorc"], m: GRATIN },
  { n: "Choucroute de la mer", d: "Saumon, cabillaud, sauce beurre blanc", s: "h", t: "poisson", r: ["sansGluten", "sansPorc"], m: POISSON },
  { n: "Dos de colin, beurre blanc & écrasé de pommes de terre", d: "", s: "peah", t: "poisson", r: ["sansGluten", "sansPorc"], m: POISSON },
  { n: "Saumon teriyaki & nouilles sautées", d: "Légumes croquants", s: "pe", t: "poisson", r: ["sansPorc", "sansLactose"], m: POISSON },
  { n: "Gratin de poisson aux épinards", d: "Colin, épinards, sauce légère", s: "ah", t: "poisson", r: ["sansPorc"], m: GRATIN },
  { n: "Dahl de lentilles corail & riz", d: "Lait de coco, curcuma, gingembre", s: "ah", t: "vege", r: ["vege", "vegan", "sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Chili sin carne & riz", d: "Haricots rouges, maïs, poivrons", s: "ah", t: "vege", r: ["vege", "vegan", "sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Curry de pois chiches & épinards", d: "Riz basmati", s: "pah", t: "vege", r: ["vege", "vegan", "sansGluten", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Couscous de légumes & pois chiches", d: "Semoule, raisins secs", s: "peah", t: "vege", r: ["vege", "vegan", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Lasagnes épinards-ricotta", d: "Béchamel, parmesan", s: "peah", t: "vege", r: ["vege", "sansPorc"], m: GRATIN },
  { n: "Gratin de pâtes au potiron", d: "Potiron rôti, crème, emmental", s: "a", t: "vege", r: ["vege", "sansPorc"], m: GRATIN },
  { n: "Risotto aux champignons", d: "Parmesan, persil", s: "ah", t: "vege", r: ["vege", "sansGluten", "sansPorc"], m: RIZ },
  { n: "Ratatouille & boulgour", d: "Légumes du soleil mijotés", s: "e", t: "vege", r: ["vege", "vegan", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Bolognaise de lentilles & pâtes", d: "Version végétale du classique", s: "peah", t: "vege", r: ["vege", "vegan", "sansPorc", "sansLactose"], m: SAUCE },
  { n: "Hachis végétarien aux lentilles", d: "Lentilles, champignons, purée", s: "ah", t: "vege", r: ["vege", "sansGluten", "sansPorc"], m: GRATIN },
  { n: "Wok de légumes, tofu & riz", d: "Sauce soja-gingembre", s: "pe", t: "vege", r: ["vege", "vegan", "sansPorc", "sansLactose"], m: RIZ },
  { n: "Poêlée de gnocchis, légumes & pesto", d: "", s: "pe", t: "vege", r: ["vege", "sansPorc"], m: SAUCE },
  { n: "Velouté de potiron", d: "En entrée ou avec du pain", s: "ah", t: "vege", r: ["vege", "sansGluten", "sansPorc"], m: SOUPE },
  { n: "Soupe de légumes d'hiver", d: "Poireaux, carottes, pommes de terre", s: "h", t: "vege", r: ["vege", "vegan", "sansGluten", "sansPorc", "sansLactose"], m: SOUPE },
  { n: "Bowl riz, poulet & légumes rôtis", d: "Se mange tiède", s: "pe", t: "volaille", r: ["sansGluten", "sansPorc", "sansLactose"], m: TIEDE },
  { n: "Salade de lentilles, féta & légumes", d: "Froid", s: "pe", t: "vege", r: ["vege", "sansGluten", "sansPorc"], m: TIEDE }
];

export const SAISONS = { h: "Hiver", p: "Printemps", e: "Été", a: "Automne" };

export function saisonActuelle(d = new Date()) {
  const m = d.getMonth() + 1;
  return m === 12 || m <= 2 ? "h" : m <= 5 ? "p" : m <= 8 ? "e" : "a";
}

// Semaine équilibrée : chaque jour au moins 1 végé, 1 poisson, 1 sans porc (viande/volaille), 1 sans gluten
export function proposerSemaine(nbParJour = 6, saison = saisonActuelle(), graine = Date.now()) {
  let seed = graine % 2147483647 || 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pool = RECETTES.filter(x => x.s.includes(saison));
  const jours = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
  const usage = new Map();
  const pick = (cands, deja) => {
    const ok = cands.filter(x => !deja.includes(x));
    if (!ok.length) return null;
    ok.sort((a, b) => (usage.get(a) || 0) - (usage.get(b) || 0) || rnd() - .5);
    const min = usage.get(ok[0]) || 0;
    const best = ok.filter(x => (usage.get(x) || 0) === min);
    return best[Math.floor(rnd() * best.length)];
  };
  return jours.map(jour => {
    const plats = [];
    const add = (x) => { if (x) { plats.push(x); usage.set(x, (usage.get(x) || 0) + 1); } };
    add(pick(pool.filter(x => x.t === "vege"), plats));
    add(pick(pool.filter(x => x.t === "poisson"), plats));
    add(pick(pool.filter(x => (x.t === "viande" || x.t === "volaille") && x.r.includes("sansPorc")), plats));
    if (!plats.some(x => x.r.includes("sansGluten"))) add(pick(pool.filter(x => x.r.includes("sansGluten")), plats));
    while (plats.length < nbParJour) { const x = pick(pool, plats); if (!x) break; add(x); }
    return { jour, plats };
  });
}
