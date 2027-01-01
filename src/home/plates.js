// What the first screen needs to know about a field before its site is there: the colour of its wall and its ink, its
// typeface, and a word to show as an example. The hero asks its two questions in it (blank.js) and dyes the rope with it.
export const PLATES = {
  stay: { top: '#33435f', ink: '#fbf2e2', font: ["'David Libre'", 400], say: 'צימר' },
  food: { top: '#56646a', ink: '#fff6e8', font: ["'Suez One'", 400], say: 'מאפייה' },
  auto: { top: '#12100e', ink: '#f6efe9', font: ["'Secular One'", 400], say: 'מוסך' },
  shop: { top: '#dcd2c8', ink: '#17369b', font: ["'David Libre'", 700], say: 'קרמיקה' },
  events: { top: '#3d4d74', ink: '#ffe2b4', font: ["'Secular One'", 400], say: 'גן אירועים' },
  beauty: { top: '#c9b499', ink: '#37132e', font: ["'Bellefair'", 400], say: 'קוסמטיקה' },
  estate: { top: '#3a5172', ink: '#fffaf5', font: ["'Alef'", 700], say: 'תיווך' },
  build: { top: '#cfc2b2', ink: '#7c2410', font: ["'Karantina'", 700], say: 'קבלן שיפוצים' },
  fit: { top: '#28211b', ink: '#d9ff3d', font: ["'Rubik'", 700], say: 'חדר כושר' },
  law: { top: '#b9a086', ink: '#13231c', font: ["'Frank Ruhl Libre'", 700], say: 'עורך דין' },
  clinic: { top: '#cab69b', ink: '#1d4038', font: ["'Varela Round'", 400], say: 'קליניקה' },
  service: { top: '#e9d8bf', ink: '#0b1433', font: ["'Rubik'", 700], say: 'חשמלאי' },
};
export const WORDS = { name: 'מה שם העסק שלכם?', field: 'מה התחום?', ghost: 'כתבו כאן', making: 'בונים את האתר של' };

/** The written words. They are pictures of the real fields, which lie on top of them and are what a screen reader meets. */
export const plateHtml = id => `<div class="plate" data-field="${id}" aria-hidden="true"><p class="pl-q pl-q1">${WORDS.name}</p><p class="pl-q pl-q2">${WORDS.field}</p><b class="pl-w pl-name is-ghost"><i></i><span>${WORDS.ghost}</span></b><b class="pl-w pl-field is-ghost"><i></i><span>למשל ${PLATES[id].say}</span></b></div>`;
