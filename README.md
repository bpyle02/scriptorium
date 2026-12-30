# Scriptorium

A local-first desk for deep Bible study: Scripture, study resources, and your own writing, side by side.

The app is a responsive web application. Phones, tablets, desktops, and televisions use the same interface. Browsers can install it to a home screen. To run the web app yourself, use Docker.

Notes, highlights, bookmarks, and downloaded resources are stored in the browser’s IndexedDB, not in a temporary session, and they are not part of this repository. Export notes from Settings if you want a file you can move.

## Library

Public-domain texts included for download:

- King James Version
- American Standard Version (1901)
- World English Bible

Cross-references come from [OpenBible.info](https://www.openbible.info/labs/cross-references/) (CC BY) and are drawn largely from the public-domain Treasury of Scripture Knowledge. Bible texts are packaged from the [thiagobodruk/bible](https://github.com/thiagobodruk/bible) collection.

Study notes, the dictionary, the homilies, and the interlinear glosses were written for Scriptorium. Strong’s numbers follow the public-domain concordance. Copyrighted translations are not included. The library can open a draft email asking a publisher for permission.

## Library texts

King James Version, American Standard Version, World English Bible, and the cross-reference index are not personal notes. They are rebuilt from public-domain sources by `node scripts/prepare-library.mjs`. `npm run dev` and `npm run build` run that step when the files are missing. The script needs network access the first time.

## Docker

```bash
docker compose up --build
```

The app is then served on port 8080.

## Develop

```bash
npm install
npm run dev
```
