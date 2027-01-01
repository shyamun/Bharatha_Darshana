# Contributing

Corrections matter most. Every page has **Report a problem**, which opens a form on GitHub. Please say what is wrong and add the source that shows it.

## Correct a text

The text is in `content/`. Open the file, change it, and run:

```sh
python3 tools/check_content.py
python3 tools/make_lists.py
```

Use curly quotes (“ ” ’) in the text. Read [docs/EDITORIAL_POLICY.md](docs/EDITORIAL_POLICY.md) first: a change to one side's telling may need a matching change on the other.

## Write a new event

1. Copy an existing file, for example `content/events/1/quit-india.json`, and give it a new `id`.
2. Fill in these parts:

| Part | What it holds |
|---|---|
| `when`, `place`, `title`, `oneLine` | the head of the page |
| `pins` | places for the map: name, longitude, latitude |
| `story` | what happened, told once for everybody: four or five parts, 250 to 400 words. Told in full it has 8 to 14 parts and 2,000 to 3,200 words (a story from a state 7 to 13 parts and 1,600 to 2,800, an event that matters very much up to 16 parts and 3,600), see [EXPAND_THE_STORY.md](EXPAND_THE_STORY.md). Each part has a heading `h`, a date `d` and paragraphs `p`. Write `{person-id\|their name}` to link a person and `{#2-hyderabad\|some words}` to link another page |
| `news` | reports from newspapers of the time, see below |
| `facts.steps`, `facts.numbers` | the days, in order, and the numbers. `facts.key` says which number stands beside the event in lists (0 is the first) |
| `headline`, `speakers` | one line for each side, and who is speaking |
| `agree` | points on which both sides agree |
| `tellings` | four questions, each with a `left` and a `right` answer of 45 to 110 words. `by` says who held that view: `{"p": "person-id", "w": "1942"}` for someone with a page, `{"n": "Name", "w": "1942"}` for someone without |
| `voices` | quotes: who, role, when, exact words, and `p` if the person has a page |
| `touches` | the states that this event touched, by id |
| `hard` | two hard questions for each side |
| `outside`, `disputed` | voices outside the two camps, and open questions |
| `people` | ids from `content/people.json` |
| `care` | optional note for pages about violence |

The story comes before the two sides on the page. It takes no side and does not mention the Left or the Right. The check fails when it does.

