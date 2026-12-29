# Nosce Te Ipsum

Site statique : aucun outil à installer. Ouvrir `index.html` dans un navigateur pour le voir.

- Textes : un fichier `.html` par page
- Couleurs et mise en page : `style.css` (couleurs en haut du fichier)
- Images : `img/`, polices : `fonts/`
- Statistiques : https://thucydidea106.goatcounter.com

Toute modification enregistrée sur `main` est en ligne en une à deux minutes sur https://nti-coaching.com.
Ne pas supprimer le fichier `CNAME` : il relie le domaine au site.

## Page d'édition

https://nti-coaching.com/edition permet à Camille de modifier des textes et des images (`edition.html`, `edition.js`).
Une zone est modifiable si sa balise porte `data-edit="nom"` (texte) ou `data-edit-img="nom"` (image, avec `width` et `height`).
Un même nom sur plusieurs pages est modifié partout à la fois. Sans attribut, la zone est verrouillée : c'est voulu pour les tarifs, les avis, les CGV et les mentions légales.
Chaque enregistrement est un commit « Édition : … » sur `main` : faire un `git pull` avant de travailler sur une copie locale.
