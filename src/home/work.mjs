// What the homepage says about real projects. Every claim here was checked against the live site or the project's own
// source on 22.12.2026. `tag` says honestly whose project it is: a client's, the studio's own, or a demo.
// `light` is the pair of colours the project's own film throws on the stage around it.
// Never add results, user counts, testimonials or income: none of them has been measured.

export const clients = [
  {
    slug: 'reuven', light: ['#1d5cff', '#ffc23a'], name: 'דפוס ראובן', tag: 'לקוח, בני ברק', url: 'https://www.dfusreuven.co.il/', domain: 'dfusreuven.co.il',
    line: 'מעצבים לבד, ומזמינים. כמעט 300 מוצרים.',
    points: [
      ['כמעט 300 מוצרים', 'ב־18 קטגוריות, לכל אחד עמוד ומחיר שמשתנה לפי הכמות.'],
      ['עורך הזמנות לחתונה', 'שבעה סגנונות נוסח, שמונה עיצובים, והתאריך העברי נכתב לבד.'],
      ['מה שרואים זה מה שמודפס', 'אותו מנוע מצייר את התצוגה ואת הקובץ שמגיע לבית הדפוס.'],
      ['ומאחורי הקלעים', 'ניהול הזמנות, סקיצות לאישור הלקוח ודף עבודה לכל ספק.'],
    ],
  },
  {
    slug: 'koral', light: ['#e2456f', '#f0b45a'], name: 'קורל אירועים', tag: 'לקוחה', url: 'https://lawebs.co.il/Koralevents', domain: 'lawebs.co.il/Koralevents',
    line: 'ערבי נשים, והרשמה ישר מהטלפון.',
    text: 'נרשמים בשם ובטלפון, המקומות נספרים לבד, וכשהאולם מתמלא נפתחת רשימת המתנה. בכניסה סורקים כרטיס אישי עם קוד QR ישר מהטלפון.',
  },
  {
    slug: 'miryam', light: ['#e7a58d', '#c9744f'], name: 'מרים זליג', tag: 'לקוחה', url: 'https://miryamzelig.co.il/', domain: 'miryamzelig.co.il',
    line: 'מאפרת כלות. העבודות מדברות.',
    text: 'גלריה, לפני ואחרי, ותשובות לשאלות שכלה שואלת. משם הודעה אחת לבדיקת תאריך פנוי.',
  },
  {
    slug: 'pinhas', light: ['#c79a4b', '#46587a'], name: 'עו״ד פנחס רצון', tag: 'לקוח, פתח תקווה', url: 'https://pinhasratzon.co.il/', domain: 'pinhasratzon.co.il',
    line: 'משרד עורכי דין. ברור מהמשפט הראשון.',
    text: 'עמוד נפרד לכל אחד משישה תחומי עיסוק, מסודרים לפי מה שהלקוח צריך: נכס, או משפחה וירושה. בשפה פשוטה, בלי לחץ ובלי חלונות קופצים.',
  },
];