3. Every text has `t` (the text) and `s` (a list of source ids). New sources go into `content/sources.json` once, with a mark: `fact`, `news`, `primary`, `study`, `left` or `right`.
4. Add the event's id to the list `events` in the chapter file, `content/chapters/<n>.json`.
5. Run the checks in the [README](README.md#before-every-change).

## Add a newspaper report of the time

Read rule 14 of the editorial policy first. Every issue is one source in `content/sources.json`: its id is `n-<paper>-<date>`, its date `d` ends with the page, and its address opens the printed page.

```json
"n-bc-1942-08-10": { "t": "The Bombay Chronicle", "by": "Daily paper, Bombay", "d": "10 August 1942, front page",
                     "u": "https://archive.org/details/…", "k": "news" }
```

The report goes into the list `news` of the event:

| Part | What it holds |
|---|---|
| `at` | the part of the story after which it stands, 1 for the first |
| `s` | the issue, exactly one source |
| `h`, `sub` | the headline and, if there is one, the line below it |
| `from` | place and date as printed, without the name of the agency |
| `t` | one to three passages, word for word, together 10 to 100 words. Our own words in [square brackets] |
| `note` | optional: what we know better today, with sources |
| `front` | 1 shows the headline on the page of the chapter, 2 on the start page as well. Three, six or nine headlines for each chapter, three of them with a 2 |

A new paper needs an entry in `papers` in `content/index.json` that says where it stood. Its short name is the second part of the source id: `bc` for The Bombay Chronicle, `ew` for The Economic Weekly, `tm` for TIME. A paper without printed page numbers in its archive has `"noPage": true` there. When two reports come from the same issue but from different pages, the id of the second one ends with its page, for example `n-bc-1951-06-03-p5`.

## Put an event into the tab Events

The list in the tab Events is made from `content/synopses/<chapter>.json`: under each year the ids of its events, in the order they shall stand, each with its synopsis.

- Write it only from the page of the event, and add nothing that the page does not say.
- Exactly three sentences, 150 to 280 characters together, in the past tense, without links. The first says what happened, the last how it ended or where it stands.
- It takes no side: whatever the two sides see differently is said as their words.
- Year and order follow `start` in the file of the event. For a story that ran over years, that is its main day.

`tools/check_content.py` fails when an event of a chapter is missing here or stands in the wrong year, and when a synopsis is too long or has more or fewer than three sentences. `oneLine` stays the short line on the other pages.

## Write a story from a state

It is an event file like the others, with two differences: it has `state` with the id of the state, and three or four questions. Its id goes into the list `states` of the chapter file.

## Add facts to a state

Each state has a file in `content/states/`. The list for a chapter stands under its number in `chapters`: date `d`, text `t`, sources `s`.

## Add a person

Add the person to `content/people.json`: name, role, years, camp, and a life story `bio` with sources. Add `left` and `right`, how each side sees that person, only when you have a source for it.

A whole life goes into a file of its own, `content/lives/<person-id>.json`. The page shows it as soon as `tools/make_lists.py` has run.

| Part | What it holds |
|---|---|
| `full` | the day on which the life was told in full. Then its `story` has up to 10 parts and 500 to 2,200 words, see [EXPAND_THE_STORY.md](EXPAND_THE_STORY.md) |
| `story` | three to six parts like those of an event, 200 to 550 words together. Every paragraph has its sources `s`. It takes no side. The names of parties, like the Left Front, may stand in it |
| `remains` | one or two paragraphs on what remains of this life |
| `know` | how we know it: `k` is `evidence`, `tradition` or `debated`, `t` is the text |
| `read` | books and pages for further reading that nobody has opened for this page: title `t`, address `u` |
| `from` | the short name of the person in Itihāsa, if the life was copied from there. It goes when the life is written anew |

Then add the name to [docs/LIFE_STORIES.md](docs/LIFE_STORIES.md).

## Add a group

Only the owner decides which party or organisation gets a page. The list is in `tools/groups.json`, with the words by which a program finds the group in the events. The page is `content/groups/<id>.json`:

| Part | What it holds |
|---|---|
| `id`, `name`, `life`, `role` | the short name of the file, the name, the years, and who they are in a few words |
| `bio` | the group in three or four sentences, with sources |
| `begin` | how it began, before the first chapter told here: parts like those of a story |
| `chapters` | for each chapter, by its number: `full` with the day, a `story`, and in `events` the events that the story leaves out, each with `e` (its address, like `1-quit-india`), one or two sentences `t` and sources `s` |
| `end` | what became of the group and where it stands today: parts again |
| `left`, `right` | how each side sees it, equally long, with sources |

Any text can lead there: `{#group-muslim-league|the League}`. How long the parts are is in [EXPAND_THE_STORY.md](EXPAND_THE_STORY.md).

## The search

`tools/make_lists.py` writes the index into `content/search/`. Do not change those files by hand. When a page gets a new kind of text, add it to `tools/make_search.py` and give it a name in `whereIs` in `assets/js/search.js`. `node tools/test_search.mjs` says when a text is missing from the index.

## Add a chapter

Create `content/chapters/<n>.json` and `content/events/<n>/`, then set `"ready": true` for that chapter in `content/index.json`. A chapter needs a short `lead`, which also stands on the home page, a `story` that links every event, and six `numbers`, of which the first three stand on the home page. The home page, the links between chapters and the people pages follow by themselves.

## Add a language

Put the interface words in `content/i18n/<code>.json` and each translated file beside the English one with the code before `.json`, for example `quit-india.hi.json`. Add the code to `LANGUAGES` in `assets/js/i18n.js`. A page that is not translated yet appears in English and says so. The switch in the top bar and in the settings, the search and the copy for reading without internet follow by themselves once `python3 tools/make_lists.py` has run.

Nobody has to write the files by hand. `python3 tools/translate.py show kn events/1/quit-india` prints the lines of a page, and `put` makes the translated file from your lines. Run it without anything behind it and it explains itself. How the Kannada reads is in [docs/KANNADA.md](docs/KANNADA.md), the names are in `tools/words.kn.json`.

**When you change an English text that has a translation**, change the translation too. `python3 tools/check_content.py` names the ones that are older than their English file.

## Updates and saved copies

The site saves itself on the device of a reader, for reading without internet. That copy belongs to one version, and the version is made from all files by `tools/make_lists.py`. After an update everything comes from the network until the new version is saved whole. This works only when the version changes with the files, so run `tools/make_lists.py` after every change, also after a small one made on GitHub. `tools/check_content.py` fails when it was forgotten.

## Code

Plain HTML, CSS and JavaScript modules, no build step and no outside libraries. Layout styles hang on `html[data-layout]`, not on the window width, so that the reader's own choice always wins. Run `node tools/test_search.mjs`, `node tools/test_update.mjs` and `node tools/test_app.mjs` before you send a change.
