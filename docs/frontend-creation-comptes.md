# Création des comptes admin et caissier - guide frontend

> À l'attention de l'équipe frontend IDS. État de l'API au 2026-11-30.
> Référence complète des endpoints : [`integration.md`](integration.md) ; Swagger : `/docs`.

## 1. Qui crée quel compte

| Compte | Créé par | Endpoint | Mot de passe | État à la création | Première connexion |
|---|---|---|---|---|---|
| **Admin** | la personne elle-même ou le superadmin | `POST /auth/register` | choisi dans le formulaire | **en attente** (`pending`) : il doit être validé par un superadmin | `must_change_password: true` |
| **Caissier** | un admin connecté | `POST /auth/caisiers` | **généré par l'API** et envoyé par email | **actif** | `must_change_password: true` : changement obligatoire |
| Superadmin | installation initiale | `POST /auth/register` avec `role: "superadmin"` | choisi | actif | hors périmètre de ce guide |

Le superadmin peut créer un admin depuis la page de validation ou **valider** les demandes d'inscription publiques (§3). Dans les deux cas, l'API rattache l'admin aux POS choisis (ou en crée un par défaut) et garantit un dépôt principal par POS.

## 2. À savoir avant de coder

**Base URL :** `/api/v1`. Les routes protégées attendent `Authorization: Bearer <access_token>`.

**Enveloppe de réponse :** toutes les réponses d'auth ont cette forme.

```json
{ "data": { }, "message": "…", "status": 200, "error": null, "signature": "IDS" }
{ "data": null, "message": "Identifiants invalides", "status": 401, "error": { "code": "UNAUTHORIZED" }, "signature": "IDS" }
```

> ⚠️ **Lire le champ `status` du corps, pas le code HTTP.** Sur les `POST` d'authentification (`/register`, `/login`, `/caisiers`, `/change-password`, `/forgot-password`, `/reset-password`), plusieurs erreurs métier reviennent avec un **HTTP 201** alors que `status` vaut 401, 403 ou 400. C'est le cas d'un login refusé, d'un compte en attente ou d'un mot de passe temporaire faux. Un intercepteur qui teste seulement `response.ok` ou le code HTTP les prendra pour des succès.
>
> D'autres erreurs reviennent avec le vrai code HTTP et le format NestJS, `{ "statusCode": 400, "message": ["…"], "error": "Bad Request" }` :
> - les erreurs de **validation** des champs (400) ;
> - les refus de rôle (403) ;
> - le doublon à la création d'un caissier (409).
>
> Le front doit donc gérer les deux formes.

Règle simple côté front :

```ts
const body = await res.json();
const status = body.status ?? body.statusCode ?? res.status;
if (status >= 400) throw toUiError(body); // message : string ou string[]
```

**Mot de passe « fort » :** au moins 8 caractères, avec **une minuscule, une majuscule, un chiffre et un caractère spécial**. Il est exigé à l'inscription admin et au changement ou à la réinitialisation du mot de passe. Un mot de passe trop faible renvoie `400` « … is not strong enough ».

## 3. Création d'un admin

### 3.1 Écran « Inscription administrateur » (public, sans connexion)

| Champ | Clé API | Obligatoire | Règle |
|---|---|---|---|
| Nom | `user_name` | oui | texte, **unique** sur toute l'application |
| Email | `user_mail` | oui | email valide, **unique** |
| Mot de passe | `user_password` | oui | mot de passe fort (§2) |
| Téléphone | `user_phone` | non | texte |
| Point de vente | `point_of_sale_codes` | non | sélectionner un ou plusieurs POS existants ; omettre pour le POS par défaut |

Ne pas envoyer `role`, ou envoyer `"admin"`.

**Le point de vente** se choisit en une étape, avec un sélecteur à deux options :
- **« Rejoindre un point de vente existant »** : saisir le **code** du point de vente (ex. `POS-SEED-001`) que le gérant vous a communiqué → `point_of_sale_codes` (ou `point_of_sale_code` pour compatibilité). Si le code unique est inconnu, l'API crée le POS par défaut ; pour plusieurs codes, ils doivent tous exister.
- **« Créer un POS par défaut »** : aucun nom n'est demandé ; l'API crée `Point de vente de <user_name>`.

Un **Dépôt principal** est créé pour chaque POS attribué s'il n'en possède pas déjà. Le compte, les POS et les dépôts par défaut sont créés dans la même transaction.

**Exemple : rejoindre un point de vente existant**

```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "user_name": "Rakoto Admin",
  "user_mail": "rakoto.admin@exemple.mg",
  "user_password": "MotDePasse123!",
  "user_phone": "+261340000000",
  "point_of_sale_code": "POS-SEED-001"
}
```

