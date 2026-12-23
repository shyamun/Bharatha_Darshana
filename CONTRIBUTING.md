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
| `story` | what happened, told once for everybody: four or five parts, 250 to 400 words. Each part has a heading `h`, a date `d` and paragraphs `p`. Write `{person-id\|their name}` to link a person and `{#2-hyderabad\|some words}` to link another page |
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

3. Every text has `t` (the text) and `s` (a list of source ids). New sources go into `content/sources.json` once, with a mark: `fact`, `primary`, `study`, `left` or `right`.
4. Add the event's id to the list `events` in the chapter file, `content/chapters/<n>.json`.
5. Run the checks in the [README](README.md#before-every-change).

## Write a story from a state

It is an event file like the others, with two differences: it has `state` with the id of the state, and three or four questions. Its id goes into the list `states` of the chapter file.

## Add facts to a state

Each state has a file in `content/states/`. The list for a chapter stands under its number in `chapters`: date `d`, text `t`, sources `s`.

## Add a person

Add the person to `content/people.json`: name, role, years, camp, and a life story `bio` with sources. Add `left` and `right`, how each side sees that person, only when you have a source for it.

## Add a chapter

Create `content/chapters/<n>.json` and `content/events/<n>/`, then set `"ready": true` for that chapter in `content/index.json`. A chapter needs a short `lead`, which also stands on the home page, a `story` that links every event, and six `numbers`, of which the first three stand on the home page. The home page, the links between chapters and the people pages follow by themselves.

## Add a language

Put the interface words in `content/i18n/<code>.json` and each translated file beside the English one with the code before `.json`, for example `quit-india.hi.json`. Add the code to `LANGUAGES` in `assets/js/i18n.js`. A text that is not translated yet appears in English. A menu to choose the language still has to be built, see [PENDING_WORK.md](PENDING_WORK.md).

## Code

Plain HTML, CSS and JavaScript modules, no build step and no outside libraries. Layout styles hang on `html[data-layout]`, not on the window width, so that the reader's own choice always wins. Run `node tools/test_app.mjs` before you send a change.
