# Expand the story: how every session works on it

The owner wants the chapters, the events, the people and the groups of this site told in full. In his words (30 December 2026): today they are “not even written a brief story”, so he wants them “very much elaborated”. This is work for many sessions. Each one reads this file first, does the next piece, saves it, and leaves everything ready for the one after it. A session works on this only when the owner has sent it here.

Only the **story** of a page grows. The numbers, the days, the two sides, the voices and the synopsis stay, unless a new fact proves them wrong.

## Where it stands now

<!-- progress: kept by tools/next_story.py -->
### Events

**Being worked on:** The event *The parallel government of Satara* (Chapter 1, Maharashtra), on the branch `claude/blissful-mayer-udr1ch`, since 31 December 2026 (collecting the facts).

**Finished last:** The event *The naval mutiny* (Chapter 1), the event *The Cabinet Mission* (Chapter 1), the event *Calcutta, Noakhali, Bihar* (Chapter 1), the event *Tebhaga, Telangana, Punnapra–Vayalar* (Chapter 1), the event *The road to the 3 June plan* (Chapter 1) and 1 more, on 31 December 2026.

**Next:**

1. The event *Periyar asks for a separate South* (Chapter 1, Tamil Nadu).
2. The event *Assam says no to the group* (Chapter 1, Assam).
3. The event *Quit Kashmir* (Chapter 1, Jammu and Kashmir).
4. The event *The Punjab that was neither League nor Congress* (Chapter 1, Punjab).
5. The event *One Bengal or two?* (Chapter 1, West Bengal).

**How far:** 12 of 355. Chapter 1: 12 of 19.

### People

**Being worked on:** Nothing at the moment.

**Finished last:** The life of *P. C. Joshi*, on 30 December 2026.

**Next:**

1. The life of *Jawaharlal Nehru*.
2. The life of *M. S. Golwalkar*.
3. The life of *E. M. S. Namboodiripad*.
4. The life of *Vallabhbhai Patel*.
5. The life of *Jyoti Basu*.

**How far:** 1 of 308. Chapter 1: 1 of 53.

### Groups and chapter pages

**Being worked on:** Nothing at the moment.

**Finished last:** The part of *The Muslim League* for 1942–1947, the part of *The Muslim League* for 1947–1950, on 30 December 2026.

**Next:** They wait until the events of a chapter are told in full.

**How far:** 2 of 153. Chapter 1: 1 of 12. Chapter 2: 1 of 10.
<!-- end of progress -->

This part is for whoever opens the file: what is being worked on and where, what was finished last, what comes next. It is brought up to date **when a piece begins and when it is finished**, in the same commit. It is no list of its own: what is being worked on comes from the claims in `work/`, what is finished from the marks in the files, and the order from section 8. Events and people have their own lines, so that two branches do not change the same ones.

## 1. Every session starts like this

1. Read this file. Read [docs/EDITORIAL_POLICY.md](docs/EDITORIAL_POLICY.md) and, before the first Kannada line, [docs/KANNADA.md](docs/KANNADA.md). Leave the rest of the repository closed until you need it.
2. Know your part: the **events** or the **people** (section 8). The owner says which one is yours. If not, take the one whose branch has been quiet for longer.
3. Find the branch of your part: `git fetch origin && git branch -r --no-merged origin/main --sort=-committerdate | head -4`, and the table in section 8. Continue on it, whatever its name is. A session that was given a branch of its own brings that work onto it first: `git merge --ff-only origin/<branch>`. If there is none, start from the newest `main` and write the name of your branch into the table.
4. Run `python3 tools/next_story.py`. It says for each part how far it is, what is being worked on, and the next piece.
5. Finish one piece completely (section 5) before you begin another. A piece is one event, one person, one chapter page, or the part of one group in one chapter.

## 2. What a full story is

A reader who knows nothing should be able to close the page and tell somebody else what happened, and why. So a full story has all of this, in the order of time:

