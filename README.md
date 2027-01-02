<p align="center">
  <img src="docs/images/logo.png" width="96" alt="Scriptorium logo: an open book with a burgundy ribbon on an ink background" />
</p>

<h1 align="center">Scriptorium</h1>

<p align="center">
  A local-first study desk for Scripture, commentaries, and your own writing.
</p>

<p align="center">
  <a href="https://github.com/bpyle02/scriptorium/releases/latest">Download</a>
  ·
  <a href="#host-a-server">Host a server</a>
  ·
  <a href="#library">Library</a>
</p>

Scriptorium puts three things on one desk: the biblical text, study resources, and notes. On a computer or tablet the panes sit side by side and can be resized or hidden. On a phone they stack. A device can stay entirely offline, or it can sync through a server you host.

<p align="center">
  <img src="docs/images/desk.png" alt="Scriptorium on a wide screen. John 1 is open beside cross-references, with a sermon note in the third pane." />
</p>

## Download

Built installers are on the [latest release](https://github.com/bpyle02/scriptorium/releases/latest). Nothing needs to be compiled.

| Device | File | Install |
| --- | --- | --- |
| Windows | `Scriptorium-win-x64.exe` | Run the installer. |
| Linux | `Scriptorium-linux-x64.deb` | `sudo apt install ./Scriptorium-linux-x64.deb` |
| Android | `Scriptorium-android.apk` | Open the file and allow install from your browser or files app if asked. |

Mac, iPhone, and iPad are not built yet.

The same mark is the application icon on Windows, Linux, and Android. On Android, Settings can check the public release list and install a newer copy. Notes and downloads stay on the device.

## The desk

The first time a device opens, it asks whether to connect to a server or to download the library onto the device itself. That choice can be changed later in Settings.

<p align="center">
  <img src="docs/images/welcome.png" alt="First-run choice: use a server, or download the library on this device." width="820" />
</p>

- **Scripture.** Read a translation, move by book and chapter, and open a verse for cross-references.
- **Study.** Commentaries, lexicons, interlinear texts, and confessions that follow the passage.
- **Notes.** Quick notes, sermons, study guides, and commentaries, written in Markdown. A sermon or study guide starts from an outline you can edit, and can cover a verse, a verse range, or a whole chapter. References such as John 3:16 become links. On a wide screen, any pane can be resized or hidden, and at least one stays open.

<p align="center">
  <img src="docs/images/phone.png" alt="Scriptorium on a phone, with the Scripture pane filling the screen." width="390" />
</p>

## Library

The catalog ships only public-domain texts and a few openly licensed resources. A reader downloads the ones they want. Nothing in the library is committed to this repository except the catalog.

<p align="center">
  <img src="docs/images/library.png" alt="The library screen, listing public-domain Bibles ready to download." width="820" />
</p>

Included with the app, and rebuilt by `scripts/prepare-library.mjs` when the files are missing:

- King James Version, American Standard Version (1901), and World English Bible, from the [thiagobodruk/bible](https://github.com/thiagobodruk/bible) collection
- Cross-references from [OpenBible.info](https://www.openbible.info/labs/cross-references/) (CC BY), drawn largely from the Treasury of Scripture Knowledge

Downloaded on request:

- Other public-domain Bibles, including the Berean Standard Bible, Young, Darby, Geneva 1599, Douay-Rheims, Webster, JPS 1917, Brenton’s Septuagint, Luther 1912, Louis Segond, Reina-Valera 1909, the Clementine Vulgate, and the Westminster Leningrad Codex, from the [Free Use Bible API](https://bible.helloao.org/). The Berean Standard Bible text was dedicated to the public domain on April 30, 2023.
- Public-domain commentaries from the same API, including Jamieson–Fausset–Brown, Matthew Henry, John Gill, Adam Clarke, Keil and Delitzsch, Barnes, and Calvin
- The [SBL Greek New Testament](https://github.com/LogosBible/SBLGNT) (CC BY 4.0)
- Greek and Hebrew interlinears and lexicons from [STEP Bible](https://github.com/STEPBible/STEPBible-Data) (CC BY 4.0)
- Public-domain creeds and confessions from [Creeds.json](https://github.com/NonlinearFruit/Creeds.json)

Copyrighted translations and commentaries are listed only so a reader can ask the publisher for permission. They are not downloaded, stored, or redistributed. Scriptorium is not a storefront and does not sell texts.

## Host a server

The optional server keeps one shared library for the devices you connect to it: downloaded resources, highlights, bookmarks, and notes. Each device can also stay fully local and never connect.

```bash
docker compose up --build
```

The sync API listens on port 8080. Downloads and notes are stored in the `scriptorium-data` volume, not in the image.

Set a token if the computer can be reached beyond your home:

```bash
SCRIPTORIUM_TOKEN=choose-a-long-secret docker compose up --build
```

Enter that same token in the app under Settings. To also serve the browser desk from the same container:

```bash
SERVE_WEB=1 docker compose up --build
```

Open port 8080 on that computer. In the app, set the server address to `http://<that-computer>:8080`.

A device that connects uploads the library it already has and downloads anything the server already holds. Later edits sync both ways. The newest edit wins.

## Develop

```bash
npm install
npm run dev
```

GitHub Actions builds the installers. To publish a new set, open Actions, choose **Release**, and run the workflow. Pushing a `v*` tag does the same.
