// Content: lessons (moving emoji scenes), the 00-99 number pictures, word lists, contest marks.
// Scene item: e = emoji, x/y = position in % of the stage, s = size (em), a = animation, d = delay (s). Pop: t = text.

const LESSONS = {
  L1: { title: 'Make it crazy', sub: 'Turn a word into a picture that sticks', slides: [
    { text: 'The word is <b>APPLE</b>. A small, still apple like this one is gone by tomorrow.', scene: [{ e: '🍎', x: 50, y: 55, s: 2 }] },
    { text: '<b>Rule 1, HUGE:</b> make it as big as a house.', scene: [{ e: '🍎', x: 50, y: 55, s: 7, a: 'grow' }] },
    { text: '<b>Rule 2, MOVING:</b> it rolls down your street and flattens a car.', scene: [{ e: '🍎', x: 40, y: 60, s: 5, a: 'roll' }, { e: '🚗', x: 80, y: 70, s: 3, a: 'squash', d: 1.4 }], pop: [{ t: 'CRUNCH!', x: 78, y: 35, d: 1.5 }] },
    { text: '<b>Rule 3, COLOR:</b> shiny red, juice dripping everywhere.', scene: [{ e: '🍎', x: 50, y: 50, s: 6, a: 'pulse' }, { e: '✨', x: 28, y: 25, s: 2, a: 'spin' }, { e: '✨', x: 74, y: 28, s: 2, a: 'spin', d: .4 }, { e: '💧', x: 45, y: 78, s: 1.5, a: 'drip' }, { e: '💧', x: 58, y: 80, s: 1.5, a: 'drip', d: .6 }] },
    { text: '<b>Rule 4, SENSES:</b> hear it, smell it, feel it.', scene: [{ e: '🍎', x: 35, y: 55, s: 5, a: 'shake' }, { e: '👃', x: 75, y: 55, s: 3, a: 'pulse' }], pop: [{ t: 'crunch!', x: 30, y: 20, d: .3 }, { t: 'smells like sweet cider', x: 70, y: 25, d: 1 }] },
    { text: '<b>Rule 5, YOU:</b> you are in it, jumping out of the way.', scene: [{ e: '🍎', x: 30, y: 60, s: 5, a: 'roll' }, { e: '🏃', x: 78, y: 60, s: 4, a: 'bounce' }], pop: [{ t: 'AAAH!', x: 78, y: 22, d: .8 }] },
    { text: '<b>Crazy beats normal.</b> An elephant in pink glasses walking down your street is hard to forget.', scene: [{ e: '🐘', x: 50, y: 60, s: 6, a: 'walk' }, { e: '🕶️', x: 50, y: 42, s: 2.4, a: 'walk', pink: 1 }] },
    { own: ['guitar', 'shoe', 'rocket'], text: 'Your turn. For each word, write your crazy picture in a few words, then check the 5 rules.' }
  ] },
  L2: { title: 'Link into a story', sub: 'Each picture crashes into the next', slides: [
    { text: 'A list: <b>apple, piano, cat, umbrella, rocket</b>. As a plain list it fades fast.', scene: [{ e: '🍎', x: 15, y: 55, s: 2.5 }, { e: '🎹', x: 32, y: 55, s: 2.5 }, { e: '🐈', x: 50, y: 55, s: 2.5 }, { e: '☂️', x: 68, y: 55, s: 2.5 }, { e: '🚀', x: 85, y: 55, s: 2.5 }] },
    { text: 'The giant apple smashes into a <b>piano</b>.', scene: [{ e: '🍎', x: 35, y: 60, s: 4, a: 'roll' }, { e: '🎹', x: 70, y: 62, s: 5, a: 'shake', d: 1.3 }], pop: [{ t: 'BONG!', x: 70, y: 25, d: 1.4 }] },
    { text: 'The piano falls on a <b>cat</b>.', scene: [{ e: '🎹', x: 50, y: 50, s: 5, a: 'fall' }, { e: '🐈', x: 50, y: 78, s: 3, a: 'squash', d: 1 }], pop: [{ t: 'MEOW!', x: 78, y: 30, d: 1.1 }] },
    { text: 'The cat escapes, flying away on an <b>umbrella</b>…', scene: [{ e: '☂️', x: 45, y: 40, s: 4, a: 'fly' }, { e: '🐈', x: 45, y: 62, s: 3, a: 'fly' }] },
    { text: '…straight into a <b>rocket</b> that blasts off.', scene: [{ e: '🚀', x: 55, y: 60, s: 5, a: 'flyup', d: .8 }, { e: '💥', x: 55, y: 80, s: 3, a: 'pulse', d: .8 }], pop: [{ t: 'WHOOSH!', x: 25, y: 30, d: 1 }] },
    { text: '<b>The rule:</b> each picture CRASHES into the next. Walk the story: apple → piano → cat → umbrella → rocket.', scene: [{ e: '🍎', x: 12, y: 55, s: 2.2, a: 'pulse' }, { e: '🎹', x: 31, y: 55, s: 2.2, a: 'pulse', d: .3 }, { e: '🐈', x: 50, y: 55, s: 2.2, a: 'pulse', d: .6 }, { e: '☂️', x: 69, y: 55, s: 2.2, a: 'pulse', d: .9 }, { e: '🚀', x: 88, y: 55, s: 2.2, a: 'pulse', d: 1.2 }] },
    { quiz: [{ q: 'What came after the piano?', a: 'cat', o: ['rocket', 'cat', 'apple', 'umbrella'] }, { q: 'What came last?', a: 'rocket', o: ['umbrella', 'piano', 'rocket', 'cat'] }], text: 'Check: walk the story in your head.' },
    { own: ['key', 'banana', 'horse', 'phone', 'hat'], story: 1, text: 'Your turn. Link these 5 words into one crazy story. Each picture crashes into the next.' }
  ] },
  L3: { title: 'Words you can\'t see', sub: 'Abstract words: sound-alike, symbol, person', slides: [
    { text: 'Some words have no picture: <b>theory, freedom, justice</b>. Three tricks fix that.', scene: [{ e: '🤔', x: 50, y: 55, s: 5, a: 'shake' }] },
    { text: '<b>Trick 1, SOUND-ALIKE:</b> "theory" sounds like <b>TEA-ory</b>: a teapot pouring, and it never stops.', scene: [{ e: '🫖', x: 45, y: 40, s: 5, a: 'shake' }, { e: '💧', x: 55, y: 65, s: 1.6, a: 'drip' }, { e: '💧', x: 58, y: 70, s: 1.6, a: 'drip', d: .5 }, { e: '☕', x: 58, y: 85, s: 3 }], pop: [{ t: 'glug glug glug', x: 80, y: 25, d: .5 }] },
    { text: '<b>Trick 2, SYMBOL:</b> "freedom" is a bird bursting out of a lock.', scene: [{ e: '🔓', x: 40, y: 65, s: 4, a: 'shake' }, { e: '🐦', x: 45, y: 55, s: 3.5, a: 'flyup', d: .7 }] },
    { text: '<b>Trick 3, PERSON:</b> "justice" is a judge slamming a hammer.', scene: [{ e: '🧑‍⚖️', x: 40, y: 55, s: 5 }, { e: '🔨', x: 68, y: 45, s: 3.5, a: 'shake' }], pop: [{ t: 'BANG!', x: 75, y: 22, d: .4 }] },
    { text: '<b>Pick the first trick that comes</b>, then make it huge, moving and crazy like any other picture.', scene: [{ e: '🫖', x: 22, y: 55, s: 3, a: 'pulse' }, { e: '🐦', x: 50, y: 55, s: 3, a: 'pulse', d: .3 }, { e: '🧑‍⚖️', x: 78, y: 55, s: 3, a: 'pulse', d: .6 }] },
    { own: ['hope', 'energy', 'history'], text: 'Your turn. Sound-alike, symbol or person: write your picture for each word.' }
  ] },
  L4: { title: 'Speed', sub: 'The first picture is the best picture', slides: [
    { text: 'In a contest you have <b>seconds</b> per word. Don\'t polish the picture.', scene: [{ e: '⏱️', x: 50, y: 55, s: 6, a: 'spin' }] },
    { text: 'Take the <b>first</b> picture that comes, make it move, and go on. Watch: dog, volcano, balloon.', scene: [{ e: '🐶', x: 22, y: 55, s: 4, a: 'pop' }, { e: '🌋', x: 50, y: 55, s: 4, a: 'pop', d: 1 }, { e: '🎈', x: 78, y: 55, s: 4, a: 'pop', d: 2 }] },
    { text: '<b>The target:</b> 2 seconds per word, still crazy and moving. The flash drill now gets faster: 5, 4, 3, then 2 seconds.', scene: [{ e: '⚡', x: 50, y: 55, s: 6, a: 'pulse' }] }
  ] },
  NUM: { title: 'Number pictures', sub: 'Each number 00-99 becomes a fixed picture', slides: [
    { text: 'Digits are hard to remember. Pictures are easy. So every number from 00 to 99 gets <b>one fixed picture</b>.', scene: [{ e: '7️⃣', x: 30, y: 55, s: 4 }, { e: '➡️', x: 50, y: 55, s: 2.5 }, { e: '🦆', x: 72, y: 55, s: 4, a: 'walk' }] },
    { text: 'Each digit is a sound: <b>0</b> s/z · <b>1</b> t/d · <b>2</b> n · <b>3</b> m · <b>4</b> r · <b>5</b> l · <b>6</b> j/sh/ch · <b>7</b> k/g · <b>8</b> f/v · <b>9</b> p/b. Vowels are free.', scene: [{ e: '🔤', x: 50, y: 55, s: 5, a: 'pulse' }] },
    { text: '<b>32</b> → m + n → <b>MooN</b>.', scene: [{ e: '🌙', x: 50, y: 55, s: 6, a: 'grow' }] },
    { text: '<b>41</b> → r + t → <b>RaT</b>.', scene: [{ e: '🐀', x: 50, y: 60, s: 5, a: 'walk' }] },
    { text: '10 new pictures a day. Each comes back for review just before you would forget it. <b>Swap any picture for your own idea</b>: your own pictures stick better.', scene: [{ e: '🗂️', x: 50, y: 55, s: 5, a: 'pulse' }] }
  ] }
};

