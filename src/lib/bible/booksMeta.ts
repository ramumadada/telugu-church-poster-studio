import type { BibleBookMeta } from '../../types/poster';

export interface ParsedVerseReference {
  book: BibleBookMeta;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  verseRange?: string;
}

export const BIBLE_BOOKS: readonly BibleBookMeta[] = [
  {
    code: '01-GEN',
    order: 1,
    testament: 'OT',
    nameEn: 'Genesis',
    nameTe: 'ఆదికాండము',
    phoneticAliases: ['aadikandamu', 'adikandamu', 'aadikandam', 'adikandam', 'genesis', 'gen', 'ge', 'ఆదికాండం'],
    chapters: 50,
  },
  {
    code: '02-EXO',
    order: 2,
    testament: 'OT',
    nameEn: 'Exodus',
    nameTe: 'నిర్గమకాండము',
    phoneticAliases: ['nirgamakandamu', 'nirgamakandam', 'nirgama', 'exodus', 'exo', 'ex', 'నిర్గమకాండం'],
    chapters: 40,
  },
  {
    code: '03-LEV',
    order: 3,
    testament: 'OT',
    nameEn: 'Leviticus',
    nameTe: 'లేవీయకాండము',
    phoneticAliases: ['leveeyakandamu', 'leviyakandamu', 'leveeya', 'leviticus', 'lev', 'le', 'లేవీయకాండం'],
    chapters: 27,
  },
  {
    code: '04-NUM',
    order: 4,
    testament: 'OT',
    nameEn: 'Numbers',
    nameTe: 'సంఖ్యాకాండము',
    phoneticAliases: ['sankhyakandamu', 'samkhyakandamu', 'sankhya', 'numbers', 'num', 'nu', 'సంఖ్యాకాండం'],
    chapters: 36,
  },
  {
    code: '05-DEU',
    order: 5,
    testament: 'OT',
    nameEn: 'Deuteronomy',
    nameTe: 'ద్వితీయోపదేశకాండము',
    phoneticAliases: ['dwitiyopadesakandamu', 'dvitiyopadesakandamu', 'dwitiya', 'deuteronomy', 'deut', 'deu', 'dt'],
    chapters: 34,
  },
  {
    code: '06-JOS',
    order: 6,
    testament: 'OT',
    nameEn: 'Joshua',
    nameTe: 'యెహోషువ',
    phoneticAliases: ['yehoshuva', 'yehoshua', 'joshua', 'josh', 'jos'],
    chapters: 24,
  },
  {
    code: '07-JDG',
    order: 7,
    testament: 'OT',
    nameEn: 'Judges',
    nameTe: 'న్యాయాధిపతులు',
    phoneticAliases: ['nyayadhipathulu', 'nyayadhipatulu', 'judges', 'judg', 'jdg'],
    chapters: 21,
  },
  {
    code: '08-RUT',
    order: 8,
    testament: 'OT',
    nameEn: 'Ruth',
    nameTe: 'రూతు',
    phoneticAliases: ['ruthu', 'roothu', 'ruth', 'rut', 'ru'],
    chapters: 4,
  },
  {
    code: '09-1SA',
    order: 9,
    testament: 'OT',
    nameEn: '1 Samuel',
    nameTe: '1 సమూయేలు',
    phoneticAliases: ['1 samooyelu', '1 samuyelu', '1 samuel', '1samuel', '1 sam', '1sam', '1sa'],
    chapters: 31,
  },
  {
    code: '10-2SA',
    order: 10,
    testament: 'OT',
    nameEn: '2 Samuel',
    nameTe: '2 సమూయేలు',
    phoneticAliases: ['2 samooyelu', '2 samuyelu', '2 samuel', '2samuel', '2 sam', '2sam', '2sa'],
    chapters: 24,
  },
  {
    code: '11-1KI',
    order: 11,
    testament: 'OT',
    nameEn: '1 Kings',
    nameTe: '1 రాజులు',
    phoneticAliases: ['1 raajulu', '1 rajulu', '1 kings', '1kings', '1 kgs', '1kgs', '1ki'],
    chapters: 22,
  },
  {
    code: '12-2KI',
    order: 12,
    testament: 'OT',
    nameEn: '2 Kings',
    nameTe: '2 రాజులు',
    phoneticAliases: ['2 raajulu', '2 rajulu', '2 kings', '2kings', '2 kgs', '2kgs', '2ki'],
    chapters: 25,
  },
  {
    code: '13-1CH',
    order: 13,
    testament: 'OT',
    nameEn: '1 Chronicles',
    nameTe: '1 దినవృత్తాంతములు',
    phoneticAliases: ['1 dinavrutthantamulu', '1 dinavruttantamulu', '1 chronicles', '1chronicles', '1 chr', '1chr', '1ch'],
    chapters: 29,
  },
  {
    code: '14-2CH',
    order: 14,
    testament: 'OT',
    nameEn: '2 Chronicles',
    nameTe: '2 దినవృత్తాంతములు',
    phoneticAliases: ['2 dinavrutthantamulu', '2 dinavruttantamulu', '2 chronicles', '2chronicles', '2 chr', '2chr', '2ch'],
    chapters: 36,
  },
  {
    code: '15-EZR',
    order: 15,
    testament: 'OT',
    nameEn: 'Ezra',
    nameTe: 'ఎజ్రా',
    phoneticAliases: ['ejra', 'ezra', 'ezr'],
    chapters: 10,
  },
  {
    code: '16-NEH',
    order: 16,
    testament: 'OT',
    nameEn: 'Nehemiah',
    nameTe: 'నెహెమ్యా',
    phoneticAliases: ['nehemya', 'nehemiah', 'neh'],
    chapters: 13,
  },
  {
    code: '17-EST',
    order: 17,
    testament: 'OT',
    nameEn: 'Esther',
    nameTe: 'ఎస్తేరు',
    phoneticAliases: ['estheru', 'esteru', 'esther', 'est'],
    chapters: 10,
  },
  {
    code: '18-JOB',
    order: 18,
    testament: 'OT',
    nameEn: 'Job',
    nameTe: 'యోబు',
    phoneticAliases: ['yobu', 'job', 'jb'],
    chapters: 42,
  },
  {
    code: '19-PSA',
    order: 19,
    testament: 'OT',
    nameEn: 'Psalms',
    nameTe: 'కీర్తనలు',
    phoneticAliases: ['keerthana', 'keerthanalu', 'kirthana', 'kirthanalu', 'keertana', 'keertanalu', 'psalms', 'psalm', 'psa', 'ps', 'కీర్తన'],
    chapters: 150,
  },
  {
    code: '20-PRO',
    order: 20,
    testament: 'OT',
    nameEn: 'Proverbs',
    nameTe: 'సామెతలు',
    phoneticAliases: ['saamethalu', 'samethalu', 'sametalu', 'proverbs', 'prov', 'pro', 'pr'],
    chapters: 31,
  },
  {
    code: '21-ECC',
    order: 21,
    testament: 'OT',
    nameEn: 'Ecclesiastes',
    nameTe: 'ప్రసంగి',
    phoneticAliases: ['prasangi', 'ecclesiastes', 'eccl', 'ecc'],
    chapters: 12,
  },
  {
    code: '22-SNG',
    order: 22,
    testament: 'OT',
    nameEn: 'Song of Solomon',
    nameTe: 'పరమగీతము',
    phoneticAliases: ['paramageethamu', 'paramageetamu', 'paramageetham', 'song of solomon', 'song of songs', 'songs', 'sos', 'sng', 'పరమ గీతము'],
    chapters: 8,
  },
  {
    code: '23-ISA',
    order: 23,
    testament: 'OT',
    nameEn: 'Isaiah',
    nameTe: 'యెషయా',
    phoneticAliases: ['yeshaya', 'yesaya', 'isaiah', 'isa', 'is'],
    chapters: 66,
  },
  {
    code: '24-JER',
    order: 24,
    testament: 'OT',
    nameEn: 'Jeremiah',
    nameTe: 'యిర్మీయా',
    phoneticAliases: ['yirmeeya', 'yirmiya', 'irmeeya', 'jeremiah', 'jer', 'je'],
    chapters: 52,
  },
  {
    code: '25-LAM',
    order: 25,
    testament: 'OT',
    nameEn: 'Lamentations',
    nameTe: 'విలాపవాక్యములు',
    phoneticAliases: ['vilaapavakyamulu', 'vilapavakyamulu', 'lamentations', 'lam', 'విలాప వాక్యములు'],
    chapters: 5,
  },
  {
    code: '26-EZK',
    order: 26,
    testament: 'OT',
    nameEn: 'Ezekiel',
    nameTe: 'యెహెజ్కేలు',
    phoneticAliases: ['yehejkelu', 'yehezkelu', 'ezekiel', 'ezek', 'ezk'],
    chapters: 48,
  },
  {
    code: '27-DAN',
    order: 27,
    testament: 'OT',
    nameEn: 'Daniel',
    nameTe: 'దానియేలు',
    phoneticAliases: ['daniyelu', 'daaniyelu', 'daniel', 'dan', 'da'],
    chapters: 12,
  },
  {
    code: '28-HOS',
    order: 28,
    testament: 'OT',
    nameEn: 'Hosea',
    nameTe: 'హోషేయ',
    phoneticAliases: ['hosheya', 'hoseya', 'hosea', 'hos'],
    chapters: 14,
  },
  {
    code: '29-JOL',
    order: 29,
    testament: 'OT',
    nameEn: 'Joel',
    nameTe: 'యోవేలు',
    phoneticAliases: ['yovelu', 'yoelu', 'joel', 'jol'],
    chapters: 3,
  },
  {
    code: '30-AMO',
    order: 30,
    testament: 'OT',
    nameEn: 'Amos',
    nameTe: 'ఆమోసు',
    phoneticAliases: ['aamosu', 'amosu', 'amos', 'amo'],
    chapters: 9,
  },
  {
    code: '31-OBA',
    order: 31,
    testament: 'OT',
    nameEn: 'Obadiah',
    nameTe: 'ఓబద్యా',
    phoneticAliases: ['obadya', 'obadiah', 'oba', 'ob'],
    chapters: 1,
  },
  {
    code: '32-JON',
    order: 32,
    testament: 'OT',
    nameEn: 'Jonah',
    nameTe: 'యోనా',
    phoneticAliases: ['yona', 'yonaa', 'jonah', 'jon'],
    chapters: 4,
  },
  {
    code: '33-MIC',
    order: 33,
    testament: 'OT',
    nameEn: 'Micah',
    nameTe: 'మీకా',
    phoneticAliases: ['meeka', 'mika', 'micah', 'mic'],
    chapters: 7,
  },
  {
    code: '34-NAM',
    order: 34,
    testament: 'OT',
    nameEn: 'Nahum',
    nameTe: 'నహూము',
    phoneticAliases: ['nahoomu', 'nahumu', 'nahum', 'nam', 'na'],
    chapters: 3,
  },
  {
    code: '35-HAB',
    order: 35,
    testament: 'OT',
    nameEn: 'Habakkuk',
    nameTe: 'హబక్కూకు',
    phoneticAliases: ['habakkuku', 'habakkuk', 'hab'],
    chapters: 3,
  },
  {
    code: '36-ZEP',
    order: 36,
    testament: 'OT',
    nameEn: 'Zephaniah',
    nameTe: 'జెఫన్యా',
    phoneticAliases: ['jefanya', 'zephanya', 'zephaniah', 'zeph', 'zep'],
    chapters: 3,
  },
  {
    code: '37-HAG',
    order: 37,
    testament: 'OT',
    nameEn: 'Haggai',
    nameTe: 'హగ్గయి',
    phoneticAliases: ['haggayi', 'haggai', 'hag'],
    chapters: 2,
  },
  {
    code: '38-ZEC',
    order: 38,
    testament: 'OT',
    nameEn: 'Zechariah',
    nameTe: 'జెకర్యా',
    phoneticAliases: ['jekarya', 'zekarya', 'zechariah', 'zech', 'zec'],
    chapters: 14,
  },
  {
    code: '39-MAL',
    order: 39,
    testament: 'OT',
    nameEn: 'Malachi',
    nameTe: 'మలాకీ',
    phoneticAliases: ['malaakee', 'malaki', 'malachi', 'mal'],
    chapters: 4,
  },
  {
    code: '40-MAT',
    order: 40,
    testament: 'NT',
    nameEn: 'Matthew',
    nameTe: 'మత్తయి',
    phoneticAliases: ['matthayi', 'mattayi', 'mathayi', 'matthew', 'matt', 'mat', 'mt', 'మత్తయి సువార్త'],
    chapters: 28,
  },
  {
    code: '41-MRK',
    order: 41,
    testament: 'NT',
    nameEn: 'Mark',
    nameTe: 'మార్కు',
    phoneticAliases: ['marku', 'maarku', 'mark', 'mrk', 'mk', 'మార్కు సువార్త'],
    chapters: 16,
  },
  {
    code: '42-LUK',
    order: 42,
    testament: 'NT',
    nameEn: 'Luke',
    nameTe: 'లూకా',
    phoneticAliases: ['looka', 'luka', 'luke', 'luk', 'lk', 'లూకా సువార్త'],
    chapters: 24,
  },
  {
    code: '43-JHN',
    order: 43,
    testament: 'NT',
    nameEn: 'John',
    nameTe: 'యోహాను',
    phoneticAliases: ['yohanu', 'yohan', 'yohaanu', 'john', 'jhn', 'jn', 'joh', 'యోహాను సువార్త'],
    chapters: 21,
  },
  {
    code: '44-ACT',
    order: 44,
    testament: 'NT',
    nameEn: 'Acts',
    nameTe: 'అపొస్తలుల కార్యములు',
    phoneticAliases: ['aposthalula karyamulu', 'apostalula karyamulu', 'aposthalulu', 'acts', 'act', 'ac', 'అపొస్తలుల కార్యాలు'],
    chapters: 28,
  },
  {
    code: '45-ROM',
    order: 45,
    testament: 'NT',
    nameEn: 'Romans',
    nameTe: 'రోమీయులకు',
    phoneticAliases: ['romeeyulaku', 'romiyulaku', 'romans', 'rom', 'ro', 'రోమీయులు'],
    chapters: 16,
  },
  {
    code: '46-1CO',
    order: 46,
    testament: 'NT',
    nameEn: '1 Corinthians',
    nameTe: '1 కొరింథీయులకు',
    phoneticAliases: ['1 korinthiyulaku', '1 korintiyulaku', '1 korinthi', '1 corinthians', '1corinthians', '1 cor', '1cor', '1co', '1 కొరింథీయులు'],
    chapters: 16,
  },
  {
    code: '47-2CO',
    order: 47,
    testament: 'NT',
    nameEn: '2 Corinthians',
    nameTe: '2 కొరింథీయులకు',
    phoneticAliases: ['2 korinthiyulaku', '2 korintiyulaku', '2 korinthi', '2 corinthians', '2corinthians', '2 cor', '2cor', '2co', '2 కొరింథీయులు'],
    chapters: 13,
  },
  {
    code: '48-GAL',
    order: 48,
    testament: 'NT',
    nameEn: 'Galatians',
    nameTe: 'గలతీయులకు',
    phoneticAliases: ['galatheeyulaku', 'galatiyulaku', 'galatians', 'gal', 'ga', 'గలతీయులు'],
    chapters: 6,
  },
  {
    code: '49-EPH',
    order: 49,
    testament: 'NT',
    nameEn: 'Ephesians',
    nameTe: 'ఎఫెసీయులకు',
    phoneticAliases: ['epheseeyulaku', 'efesiyulaku', 'ephesiyulaku', 'ephesians', 'eph', 'ఎఫెసీయులు'],
    chapters: 6,
  },
  {
    code: '50-PHP',
    order: 50,
    testament: 'NT',
    nameEn: 'Philippians',
    nameTe: 'ఫిలిప్పీయులకు',
    phoneticAliases: ['philippeeyulaku', 'filippiyulaku', 'philippiyulaku', 'philippians', 'phil', 'php', 'ఫిలిప్పీయులు'],
    chapters: 4,
  },
  {
    code: '51-COL',
    order: 51,
    testament: 'NT',
    nameEn: 'Colossians',
    nameTe: 'కొలొస్సయులకు',
    phoneticAliases: ['kolossayulaku', 'colossayulaku', 'colossians', 'col', 'కొలొస్సయులు'],
    chapters: 4,
  },
  {
    code: '52-1TH',
    order: 52,
    testament: 'NT',
    nameEn: '1 Thessalonians',
    nameTe: '1 థెస్సలొనీకయులకు',
    phoneticAliases: ['1 thessalonikayulaku', '1 tessalonikayulaku', '1 thessalonians', '1thessalonians', '1 thess', '1thess', '1th'],
    chapters: 5,
  },
  {
    code: '53-2TH',
    order: 53,
    testament: 'NT',
    nameEn: '2 Thessalonians',
    nameTe: '2 థెస్సలొనీకయులకు',
    phoneticAliases: ['2 thessalonikayulaku', '2 tessalonikayulaku', '2 thessalonians', '2thessalonians', '2 thess', '2thess', '2th'],
    chapters: 3,
  },
  {
    code: '54-1TI',
    order: 54,
    testament: 'NT',
    nameEn: '1 Timothy',
    nameTe: '1 తిమోతికి',
    phoneticAliases: ['1 thimothiki', '1 timothiki', '1 timothy', '1timothy', '1 tim', '1tim', '1ti', '1 తిమోతి'],
    chapters: 6,
  },
  {
    code: '55-2TI',
    order: 55,
    testament: 'NT',
    nameEn: '2 Timothy',
    nameTe: '2 తిమోతికి',
    phoneticAliases: ['2 thimothiki', '2 timothiki', '2 timothy', '2timothy', '2 tim', '2tim', '2ti', '2 తిమోతి'],
    chapters: 4,
  },
  {
    code: '56-TIT',
    order: 56,
    testament: 'NT',
    nameEn: 'Titus',
    nameTe: 'తీతుకు',
    phoneticAliases: ['theethuku', 'tituku', 'titus', 'tit', 'తీతు'],
    chapters: 3,
  },
  {
    code: '57-PHM',
    order: 57,
    testament: 'NT',
    nameEn: 'Philemon',
    nameTe: 'ఫిలేమోనుకు',
    phoneticAliases: ['philemonuku', 'filemonuku', 'philemon', 'phm', 'ఫిలేమోను'],
    chapters: 1,
  },
  {
    code: '58-HEB',
    order: 58,
    testament: 'NT',
    nameEn: 'Hebrews',
    nameTe: 'హెబ్రీయులకు',
    phoneticAliases: ['hebriyulaku', 'hebreeyulaku', 'hebrews', 'heb', 'హెబ్రీయులు'],
    chapters: 13,
  },
  {
    code: '59-JAS',
    order: 59,
    testament: 'NT',
    nameEn: 'James',
    nameTe: 'యాకోబు',
    phoneticAliases: ['yakobu', 'yaakobu', 'james', 'jas', 'jm'],
    chapters: 5,
  },
  {
    code: '60-1PE',
    order: 60,
    testament: 'NT',
    nameEn: '1 Peter',
    nameTe: '1 పేతురు',
    phoneticAliases: ['1 pethuru', '1 peturu', '1 peter', '1peter', '1 pet', '1pet', '1pe'],
    chapters: 5,
  },
  {
    code: '61-2PE',
    order: 61,
    testament: 'NT',
    nameEn: '2 Peter',
    nameTe: '2 పేతురు',
    phoneticAliases: ['2 pethuru', '2 peturu', '2 peter', '2peter', '2 pet', '2pet', '2pe'],
    chapters: 3,
  },
  {
    code: '62-1JN',
    order: 62,
    testament: 'NT',
    nameEn: '1 John',
    nameTe: '1 యోహాను',
    phoneticAliases: ['1 yohanu', '1 yohan', '1 john', '1john', '1 jn', '1jn'],
    chapters: 5,
  },
  {
    code: '63-2JN',
    order: 63,
    testament: 'NT',
    nameEn: '2 John',
    nameTe: '2 యోహాను',
    phoneticAliases: ['2 yohanu', '2 yohan', '2 john', '2john', '2 jn', '2jn'],
    chapters: 1,
  },
  {
    code: '64-3JN',
    order: 64,
    testament: 'NT',
    nameEn: '3 John',
    nameTe: '3 యోహాను',
    phoneticAliases: ['3 yohanu', '3 yohan', '3 john', '3john', '3 jn', '3jn'],
    chapters: 1,
  },
  {
    code: '65-JUD',
    order: 65,
    testament: 'NT',
    nameEn: 'Jude',
    nameTe: 'యూదా',
    phoneticAliases: ['yooda', 'yuda', 'jude', 'jud'],
    chapters: 1,
  },
  {
    code: '66-REV',
    order: 66,
    testament: 'NT',
    nameEn: 'Revelation',
    nameTe: 'ప్రకటన',
    phoneticAliases: ['prakatana', 'prakatana grandhamu', 'revelation', 'rev', 're', 'ప్రకటన గ్రంథము'],
    chapters: 22,
  },
];

