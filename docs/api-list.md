# Liste des API (OpenAPI docs-json.json)

Total endpoints: 137

## Achats (11)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/achats/commandes` | CreateCommandeAchatDto | - |
| GET | `/achats/commandes` | - | - |
| GET | `/achats/commandes/{id}` | - | - |
| POST | `/achats/receptions` | CreateBonReceptionDto | - |
| GET | `/achats/receptions` | - | - |
| GET | `/achats/receptions/{id}` | - | - |
| POST | `/achats/factures` | CreateFactureAchatDto | - |
| GET | `/achats/factures` | - | - |
| GET | `/achats/factures/{id}` | - | - |
| GET | `/achats/report/par-article` | - | - |
| GET | `/achats/report/par-famille` | - | - |

## Articles (8)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/articles` | CreateArticleDto | - |
| GET | `/articles` | - | - |
| POST | `/articles/pricing/preview` | ArticlePricingPreviewDto | - |
| POST | `/articles/import` | - | ImportArticlesResponseDto |
| GET | `/articles/select` | - | - |
| GET | `/articles/{id}` | - | - |
| PATCH | `/articles/{id}` | UpdateArticleDto | - |
| DELETE | `/articles/{id}` | - | - |

## Auth (23)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/auth/register` | RegisterDto | CreateAdminWithExistingPointOfSaleDto | CreateAdminWithNewPointOfSaleDto | object |
| POST | `/auth/login` | LoginDto | object |
| POST | `/auth/forgot-password` | ForgotPasswordDto | - |
| POST | `/auth/reset-password` | ResetPasswordDto | - |
| POST | `/auth/refresh` | RefreshDto | - |
| GET | `/auth/session` | - | object |
| POST | `/auth/logout` | SessionIdDto | - |
| POST | `/auth/logout-session` | SessionIdDto | object |
| GET | `/auth/profile` | - | object |
| PATCH | `/auth/profile` | UpdateProfileDto | - |
| DELETE | `/auth/profile` | - | - |
| POST | `/auth/caisiers` | CreateCashierByAdminDto | object |
| POST | `/auth/change-password` | ChangePasswordDto | object |
| GET | `/auth/admins` | - | - |
| GET | `/auth/admins/pending` | - | - |
| GET | `/auth/caisiers/pending` | - | - |
| PUT | `/auth/admins/{id}/validate` | string | - |
| PUT | `/auth/caisiers/{id}/validate` | string | - |
| PUT | `/auth/caisiers/{id}/reactivate` | string | - |
| PUT | `/auth/admins/{id}/reject` | string | - |
| PUT | `/auth/admins/{id}/reactivate` | string | - |
| PUT | `/auth/caisiers/{id}/reject` | string | - |
| GET | `/auth/users` | - | object |

## Caisses (7)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/caisses/ouverture` | OuvrirCaisseDto | - |
| GET | `/caisses/session-courante` | - | - |
| POST | `/caisses/fermeture` | FermerCaisseDto | - |
| GET | `/caisses/rapport-journalier` | - | - |
| GET | `/caisses` | - | - |
| GET | `/caisses/{id}` | - | - |
| POST | `/caisses/{id}/fermeture` | FermerCaisseDto | - |

## Clients (6)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/clients` | CreateClientDto | - |
| GET | `/clients` | - | - |
| GET | `/clients/select` | - | - |
| GET | `/clients/{id}` | - | - |
| PATCH | `/clients/{id}` | UpdateClientDto | - |
| DELETE | `/clients/{id}` | - | - |

## Dépôts (6)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/depots` | CreateDepotDto | Dépôt créé |
| GET | `/depots` | - | - |
| GET | `/depots/select` | - | - |
| GET | `/depots/{id}` | - | - |
| PATCH | `/depots/{id}` | UpdateDepotDto | - |
| DELETE | `/depots/{id}` | - | - |

## Familles d'articles (7)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/article-families` | CreateArticleFamilyDto | - |
| GET | `/article-families` | - | - |
| GET | `/article-families/select` | - | - |
| GET | `/article-families/{id}` | - | - |
| PATCH | `/article-families/{id}` | UpdateArticleFamilyDto | - |
| DELETE | `/article-families/{id}` | - | - |
| POST | `/article-families/import` | - | ImportArticleFamilyResponseDto |

