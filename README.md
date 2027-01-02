# Bharatha Darshana

**The story of Indian politics, 1942 to 2026.** Every event is first told as one story, with its numbers, its days, its people and what a newspaper printed at the time. This part takes no side. Below it stands what the **Left** and the **Right** make of the same facts, and the reader can hear one of them or both.

**Read it here: <https://shyamun.github.io/Bharatha_Darshana/>**

> **Draft.** Chapters 1 to 13 (1942–2026) are written and checked against the sources listed on each page. The site was written with the help of an AI assistant, and no historian has reviewed it yet. If you find a mistake, please use **Report a problem** on the page.

![The home page on a laptop: the story of each chapter with its numbers and the headlines of those years](docs/pictures/laptop.webp)

![An event on a laptop opens with its story and its numbers. A report from a newspaper of the time stands inside it](docs/pictures/event.webp)

![Further down on the same page: the switch, and what the Left and the Right say](docs/pictures/sides.webp)

![The phone layout: the home page, the story of an event in the dark theme, and the part where the two sides speak](docs/pictures/phone.webp)

## What is ready

- **Chapter 1, Quit India to Partition (1942–1947)**: twelve events at the Centre and seven stories from the states.
- **Chapter 2, Making the Union (1947–1950)**: thirteen events at the Centre and ten stories from the states.
- **Chapter 3, Nehru’s India (1950–1964)**: thirteen events at the Centre and eleven stories from the states.
- **Chapter 4, From Shastri to Indira (1964–1975)**: sixteen events at the Centre and fifteen stories from the states.
- **Chapter 5, The Emergency (1975–1977)**: eleven events at the Centre and eleven stories from the states.
- **Chapter 6, Janata, Punjab and Blue Star (1977–1984)**: thirteen events at the Centre and fourteen stories from the states.
- **Chapter 7, The Rajiv years (1984–1989)**: thirteen events at the Centre and thirteen stories from the states.
- **Chapter 8, Mandal, Mandir, Market (1989–1998)**: fifteen events at the Centre and twelve stories from the states.
- **Chapter 9, The Vajpayee years (1998–2004)**: sixteen events at the Centre and thirteen stories from the states.
- **Chapter 10, The UPA decade (2004–2014)**: seventeen events at the Centre and fourteen stories from the states.
- **Chapter 11, Modi’s first term (2014–2019)**: sixteen events at the Centre and sixteen stories from the states.
- **Chapter 12, Modi’s second term (2019–2024)**: sixteen events at the Centre and sixteen stories from the states.
- **Chapter 13, Modi’s third term (2024–2026)**: sixteen events at the Centre and sixteen stories from the states.
- **615 newspaper reports of the time**, word for word and with a link to each report. They come from 600 issues, among them The Bombay Chronicle, The Economic Weekly, The Modern Review, TIME, The Press of New Zealand, The Christian Science Monitor and The Tribune.
- **Events: all 355 in one list**, in the order of the days, each with its title and what happened in three sentences. The bar with the years leads to every chapter and stays in view.
- **A page for each chapter** with the story of its years, the numbers, the headlines of the time, every event, the dates that explain the start, and then the two sides: a short telling from each, the camps, and a table of who stood where.
- **The main parties**, one by one: the first is the Muslim League, with what it did in each chapter told so far. The others follow with [EXPAND_THE_STORY.md](EXPAND_THE_STORY.md).
- **36 states and union territories**, each with a page of its own: what it was in 1942, and what happened there in each chapter.
- **308 people**, each with a short life and then how each side sees that person. **184 of them have their whole life**, 24 copied from the older project Itihāsa and the others written here. Who has one, who does not, and which facts were corrected is in [docs/LIFE_STORIES.md](docs/LIFE_STORIES.md).
- **English and ಕನ್ನಡ.** A button in the top bar turns the site into Kannada. Everything is translated: menus, people, whole lives, chapters, states and all 355 event pages.
- **A search bar in every tab.** It looks through every sentence of that tab, shows where the words stand, and opens the page at that place. It also works without internet.
- **5,810 sources**, each marked as a reference page, a newspaper of the time, a first-hand document, a study, or a writer of the Left or the Right.
- All thirteen chapters are written. What is still open stands in [PENDING_WORK.md](PENDING_WORK.md).

## What every event page gives

First the story, the same for every reader:

1. **The story**: what happened from beginning to end, in four or five short parts, with reports from a newspaper of those days.
2. **The numbers**, **Day by day** and **Who is who**.
3. **Still disputed**: the points on which historians and witnesses do not agree.