**Exemple : créer le POS par défaut**

```json
{
  "user_name": "Rakoto Admin",
  "user_mail": "rakoto.admin@exemple.mg",
  "user_password": "MotDePasse123!"
}
```

**Réponse (succès) :** le corps porte `status: 200`.

```json
{
  "data": {
    "user_id": "…", "user_name": "Rakoto Admin", "user_mail": "rakoto.admin@exemple.mg",
    "role": "admin", "user_status": "pending", "user_is_active": false,
    "point_of_sale_id": "…", "password_changed_at": null, "created_at": "…"
  },
  "message": "Demande de création d'admin enregistrée (en attente de validation superadmin)",
  "status": 200, "error": null, "signature": "IDS"
}
```

→ Afficher : *« Votre demande a été enregistrée. Vous pourrez vous connecter dès qu'un administrateur principal l'aura validée. »* Aucun token n'est renvoyé.

**Erreurs :**

| Cas | Statut | `error.code` / message | Message à afficher |
|---|---|---|---|
| Champ invalide (email, mot de passe faible, champ inconnu) | 400 | `message: ["…"]` | détail du champ |
| Les deux champs PV, ou aucun | 400 | `BAD_REQUEST` | « Choisissez un point de vente existant **ou** créez-en un » |
| Code PV inconnu | 404 | `NOT_FOUND` | « Code point de vente introuvable » |
| Email ou nom déjà utilisé | 409 | `CONFLICT` | « Un compte existe déjà avec cet email / ce nom » |
| Trop d'inscriptions depuis ce poste (10 par 15 min et par IP) | 429 | `TOO_MANY_ATTEMPTS` | « Réessayez dans quelques minutes » |

### 3.2 Connexion d'un admin pas encore validé

`POST /auth/login` renvoie un corps avec `status: 403`, selon l'état du compte :

| `error.code` | Situation | Écran |
|---|---|---|
| `ACCOUNT_PENDING` | demande pas encore validée | « Compte en attente de validation » |
| `ACCOUNT_REJECTED` | demande rejetée ou compte désactivé | « Compte refusé ou désactivé, contactez l'administrateur » |

### 3.3 Validation par le superadmin (écran « Demandes administrateurs »)

Réservé au rôle `superadmin`.

| Action | Endpoint | Corps |
|---|---|---|
| Lister les demandes | `GET /auth/admins?status=pending&page=1&limit=20` (aussi `status=active` / `rejected`, `search`, `sort_by`, `sort_order`) | - |
| Valider | `PUT /auth/admins/:id/validate` | vide |
| Rejeter | `PUT /auth/admins/:id/reject` | vide |
| Réactiver un admin rejeté | `PUT /auth/admins/:id/reactivate` | vide |

Après validation, l'admin peut se connecter.

### 3.4 Première connexion de l'admin

Le login réussit avec `data.must_change_password: true`, car l'API considère tout compte neuf comme « mot de passe jamais changé ». Même traitement que pour le caissier (§5) : rediriger vers l'écran de changement de mot de passe. Le champ `temporary_password` reçoit alors **le mot de passe choisi à l'inscription**.

> Ce comportement est en discussion côté backend : les admins pourraient en être dispensés. Lisez toujours `must_change_password` plutôt que de vous fier au rôle.

## 4. Création d'un caissier (par l'admin)

### 4.1 Écran « Nouveau caissier »

Réservé au rôle **`admin`** : le superadmin ne crée pas de caissier et reçoit `403`. Le caissier est **toujours** rattaché au point de vente de l'admin connecté.

| Champ | Clé API | Obligatoire | Règle |
|---|---|---|---|
| Nom | `user_name` | oui | **unique** sur toute l'application |
| Email | `user_mail` | oui | email valide, **unique**. Le mot de passe y est envoyé. |
| Téléphone | `user_phone` | non | texte |

**Pas de champ mot de passe** : l'API le génère. **Pas de choix de point de vente** : ne pas envoyer `point_of_sale_id`. S'il est envoyé et ne correspond pas à la boutique de l'admin, l'API renvoie `403`.

```http
POST /api/v1/auth/caisiers
Authorization: Bearer <token admin>
Content-Type: application/json

{ "user_name": "Rasoa Caisse", "user_mail": "rasoa.caisse@exemple.mg", "user_phone": "+261330000000" }
```

**Réponse (succès) :** le corps porte `status: 201`.