const BOOKS_BY_CODE = new Map<string, BibleBookMeta>();
const BOOKS_BY_SHORT_CODE = new Map<string, BibleBookMeta>();

for (const book of BIBLE_BOOKS) {
  BOOKS_BY_CODE.set(book.code.toUpperCase(), book);
  const shortCode = book.code.replace(/^\d{2}-/, '').toUpperCase();
  BOOKS_BY_SHORT_CODE.set(shortCode, book);
}

export function normalizeBookSearchInput(raw: string): string {
  return raw
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/\b(?:1st|first)\s+/g, '1 ')
    .replace(/\b(?:2nd|second)\s+/g, '2 ')
    .replace(/\b(?:3rd|third)\s+/g, '3 ')
    .replace(/^iii\s+/g, '3 ')
    .replace(/^ii\s+/g, '2 ')
    .replace(/^i\s+/g, '1 ')
    .replace(/\s+/g, ' ');
}

function stripTrailingReferenceNumbers(normalized: string): string {
  // Match optional chapter[:verse[-end]] at the end while preserving leading book numbers (e.g. "1 john 3:16" -> "1 john")
  const match = normalized.match(/^(.+?)\s+\d+(?:\s*[:.\s]\s*\d+(?:\s*-\s*\d+)?)?$/);
  return match ? match[1].trim() : normalized;
}