export const products = [
  {
    slug: 'gifts', light: ['#b3142f', '#f2b8ae'], brief: 'חנות מתנות שנפתחת בחלון ראווה.', name: 'מתנות יפות', tag: 'מיזם של הסטודיו, בהרצה', url: 'https://lawebs.co.il/beautifulgifts/', kind: 'חנות מתנות עטופות ביד',
    text: 'נכנסים דרך חלון ראווה אחד, וממשיכים למדפים: 48 מתנות בשמונה קטגוריות. כותבים למי המתנה, והחנות מציעה. לפני שמתנה יוצאת מקבלים תמונה שלה ומאשרים.',
  },
  {
    slug: 'shay', light: ['#ff8a2a', '#3452c9'], brief: 'משחק לשני שחקנים, ישר בדפדפן.', act: 'לשחק', name: 'SHAY', tag: 'משחק של הסטודיו, בפיתוח', url: 'https://lawebs.co.il/shay/', kind: 'משחק תלת־ממד בדפדפן',
    text: 'ארבעה לוחמים, ארבעה פרקים ומשחק לשניים דרך האינטרנט. נפתח בקישור, בלי להתקין כלום. מי שבונה את זה יודע לבנות גם את המערכת שלכם.',
  },
  {
    slug: 'bestpresent', light: ['#e0245e', '#ffc81e'], brief: 'אתר מתנה שכל אחד בונה לבד.', name: 'BestPresent', tag: 'מוצר של הסטודיו', url: 'https://bestpresent.co.il/', kind: 'בונה אתרי מתנה',
    text: 'בוחרים למי, מחליפים מילים ותמונות ישר על האתר, ושולחים קישור שנפתח כמו מתנה. 285 מתנות מוכנות להתחיל מהן, וגרסה נפרדת באנגלית לקהל בעולם.',
  },
  {
    slug: 'life', light: ['#1fbfb8', '#ff9d5c'], brief: 'מסמנים מה עשינו, והנוף מגיב.', act: 'לנסות', name: 'קצב', tag: 'מוצר של הסטודיו', url: 'https://lawebs.co.il/life/', kind: 'מעקב פעילויות וזמן',
    text: 'מסמנים מה עשינו היום, והנוף מגיב: כשהכול הושלם, המגדלור נדלק. יש גם טבלה, יומן ונתונים, הכול בעברית, ואפשר להתקין בטלפון ישר מהדפדפן. ההדגמה פתוחה בלי הרשמה.',
  },
  {
    slug: 'pizza', light: ['#ff6a1f', '#d3221a'], brief: 'הפיצה נבנית מול העיניים.', act: 'לנסות', name: 'פיצת התנור', tag: 'הדגמה, אפשר לנסות', url: 'https://lawebs.co.il/PizzaManager/', kind: 'מערכת הזמנות למסעדות',
    text: 'הפיצה נבנית על המסך לפי מה שבוחרים, גם חצי חצי, והמחיר מתעדכן. במטבח מחכה לוח חי: לאישור, בהכנה, מוכן, במשלוח.',
  },
  {
    slug: 'pdf', light: ['#2f62e8', '#8fb2e8'], brief: '36 כלי PDF בעברית. הקבצים נשארים אצלכם.', name: 'PDF Studio', tag: 'מוצר של הסטודיו', url: 'https://lawebs.co.il/pdf-studio/', kind: 'עורך מסמכים בעברית',
    text: '36 כלים בחינם: עריכה, חתימה, טפסים, המרה וזיהוי טקסט בעברית. הכול קורה בדפדפן, והקבצים לא עולים לשרת.',
  },
  {
    slug: 'alenu', light: ['#1a63f2', '#ffcf4a'], brief: 'עוברים דירה? טופס אחד, ארבעה חשבונות.', name: 'עלינו', tag: 'מיזם של הסטודיו', url: 'https://alenu.co.il/', kind: 'שירות שלם עם מערכת מאחוריו',
    text: 'עוברים דירה? טופס אחד, והחשמל, המים, הארנונה והגז עוברים על שמכם. מאחורי האתר עובדת מערכת תיקים עם מסמכים, מצב לכל חשבון ותשלומים.',
  },
  {
    slug: 'seder', light: ['#d23a34', '#f3b7ab'], brief: 'כותבים משפט, נוצרת משימה.', name: 'סדר', tag: 'מוצר של הסטודיו', url: 'https://lawebs.co.il/seder/', kind: 'מנהל משימות שמבין עברית',
    text: 'כותבים ״לסיים מצגת מחר ב־14:30״ והמשימה נכנסת לבד ליום ולשעה. לוח עברי ולועזי, פרויקטים משותפים וחיבור ליומן גוגל.',
  },
];

// Projects named as proof in the offer section that have no place of their own on the homepage.
export const proofNames = { sos: ['בדרך אליך', 'https://sosbaderech.co.il/'] };

// The work section of the homepage, in this order: the new sites, on their own first screens. `en` is the same product in
// English, with a film of its own and no project page of its own.
const by = slug => [...clients, ...products].find(p => p.slug === slug);
export const stage = ['gifts', 'bestpresent', 'en', 'life', 'reuven', 'shay', 'koral'].map(slug => slug !== 'en' ? by(slug)
  : { ...by('bestpresent'), slug: 'bestpresent-en', page: 'bestpresent', light: ['#b5123f', '#ffb84a'], brief: 'אותו רעיון באנגלית, לקהל בעולם.', name: 'BestPresent.gift', url: 'https://bestpresent.gift/' });
