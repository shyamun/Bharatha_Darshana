# Bharatha Darshana

**One history, two tellings.** The politics of India from 1942 to 2026, told from the Left and from the Right. The facts stay the same on every page. The reader chooses who tells the story: **Left**, **Right**, or **Both** side by side.

**Read it here: <https://shyamun.github.io/Bharatha_Darshana/>**

> **Draft.** Chapters 1 and 2 (1942–1950) are written and checked against the sources listed on each page. It was written with the help of an AI assistant, and no historian has reviewed it yet. If you find a mistake, please use **Report a problem** on the page.

![The home page on a laptop, with the Left on one side and the Right on the other](docs/pictures/laptop.webp)

![An event on a laptop: the shared questions stand in the middle, each side answers on its own side](docs/pictures/event.webp)

![The phone layout: the home page in the dark theme, then the same question told by the Left and by the Right](docs/pictures/phone.webp)

## What is ready

- **Chapter 1, Quit India to Partition (1942–1947)**: twelve events at the Centre and seven stories from the states.
- **Chapter 2, Making the Union (1947–1950)**: thirteen events at the Centre and nine stories from the states.
- **A page for each chapter** with the short story, the camps, a table of who stood where, and the dates that explain the start.
- **36 states and union territories**, each with a page of its own: what it was in 1942, and what happened there.
- **86 people**, each with one life story that never changes and then how each side sees that person.
- **More than 500 sources**, each marked as a reference page, a first-hand document, a study, or a writer of the Left or the Right.
- The other ten chapters are listed on the home page and are not written yet. See [PENDING_WORK.md](PENDING_WORK.md).

## What every event page gives

1. **What happened**: dates, numbers and the points on which both sides agree. The switch never changes this part.
2. **Two tellings**: the same questions, answered by each side the way its own thinkers would answer them. Every answer names the leader or writer who held that view, with the year, and there are quotes in each side's own words.
3. **Hard questions**: two that the Left would rather not be asked, and two for the Right.
4. **Outside the two camps**: people who do not fit on a line from Left to Right.
5. **Still disputed**, and a numbered source for every passage.

The rules behind this are in [docs/EDITORIAL_POLICY.md](docs/EDITORIAL_POLICY.md).

## The switches

| Switch | Choices | Where |
|---|---|---|
| Whose telling | Left, Both, Right | first in the top bar on every page |
| Colours | Light, Dark, Device | beside it on a laptop; behind the settings button on a phone |
| Layout | Automatic, Laptop, Phone | the same place |
| Text size | five sizes | settings button |

The reader stays at the same question when the telling flips. Choices are kept on the reader's own device, and a copied link opens on the side it was copied from.

## Run it on your computer

It is a static site with no build step. Any web server works:

```sh
git clone https://github.com/shyamun/Bharatha_Darshana.git
cd Bharatha_Darshana
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly from the disk does not work, because browsers block loading the text files that way.

## Put it online with GitHub Pages

1. On GitHub, open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. After a minute the site is live at `https://shyamun.github.io/Bharatha_Darshana/`.

On Android, open that address in Chrome and choose **Add to Home screen**. After the first visit the whole site also opens without internet.

## Before every change

```sh
python3 tools/check_content.py       # content: sources, links, equal treatment of both sides
python3 tools/make_lists.py          # refresh the lists of events, people and offline files
node tools/test_app.mjs              # open every page in a real browser, laptop and phone
python3 tools/check_links.py         # now and then: does every source still open?
```

The first one fails when one side gets noticeably more words than the other. How to write a new event is in [CONTRIBUTING.md](CONTRIBUTING.md).

## How it is organised

```
index.html, sw.js, offline-files.js, manifest.webmanifest
assets/css/app.css        one stylesheet for all layouts and colours
assets/js/                boot (first paint), settings, place (keeps the reader's place), cite (sources), views/
content/index.json        the twelve chapters
content/chapters/*.json   a page for each chapter
content/events/*/*.json   one file for each event, in a folder for its chapter
content/states.json       the states, and content/states/*.json with a page for each
content/people.json       people and picture credits
content/sources.json      every source, once
content/i18n/en.json      the words of the interface
data/map/india.json       coast and rivers, no borders
tools/                    the checks above
```

The engine follows [Itihāsa](https://github.com/shyamun/Indian_History), the older sister project: a plain static site, content in JSON files, laptop and phone layouts with an automatic switch, and sources beside every page.

## Licences

Code: [MIT](LICENSE). Text: [CC BY-SA 4.0](LICENSE-CONTENT.md). Pictures of people come from Wikimedia Commons, each under its own licence, listed on the About page. Coast and rivers: Natural Earth, public domain. Typefaces: Anek Latin, Eczar and Martel, SIL Open Font License.
