// What the homepage says about real projects. Every claim here was checked against the live site or the project's own
// source on 22.12.2026. `tag` says honestly whose project it is: a client's, the studio's own, or a demo.
// Never add results, user counts, testimonials or income: none of them has been measured.

export const clients = [
  {
    slug: 'reuven', cap: ['#0f55bd', '#ffffff'], name: 'דפוס ראובן', tag: 'לקוח, בני ברק', url: 'https://www.dfusreuven.co.il/', domain: 'dfusreuven.co.il',
    line: 'מעצבים לבד, ומזמינים. כמעט 300 מוצרים.',
    points: [
      ['כמעט 300 מוצרים', 'ב־18 קטגוריות, לכל אחד עמוד ומחיר שמשתנה לפי הכמות.'],
      ['עורך הזמנות לחתונה', 'שבעה סגנונות נוסח, שמונה עיצובים, והתאריך העברי נכתב לבד.'],
      ['מה שרואים זה מה שמודפס', 'אותו מנוע מצייר את התצוגה ואת הקובץ שמגיע לבית הדפוס.'],
      ['ומאחורי הקלעים', 'ניהול הזמנות, סקיצות לאישור הלקוח ודף עבודה לכל ספק.'],
    ],
  },
  {
    slug: 'koral', cap: ['#1b0f24', '#f7f1e8'], name: 'קורל אירועים', tag: 'לקוחה', url: 'https://lawebs.co.il/Koralevents', domain: 'lawebs.co.il/Koralevents',
    line: 'ערבי נשים, והרשמה ישר מהטלפון.',
    text: 'נרשמים בשם ובטלפון, המקומות נספרים לבד, וכשהאולם מתמלא נפתחת רשימת המתנה. בכניסה סורקים כרטיס אישי עם קוד QR ישר מהטלפון.',
  },
  {
    slug: 'miryam', cap: ['#f3e2da', '#2b1f1a'], name: 'מרים זליג', tag: 'לקוחה', url: 'https://miryamzelig.co.il/', domain: 'miryamzelig.co.il',
    line: 'מאפרת כלות. העבודות מדברות.',
    text: 'גלריה, לפני ואחרי, ותשובות לשאלות שכלה שואלת. משם הודעה אחת לבדיקת תאריך פנוי.',
  },
  {
    slug: 'pinhas', cap: ['#14110c', '#f0dcae'], name: 'עו״ד פנחס רצון', tag: 'לקוח, פתח תקווה', url: 'https://pinhasratzon.co.il/', domain: 'pinhasratzon.co.il',
    line: 'משרד עורכי דין. ברור מהמשפט הראשון.',
    text: 'עמוד נפרד לכל אחד משישה תחומי עיסוק, מסודרים לפי מה שהלקוח צריך: נכס, או משפחה וירושה. בשפה פשוטה, בלי לחץ ובלי חלונות קופצים.',
  },
];

export const products = [
  {
    slug: 'shay', brief: 'משחק לשני שחקנים, ישר בדפדפן.', act: 'לשחק', name: 'SHAY', tag: 'משחק של הסטודיו, בפיתוח', url: 'https://lawebs.co.il/shay/', kind: 'משחק תלת־ממד בדפדפן',
    text: 'ארבעה לוחמים, ארבעה פרקים ומשחק לשניים דרך האינטרנט. נפתח בקישור, בלי להתקין כלום. מי שבונה את זה יודע לבנות גם את המערכת שלכם.',
  },
  {
    slug: 'bestpresent', brief: 'אתר מתנה שכל אחד בונה לבד.', name: 'BestPresent', tag: 'מוצר של הסטודיו', url: 'https://bestpresent.co.il/', kind: 'בונה אתרי מתנה',
    text: 'בוחרים למי, מחליפים מילים ותמונות ישר על האתר, ושולחים קישור שנפתח כמו מתנה. 276 אתרים מוכנים להתחיל מהם, וגרסה נפרדת באנגלית לקהל בעולם.',
  },
  {
    slug: 'pizza', brief: 'הפיצה נבנית מול העיניים.', act: 'לנסות', name: 'פיצת התנור', tag: 'הדגמה, אפשר לנסות', url: 'https://lawebs.co.il/PizzaManager/', kind: 'מערכת הזמנות למסעדות',
    text: 'הפיצה נבנית על המסך לפי מה שבוחרים, גם חצי חצי, והמחיר מתעדכן. במטבח מחכה לוח חי: לאישור, בהכנה, מוכן, במשלוח.',
  },
  {
    slug: 'pdf', brief: '36 כלי PDF בעברית. הקבצים נשארים אצלכם.', name: 'PDF Studio', tag: 'מוצר של הסטודיו', url: 'https://lawebs.co.il/pdf-studio/', kind: 'עורך מסמכים בעברית',
    text: '36 כלים בחינם: עריכה, חתימה, טפסים, המרה וזיהוי טקסט בעברית. הכול קורה בדפדפן, והקבצים לא עולים לשרת.',
  },
  {
    slug: 'alenu', brief: 'עוברים דירה? טופס אחד, ארבעה חשבונות.', name: 'עלינו', tag: 'מיזם של הסטודיו', url: 'https://alenu.co.il/', kind: 'שירות שלם עם מערכת מאחוריו',
    text: 'עוברים דירה? טופס אחד, והחשמל, המים, הארנונה והגז עוברים על שמכם. מאחורי האתר עובדת מערכת תיקים עם מסמכים, מצב לכל חשבון ותשלומים.',
  },
  {
    slug: 'seder', brief: 'כותבים משפט, נוצרת משימה.', name: 'סדר', tag: 'מוצר של הסטודיו', url: 'https://lawebs.co.il/seder/', kind: 'מנהל משימות שמבין עברית',
    text: 'כותבים ״לסיים מצגת מחר ב־14:30״ והמשימה נכנסת לבד ליום ולשעה. לוח עברי ולועזי, פרויקטים משותפים וחיבור ליומן גוגל.',
  },
];

// Projects named as proof in the offer section that have no place of their own on the homepage.
export const proofNames = { sos: ['בדרך אליך', 'https://sosbaderech.co.il/'] };

// The homepage's short answers. The paid landing pages keep their longer ones in scripts/landing.mjs.
export const asks = [
  ['כמה זמן זה לוקח?', 'אתר לעסק: בדרך כלל כמה שבועות. מערכת לוקחת קצת יותר.'],
  ['צריך להכין טקסטים ותמונות?', 'לא חובה. את הטקסטים כותבים יחד, ומשתמשים במה שיש.'],
  ['ומה עם דומיין ואחסון?', 'אנחנו מטפלים בהכול, והעלות מופיעה מראש בהצעה.'],
  ['אפשר לשנות אחר כך?', 'כן. נשארים זמינים גם אחרי שהאתר עולה.'],
  ['מה קורה אחרי שאני כותב?', 'חוזרים אליכם באותו יום לשיחה קצרה. בלי התחייבות.'],
];