export function findBookByCode(code: string): BibleBookMeta | undefined {
  const cleaned = code.trim().toUpperCase();
  return BOOKS_BY_CODE.get(cleaned) ?? BOOKS_BY_SHORT_CODE.get(cleaned);
}

function scoreCandidate(book: BibleBookMeta, needle: string): number {
  if (!needle) return 0;
  const compactNeedle = needle.replace(/\s+/g, '');
  const shortCode = book.code.replace(/^\d{2}-/, '').toLowerCase();

  const targets = [
    { text: book.nameTe.normalize('NFC').toLowerCase(), weight: 100 },
    { text: book.nameEn.toLowerCase(), weight: 95 },
    { text: shortCode, weight: 90 },
    { text: book.code.toLowerCase(), weight: 90 },
    ...book.phoneticAliases.map((alias) => ({ text: alias.normalize('NFC').toLowerCase(), weight: 88 })),
  ];

  let best = 0;
  for (const target of targets) {
    const t = target.text;
    const compactT = t.replace(/\s+/g, '');
    if (t === needle || compactT === compactNeedle) {
      best = Math.max(best, target.weight + 100);
    } else if (t.startsWith(needle) || compactT.startsWith(compactNeedle)) {
      best = Math.max(best, target.weight + 60 - Math.min(20, Math.abs(t.length - needle.length)));
    } else if (t.includes(needle) || compactT.includes(compactNeedle)) {
      best = Math.max(best, target.weight + 25);
    }
  }
  return best;
}

