# Pending work: read this first

For the next person or session that continues Bharatha Darshana. Finished work is in [Changes.md](Changes.md). When something here is done, delete it here and say so there.

Last updated: 25 December 2026.

## 1. What the owner wants

1. The complete political story of India from **1942 to 2026**, not from independence.
2. History looked at **from both ends**: the narrative of the Left and of the Right, over the same facts.
3. **The story first.** Nothing about Left and Right when the app opens. Every event is told completely, with facts, news and numbers. Only below that comes the choice: Left, Right or both. (This replaces the first wish, a Left/Right switch in the top bar.)
4. **Laptop and Android layouts, and an automatic one.**
5. One chapter at a time: the owner approves a chapter, then gives directions for the next.
6. **Names behind every answer.** Each Left and Right answer says which prominent leader or writer held that view. If a leader can be found for both sides, both are named.
7. **The Centre and the states.** Every state has a page, and prominent stories get the full treatment from both sides. The owner will say later which states need more.

## 2. Where things stand

Chapter 1 (1942–1947) is written: twelve events at the Centre and seven stories from the states. The owner likes the format and the depth.

Chapter 2 (1947–1950) is written: thirteen events at the Centre and ten stories from the states.

Chapter 3 (1950–1964) is written: thirteen events at the Centre and eleven stories from the states (Madras 1953, Andhra 1955, Madhya Pradesh 1956, Kerala 1959, West Bengal 1959, Bombay 1960, Assam 1960, Jabalpur 1961, Punjab 1961, Goa 1961, Nagaland 1963). It is open since version 0.6.

Every one of these 66 pages, and every chapter page, opens with a story of its own that takes no side. Newspaper reports of the time stand inside all of these stories but one (Ayodhya 1949). All 36 states and union territories have facts for each of the three chapters.

New work goes on a branch of its own and is merged to `main`, which is the live site, whenever a piece is finished and tested.

The engine is complete for reading: switch, three themes, three layouts, five text sizes, sources, people, states, listen, share, print, offline.

## 3. Questions for the owner

- **Languages.** Only English exists. Hindi, Kannada and others are possible. Which ones, and now or after more chapters?
- **Reports.** "Report a problem" opens a GitHub form, which needs a GitHub account. The older project Itihāsa sends reports to an email inbox instead. Should this site use the same inbox?
- **States.** Which states should get more full stories?
- **Look.** Is the new order right (story, numbers, days, then the two sides)? What else should change: colours, letters, the home page?

## 4. To do

### Chapters

| | Years | Working title |
|---|---|---|
| 4 | 1964–1975 | From Shastri to Indira |
| 5 | 1975–1977 | The Emergency |
| 6 | 1977–1984 | Janata, Punjab and Blue Star |
| 7 | 1984–1989 | The Rajiv years |
| 8 | 1989–1998 | Mandal, Mandir, Market |
| 9 | 1998–2004 | The Vajpayee years |
| 10 | 2004–2014 | The UPA decade |
| 11 | 2014–2019 | Modi's first term |
| 12 | 2019–2026 | Modi's second and third terms |

From about 1984 on, most people in the story are alive and some cases are still in court. Follow rule 8 of the [editorial policy](docs/EDITORIAL_POLICY.md).

### Chapter 4 (open, still being written)

Chapter 4 carries `"growing": true` in `content/index.json`. That shows the note “Still being written” on the chapter page and on the home page. Take it out when all stories are in.

Finished: the Mizo Hills 1966, Hindi 1965, Bastar 1966, the war of 1965, hunger 1966, the Shiv Sena 1966, the cow march of 1966, Kerala 1967 to 1970, Tamil Nadu 1967, the election of 1967, Haryana 1967, Naxalbari 1967, the new seeds 1968, West Bengal 1967 to 1970, the banks and the split of the Congress 1969, Telangana 1969 to 1973, “Garibi hatao” 1971, Ahmedabad 1969, Meghalaya 1970 and 1972, the war for Bangladesh 1971, Sikkim 1973 to 1975, the princes 1971, Chipko 1973 to 1981, Simla 1972, Nav Nirman 1974, the judges of 1973, the railway strike of 1974, The Kashmir accord 1975, the nuclear test at Pokhran 1974, the movement of Jayaprakash Narayan 1974 to 1975. Finished too: the chapter page and the facts for all 36 states.

Next, in this order:

1. Views from each side for George Fernandes and Vijaya Raje Scindia, and what the DMK said about the American wheat (one empty cell in the table).
2. From the states: Karnataka.

### Chapter 3

All planned stories are written.

Also: the position of the Republican Party on joint farming (one empty cell in the table of the chapter page), and pictures for people who have none.

### Chapters 1 to 3

- A historian from each side should read them.
- More stories from the states for 1947–1950: Tripura, Nagaland, Gujarat (Junagadh and Saurashtra).
- Most dates and numbers rest on Wikipedia articles. Replace them with books, archives and studies where possible.
- 100 of the 173 people have no picture yet. Use only pictures with a clear free licence, whose own title names the person.
- The people pages of some state leaders show no view from the Left or the Right, because no source was found.

### News of the time

All reports in Chapters 1 and 2 come from one paper, The Bombay Chronicle, because its issues from 1942 to 1950 are free to read in the Internet Archive. Chapter 3 adds The Economic Weekly of Bombay and TIME of New York for the years in which no free issue of the Chronicle was found. What is missing:

- A report on the night of 22 December 1949 in Ayodhya. None was found in the Chronicle.
- Other papers of those years, so that not only a paper near the Congress speaks: Dawn, People's War, Organiser, the papers of Madras, Lahore and Calcutta.
- Papers after 1950. Of the Chronicle only weekly issues of 1951–1953 and 1956–1958 were found.
- Some archives (Papers Past, the New York Times, NLB Singapore) do not allow programs to read them. A person can.

### Features that can come later

- Search
- A menu for languages
- A timeline across all chapters, with the two headlines for each year
- A page that follows one question (Kashmir, reservation, secularism, land) through all chapters
- A short word list: dominion, dewan, premier, princely state

### Small things in the code

- "Story" in the menu opens the home page. It could remember the chapter that was read last.
