// One picture for each chapter, for the overview on the start page. Drawn here like the other icons, in the ink of the page.
// They show things, not opinions: no sign of a party, and never the red or the saffron of the two sides.
// .t is a tinted area, everything else is a line.
const PICTURES = {
  // Quit India to Partition: the crown, cracked through the middle
  1: `<path class="t" d="M9 20l11 11 9-17 2 9-4 8 5 6-3 7H15z"/><path class="t" d="M55 20 44 31l-9-14-1 7-3 7 5 6-3 7h16z"/>
      <path d="M29 14 20 31 9 20l6 24h14l3-7-5-6 4-8zM35 17l9 14 11-11-6 24H33l3-7-5-6 3-7zM15 51h13M33 51h16"/><circle cx="8" cy="16" r="2.4"/><circle cx="56" cy="16" r="2.4"/>`,
  // Making the Union: the last piece goes in
  2: `<path class="t" d="M35 8h21v21h-8a4.5 4.5 0 1 1-5 0h-8v-8a4.5 4.5 0 1 1 0-5z"/><path d="M35 8h21v21h-8a4.5 4.5 0 1 1-5 0h-8v-8a4.5 4.5 0 1 1 0-5z"/>
      <path d="M8 14h21v8a4.5 4.5 0 1 0 0 5v8h8a4.5 4.5 0 1 0 5 0h8v21H8zM8 35h8a4.5 4.5 0 1 0 5 0h8M29 35v8a4.5 4.5 0 1 1 0 5v8"/>`,
  // Nehru's India: the rose he wore in his buttonhole
  3: `<path class="t" d="M20 18c1-6 6-10 12-10s11 4 12 11l3 0c1 11-5 18-15 18S16 30 17 19z"/>
      <path d="M17 19c-1 11 5 18 15 18s16-7 15-18c-5 0-9 2-12 6-4-7-10-8-18-6z"/><path d="M20 18c1-6 6-10 12-10s11 4 12 11"/><path d="M26 19c0-4 3-6 6-6s6 2 6 5-2 5-5 5"/>
      <path d="M32 37v21"/><path class="t" d="M32 53c1-7 7-10 15-9-1 7-7 11-15 9z"/><path d="M32 53c1-7 7-10 15-9-1 7-7 11-15 9zM32 48c-1-5-6-8-13-7 1 6 6 9 13 7z"/>`,
  // From Shastri to Indira: wheat, from the years of hunger to the Green Revolution
  4: `<path class="t" d="M32 5c5 5 5 10 0 15-5-5-5-10 0-15zM32 26c0-7 4-10 11-10 0 7-4 11-11 10zM32 26c0-7-4-10-11-10 0 7 4 11 11 10zM32 37c0-7 4-10 11-10 0 7-4 11-11 10zM32 37c0-7-4-10-11-10 0 7 4 11 11 10z"/>
      <path d="M32 5c5 5 5 10 0 15-5-5-5-10 0-15zM32 26c0-7 4-10 11-10 0 7-4 11-11 10zM32 26c0-7-4-10-11-10 0 7 4 11 11 10zM32 37c0-7 4-10 11-10 0 7-4 11-11 10zM32 37c0-7-4-10-11-10 0 7 4 11 11 10zM32 20v39M32 56c2-8 8-13 17-14M32 56c-2-8-8-13-17-14"/>`,
  // The Emergency: a barred window
  5: `<path class="t" d="M14 55V26a18 18 0 0 1 36 0v29z"/><path d="M14 55V26a18 18 0 0 1 36 0v29M8 55h48M23 11v44M32 8v47M41 11v44M14 34h36"/>`,
  // Janata (the people), Punjab and Blue Star
  6: `<path class="t" d="m32 5 3.5 7.2 7.9 1.1-5.7 5.5 1.4 7.900L32 23l-7.1 3.7 1.4-7.9-5.7-5.5 7.9-1.100z"/><path d="m32 5 3.5 7.2 7.9 1.1-5.7 5.5 1.4 7.900L32 23l-7.1 3.7 1.4-7.9-5.7-5.5 7.9-1.100z"/>
      <circle cx="32" cy="38" r="5"/><path d="M21 58c0-7 4-11 11-11s11 4 11 11"/><circle cx="14" cy="36" r="4.3"/><path d="M5 54c0-6 3-10 9-10 3 0 5 1 7 3"/><circle cx="50" cy="36" r="4.3"/><path d="M59 54c0-6-3-10-9-10-3 0-5 1-7 3"/>`,
  // The Rajiv years: the computer arrives
  7: `<path class="t" d="M17 14h30v20H17z"/><path d="M11 8h42v32H11zM17 14h30v20H17zM26 40l-2 6h16l-2-6M8 57l4-11h40l4 11zM17 51h30M22 20l4 4-4 4M30 28h7"/>`,
  // Mandal (the queue for a post), Mandir, Market
  8: `<path class="t" d="M24 56V32c0-9 4-13 5-19h6c1 6 5 10 5 19v24z"/><path d="M24 56V32c0-9 4-13 5-19h6c1 6 5 10 5 19v24M24 34h16M26 25h12M27 13h10M32 13V4h6M28.5 56V45a3.5 3.5 0 0 1 7 0v11M4 56h56"/>
      <circle cx="11" cy="34" r="4"/><path d="M4 50v-3c0-4 3-6 7-6s7 2 7 6v3"/><circle cx="53" cy="42" r="7.5"/><path d="M50 38.500h6M50 41.500h6M51 38.500c5 0 5 5 0 5l3.5 3"/>`,
  // The Vajpayee years: the heights of Kargil
  9: `<path class="t" d="m26 20 8 12-5 3-4-3-5 4-4-2z"/><path d="M4 54 26 20l22 34M37 37l7-10 16 27M4 54h56M16 35l4 2 5-4 4 3 6-4M26 20V6"/><path class="t" d="M26 6h13l-4 4 4 4H26z"/><path d="M26 6h13l-4 4 4 4H26"/>`,
  // The UPA decade: papers that anyone may ask for, and what was found in them
  10: `<path d="M46 25V16L36 6H12v50h19M36 6v10h10M19 22h14M19 30h9M19 38h6"/><circle class="t" cx="41" cy="39" r="11"/><circle cx="41" cy="39" r="11"/><path d="m49 47 9 10M37 39l3 3 5-6"/>`,
  // Modi's first term: the banknotes of November 2016
  11: `<path d="M12 18v-6h46v28h-6"/><path class="t" d="M6 20h44v28H6z"/><path d="M6 20h44v28H6z"/><circle cx="28" cy="34" r="9.5"/><path d="M24 29.500h8M24 33.500h8M25.5 29.500c6.5 0 6.5 7 0 7l5 4M12 26v0M44 42v0M12 42v0M44 26v0"/>`,
  // Modi's second term: the new Parliament
  12: `<path class="t" d="M6 28h52v22H6z"/><path d="M4 56h56M6 50h52M6 28h52v22M6 50V28M4 28l9-8h38l9 8M14 28v22M22 28v22M42 28v22M50 28v22M28 50V38a4 4 0 0 1 8 0v12M25 20l2-6h10l2 6M32 14V6"/>`,
  // Modi's third term: the vote, and the quarrel about who is on the list
  13: `<path class="t" d="M9 32h46v24H9z"/><path d="M9 32h46v24H9zM9 32l6-9h6M55 32l-6-9h-6M25 32h14M21 32V7h22v25M27 18l4 4 7-8"/><path d="M26 44h12"/>`,
};
export const chapterIcon = (n) => `<svg class="ch-pic" viewBox="0 0 64 64" aria-hidden="true">${PICTURES[n] || PICTURES[13]}</svg>`;