- **Before:** how things stood, and what people had been waiting for or afraid of.
- **What led to it:** the steps, and who pushed.
- **The days themselves:** where, when, who was there, what was said and done.
- **The decisions:** who decided, what else they could have done, and which reasons they gave.
- **The people in it:** what those who did not decide lived through, in every place and community alike.
- **After:** what followed at once, what followed years later, and what is still there today.

**It is told, not listed.** Each paragraph grows out of the one before. No bullet points, no “firstly”, no sentence that only announces the next one. A name gets half a line that says who this is, a hard word is explained where it first stands. Short sentences, everyday words, the past tense. Paragraphs of 50 to 120 words, one to four in each part, and every part has a heading that says something.

Today, from the naval mutiny of 1946:

> On 17 February men of Talwar began to refuse their food and their orders. On the next day the school was in their hands, and a day later the strike had reached 22 ships in the harbour.

The same moment in a full story:

> On 17 February many of the men of Talwar refused their food and did not come to parade. The next day at half past twelve came the report that no man below the rank of petty officer obeyed the commander any more. Talwar was a school for signals, and its men could reach every ship. In Morse code the news went through the harbour and far beyond it. The crews of the Sutlej and the Jumna and the men of two barracks ashore joined on the same day. So did wireless stations as distant as Aden and Bahrain.

The second one is longer because it knows more: the hour, the rank, the way the news travelled, the names. It has no empty sentence. That is the only kind of longer that counts.

## 3. How long, and where it stands

The numbers are a guide. Facts make the length, never the other way round.

| Piece | Today | Told in full | Parts | File |
|---|---|---|---|---|
| Event at the Centre (187) | about 320 words | 1,200 to 1,800 | 6 to 10 | `story` in `content/events/<n>/<id>.json` |
| Story from a state (168) | about 300 | 900 to 1,500 | 5 to 8 | the same |
| Person on 10 or more event pages (58) | a profile of about 75 words, 105 people also have a life of about 460 | 1,500 to 2,200 | 6 to 10 | `story` in `content/lives/<id>.json` |
| Person on 4 to 9 (72) | the same | 900 to 1,400 | 5 to 8 | the same |
| Person on 3 or fewer (178) | the same | 500 to 900 | 3 to 6 | the same |
| Chapter page (13) | about 380 | 2,500 to 3,500 | 8 to 12 | `story` in `content/chapters/<n>.json` |
| Group (20) | nothing | 800 to 1,500 about the group itself, and 40 to 100 for each of its events | by chapters | `content/groups/<id>.json`, see [CONTRIBUTING.md](CONTRIBUTING.md) |

The full story **replaces** the short one in the same place. There is no short and long version side by side: the brief one is already in the tab Events. A finished piece gets `"full"` with the day in its file, like `"full": "2026-12-30"`. That mark is the progress list, and it tells the check which lengths count. Where [CONTRIBUTING.md](CONTRIBUTING.md) still gives a shorter length, this file counts.

**How much does it matter?** The owner wants every event told “with relevance and importance”, and longer “if it is that important”. So the weight of an event decides where it lies in its range. One that turned the way of the whole country, or of a state for good, may have up to 3,000 words in 14 parts, and so may the life of a person who did that. The file then says why: `"long": "the reason in one sentence"`. It needs the facts for it, about 100 for 3,000 words.

**Is there too little to know?** Then the story stays shorter, down to 500 words for an event and 300 for a person, and the file gets `"thin": "what was looked for and not found"`. A short true story is finished work. A stretched one is not.

**Events.** Reports of the time (`news`) stand at a part of the story, by its number (`at`). When the parts change, give each report its new number. For an event that still goes on, say up to which day the page tells it.

**People.** A whole life, not only the years in politics: where they came from, what made them, what they did in each event of this site (link it), what they got wrong as well as right, how it ended, what remains. Rule 8 of the policy holds: no private life unless it decided a public matter. `know`, `remains` and `read` stay as [CONTRIBUTING.md](CONTRIBUTING.md) describes them; `read` may be empty. After a new life, move the name to the list “Written here” in [docs/LIFE_STORIES.md](docs/LIFE_STORIES.md).