```json
{
  "data": {
    "user": {
      "user_id": "…", "user_name": "Rasoa Caisse", "user_mail": "rasoa.caisse@exemple.mg",
      "role": "cashier", "user_status": "active", "user_is_active": true,
      "point_of_sale_id": "…", "created_by": "<id de l'admin>", "password_changed_at": null
    },
    "temporary_password": "K7QW2MZPXH4R",
    "must_change_password": true,
    "email_sent": true
  },
  "message": "Caissier créé. Mot de passe temporaire envoyé par email - changement obligatoire à la première connexion.",
  "status": 201, "error": null, "signature": "IDS"
}
```

**Après la création, deux cas :**

| `email_sent` | Signification | Écran |
|---|---|---|
| `true` | l'email avec le mot de passe temporaire est parti | « Caissier créé. Ses identifiants lui ont été envoyés par email. » |
| `false` | email non envoyé : serveur mail absent ou en panne. **Le compte est quand même créé.** | Afficher **une seule fois** le mot de passe temporaire (12 caractères, majuscules et chiffres), avec un bouton « Copier », et le message « L'email n'a pas pu être envoyé : transmettez ce mot de passe au caissier. » |

> `temporary_password` n'est renvoyé **qu'à cette création** : aucun endpoint ne permet de le relire. Ne pas le stocker côté front. Si l'admin l'a perdu, le caissier passe par « Mot de passe oublié » (§5.3).

**Erreurs :**

| Cas | Statut | Message à afficher |
|---|---|---|
| Champ invalide | 400 | détail du champ |
| L'admin n'a pas de point de vente | 400 | « Votre compte n'est rattaché à aucun point de vente » |
| Utilisateur non admin, ou `point_of_sale_id` d'une autre boutique | 403 | « Action réservée à l'administrateur du point de vente » |
| Email ou nom déjà utilisé | 409 | « Un compte existe déjà avec cet email / ce nom » |
| Session expirée | 401 | rafraîchir le token (`POST /auth/refresh`) ou renvoyer au login |

### 4.2 Droits du nouveau caissier

Le caissier reçoit automatiquement les permissions activées par défaut dans le catalogue :

| Code | Droit |
|---|---|
| `A01` | Impression du ticket |
| `A10` | Saisie de la monnaie du client |
| `A11` | Saisie des ventes |
| `A13`, `A14`, `A17` | Paiement Mobile money, chèque, carte |
| `A31`, `A40` | Vente et caisse |

Les autres (devises `A15`, compte `A16`, annulation `A06`…) sont à cocher par l'admin dans l'écran des permissions. `A42` est désactivé par défaut; l’activer autorise les ventes au-delà du stock disponible pour ce compte :
- `GET /users/:id/permissions` pour lire ;
- `PUT /users/:id/permissions` avec `{ "flags": { "A16": true, "A42": true } }` pour modifier. Seuls les codes envoyés changent.

L'API refuse elle-même toute action dont le droit manque : `403` avec `code: "PERMISSION_REQUIRED"` et `missing: ["A16"]`. Le détail est dans [`../user-permissions/integration.md`](../user-permissions/integration.md) §6.

### 4.3 Gérer les caissiers ensuite (écran « Utilisateurs » de l'admin)

| Action | Endpoint |
|---|---|
| Lister les comptes de son point de vente (paginé, `search`, `sort_by`, `sort_order`) | `GET /auth/users` |
| Désactiver un caissier (il ne peut plus se connecter) | `PUT /auth/caisiers/:id/reject` |
| Réactiver un caissier | `PUT /auth/caisiers/:id/reactivate` |

`GET /auth/caisiers/pending` et `PUT /auth/caisiers/:id/validate` existent encore, mais ne servent plus : un caissier créé par l'admin est actif tout de suite. N'appeler ces routes qu'avec l'`user_id` d'un **caissier** de la liste.

## 5. Première connexion (caissier, et admin validé)

### 5.1 Parcours

```mermaid
flowchart TD
    A[Écran de connexion] -->|POST /auth/login| B{status du corps}
    B -- 401 / 403 / 429 --> E[Afficher error.code + message]
    B -- 200 --> C{data.must_change_password ?}
    C -- false --> D[Accueil selon le rôle]
    C -- true --> F[Écran « Choisir mon mot de passe » - rien d'autre accessible]
    F -->|POST /auth/change-password| G{status}
    G -- 200 --> D
    G -- 400 / 401 --> F
```

1. **Login** : `POST /auth/login` `{ user_mail, user_password }` avec le mot de passe temporaire. La réponse contient `access_token`, `refresh_token`, `session_id`, `user` et **`must_change_password`**. Stocker les tokens comme d'habitude.
2. Si `must_change_password` vaut `true`, **rediriger** vers l'écran « Choisir mon mot de passe » et bloquer le reste de l'application : menu masqué, routes protégées redirigées vers cet écran.
   - La même valeur est donnée par `GET /auth/profile`, ce qui permet de rétablir l'état après un rechargement de la page.
   - > ⚠️ Ce blocage est **à faire côté front** : l'API n'empêche pas encore un compte au mot de passe temporaire d'appeler les autres routes.