export function searchBookMatches(query: string, limit = 10): BibleBookMeta[] {
  const normalized = normalizeBookSearchInput(query);
  if (!normalized) {
    return BIBLE_BOOKS.slice(0, limit);
  }

  const bookQuery = stripTrailingReferenceNumbers(normalized);
  const scored: Array<{ book: BibleBookMeta; score: number }> = [];

  for (const book of BIBLE_BOOKS) {
    const score = Math.max(scoreCandidate(book, bookQuery), scoreCandidate(book, normalized));
    if (score > 0) {
      scored.push({ book, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.book.order - b.book.order);
  return scored.slice(0, limit).map((item) => item.book);
}

export function parseVerseReference(input: string): ParsedVerseReference | null {
  const normalized = normalizeBookSearchInput(input);
  if (!normalized) return null;

  // Pattern: "<book query> <chapter>[: or . or space <verseStart>[-<verseEnd>]]"
  const match = normalized.match(
    /^(.+?)\s+(\d{1,3})(?:\s*[:.\s]\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?)?$/
  );
  if (!match) return null;

  const bookPart = match[1].trim();
  const chapter = Number.parseInt(match[2], 10);
  const verseStart = match[3] ? Number.parseInt(match[3], 10) : undefined;
  const verseEndRaw = match[4] ? Number.parseInt(match[4], 10) : undefined;

  if (!Number.isFinite(chapter) || chapter < 1) return null;

  const matches = searchBookMatches(bookPart, 1);
  if (matches.length === 0) return null;
  const book = matches[0];

  if (chapter > book.chapters) return null;

  let verseRange: string | undefined;
  let verseEnd = verseEndRaw;
  if (verseStart !== undefined) {
    if (verseStart < 1) return null;
    if (verseEnd !== undefined) {
      if (verseEnd < verseStart) {
        verseEnd = verseStart;
      }
      verseRange = verseEnd > verseStart ? `${verseStart}-${verseEnd}` : `${verseStart}`;
    } else {
      verseRange = `${verseStart}`;
    }
  }

  return {
    book,
    chapter,
    verseStart,
    verseEnd,
    verseRange,
  };
}

export function formatReferenceTe(
  book: BibleBookMeta,
  chapter: number,
  verseRange?: string
): string {
  return verseRange ? `${book.nameTe} ${chapter}:${verseRange}` : `${book.nameTe} ${chapter}`;
}

export function formatReferenceEn(
  book: BibleBookMeta,
  chapter: number,
  verseRange?: string
): string {
  return verseRange ? `${book.nameEn} ${chapter}:${verseRange}` : `${book.nameEn} ${chapter}`;
}