**Chapter pages** come last in their chapter and are written from its finished events. They show how one thing led to the next. They link every event once, and bring no fact that no event page has, except for the background.

## 4. Facts

**What you remember is not a source.** It only tells you where to look. Every fact, hour, number, motive and quote comes from a page that you opened for this piece and that you name in `s`.

1. Begin with the sources that the page already has, then search for more. For an event, open at least five that say something, and at least three that are not Wikipedia, among them a newspaper of the time, a first-hand document or a study. For a person or a group at least three, one of them not Wikipedia. Some pages will not open or give nothing useful, so expect to try more.
2. Ask the fetch tool for “every concrete fact as numbered lines in order of time, with names, dates, hours, numbers, and quotes word for word”. Its answer is a summary made by a program and can be wrong. For each quote, each number of dead, each charge against somebody, ask again for the exact sentence. A long page may need a second call for its end.
   Better than any summary is **the text itself**. Many pages can be loaded with `curl` and searched with `grep`: Wikipedia, the full text of old books and papers on archive.org (`https://archive.org/stream/<id>/<file>_djvu.txt`), history.state.gov, the archive of TIME, mkgandhi.org, marxists.org. Machine-read text has mistakes, so check names and numbers in the picture of the page or in a second source.
3. Write the facts into the work file (section 5), numbered, each with its source. About 50 facts carry 1,200 words. With 20 facts, write 500.
4. **Sources differ?** Print both numbers and say whose they are, as rule 1 of the policy says. If one is clearly better (a court, a count, a study with documents), say why. If only one side claims it, it does not belong in the story. The page has **Still disputed** for open questions.
5. A source of one camp never stands alone under a disputed fact.
6. **A quote** is word for word, short, with the speaker, and from a page you opened. No quote found, no quote.
7. Use your own words. Do not copy or lightly reword the sentences of a source.
8. Never write what somebody thought or felt, what the weather was, or what “must have” happened, unless a source says it.
9. If a new fact contradicts another page of this site, settle it at the source and correct every place: `facts`, `oneLine`, `content/synopses/`, the state, the life, the chapter. Name it in [Changes.md](Changes.md). The answers of the Left and the Right may not contradict the story, so read them once at the end.

A new source goes into `content/sources.json` once, with its mark (`fact`, `news`, `primary`, `study`, `left`, `right`). Look for its address there first; there are almost 5,800.

## 5. One piece, step by step

1. **Claim it:** `python3 tools/next_story.py claim <piece>`. It makes the work file `work/<piece>.md` with the day, the branch and the word `facts`, and brings “Where it stands now” up to date. Commit, push. If the push is refused, somebody else was faster: pull, and take the next piece. A claim whose last commit is older than a day may be taken over, with the facts in it.
2. **Read the old page** with `python3 tools/next_story.py show <piece>`. It gives the story, the sources with their addresses, and the other pages about it.
3. **Collect the facts** in the work file. Commit, push.
4. **Write the English.** The story takes no side. The check refuses “the Left”, “the Right” and “both sides” in it: name the party or the people instead. Link each person and each event at the first mention only. Do not link somebody from a later time in an early chapter, because the list of people sorts everybody by the chapter in which a story first links them. Curly quotes only.
5. **Take a second look, sentence by sentence.** Put the number of the fact behind every sentence of your draft. What has no number goes out, however well it sounds. When this guide was tried on one event, about half of the paragraphs held a detail that no opened source had: “argued through the night”, “the trams and the shops stood still”. They were invented without noticing.
6. **Write the Kannada at once.** The check fails while the two languages have different parts, so a piece is finished only in both. `python3 tools/translate.py again kn events/<piece> FILE` (or `lives/<id>`, `chapters/<n>`, `groups/<id>`) writes the lines that did not change into FILE, with their old translation, and prints the new ones. Add those to FILE in Kannada, then `put`. A file that has no Kannada yet begins with `show`.
7. **Set the mark and check.** `done` puts the day into both languages and takes the work file away. `make_lists.py` brings “Where it stands now” up to date.

   ```sh
   python3 tools/next_story.py done <piece>
   python3 tools/make_lists.py
   python3 tools/check_content.py | grep -E "<id>|errors,"
   node tools/test_search.mjs && node tools/test_update.mjs
   ```