## Fournisseurs (6)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/suppliers` | CreateSupplierDto | Fournisseur créé |
| GET | `/suppliers` | - | - |
| GET | `/suppliers/select` | - | - |
| GET | `/suppliers/{id}` | - | - |
| PATCH | `/suppliers/{id}` | UpdateSupplierDto | - |
| DELETE | `/suppliers/{id}` | - | - |

## Health (1)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| GET | `/health` | - | - |

## Inventaires (3)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/inventaires` | CreateInventaireDto | - |
| GET | `/inventaires` | - | - |
| GET | `/inventaires/{id}` | - | - |

## Permissions utilisateur (POS) (7)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| GET | `/permissions/catalog` | - | Catalogue des permissions |
| POST | `/permissions/catalog` | CreatePermissionCatalogDto | - |
| PATCH | `/permissions/catalog/{code}` | UpdatePermissionCatalogDto | - |
| DELETE | `/permissions/catalog/{code}` | - | - |
| GET | `/auth/profile/permissions` | - | - |
| GET | `/users/{id}/permissions` | - | - |
| PUT | `/users/{id}/permissions` | UpdateUserPermissionsDto | - |

## Point de vente (13)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/point-of-sales` | CreatePointOfSaleDto | Point de vente créé |
| GET | `/point-of-sales` | - | - |
| GET | `/point-of-sales/select` | - | - |
| GET | `/point-of-sales/export` | - | Fichier Excel des points de vente |
| GET | `/point-of-sales/me/settings` | - | - |
| GET | `/point-of-sales/me/settings/logo` | - | - |
| GET | `/point-of-sales/{id}/settings/logo` | - | - |
| PUT | `/point-of-sales/{id}/settings/logo` | - | - |
| DELETE | `/point-of-sales/{id}/settings/logo` | - | - |
| PATCH | `/point-of-sales/{id}/settings` | UpdatePointOfSaleSettingsDto | - |
| GET | `/point-of-sales/{id}` | - | - |
| PATCH | `/point-of-sales/{id}` | UpdatePointOfSaleDto | - |
| DELETE | `/point-of-sales/{id}` | - | - |

## Stats / Tableau de bord (4)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| GET | `/stats/dashboard` | - | object |
| GET | `/stats/ventes` | - | object |
| GET | `/stats/stock` | - | object |
| GET | `/stats/utilisateurs` | - | object |

## Stock (4)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/stock/bons-entree` | CreateBonEntreeDto | - |
| POST | `/stock/bons-sortie` | CreateBonSortieDto | - |
| GET | `/stock/bons` | `type` (`BON_ENTREE`/`BON_SORTIE`), `page`, `limit` | - |
| GET | `/stock/mouvements` | - | - |
| GET | `/stock/etat` | - | - |

## Transferts (3)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/transferts` | CreateTransfertDto | - |
| GET | `/transferts` | - | - |
| GET | `/transferts/{id}` | - | - |

## Ventes (15)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/ventes/commandes` | CreateCommandeVenteDto | - |
| GET | `/ventes/commandes` | - | - |
| GET | `/ventes/commandes/{id}` | - | - |
| POST | `/ventes/livraisons` | CreateBonLivraisonDto | - |
| GET | `/ventes/livraisons` | - | - |
| GET | `/ventes/livraisons/{id}` | - | - |
| POST | `/ventes/comptant` | CreateVenteComptantDto | - |
| GET | `/ventes/comptant` | - | - |
| GET | `/ventes/comptant/{id}` | - | - |
| GET | `/ventes/comptant/{id}/ticket` | - | - |
| POST | `/ventes/comptant/{id}/annulation` | AnnulerVenteComptantDto | - |
| GET | `/ventes/report/ca-par-article` | - | - |
| GET | `/ventes/report/ca-par-famille` | - | - |
| GET | `/ventes/report/periodes` | - | - |
| GET | `/ventes/report/par-caissier` | - | - |

## Ventes - Factures (6)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/ventes/factures` | CreateFactureVenteDto | - |
| GET | `/ventes/factures` | - | - |
| GET | `/ventes/factures/{id}/pdf` | - | - |
| POST | `/ventes/factures/{id}/email` | EnvoyerDocumentEmailDto | - |
| GET | `/ventes/factures/{id}/envois` | - | - |
| GET | `/ventes/factures/{id}` | - | - |

## Ventes - Factures proforma (7)

