# Scriptorium

A local-first desk for deep Bible study: Scripture, study resources, and your own writing, side by side.

The app is a responsive web application. Phones, tablets, desktops, and televisions use the same interface. Browsers can install it to a home screen. To run the web app yourself, use Docker.

Notes, highlights, bookmarks, and downloaded resources are stored in the browser’s IndexedDB, not in a temporary session, and they are not part of this repository. Export notes from Settings if you want a file you can move.

## Library

The library offers public-domain and openly licensed texts. A reader downloads the ones they want; the files then stay on the device.

Bundled with the app, and rebuilt by `scripts/prepare-library.mjs` when missing:

- King James Version, American Standard Version (1901), and World English Bible, from the [thiagobodruk/bible](https://github.com/thiagobodruk/bible) collection
- Cross-references from [OpenBible.info](https://www.openbible.info/labs/cross-references/) (CC BY), drawn largely from the Treasury of Scripture Knowledge

Downloaded on request, and not committed here:

- Other public-domain Bibles (Berean Standard Bible, Young, Darby, Geneva 1599, Douay-Rheims, Webster, JPS 1917, Brenton’s Septuagint, Luther 1912, Louis Segond, Reina-Valera 1909, the Clementine Vulgate, the Westminster Leningrad Codex, and others) from the [Free Use Bible API](https://bible.helloao.org/). The Berean Standard Bible text was dedicated to the public domain on April 30, 2023.
- Public-domain commentaries from the same API, including Jamieson–Fausset–Brown, Matthew Henry, John Gill, Adam Clarke, Keil and Delitzsch, Barnes, and Calvin
- The [SBL Greek New Testament](https://github.com/LogosBible/SBLGNT) (CC BY 4.0)
- Greek and Hebrew interlinears and lexicons from [STEP Bible](https://github.com/STEPBible/STEPBible-Data) (CC BY 4.0)
- Public-domain creeds and confessions from [Creeds.json](https://github.com/NonlinearFruit/Creeds.json)

Copyrighted translations are not included. The library can open a draft email asking a publisher for permission. Generated study notes are not shipped.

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
