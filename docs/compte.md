# Compte initial

Au premier démarrage du backend, un seul compte `SUPERADMIN` est créé si aucun superadmin n'existe.

Configurez ces variables dans l'environnement du backend avant son premier démarrage :

- `BOOTSTRAP_SUPERADMIN_PASSWORD` : mot de passe fort, obligatoire pour créer le compte.
- `BOOTSTRAP_SUPERADMIN_EMAIL` : facultative, `superadmin1@ids.local` par défaut.
- `BOOTSTRAP_SUPERADMIN_NAME` : facultative, `Super Admin 1` par défaut.

Une fois le compte créé, le backend ne modifie pas son mot de passe au démarrage. Retirez la variable de mot de passe de l'environnement après le bootstrap. Aucun point de vente, admin ou caissier n'est créé automatiquement.
