# Publication multicanal — état et configuration

Cette branche est une première étape, pas un déploiement prêt pour la production.

## Configuration Netlify (secrets, jamais dans Git)
- META_PAGE_TOKEN : token de Page Facebook durable.
- OW_PUBLISH_PASSWORD : mot de passe aléatoire d'au moins 24 caractères, distinct des autres comptes.

Limiter ces variables au contexte de production et aux fonctions. Ne pas les exposer aux builds publics ni aux aperçus de contributions non fiables.

## Vérifications avant mise en production
- Tester le refus sans authentification et avec un mot de passe erroné.
- Tester le mode simulation avec un JPEG public du domaine officiel.
- Vérifier les droits Meta et la visibilité des publications avec un compte extérieur.
- Vérifier la durée d'accès aux données Meta.
- Ne pas réessayer automatiquement une publication dont le résultat est inconnu.

## Reste à implémenter
- Téléversement JPEG depuis le téléphone, stockage persistant et URL publique stable.
- Enregistrement des créations et intégration au showroom existant.
- Journal persistant des publications par destination et prévention des doublons.
- Tests automatisés et déploiement de prévisualisation.

L'interface actuelle ne modifie pas le showroom et n'accepte que des JPEG déjà hébergés sur le domaine officiel. Aucun token n'est enregistré dans Git.