const RECAP = { L1: 'Huge · moving · colorful · senses · you in it. Crazy beats normal.', L2: 'Each picture crashes into the next. Walk the story in order.', L3: 'No picture? Sound-alike, symbol or person. Take the first that comes.', L4: 'First picture, make it move, next. Aim for 2 seconds.' };

// 00-99: Major system (0 s/z, 1 t/d, 2 n, 3 m, 4 r, 5 l, 6 j/sh/ch, 7 k/g, 8 f/v, 9 p/b).
const NUMS = ('00 sauce 🥫|01 suit 👔|02 sun ☀️|03 sumo 🤼|04 sari 🥻|05 seal 🦭|06 sushi 🍣|07 sock 🧦|08 sofa 🛋️|09 soap 🧼|' +
  '10 toes 🦶|11 teddy 🧸|12 town 🏘️|13 time ⏰|14 tire 🛞|15 doll 🪆|16 dish 🍽️|17 duck 🦆|18 dove 🕊️|19 tub 🛁|' +
  '20 nose 👃|21 net 🥅|22 onion 🧅|23 Nemo 🐠|24 nori 🍙|25 nail 💅|26 nachos 🌮|27 neck 🦒|28 knife 🔪|29 nap 😴|' +
  '30 mouse 🐭|31 mitt 🧤|32 moon 🌙|33 mummy 🧟|34 Mario 🍄|35 mail 📬|36 mash 🥔|37 mug 🍺|38 movie 🎬|39 map 🗺️|' +
  '40 rose 🌹|41 rat 🐀|42 rain 🌧️|43 ram 🐏|44 rower 🚣|45 rail 🛤️|46 roach 🪳|47 rock 🪨|48 roof 🏠|49 rope 🪢|' +
  '50 lasso 🤠|51 light 💡|52 lion 🦁|53 llama 🦙|54 lorry 🚚|55 lolly 🍭|56 leash 🦮|57 lock 🔒|58 leaf 🍃|59 lip 👄|' +
  '60 cheese 🧀|61 jet ✈️|62 chain ⛓️|63 gym 🏋️|64 chair 🪑|65 shell 🐚|66 judge 🧑‍⚖️|67 jug 🫗|68 chef 🧑‍🍳|69 ship 🚢|' +
  '70 goose 🪿|71 cat 🐈|72 coin 🪙|73 comb 🪮|74 car 🚗|75 koala 🐨|76 cash 💵|77 cake 🎂|78 coffee ☕|79 cap 🧢|' +
  '80 vase 🏺|81 photo 📷|82 fan 🪭|83 foam 🫧|84 fire 🔥|85 file 📁|86 fish 🐟|87 fog 🌫️|88 FIFA ⚽|89 VIP 🎟️|' +
  '90 bus 🚌|91 bat 🦇|92 bone 🦴|93 bomb 💣|94 bear 🐻|95 bell 🔔|96 beach 🏖️|97 book 📖|98 beef 🥩|99 baby 👶')
  .split('|').map(s => { const [n, w, e] = s.split(' '); return { n, w, e } });
