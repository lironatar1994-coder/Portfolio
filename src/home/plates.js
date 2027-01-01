// The quiet cover of a site: its photograph, its typeface and the colour of its own wall, with room to write on. The
// hero asks its two questions here (blank.js), and the page is built with the first one already in place.
export const PLATES = {
  stay: { top: '#33435f', ink: '#fbf2e2', font: ["'David Libre'", 400], at: '18% 50%', say: 'צימר' },
  food: { top: '#56646a', ink: '#fff6e8', font: ["'Suez One'", 400], at: '8% 50%', say: 'מאפייה' },
  auto: { top: '#12100e', ink: '#f6efe9', font: ["'Secular One'", 400], at: '21% 50%', say: 'מוסך' },
  shop: { top: '#dcd2c8', ink: '#17369b', font: ["'David Libre'", 700], at: '21% 50%', say: 'קרמיקה' },
  events: { top: '#3d4d74', ink: '#ffe2b4', font: ["'Secular One'", 400], at: '46% 50%', say: 'גן אירועים' },
  beauty: { top: '#c9b499', ink: '#37132e', font: ["'Bellefair'", 400], at: '22% 50%', say: 'קוסמטיקה' },
  estate: { top: '#3a5172', ink: '#fffaf5', font: ["'Alef'", 700], at: '26% 50%', say: 'תיווך' },
  build: { top: '#cfc2b2', ink: '#7c2410', font: ["'Karantina'", 700], at: '38% 50%', say: 'קבלן שיפוצים' },
  fit: { top: '#28211b', ink: '#d9ff3d', font: ["'Rubik'", 700], at: '24% 50%', say: 'חדר כושר' },
  law: { top: '#b9a086', ink: '#13231c', font: ["'Frank Ruhl Libre'", 700], at: '30% 50%', say: 'עורך דין' },
  clinic: { top: '#cab69b', ink: '#1d4038', font: ["'Varela Round'", 400], at: '36% 50%', say: 'קליניקה' },
  service: { top: '#e9d8bf', ink: '#0b1433', font: ["'Rubik'", 700], at: '20% 50%', say: 'חשמלאי' },
};
export const WORDS = { name: 'מה שם העסק?', field: 'מה התחום?', ghost: 'כתבו כאן', making: 'בונים את האתר של' };

/** One cover. Its words are pictures of the real fields, which lie on top of it and are what a screen reader meets. */
/** The picture of a cover: a field's wide photograph, or on a phone the portrait a trade was given. */
export const plateArt = (id, big) => `/images/gen/${id}-${!big && PLATES[id].art ? 'art' : 'hero'}${big ? '' : '-800'}.webp`;
export const plateHtml = (id, { first = false, big = false } = {}) => {
  const p = PLATES[id];
  return `<div class="plate${p.art ? ` is-art is-${p.art}` : ''}" data-field="${id}" style="--top:${p.top};--ink:${p.ink};--pf:${p.font[0]};--pw:${p.font[1]}" aria-hidden="true">${first ? `<picture><source media="(min-width:900px)" srcset="/images/gen/${id}-hero.webp">` : ''}<img src="${plateArt(id, big)}" width="1600" height="1067" style="object-position:${p.at}" alt=""${first ? ' fetchpriority="high"' : ''}>${first ? '</picture>' : ''}<p class="pl-q pl-q1">${WORDS.name}</p><p class="pl-q pl-q2">${WORDS.field}</p><b class="pl-w pl-name is-ghost"><i></i><span>${WORDS.ghost}</span></b><b class="pl-w pl-field is-ghost"><i></i><span>למשל ${p.say}</span></b></div>`;
};
