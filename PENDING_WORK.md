# Pending work: read this first

For the next person or session that continues Bharatha Darshana. Finished work is in [Changes.md](Changes.md). When something here is done, delete it here and say so there.

Last updated: 22 December 2026.

## 1. What the owner wants

1. The complete political story of India from **1942 to 2026**, not from independence.
2. History looked at **from both ends**: the narrative of the Left and of the Right, over the same facts.
3. The **Left / Right switch first** in the top bar, and the theme and device settings right beside it.
4. **Laptop and Android layouts, and an automatic one.**
5. One chapter at a time: the owner approves a chapter, then gives directions for the next.

## 2. Where things stand

Chapter 1 (1942–1947) is written and waits for the owner's approval. The engine is complete for reading: switch, three themes, three layouts, five text sizes, sources, people, listen, share, print, offline.

## 3. Questions for the owner

- **Languages.** Only English exists. Hindi, Kannada and others are possible. Which ones, and now or after more chapters?
- **Reports.** "Report a problem" opens a GitHub form, which needs a GitHub account. The older project Itihāsa sends reports to an email inbox instead. Should this site use the same inbox?
- **Length.** Is the depth of Chapter 1 right for the chapters to come?

## 4. To do

### Chapters

| | Years | Working title |
|---|---|---|
| 2 | 1947–1950 | Making the Union |
| 3 | 1950–1964 | Nehru's India |
| 4 | 1964–1975 | From Shastri to Indira |
| 5 | 1975–1977 | The Emergency |
| 6 | 1977–1984 | Janata, Punjab and Blue Star |
| 7 | 1984–1989 | The Rajiv years |
| 8 | 1989–1998 | Mandal, Mandir, Market |
| 9 | 1998–2004 | The Vajpayee years |
| 10 | 2004–2014 | The UPA decade |
| 11 | 2014–2019 | Modi's first term |
| 12 | 2019–2026 | Modi's second and third terms |

From about 1984 on, most people in the story are alive and some cases are still in court. Follow rule 7 of the [editorial policy](docs/EDITORIAL_POLICY.md).

### Chapter 1

- A historian from each side should read it.
- Most dates and numbers rest on Wikipedia articles. Replace them with books, archives and studies where possible.
- Eight people have no picture yet: Cripps, Tara Singh, Suhrawardy, Fazlul Huq, Khizar Tiwana, P. C. Joshi, Moonje and N. C. Chatterjee. Use only pictures with a clear free licence.

### Features that can come later

- Search
- A menu for languages
- A timeline across all chapters, with the two headlines for each year
- A page that follows one question (Kashmir, reservation, secularism, land) through all chapters
- A short word list: dominion, dewan, premier, princely state

### Small things in the code

- The links "Chapter 1" in the menu and in the phone's bottom bar are fixed (`MENU` in `assets/js/main.js`). With a second chapter they should open the chapter that was read last.
- The heading "The twelve events" (`ch.events` in `content/i18n/en.json`), "the five years" and "Three tests of these years" are written for Chapter 1. Move them into the chapter file when Chapter 2 needs its own.