8. **Save:** commit, push. One commit for each finished piece, with its name.

Save after steps 3, 4 and 6 as well, and write the word that says where you are (`facts`, `english`, `kannada`) into the second line of the work file. On the branch the check may fail in between. When the usage runs out in the middle, nothing is lost, and the next session goes on from that word. Do not begin a piece that will not fit into what is left; collect facts for the next one instead.

**Save usage:** never print a whole content file, a whole check or the whole search index. Fetch a page once and keep its facts.

## 6. Groups

The owner wants only groups that were “important and relevant for many years” or “very influencing”, and those “much more”, with “almost all events”.

**Who gets a page:** a party or organisation that shaped the country, or ruled or moved a state, for about twenty years or longer, or that turned its course once and for all. It must act in the stories of this site, not only comment on them. A smaller group gets no page. It is explained in half a line where it appears.

**The list** (behind each name the number of event pages today whose story or days name it):

- *In the whole country:* the Congress (191), the BJP (127), the CPI(M) (53), the RSS (43), the CPI (36), the Bharatiya Jana Sangh (31), the Muslim League (21), the Janata Party (19), the Hindu Mahasabha (13), the Naxalites and Maoists (13), the Socialists from the Congress Socialist Party on (12), the Janata Dal and its heirs (9), the VHP with the Bajrang Dal (8), the Swatantra Party (7), the parties of Ambedkar and the BSP (3).
- *In a state:* the Dravidian movement with DMK and AIADMK (17), the Akali Dal (15), the Shiv Sena (6), the National Conference (5), the Trinamool Congress (5).

Only the owner adds or strikes a name.

**What a page holds:**

- the beginning: who founded it, when, against what, and what it wanted;
- **its way through the chapters:** for each chapter a part with the events in which it acted, linked, and what the group did there and why. Nearly every event of the group is told here;
- `events`: the few that the text leaves out, each with one or two sentences and its link, so that none is missing;
- its splits, its leaders (linked), where it was strong, how it changed its mind;
- where it stands today, and one answer each on how the Left and how the Right see it, equally long.

A page grows with the chapters: when chapter 3 is done, each group gets its part for 1950 to 1964. The page says up to which year it is told. Write the part from the finished events of that chapter, and use their sources.

## 7. What the preparation built

- `tools/next_story.py`: the pieces in their order, `claim`, `show` (the old story, its sources, and what the other pages say about it), `done`, and `read` (a finished piece as plain text, for the pull request). The lengths of section 3 stand at its top.
- `tools/check_content.py`: the lengths, the paragraphs and the number of sources for everything with `full`. It names the events of a group that its page leaves out. It also fails when “Where it stands now” is older than the files.
- `tools/translate.py again`: keeps the Kannada of every English line that has not changed.
- `tools/bring_main.py`: brings the newest `main` into a branch while two sessions write (section 8).
- On the page: a story of more than six parts begins with a list of them.
- The groups: `tools/groups.json` is the list, `content/groups/<id>.json` a page, `#group-<id>` its address, `{#group-congress|the Congress}` a link to it. The tab People shows the groups that have a page. How a file is made is in [CONTRIBUTING.md](CONTRIBUTING.md).
- `content/sources/`: every page loads only the sources of its chapter, 40 to 170 KB instead of 1.35 MB.

## 8. The order, and who does what

The preparation (pull request 13) and three samples (pull request 14: Quit India, P. C. Joshi, the Muslim League in Chapters 1 and 2) are done, and the owner has judged them (section 10). Since 31 December 2026 the work has parts, and two sessions can write at the same time:

| Part | Pieces | Order | Branch |
|---|---|---|---|
| **Events** | 355 | chapter by chapter, in each first the events at the Centre, then the stories from the states | `claude/blissful-mayer-udr1ch` |
| **People** | 308 | chapter by chapter the people whom the site first meets there (`first` in `content/list.json`), those with the most event pages first. People without a `first` come with Chapter 13 | its session writes the name here |
| **Groups and chapter pages** | 151 | the part of each group in a chapter, then the page of that chapter, once all its events are told in full | the owner has not said yet who writes them |

How far each chapter is stands in “Where it stands now”. No other list is kept.

**So that the two do not get in each other’s way:**

- The events session writes in `content/events/`, the people session in `content/lives/`. Whoever finds a wrong fact on a page of the other part corrects that one fact and names it in [Changes.md](Changes.md), as rule 9 of section 4 says.
- Each part has its own branch and its own pull requests, begun from `main` and never from the branch of the other.
- An event links people and a life links events as always, whether the other page is told in full already or not.
- When something of the other part has gone live, bring it in with `python3 tools/bring_main.py`. It makes the made files again, keeps the new sources of both, and names what is left to settle by hand. For a page the version of the session whose part it is counts. In [Changes.md](Changes.md) both entries stay, and the later one takes the next number.
- If two sessions ever work on the same part, they share its branch, and the claims keep them apart.

## 9. Branch, pull request, merge

- Each part of section 8 has one branch and, for each chapter, one pull request. Open it with the first finished piece and keep a list of the finished ones in it. When it is merged, begin the next one from the new `main`.
- `main` is the live site. **Merge only when the owner says so for that pull request.** He may want it after some pieces already; every finished piece can go live. No open claim and no error may be left then. Every merge makes returning readers load the whole site again, so do not ask for one after each piece.
- For each pull request one entry at the top of [Changes.md](Changes.md): a new version, which pieces are told in full, which facts were corrected on other pages, what was not found. Bring [PENDING_WORK.md](PENDING_WORK.md) up to date in the same pull request.
- Before a merge, run `node tools/test_app.mjs` too, where a browser is installed. It opens every page in both languages. Its parts can run side by side (`node tools/test_app.mjs pages`, `node tools/test_app.mjs story news` and so on), then it takes about a minute and a half.
- After a merge, look at two or three of the new pages on the live site, at the width of a laptop and of a phone, in both languages.
- Tell the owner in a few plain sentences: what is finished, what comes next, and whether something waits for him.

## 10. How big it is, and what the owner said

An estimate from counting the site and from one event tried out, not a promise:

| Kind | Pieces | English words in the end | Tokens, both languages |
|---|---|---|---|
| Events | 355 | 480,000 | 25 to 35 million |
| People | 308 | 315,000 | 12 to 18 million |
| Groups | about 130 parts on 20 pages | 57,000 | 3 to 5 million |
| Chapter pages | 13 | 39,000 | 1 to 2 million |
| Preparation and samples | | | about 0.5 million |
| **Together** | **about 800** | **about 890,000** (before that 185,000) | **40 to 60 million** |

Corrected after the three samples, which cost about twice what was first thought (20 to 30 million for everything). An event with a full story takes about 70,000 to 100,000 tokens instead of 30,000 to 45,000. The reasons: 25 to 30 pages have to be opened for one good story, and Kannada takes several times as many tokens as English. No session here can see an exact count, so these are guesses from the amount of text. What a long session reads again from its own memory comes on top. A short event, a person on few pages and the part of a group cost much less than the samples.

What the owner decided:

- 30 December 2026: groups are parties and organisations, only the important ones, with almost all their events.
- 31 December 2026, about the three samples: their length and their tone are right, and Chapter 1 begins. They are the measure for every piece that follows.
- 31 December 2026: one session works through all events, each as long as its relevance and importance ask for, the most important ones longer than the samples. A second session can tell the people at the same time, on a branch of its own.