3. **Changement** :

```http
POST /api/v1/auth/change-password
Authorization: Bearer <access_token du login>
Content-Type: application/json

{ "temporary_password": "K7QW2MZPXH4R", "new_password": "MonNouveauMdp1!" }
```

| Résultat | Statut (corps) | Écran |
|---|---|---|
| Succès | 200 | « Mot de passe changé ». Laisser l'utilisateur continuer avec la session en cours, ou rappeler `GET /auth/profile` : `must_change_password` vaut maintenant `false`. |
| Mot de passe temporaire faux | 401 | « Mot de passe temporaire incorrect ». Ce `401` vient du corps, pas de l'expiration du token : **ne pas** déclencher le refresh ni la déconnexion. |
| Nouveau mot de passe trop faible | 400 | rappeler la règle (§2) |
| Nouveau identique au temporaire | 400 | « Choisissez un mot de passe différent » |

4. **Ensuite** : l'ancien mot de passe temporaire est refusé au login (`401`), et seul le nouveau fonctionne.

### 5.2 Écran « Choisir mon mot de passe »

- **Champs :** mot de passe temporaire (pré-rempli avec celui du login si vous le gardez en mémoire le temps de l'écran), nouveau mot de passe, confirmation (contrôle côté front).
- **Affichage :** rappeler les règles en direct (8 caractères, minuscule, majuscule, chiffre, caractère spécial).
- **Sortie :** un bouton « Se déconnecter » (`POST /auth/logout` `{ session_id }`), pas de bouton « Plus tard ».

### 5.3 Mot de passe temporaire perdu ou expiré

1. Lien « Mot de passe oublié » → `POST /auth/forgot-password` `{ "user_mail": "…" }`. La réponse est toujours la même, que l'email existe ou non : « Si un compte existe pour cet email, un email de réinitialisation a été envoyé ».
2. L'email contient un lien `APP_URL/reset-password?token=…`, valable **15 minutes** et **une seule fois**.
3. La page `/reset-password` lit `token` dans l'URL → `POST /auth/reset-password` `{ "token": "…", "new_password": "…" }`.
4. **En cas de succès** : `must_change_password` passe à `false`, et **toutes les sessions du compte sont fermées**. Renvoyer vers le login avec « Mot de passe réinitialisé, connectez-vous ».
5. **Erreurs** : token invalide, expiré ou déjà utilisé → `400` avec `INVALID_RESET_TOKEN` (« Lien expiré, refaites une demande ») ; mot de passe faible → `400`.

## 6. Messages d'erreur : récapitulatif

| `error.code` | Où | Écran |
|---|---|---|
| `UNAUTHORIZED` (401) | login, change-password | identifiants ou mot de passe temporaire faux |
| `ACCOUNT_PENDING` (403) | login | compte admin en attente de validation |
| `ACCOUNT_REJECTED` (403) | login | compte refusé ou désactivé |
| `TOO_MANY_ATTEMPTS` (429) | login (5 essais par 15 min et par email), register (10 par 15 min et par IP) | patienter |
| `CONFLICT` (409) | register, création caissier | email ou nom déjà pris |
| `NOT_FOUND` (404) | register | code point de vente inconnu |
| `FORBIDDEN` (403) | création caissier | pas admin, ou autre boutique |
| `INVALID_RESET_TOKEN` (400) | reset-password | lien expiré ou déjà utilisé |
| `PERMISSION_REQUIRED` (403) | toute action métier | droit manquant (`missing`) |

## 7. Liste des écrans à prévoir

- [ ] Inscription admin : sélecteur « rejoindre (code) / créer (nom) », règles du mot de passe en direct, message « en attente » après l'envoi.
- [ ] Login : traiter `ACCOUNT_PENDING` et `ACCOUNT_REJECTED`, rediriger si `must_change_password` vaut `true`.
- [ ] Superadmin : liste des demandes admin (filtre `pending`), boutons Valider, Rejeter, Réactiver.
- [ ] Admin : formulaire « Nouveau caissier » (nom, email, téléphone), affichage unique du mot de passe si `email_sent` vaut `false`.
- [ ] Admin : liste des comptes de sa boutique, boutons Désactiver et Réactiver, accès à l'écran des permissions.
- [ ] « Choisir mon mot de passe », qui bloque le reste de l'application.
- [ ] « Mot de passe oublié » et page `/reset-password?token=…`.
- [ ] Intercepteur : lire `status` dans le corps (pas seulement le code HTTP), et ne pas traiter le `401` de change-password comme une expiration de session.
