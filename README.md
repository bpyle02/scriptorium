# Scriptorium

A study desk for Scripture, commentaries, and your own writing.

The **server** is what you host. It keeps the shared library: downloaded Bibles and study resources, highlights, bookmarks, and notes. Phones and computers connect to it with the server address.

The **browser desk** is optional. Leave it off and use the Windows or Android app. Turn it on when you also want the desk in a web browser.

Each device can also stay fully local and never connect.

## Host the server

```bash
docker compose up --build
```

The sync API is on port 8080. Downloads and notes are stored in the `scriptorium-data` volume, not in the image.

Set a token if the computer can be reached beyond your home:

```bash
SCRIPTORIUM_TOKEN=choose-a-long-secret docker compose up --build
```

Enter that same token in the app under Settings. To serve the browser desk from the same container:

```bash
SERVE_WEB=1 docker compose up --build
```

Open port 8080 on that computer. In the app, set the server address to `http://<that-computer>:8080`.

## Apps

Windows and Android are the first installable apps. Linux is supported by the same desktop project. Mac, iPhone, and iPad are not built yet.

A device that is not connected keeps its library in its own storage. Connecting uploads that library and downloads anything the server already has. Later edits sync both ways. The newest edit wins.

### Windows

On a Windows computer, from this repository:

```bash
npm install
npm run build
cd apps/desktop
npm install
npx electron-builder --win nsis
```

The installer is written to `apps/desktop/dist`.

### Android

The Android project wraps the same desk. After the web app is built:

```bash
npm run export:shell
cd apps/mobile
npm install
npx cap add android
npx cap sync android
```

Open the `android` folder in Android Studio and build the APK. The app allows a home-network `http://` server address.

### Linux

```bash
npm install
npm run build
cd apps/desktop
npm install
npx electron-builder --linux AppImage
```

## Library

The library offers public-domain and openly licensed texts. A reader downloads the ones they want. Connected devices then share those files through the server. Nothing in the library is committed to this repository except the catalog.

Bundled with the app, and rebuilt by `scripts/prepare-library.mjs` when missing:

- King James Version, American Standard Version (1901), and World English Bible, from the [thiagobodruk/bible](https://github.com/thiagobodruk/bible) collection
- Cross-references from [OpenBible.info](https://www.openbible.info/labs/cross-references/) (CC BY), drawn largely from the Treasury of Scripture Knowledge

Downloaded on request:

- Other public-domain Bibles (Berean Standard Bible, Young, Darby, Geneva 1599, Douay-Rheims, Webster, JPS 1917, Brenton’s Septuagint, Luther 1912, Louis Segond, Reina-Valera 1909, the Clementine Vulgate, the Westminster Leningrad Codex, and others) from the [Free Use Bible API](https://bible.helloao.org/). The Berean Standard Bible text was dedicated to the public domain on April 30, 2023.
- Public-domain commentaries from the same API, including Jamieson–Fausset–Brown, Matthew Henry, John Gill, Adam Clarke, Keil and Delitzsch, Barnes, and Calvin
- The [SBL Greek New Testament](https://github.com/LogosBible/SBLGNT) (CC BY 4.0)
- Greek and Hebrew interlinears and lexicons from [STEP Bible](https://github.com/STEPBible/STEPBible-Data) (CC BY 4.0)
- Public-domain creeds and confessions from [Creeds.json](https://github.com/NonlinearFruit/Creeds.json)

Copyrighted translations are not included.

## Develop

```bash
npm install
npm run dev
```