Then the two sides, with the switch **Left, Both, Right**:

4. **Where both sides agree.**
5. **Two tellings**: the same questions, answered by each side the way its own thinkers would answer them. Every answer names the leader or writer who held that view, with the year, and there are quotes in each side's own words.
6. **Hard questions**: two that the Left would rather not be asked, and two for the Right.

And at the end **Outside the two camps**, for people who do not fit on a line from Left to Right, and a numbered source for every passage.

The rules behind this are in [docs/EDITORIAL_POLICY.md](docs/EDITORIAL_POLICY.md).

## The search

The bar stands at the top of each of the six tabs, and the magnifying glass in the top bar leads to it from every page.

| Tab | What it looks through |
|---|---|
| Chapters | the pages of the chapters and all events, also those from the states: story, reports of the time, numbers, days, open questions and both tellings |
| Events | the page of each event, and its three sentences in the list |
| States | the page of each state and the stories from the states |
| People | the short life, the whole life, and how each side sees that person |
| Parties | the name, the years and the symbols of every party and group, and the whole stories of the important ones |
| About | the sections of that page |

All words have to be on the page. The pages where they stand together come first. The beginning of a word is enough, initials can be written in any way (V. P. Singh, v p singh), and a word that is nowhere gives way to the nearest spelling. What a side says is marked as the telling of that side. If the words are also in another tab, a button leads there.

## The switches

| Switch | Choices | Where |
|---|---|---|
| Whose telling | Left, Both, Right | below the story, on events, chapters and people. Nowhere else |
| Colours | Light, Dark, Device | behind the settings button; Light and Dark also in the top bar on a laptop |
| Layout | Automatic, Laptop, Phone | settings button |
| Text size | five sizes | settings button |

With **Device** the colours follow the phone or the computer, and the bar marks the one that is on the screen.

The ballot box beside the colours opens [India Election Results](https://shyamun.github.io/india-election-results/), the sister site with the results of every seat, in a new tab. On a phone it stands in the settings.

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
python3 tools/check_content.py       # content: sources, links, stories that take no side, equal treatment
python3 tools/make_lists.py          # refresh the lists of events and people, the index of the search and the offline files
node tools/test_search.mjs           # is every sentence in the index, and do questions find the right pages? Needs no browser
node tools/test_update.mjs           # does a reader who was here before see an update at once, and read without internet? Needs no browser
node tools/test_app.mjs              # open every page in a real browser, laptop and phone
python3 tools/check_links.py         # now and then: does every source still open?
```

The first one fails when a story takes a side, or when one side gets noticeably more words than the other. How to write a new event is in [CONTRIBUTING.md](CONTRIBUTING.md).

## How it is organised

```
index.html, sw.js, offline-files.js, manifest.webmanifest
assets/css/app.css        one stylesheet for all layouts and colours
assets/js/                boot (first paint), settings, place (keeps the reader's place), cite (sources), search, views/
content/index.json        the thirteen chapters
content/chapters/*.json   a page for each chapter
content/events/*/*.json   one file for each event, in a folder for its chapter
content/states.json       the states, and content/states/*.json with a page for each
content/people.json       people and picture credits, and content/lives/*.json with the whole life of some of them
content/sources.json      every source, once. The pages read it in pieces from content/sources/, made by tools/make_lists.py
content/parties.json      all parties and groups with their symbols, and content/groups/*.json with the whole story of the important ones
content/symbols.json      the pictures of the symbols and flags, with their credits
content/named.json        which events name which party, made by tools/make_lists.py
content/i18n/en.json      the words of the interface
content/search/*.json     the index of the search, made by tools/make_lists.py
data/map/india.json       coast and rivers, no borders
tools/                    the checks above, and tools/next_story.py: which story is told in full next (EXPAND_THE_STORY.md)
```

The engine follows [Itihāsa](https://github.com/shyamun/Indian_History), the older sister project: a plain static site, content in JSON files, laptop and phone layouts with an automatic switch, and sources beside every page.

## Licences

Code: [MIT](LICENSE). Text: [CC BY-SA 4.0](LICENSE-CONTENT.md). Pictures of people, and the symbols and flags of parties, come from Wikimedia Commons, and a few old portraits from Parliament’s books of its members and from other sites. Each has its own licence, listed on the About page. Coast and rivers: Natural Earth, public domain. Typefaces: Anek Latin, Anek Kannada, Eczar, Martel and Noto Serif Kannada, SIL Open Font License.
