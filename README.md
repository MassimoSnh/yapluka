# Site Yapluka

Site vitrine + espace de gestion pour Yapluka (traiteur, plats à emporter, distributeur 24h/24) à Saint-André-les-Vergers.

- `index.html` : le site public (plats du jour, carte, distributeur, traiteur + formulaire de devis, infos/horaires)
- `traiteur.html` : la carte traiteur & week-end, les clients composent leur commande en ligne
- `devis.html` : devis imprimable / PDF (depuis l'espace gérante)
- `admin.html` : l'espace gérante, pensé pour le téléphone (lien discret « Espace gérante » en bas du site)

## Tester tout de suite (mode démo)

Tant que `js/config.js` est vide, tout fonctionne **sans compte** : les modifications sont gardées dans le navigateur.

```bash
cd yapluka
python3 -m http.server 8000
```

Ouvrir http://localhost:8000 (le site) et http://localhost:8000/admin.html (la gestion) dans deux onglets : les changements de l'admin apparaissent en direct sur le site.

## Mise en ligne (gratuit) : GitHub Pages + Firebase

### 1. Firebase (la base de données)
1. https://console.firebase.google.com → **Ajouter un projet** (ex. `yapluka`), Analytics inutile.
2. **Build → Firestore Database → Créer** (mode production, région `eur3` / Europe).
3. **Build → Authentication → Commencer → E-mail/Mot de passe** : activer.
   Onglet **Users → Ajouter un utilisateur** : l'email de la gérante + un mot de passe.
4. **Firestore → Règles** : coller le contenu de `firestore.rules`, mettre le bon email dans la liste, **Publier**.
5. **Paramètres du projet (⚙️) → Vos applications → </> Web** : enregistrer l'appli, copier l'objet `firebaseConfig` dans `js/config.js`.
6. **Lecture des listes en photo** : dans la console, **AI Services → Firebase AI Logic → Commencer**, choisir **Gemini Developer API** (offre gratuite, pas de carte bancaire). C'est tout : le bouton « 📷 Prendre la liste en photo » de la gestion marche ensuite. Le nom du modèle se règle dans `js/config.js` (`aiModel`).
7. **Authentication → Settings → Domaines autorisés** : ajouter `TONPSEUDO.github.io` (et le futur nom de domaine).

### 2. GitHub Pages (l'hébergement)
1. Créer un dépôt (ex. `yapluka`) et y déposer tous les fichiers.
2. **Settings → Pages → Branch : main / (root)** → le site est en ligne sur `https://TONPSEUDO.github.io/yapluka/`.

### 3. Premier lancement
Se connecter sur `/admin.html` → **Réglages → Remettre les exemples de départ** pour remplir la base, puis remplacer les exemples par les vrais plats et prix.

### Nom de domaine (optionnel)
Acheter par ex. `yapluka-troyes.fr` (~10 €/an chez OVH, Gandi…), puis GitHub **Settings → Pages → Custom domain**, et l'ajouter aux domaines autorisés Firebase.

## Au quotidien (pour la gérante)

Sur le téléphone, ouvrir `/admin.html` puis **Partager → Sur l'écran d'accueil** : ça devient une appli.

| Je veux…                         | Où                                                     |
|----------------------------------|--------------------------------------------------------|
| Changer les plats du jour        | ☀️ Aujourd'hui → « + Choisir » ou l'⭐ sur un plat      |
| Dire qu'un plat est épuisé       | Interrupteur vert à côté du plat                        |
| Changer un prix / une photo      | 🍽️ Carte → toucher le plat                              |
| Voir ses commandes, faire un devis | 💼 Traiteur → « 📄 Faire le devis » → Imprimer / PDF |
| Modifier la carte traiteur (prix / pers.) | 💼 Traiteur → Carte traiteur & week-end |
| Envoyer la carte du week-end à un client | 💼 Traiteur → « Copier » le lien (page `traiteur.html`) |
| Trouver des idées de plats / sa semaine | 💡 Idées → « Proposer ma semaine » |
| Ajouter plein de plats d'un coup | « 📷 Ajouter depuis une liste » → photo de la liste, on vérifie, on valide |
| Ajouter un plat                  | Bouton rouge ＋                                          |
| Mettre à jour le distributeur    | 🏪 Distributeur → toucher Disponible / Épuisé           |
| Répondre à une demande de devis  | 💼 Traiteur (pastille rouge = nouvelle demande)         |
| Fermeture exceptionnelle         | ☀️ Aujourd'hui → « Message en haut du site »            |
| Horaires, textes, contact        | ⚙️ Réglages                                              |
| Repartir à zéro le matin         | ☀️ Aujourd'hui → « 🌅 Nouvelle journée »                 |

Les photos sont réduites automatiquement avant l'envoi (pas besoin de les retoucher).

## Notes techniques
- HTML/CSS/JS sans framework ni compilation. Firebase SDK v10 chargé depuis le CDN uniquement si `config.js` est rempli.
- Photos stockées en JPEG compressé dans Firestore (pas besoin de Firebase Storage, qui demande une carte bancaire).
- Animations au scroll désactivées automatiquement si l'appareil demande « réduire les animations ».

## Envoi des devis par mail (PDF joint)

Le bouton « ✉️ Envoyer au client » du devis envoie le PDF depuis la boîte Gmail de Yapluka.
Installation une seule fois : suivre les étapes en haut du fichier `google/EnvoiDevis.gs`,
puis coller l'adresse obtenue dans la gestion → ⚙️ Réglages → « Service d'envoi des devis ».
Tant que ce n'est pas fait (ou en mode démo), le bouton prépare le PDF et ouvre le menu Partager du téléphone.