| Méthode | Endpoint | Request body | Response |
|---|---|---|---|
| POST | `/ventes/proformas` | CreateProformaVenteDto | - |
| GET | `/ventes/proformas` | - | - |
| GET | `/ventes/proformas/{id}/pdf` | - | - |
| POST | `/ventes/proformas/{id}/email` | EnvoyerDocumentEmailDto | - |
| GET | `/ventes/proformas/{id}/envois` | - | - |
| POST | `/ventes/proformas/{id}/annulation` | - | - |
| GET | `/ventes/proformas/{id}` | - | - |


# Schémas (components/schemas)

## AnnulerVenteComptantDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| motif | string | oui | Motif de l’annulation (obligatoire) |

## ArticlePricingPreviewDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_tva_rate | string | non | TVA (%) ; absent → défaut du PO |
| article_margin_rate | string | non | Marge (%) ; absent → défaut du PO |
| article_purchase_price_ht | string | non |  |
| article_purchase_price_ttc | string | non |  |
| article_sale_price_ht | string | non | PV HT forcé (optionnel) |
| article_sale_price_ttc | string | non | PV TTC forcé (optionnel) |
| point_of_sale_id | string | non | PO dont on prend les défauts (SUPERADMIN ; forcé ADMIN) |

## BonMouvementLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty | number | oui |  |
| motif | string | non |  |

## ChangePasswordDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| temporary_password | string | oui | Mot de passe temporaire (premier changement) ou actuel |
| new_password | string | oui | Nouveau mot de passe (fort) |

## CommandeAchatLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | non | Article existant. Requis sauf si `new_article` est fourni (exactement un des deux). |
| new_article |  | non | Nouvel article (PA TTC = `unit_price_ttc`). |
| qty_ordered | number | oui |  |
| unit_price_ttc | number | oui | PU TTC (requis). PU HT calculé avec la TVA de l’article. |

## CommandeNewArticleDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_name | string | oui | Nom. Si un article du PO porte déjà ce nom (casse/espaces ignorés), il est réutilisé (unicité). |
| article_unit | string (piece, bouteille, gramme, kg, boite, sachet, botte, bocal) | non |  |
| article_families_id | number | non | Famille existante (id). Sinon `article_families_name`. |
| article_families_name | string | non | Famille par nom : existante → réutilisée, sinon créée. |
| article_barcode | string | non |  |
| article_tva_rate | string | non | TVA (%) ; absent → défaut du PO |
| article_margin_rate | string | non | Marge (%) ; absent → défaut du PO |
| article_sale_price_ttc | string | non | PV TTC ; absent → PA TTC × (1 + marge/100) |

## CommandeVenteLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty_ordered | number | oui |  |
| unit_price_ht | number | non |  |

## CreateAdminWithExistingPointOfSaleDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| user_name | string | oui | Nom de l'administrateur |
| user_mail | string | oui | Adresse e-mail |
| user_password | string | oui | Mot de passe (fort) |
| user_phone | string | non | Téléphone |
| point_of_sale_code | string | oui | Code du point de vente existant |

## CreateAdminWithNewPointOfSaleDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| user_name | string | oui | Nom de l'administrateur |
| user_mail | string | oui | Adresse e-mail |
| user_password | string | oui | Mot de passe (fort) |
| user_phone | string | non | Téléphone |
| point_of_sale_name | string | oui | Nom du point de vente à créer |
| point_of_sale_address | string | non | Adresse du point de vente |
| point_of_sale_description | string | non | Description du point de vente |

## CreateArticleDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| is_publish | boolean | non | Publié / mise en veille (false = en veille) |
| article_code | string | non | Code article généré automatiquement (3 premiers caractères du nom sans espaces, majuscules) + suffixe numérique auto-incrémenté (5 chiffres). Ne pas envoyer. |
| article_name | string | oui | Désignation / nom article |
| article_unit | string (piece, bouteille, gramme, kg, boite, sachet, botte, bocal) | oui | Unité |
| article_families_id | number | oui | Identifiant famille d’article (article_families_id) |
| article_barcode | string | non |  |
| article_tva_rate | string | non | Taux TVA (%). Absent → TVA par défaut du point de vente (20 %). |
| article_purchase_price_ht | string | non | PA HT. Si seul le PA TTC est fourni : PA HT = PA TTC / (1 + TVA/100). **PA HT ou PA TTC requis à la création.** |
| article_purchase_price_ttc | string | non | PA TTC (saisie habituelle). Si seul le PA HT est fourni : PA TTC = PA HT × (1 + TVA/100). |
| article_margin_rate | string | non | Taux de marge (%). Absent → marge par défaut du point de vente (30 %). Recalculé (marge réelle) si le PV TTC est saisi à la main. |
| article_margin | string | non | Montant de marge = PV HT − PA HT. **Calculé**, valeur envoyée ignorée. |
| article_sale_price_ht | string | non | PV HT. Calculé = PV TTC / (1 + TVA/100) si absent. |
| article_sale_price_ttc | string | non | PV TTC. Absent → PV TTC = PA TTC × (1 + marge/100). Une valeur envoyée l’emporte (modifiable). |
| article_theoretical_stock | string | non | Stock théorique (norme dénormalisée ; source vérité = mouvements stock étape 3) |
| article_reserved_qty | string | non |  |
| article_available_qty | string | non |  |
| article_location | string | non |  |
| point_of_sale_id | string | non | Point de vente (requis SUPERADMIN ; forcé ADMIN) |

## CreateArticleFamilyDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_families_name | string | oui | Nom de la famille d'article |

## CreateBonEntreeDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| depot_id | string | oui | Dépôt de réception (doit appartenir au scope acteur) |
| motif | string | non |  |
| ref_id | string | non | Référence document (ex. BR achat) - optionnel |
| lines | array[] BonMouvementLineDto | oui |  |

## CreateBonLivraisonDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| commande_id | string | non | BC vente source (optionnel) |
| client_id | string | non |  |
| depot_id | string | oui | Dépôt source (SORTIE stock) |
| point_of_sale_id | string | non | POS (SUPERADMIN). ADMIN: ignoré/forcé à son PO. |
| notes | string | non |  |
| lines | array[] LivraisonLineDto | oui |  |

## CreateBonReceptionDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| commande_id | string | non | BC source (optionnel) |
| supplier_id | string | oui |  |
| depot_id | string | oui | Dépôt de réception (ENTRÉE stock) |
| point_of_sale_id | string | non | POS (SUPERADMIN). ADMIN: ignoré/forcé à son PO. |
| notes | string | non |  |
| lines | array[] ReceptionLineDto | oui |  |

## CreateBonSortieDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| depot_id | string | oui | Dépôt source (doit appartenir au scope acteur) |
| motif | string | non |  |
| ref_id | string | non |  |
| lines | array[] BonMouvementLineDto | oui |  |

## CreateCashierByAdminDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| user_name | string | oui | Nom du caissier |
| user_mail | string | oui | Adresse e-mail |
| user_phone | string | non | Téléphone |
| point_of_sale_id | string | non | Facultatif : PO de l'admin créateur, toujours imposé. Un autre PO → `403`. |

## CreateClientDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| client_name | string | oui | Nom du client |
| client_telephone | string | non | Téléphone |
| client_email | object | non | Email (envoi des factures / proformas). `null` ou vide = retiré. |
| client_matricule | string | non | Matricule |
| client_corps | string | non | Corps |
| client_grade | string | non | Grade |
| point_of_sale_id | string | non | Point de vente (requis SUPERADMIN ; forcé ADMIN) |

## CreateCommandeAchatDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| supplier_id | string | oui |  |
| point_of_sale_id | string | non | POS (SUPERADMIN). ADMIN: ignoré/forcé à son PO. |
| expected_date | string | non |  |
| notes | string | non |  |
| lines | array[] CommandeAchatLineDto | oui |  |

## CreateCommandeVenteDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| client_id | string | non |  |
| point_of_sale_id | string | non | POS (SUPERADMIN). ADMIN: ignoré/forcé à son PO. |
| notes | string | non |  |
| lines | array[] CommandeVenteLineDto | oui |  |

## CreateDepotDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| depot_name | string | oui | Nom du dépôt |
| depot_address | string | non | Adresse |
| depot_description | string | non | Description |
| is_active | boolean | non | Dépôt actif |
| point_of_sale_id | string | non | Point de vente rattaché (requis pour SUPERADMIN ; ignoré/forcé au PO de l’admin pour ADMIN) |

## CreateFactureAchatDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| supplier_id | string | oui |  |
| commande_id | string | non |  |
| reception_id | string | non |  |
| supplier_invoice_ref | string | non | Réf. facture fournisseur |
| invoice_date | string | non |  |
| point_of_sale_id | string | non | POS (SUPERADMIN). ADMIN: ignoré/forcé à son PO. |
| notes | string | non |  |
| lines | array[] FactureAchatLineDto | oui |  |

## CreateFactureVenteDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| vente_id | string | non | Vente au comptant à facturer (source COMPTANT). Exactement un de `vente_id` / `livraison_ids`. |
| livraison_ids | array[] string | non | BL à facturer (source LIVRAISON) : même PO, même client, `VALIDE`, non facturés. |
| invoice_date | string | non | Date de facture (défaut : aujourd’hui) |
| notes | string | non |  |

## CreateInventaireDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| depot_id | string | oui | Dépôt inventorié (scope acteur) |
| commentaire | string | non | Commentaire |
| lines | array[] InventaireLigneDto | oui | Lignes comptées (1 ligne par article) |

## CreatePermissionCatalogDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| code | string | oui | Code unique (lettre(s)+chiffres, ex. A61) |
| label_fr | string | oui |  |
| reserved | boolean | non |  |
| default_enabled | boolean | non |  |

## CreatePointOfSaleDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| point_of_sale_name | string | oui | Nom du point de vente |
| point_of_sale_code | string | non | Code du point de vente (genere automatiquement si omis, unique) |
| address | string | non | Adresse |
| description | string | non | Description |

## CreateProformaVenteDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| client_id | string | non | Client enregistré (même PO). |
| client_label | string | non | Nom libre du destinataire si pas de fiche client. |
| point_of_sale_id | string | non | POS (SUPERADMIN, requis). ADMIN/CASHIER : forcé à leur PO. |
| proforma_date | string | non | Date de la proforma (défaut : aujourd’hui). |
| validite_jours | number | non | Validité de l’offre en jours (ignoré si `valid_until` est fourni). |
| valid_until | string | non | Fin de validité (≥ date de la proforma). |
| notes | string | non |  |
| lines | array[] ProformaVenteLineDto | oui |  |

## CreateSupplierDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| suppliers_name | string | oui | Nom du fournisseur |
| suppliers_civility | string (Mr, Mme, Mdlle) | oui | Civilité (Mr, Mme, Mdlle) |
| suppliers_contact_name | string | non | Nom du contact |
| suppliers_address | string | non | Adresse |
| suppliers_telephone | string | non | Téléphone |
| suppliers_email | string | non | Adresse e-mail |

## CreateTransfertDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| depot_source_id | string | oui | Dépôt source |
| depot_cible_id | string | oui | Dépôt cible (distinct de la source) |
| commentaire | string | non |  |
| lines | array[] TransfertLigneDto | oui |  |

## CreateVenteComptantDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| client_id | string | non |  |
| depot_id | string | oui | Dépôt source (SORTIE stock à validation) |
| point_of_sale_id | string | non | POS (SUPERADMIN). ADMIN: ignoré/forcé à son PO. |
| caisse_session_id | string | non | Optionnel. CASHIER : contrôle que c’est sa caisse ouverte du jour (sinon `409`) ; la vente est de toute façon rattachée à cette caisse. ADMIN/SUPERADMIN : ignoré. |
| mode_paiement | string (ESPECES, MOBILE_MONEY, CARTE, VIREMENT, CHEQUE, AUTRE) | non |  |
| montant_ttc | number | non | **Ignoré** : le montant TTC est calculé par l’API (Σ qté × PU TTC). Conservé pour compatibilité. |
| montant_encaisse | number | non | Montant encaissé (défaut = TTC calculé). Doit être ≥ TTC ; la différence est la monnaie rendue. |
| notes | string | non |  |
| lines | array[] VenteComptantLineDto | oui |  |

## EnvoyerDocumentEmailDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| to | string | non | Destinataire. Absent → `client_email` du client du document (`400` si aucun). |
| message | string | non | Message ajouté dans le corps de l’email (texte brut). |

## FactureAchatLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty | number | oui |  |
| unit_price_ht | number | non |  |

## FermerCaisseDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| montant_compte | number | oui | Espèces réellement comptées dans le tiroir à la fermeture (fond compris) |
| notes | string | non |  |

## ForgotPasswordDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| user_mail | string | oui |  |

## ImportArticleFamilyCreatedDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_families_id | number | oui | Identifiant de la famille créée |
| article_families_name | string | oui | Nom de la famille créée (tel que saisi dans le fichier) |

## ImportArticleFamilyErrorDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| row | number | oui | Numéro de ligne dans le fichier |
| message | string | oui | Mot de l'erreur |

## ImportArticleFamilyResponseDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| imported | number | oui | Nombre de familles importées |
| skipped | number | oui | Nombre de doublons ignorés (article_families_name déjà existant) |
| errors | array[] ImportArticleFamilyErrorDto | oui | Erreurs par ligne (ne bloque pas l'import des lignes suivantes) |
| entity | string | oui | Entité importée |

## ImportArticleRowIssueDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| row | number | oui | Numéro de ligne Excel (1 = en-têtes) |
| message | string | oui | Motif |

## ImportArticlesResponseDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| imported | number | oui | Nombre d'articles créés |
| skipped | number | oui | Lignes ignorées : article de même nom déjà présent dans le point de vente (ou en double dans le fichier) |
| families_created | array[] ImportArticleFamilyCreatedDto | oui | Familles absentes de la base, créées à partir de la colonne « Nom de famille d'article » |
| errors | array[] ImportArticleRowIssueDto | oui | Erreurs par ligne (ne bloquent pas l'import des lignes suivantes) |
| entity | string | oui |  |

## InventaireLigneDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty_comptee | number | oui | Quantité comptée physiquement (>= 0) |

## LivraisonLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty_delivered | number | oui |  |
| commande_ligne_id | string | non |  |
| unit_price_ht | number | non |  |

## LoginDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| user_mail | string | oui |  |
| user_password | string | oui |  |

## OuvrirCaisseDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| fond_ouverture | number | oui | Fond de caisse en espèces à l’ouverture |
| notes | string | non |  |

## ProformaVenteLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty | number | oui |  |
| unit_price_ttc | number | non | PU TTC proposé. Absent → PV TTC de l’article. |

## ReceptionLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty_received | number | oui |  |
| commande_ligne_id | string | non | Ligne BC source (pour suivi partiel) |
| unit_price_ht | number | non |  |

## RefreshDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| session_id | string | oui | Identifiant de session |
| refresh_token | string | oui | Jeton de rafraîchissement |

## RegisterDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| user_name | string | oui | Nom de l'utilisateur |
| user_mail | string | oui | Adresse e-mail |
| user_password | string | oui | Mot de passe (fort) |
| user_phone | string | non | Téléphone |
| role | string (superadmin, admin) | non | Rôle créé (admin par défaut). cashier = endpoint dédié /auth/caisiers. |
| point_of_sale_codes | string[] | non | Un ou plusieurs codes de POS existants à rattacher à l'admin |
| point_of_sale_code | string | non | Code d'un POS existant (compatibilité) |
| point_of_sale_name | string | non | Nom du POS à créer ; si aucun POS n'est fourni, l'API en génère un par défaut avec son dépôt principal |
| point_of_sale_address | string | non | Adresse du point de vente (avec point_of_sale_name) |
| point_of_sale_description | string | non | Description du point de vente (avec point_of_sale_name) |

## ResetPasswordDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| token | string | oui | Token reçu par email lors du forgot-password |
| new_password | string | oui |  |

## SessionIdDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| session_id | string | oui | Identifiant de session |

## ThemePaletteDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| primary | string | non | Couleur principale (boutons, en-têtes) |
| secondary | string | non |  |
| accent | string | non |  |
| background | string | non | Fond de page |
| surface | string | non | Fond des cartes / panneaux |
| text | string | non | Texte principal |
| success | string | non |  |
| warning | string | non |  |
| danger | string | non |  |

## TransfertLigneDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty | number | oui |  |

## UpdateArticleDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| is_publish | boolean | non | Publié / mise en veille (false = en veille) |
| article_code | string | non | Code article généré automatiquement (3 premiers caractères du nom sans espaces, majuscules) + suffixe numérique auto-incrémenté (5 chiffres). Ne pas envoyer. |
| article_name | string | non | Désignation / nom article |
| article_unit | string (piece, bouteille, gramme, kg, boite, sachet, botte, bocal) | non | Unité |
| article_families_id | number | non | Identifiant famille d’article (article_families_id) |
| article_barcode | string | non |  |
| article_tva_rate | string | non | Taux TVA (%). Absent → TVA par défaut du point de vente (20 %). |
| article_purchase_price_ht | string | non | PA HT. Si seul le PA TTC est fourni : PA HT = PA TTC / (1 + TVA/100). **PA HT ou PA TTC requis à la création.** |
| article_purchase_price_ttc | string | non | PA TTC (saisie habituelle). Si seul le PA HT est fourni : PA TTC = PA HT × (1 + TVA/100). |
| article_margin_rate | string | non | Taux de marge (%). Absent → marge par défaut du point de vente (30 %). Recalculé (marge réelle) si le PV TTC est saisi à la main. |
| article_margin | string | non | Montant de marge = PV HT − PA HT. **Calculé**, valeur envoyée ignorée. |
| article_sale_price_ht | string | non | PV HT. Calculé = PV TTC / (1 + TVA/100) si absent. |
| article_sale_price_ttc | string | non | PV TTC. Absent → PV TTC = PA TTC × (1 + marge/100). Une valeur envoyée l’emporte (modifiable). |
| article_theoretical_stock | string | non | Stock théorique (norme dénormalisée ; source vérité = mouvements stock étape 3) |
| article_reserved_qty | string | non |  |
| article_available_qty | string | non |  |
| article_location | string | non |  |
| point_of_sale_id | string | non | Point de vente (requis SUPERADMIN ; forcé ADMIN) |

## UpdateArticleFamilyDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_families_name | string | non | Nom de la famille d'article |

## UpdateClientDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| client_name | string | non | Nom du client |
| client_telephone | string | non | Téléphone |
| client_email | object | non | Email (envoi des factures / proformas). `null` ou vide = retiré. |
| client_matricule | string | non | Matricule |
| client_corps | string | non | Corps |
| client_grade | string | non | Grade |
| point_of_sale_id | string | non | Point de vente (requis SUPERADMIN ; forcé ADMIN) |

## UpdateDepotDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| depot_name | string | non | Nom du dépôt |
| depot_address | string | non | Adresse |
| depot_description | string | non | Description |
| is_active | boolean | non | Dépôt actif |
| point_of_sale_id | string | non | Point de vente rattaché (requis pour SUPERADMIN ; ignoré/forcé au PO de l’admin pour ADMIN) |

## UpdatePermissionCatalogDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| label_fr | string | non |  |
| reserved | boolean | non |  |
| default_enabled | boolean | non |  |
| is_active | boolean | non |  |

## UpdatePointOfSaleDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| point_of_sale_name | string | non | Nom du point de vente |
| point_of_sale_code | string | non | Code du point de vente (genere automatiquement si omis, unique) |
| address | string | non | Adresse |
| description | string | non | Description |

## UpdatePointOfSaleSettingsDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| default_tva_rate | number | non | TVA (%) par défaut des nouveaux articles |
| default_margin_rate | number | non | Marge (%) par défaut des nouveaux articles |
| theme_palette | object | non | Palette de couleurs. `null` = retour à la palette par défaut du front. |
| phone | object | non | Téléphone imprimé sur le ticket. `null` ou vide = retiré. |
| nif | object | non | NIF imprimé sur le ticket. |
| stat | object | non | STAT imprimé sur le ticket. |
| ticket_footer | object | non | Message en bas du ticket (retours à la ligne acceptés). `null` ou vide = « Merci de votre visite ». |

## UpdateProfileDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| user_name | string | non |  |
| user_mail | string | non |  |
| user_password | string | non |  |
| user_phone | string | non |  |

## UpdateSupplierDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| suppliers_name | string | non | Nom du fournisseur |
| suppliers_civility | string (Mr, Mme, Mdlle) | non | Civilité (Mr, Mme, Mdlle) |
| suppliers_contact_name | string | non | Nom du contact |
| suppliers_address | string | non | Adresse |
| suppliers_telephone | string | non | Téléphone |
| suppliers_email | string | non | Adresse e-mail |

## UpdateUserPermissionsDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| flags | object | oui | Partial merge of permission flags. Keys must be catalog codes (A01-A60), values booleans. |

## VenteComptantLineDto

| Champ | Type | Requis | Description |
|---|---|---|---|
| article_id | string | oui |  |
| qty | number | oui |  |
| unit_price_ttc | number | non | PU TTC. Absent → PV TTC de l’article (ou PU HT × (1 + TVA) si `unit_price_ht` est fourni). |
| unit_price_ht | number | non | Ancien champ : PU HT, converti en TTC avec la TVA de l’article. Ignoré si `unit_price_ttc` est fourni. |