const MAJOR = ['s/z', 't/d', 'n', 'm', 'r', 'l', 'j/sh/ch', 'k/g', 'f/v', 'p/b'];

// Word lists (nouns, mostly concrete; ABS = abstract, for the "words you can't see" practice).
const WORDS = {
  en: ('apple piano cat umbrella rocket guitar shoe key banana horse phone hat dog volcano balloon table window bottle candle ladder bridge castle chicken cloud crown diamond dragon drum egg engine feather fence flag flower forest fork frog garden ghost giraffe glove gold grape hammer harbor helmet honey island jacket jungle kettle kite knight lamp lemon letter magnet marble mask mirror monkey mountain needle nest ocean orange owl paint pancake parrot pearl pencil penguin pepper pillow pirate pizza planet plate pocket potato pumpkin queen rabbit radio ribbon river robot saddle sailor salad sand scarf scissors shark sheep shovel skull snake snow spider spoon squirrel star statue sugar sword teapot tiger toilet tomato tooth torch tower tractor train treasure tree trumpet turtle vampire violin wagon wall whale wheel whistle wizard wolf zebra anchor arrow axe bag ball barrel basket beard bed bee belt bicycle bird blanket boat bomb boot bowl box brain bread brick broom brush bucket butter button cactus camera canoe carpet carrot cave chain chalk cherry chimney circus clock coat comb cookie corn cow crab crocodile cup curtain desk dinosaur doctor dolphin donkey door dress duck eagle ear elephant envelope eye fairy farm finger fire fish flute fountain fox fridge gate goat goose grass hair hamburger hand heart hedgehog hippo hook horn hose ice igloo ink jar jelly jewel juice kangaroo king kitchen knife lake leaf lighthouse lion lips lobster lock map medal melon milk moon moose motorbike mouse mud mushroom nail nose nut octopus oven paddle palace panda parachute peach peanut pear piglet pine pipe pliers pond poster puppet puzzle rain rainbow ring rock roof rope rose rug ruler sack sandwich sausage saw shell ship shirt sink skate sledge slipper smoke snail sock soap sofa soldier soup spinach sponge stamp stove strawberry submarine suitcase sun swan sweater swing tail taxi tent thumb ticket toast tongue towel toy trophy truck tulip tunnel unicorn vase wallet wand watch waterfall web wig windmill wing worm yacht yogurt zipper').split(' '),
  enAbs: ('theory freedom justice hope energy history peace honor courage danger memory silence wisdom anger beauty chaos comfort duty faith fame fear glory guilt habit humor idea joy luck mercy mystery patience power pride progress rhythm risk safety secret skill speed strength success talent trust truth victory wealth warmth youth future logic music nature science time value balance chance crime doubt dream effort fashion friendship health justice knowledge language liberty love method opinion order pleasure poverty reason respect rule sense spirit style theme trouble').split(' '),
  he: ('תפוח פסנתר חתול מטריה טיל גיטרה נעל מפתח בננה סוס טלפון כובע כלב הר_געש בלון שולחן חלון בקבוק נר סולם גשר טירה תרנגולת ענן כתר יהלום דרקון תוף ביצה מנוע נוצה גדר דגל פרח יער מזלג צפרדע גינה רוח_רפאים ג׳ירפה כפפה זהב ענב פטיש נמל דבש אי מעיל ג׳ונגל קומקום עפיפון אביר מנורה לימון מכתב מגנט גולה מסכה מראה קוף הר מחט קן אוקיינוס תפוז ינשוף צבע פנקייק תוכי פנינה עיפרון פינגווין פלפל כרית פיראט פיצה כוכב_לכת צלחת כיס תפוח_אדמה דלעת מלכה ארנב רדיו סרט נהר רובוט אוכף מלח סלט חול צעיף מספריים כריש כבשה את גולגולת נחש שלג עכביש כף סנאי כוכב פסל סוכר חרב קנקן נמר אסלה עגבנייה שן לפיד מגדל טרקטור רכבת אוצר עץ חצוצרה צב ערפד כינור עגלה קיר לווייתן גלגל משרוקית קוסם זאב זברה עוגן חץ גרזן תיק כדור חבית סל זקן מיטה דבורה חגורה אופניים ציפור שמיכה סירה פצצה מגף קערה קופסה מוח לחם לבנה מטאטא מברשת דלי חמאה כפתור קקטוס מצלמה קאנו שטיח גזר מערה שרשרת גיר דובדבן ארובה קרקס שעון אחיזה מסרק עוגייה תירס פרה סרטן תנין כוס וילון שולחן_כתיבה דינוזאור רופא דולפין חמור דלת שמלה ברווז נשר אוזן פיל מעטפה עין פיה חווה אצבע אש דג חליל מזרקה שועל מקרר שער עז אווז דשא שיער המבורגר יד לב קיפוד היפופוטם וו קרן צינור קרח מלך מטבח סכין אגם עלה מגדלור אריה שפתיים לובסטר מנעול מפה מדליה מלון חלב ירח מנגל אופנוע עכבר בוץ פטרייה מסמר אף אגוז תמנון תנור משוט ארמון פנדה מצנח אפרסק בוטן אגס חזיר אורן מקטרת').split(' ').map(w => w.replace(/_/g, ' ')).filter(w => w !== 'את' && w !== 'אחיזה' && w !== 'מנגל'),
  heAbs: ('תאוריה חופש צדק תקווה אנרגיה היסטוריה שלום כבוד אומץ סכנה זיכרון שקט חוכמה כעס יופי כאוס נוחות חובה אמונה תהילה פחד אשמה הרגל הומור רעיון שמחה מזל רחמים תעלומה סבלנות כוח גאווה התקדמות קצב סיכון ביטחון סוד מיומנות מהירות חוזק הצלחה כישרון אמון אמת ניצחון עושר חום נעורים עתיד היגיון מוזיקה טבע מדע זמן ערך איזון הזדמנות פשע ספק חלום מאמץ אופנה חברות בריאות ידע שפה אהבה שיטה דעה סדר הנאה עוני סיבה כבוד_הדדי חוק רגש סגנון נושא צרה').split(' ').map(w => w.replace(/_/g, ' '))
};

// Official 2026 regional results, 8 ranked adults (MemoryXL). 5-minute tests.
const MARKS = { words: { last: 8, mid: '44-51', win: 76, note: '5 min with a memory palace (stage 2)' } };
const TARGET = { name: 'South German Championship (ideal goal)', date: '2027-06-19' };
