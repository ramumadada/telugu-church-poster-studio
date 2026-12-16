import {
  OFFLINE_SCENIC_BACKDROPS,
  getOfflineBackdropById,
} from '../backgrounds/offlineBackdrops';
import {
  DEFAULT_FOOTER_CREDIT_TEXT,
  createDefaultPosterConfig,
} from '../poster/templates';
import type {
  BibleVerseSelection,
  DailyShowcaseCard,
  DailyShowcasePack,
  ExportFormatId,
  GenAiProviderId,
  PhotoFrameStyle,
  PosterBorderFrameId,
  PosterConfig,
  PosterDesignStyleId,
  PosterFilterId,
  SeasonalEventId,
  TemplateId,
  ThemeId,
  TimeOfDayMode,
} from '../../types/poster';

export interface AiDailyCardSuggestion {
  slot?: 'seasonal-primary' | 'seasonal-secondary' | 'seasonal-upcoming' | 'sermon-takeaway';
  eventTitleTe?: string;
  eventTitleEn?: string;
  subtitleTe?: string;
  dateTimeLabel?: string;
  secondaryTimingLabel?: string;
  customNote?: string;
  verseReferenceTe?: string;
  verseReferenceEn?: string;
  verseTextTe?: string;
  verseTextEn?: string;
  sermonPoints?: [string, string, string];
  sermonApplication?: string;
}

export interface BuildDailyShowcaseOptions {
  seasonOverride?: SeasonalEventId;
  aiEnrichments?: AiDailyCardSuggestion[];
  generatedBy?: GenAiProviderId;
  updatedAtIso?: string;
}

interface SeasonalHeroSpec {
  badgeTe: string;
  badgeEn: string;
  templateId: TemplateId;
  formatId: ExportFormatId;
  themeId: ThemeId;
  designStyleId: PosterDesignStyleId;
  designStyleLabelTe: string;
  designStyleLabelEn: string;
  filterId: PosterFilterId;
  timeOfDayMode: TimeOfDayMode;
  borderFrameId: PosterBorderFrameId;
  portraitFrameStyle: PhotoFrameStyle;
  backdropId: string;
  eventTitleTe: string;
  eventTitleEn: string;
  subtitleTe: string;
  dateTimeLabel: string;
  secondaryTimingLabel: string;
  customNote: string;
  verse: BibleVerseSelection;
}

export interface SeasonalEventMeta {
  id: SeasonalEventId;
  nameTe: string;
  nameEn: string;
  bannerTe: string;
  bannerEn: string;
  heroCards: [SeasonalHeroSpec, SeasonalHeroSpec];
  upcomingCard: SeasonalHeroSpec;
}

interface SampleChurchProfile {
  churchNameTe: string;
  churchNameEn: string;
  pastorNameTe: string;
  speakerHonorific: string;
  venueOrAddress: string;
  phone: string;
  youthLeaderTe: string;
}

const MS_PER_DAY = 86_400_000;

function nfc(text: string): string {
  return text.normalize('NFC');
}

function makeVerse(verse: Omit<BibleVerseSelection, 'source'>): BibleVerseSelection {
  return {
    ...verse,
    referenceTe: nfc(verse.referenceTe),
    referenceEn: nfc(verse.referenceEn),
    textTe: nfc(verse.textTe),
    textEn: nfc(verse.textEn),
    source: 'irv-te',
  };
}

function buildSamplePortraitSvg(
  bgTop: string,
  bgBottom: string,
  accent: string,
  skinTone: string,
  robeColor: string,
): string {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" data-showcase-sample="true">',
    '<defs>',
    `<linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${bgTop}"/><stop offset="100%" stop-color="${bgBottom}"/></linearGradient>`,
    `<radialGradient id="phal" cx="50%" cy="34%" r="46%"><stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/><stop offset="100%" stop-color="${accent}" stop-opacity="0"/></radialGradient>`,
    '</defs>',
    '<rect width="320" height="320" fill="url(#pbg)"/>',
    '<rect width="320" height="320" fill="url(#phal)"/>',
    `<path d="M58 320 C62 242 106 212 160 212 C214 212 258 242 262 320 Z" fill="${robeColor}"/>`,
    '<path d="M138 214 L160 250 L182 214 Z" fill="#f8fafc" fill-opacity="0.9"/>',
    `<circle cx="160" cy="134" r="52" fill="${skinTone}"/>`,
    '<path d="M108 124 C112 82 142 68 162 68 C192 68 212 86 212 124 C200 104 182 98 160 98 C136 98 120 106 108 124 Z" fill="#1e293b"/>',
    `<circle cx="160" cy="160" r="154" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-width="4"/>`,
    '</svg>',
  ].join('');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const SAMPLE_PASTOR_PORTRAIT_GOLD = buildSamplePortraitSvg(
  '#14294f',
  '#091326',
  '#f4c95d',
  '#d29b76',
  '#1e293b',
);

const SAMPLE_PASTOR_PORTRAIT_WARM = buildSamplePortraitSvg(
  '#4f1722',
  '#22070d',
  '#f7cc6f',
  '#c98f68',
  '#311020',
);

const SAMPLE_HONOREE_PORTRAIT_SLATE = buildSamplePortraitSvg(
  '#263447',
  '#111824',
  '#e2e8f0',
  '#d6a686',
  '#334155',
);

export function isShowcaseSamplePortrait(dataUrl?: string): boolean {
  if (!dataUrl) return false;
  return (
    dataUrl.includes('data-showcase-sample="true"') ||
    dataUrl.includes('data-showcase-sample%3D%22true%22')
  );
}

const SAMPLE_CHURCH_PROFILES: SampleChurchProfile[] = [
  {
    churchNameTe: 'బేతేలు కృపా ప్రార్థనా మందిరం',
    churchNameEn: 'Bethel Grace Prayer Fellowship',
    pastorNameTe: 'పాస్టర్ పి. జాన్ పాల్ గారు',
    speakerHonorific: 'దైవజనులు',
    venueOrAddress: 'బెంజ్ సర్కిల్ సమీపం, విజయవాడ - 520010',
    phone: '+91 98480 24510',
    youthLeaderTe: 'సహోదరులు కె. స్టీఫెన్ & యూత్ బృందం',
  },
  {
    churchNameTe: 'సియోను ఆశీర్వాద ఆరాధన మందిరం',
    churchNameEn: 'Zion Blessing Worship Tabernacle',
    pastorNameTe: 'పాస్టర్ డి. శామ్యూల్ రాజు గారు',
    speakerHonorific: 'దైవజనులు',
    venueOrAddress: 'బ్రాడీపేట 4వ లైన్, గుంటూరు - 522002',
    phone: '+91 94401 38290',
    youthLeaderTe: 'సహోదరులు వి. ఆనంద్ & విశ్వాస యువజన బృందం',
  },
  {
    churchNameTe: 'కల్వరి జీవజల సంఘం',
    churchNameEn: 'Calvary Living Waters Church',
    pastorNameTe: 'పాస్టర్ ఎం. ఇమ్మానుయేల్ గారు',
    speakerHonorific: 'దైవజనులు',
    venueOrAddress: 'దానవాయిపేట మెయిన్ రోడ్, రాజమండ్రి - 533103',
    phone: '+91 99892 41705',
    youthLeaderTe: 'సహోదరులు జి. డేవిడ్ & స్తుతి ఆరాధన బృందం',
  },
  {
    churchNameTe: 'నూతన యెరూషలేము ప్రార్థన ఆలయం',
    churchNameEn: 'New Jerusalem Prayer Sanctuary',
    pastorNameTe: 'పాస్టర్ ఆర్. ప్రేమ్ కుమార్ గారు',
    speakerHonorific: 'దైవజనులు',
    venueOrAddress: 'దిల్‌సుఖ్‌నగర్, హైదరాబాద్ - 500060',
    phone: '+91 98664 51029',
    youthLeaderTe: 'సహోదరులు పి. జోసెఫ్ & గాస్పెల్ కొయర్',
  },
  {
    churchNameTe: 'ఎబెనెజర్ కృపా సహవాస మందిరం',
    churchNameEn: 'Ebenezer Grace Fellowship',
    pastorNameTe: 'పాస్టర్ కె. విజయ్ భాస్కర్ గారు',
    speakerHonorific: 'దైవజనులు',
    venueOrAddress: 'సీతమ్మధార, విశాఖపట్నం - 530013',
    phone: '+91 94907 62841',
    youthLeaderTe: 'సహోదరులు ఎస్. ప్రవీణ్ & యూత్ ఫెలోషిప్',
  },
  {
    churchNameTe: 'షాలోమ్ నిత్యజీవ సంఘం',
    churchNameEn: 'Shalom Eternal Life Church',
    pastorNameTe: 'పాస్టర్ జి. సురేష్ బాబు గారు',
    speakerHonorific: 'దైవజనులు',
    venueOrAddress: 'బాలాజీ కాలనీ, తిరుపతి - 517502',
    phone: '+91 97014 78320',
    youthLeaderTe: 'సహోదరులు టి. అజయ్ & సియోను యూత్',
  },
];

export const SHOWCASE_SAMPLE_VENUES: string[] = Array.from(
  new Set([
    ...SAMPLE_CHURCH_PROFILES.map((p) => p.venueOrAddress),
    'మెయిన్ రోడ్, విజయవాడ - 520002',
    'ప్రభుత్వ ఉన్నత పాఠశాల మైదానం, గుంటూరు రోడ్',
    'సమాధాన మైదానం, విజయవాడ',
    'చర్చి కాంపౌండ్ పండల్, రాజమండ్రి',
  ]),
);

const DAILY_HEADLINE_ACCENTS_TE: string[] = [
  'ప్రత్యేక కృతజ్ఞత & ఆరాధన కూడిక',
  'విశ్వాసముతో ఆరాధిద్దాం • కుటుంబ సమేతంగా రండి',
  'ఆత్మీయ ఉజ్జీవము కొరకు హృదయపూర్వక ఆహ్వానం',
  'స్తుతి గీతాలు • జీవ వాక్య ధ్యానం • ప్రార్థన',
  'అందరికీ ప్రేమపూర్వక ఆహ్వానం • ఆశీర్వాద సమయం',
];

const DAILY_SERMON_RECAPS: Array<{
  topicTe: string;
  verse: BibleVerseSelection;
  points: [string, string, string];
  applicationTe: string;
}> = [
  {
    topicTe: 'అంశం: తుఫానులోనూ శాంతినిచ్చే ప్రభువు',
    verse: makeVerse({
      referenceTe: 'యెషయా 41:10',
      referenceEn: 'Isaiah 41:10',
      textTe: 'నీవు భయపడకుము, నేను నీకు తోడైయున్నాను; దిగులుపడకుము, నేను నీ దేవుడనై యున్నాను.',
      textEn: 'Fear not, for I am with you; be not dismayed, for I am your God.',
      bookCode: 'ISA',
      chapter: 41,
      verseRange: '10',
    }),
    points: [
      '1. శ్రమలలో భయపడకు: మన పడవలో యేసు ఉన్నాడు (మార్కు 4:39)',
      '2. విశ్వాసముతో వేచి ఉండు: దేవుని సమయం ఎన్నడూ ఆలస్యం కాదు',
      '3. కృతజ్ఞతతో స్తుతించు: ప్రతి పరిస్థితిలో దేవుని వాగ్దానము స్థిరమైనది',
    ],
    applicationTe:
      'ఈ వారపు అన్వయం: ప్రతిరోజు ఉదయం 10 నిమిషాలు కుటుంబంతో కలిసి కీర్తనలు 46 చదివి ప్రార్థించండి.',
  },
  {
    topicTe: 'అంశం: విశ్వాస ప్రార్థన శక్తి & దేవుని నడిపింపు',
    verse: makeVerse({
      referenceTe: 'యిర్మీయా 33:3',
      referenceEn: 'Jeremiah 33:3',
      textTe: 'నాకు మొఱ్ఱపెట్టుము, నేను నీకు ఉత్తరమిచ్చెదను; నీకు తెలియని గొప్ప సంగతులను గూఢమైన సంగతులను నీకు తెలియజేసెదను.',
      textEn: 'Call to me and I will answer you and tell you great and unsearchable things you do not know.',
      bookCode: 'JER',
      chapter: 33,
      verseRange: '3',
    }),
    points: [
      '1. ఆలస్యం అయినా ఆశను వదలకు: దేవుని ప్రణాళిక శ్రేష్ఠమైనది',
      '2. వాక్యముపై ఆధారపడు: విశ్వాసము వినుట వలన కలుగును (రోమా 10:17)',
      '3. ఇతరుల కొరకు విజ్ఞాపన చేయు: ప్రేమతో కూడిన ప్రార్థనకు శక్తి కలదు',
    ],
    applicationTe:
      'ఈ వారపు అన్వయం: ఈ వారం ఒక అవసరమైన కుటుంబం పేరును గుర్తుంచుకొని ప్రతిరోజు ప్రార్థించండి.',
  },
  {
    topicTe: 'అంశం: దేవుని వాక్య వెలుగులో నూతన బలం',
    verse: makeVerse({
      referenceTe: 'యెషయా 40:31',
      referenceEn: 'Isaiah 40:31',
      textTe: 'యెహోవా కొరకు ఎదురు చూచువారు నూతన బలము పొందుదురు; వారు పక్షిరాజులవలె రెక్కలు చాపి పైకి ఎగురుదురు.',
      textEn: 'Those who hope in the LORD will renew their strength. They will soar on wings like eagles.',
      bookCode: 'ISA',
      chapter: 40,
      verseRange: '31',
    }),
    points: [
      '1. ప్రభువు కొరకు కనిపెట్టు: ఓర్పుతో ఎదురుచూచు వారికి నూతన శక్తి',
      '2. అనుదిన వాక్య ధ్యానం: ఆత్మీయ జీవితానికి బలమైన పునాది',
      '3. సాక్ష్య జీవితం: మన వెలుగు ఇతరులకు మార్గము చూపాలి (మత్తయి 5:16)',
    ],
    applicationTe:
      'ఈ వారపు అన్వయం: ప్రతి సాయంత్రం కుటుంబ ప్రార్థనలో ఈ వాగ్దానాన్ని పంచుకోండి.',
  },
];

const DAILY_YOUTH_PRESETS: Array<{
  titleTe: string;
  titleEn: string;
  subtitleTe: string;
  verse: BibleVerseSelection;
  noteTe: string;
}> = [
  {
    titleTe: 'యూత్ ఉజ్జీవ ఆరాధన నైట్',
    titleEn: 'Youth Revival Worship Night',
    subtitleTe: 'యువత కొరకు లైవ్ వర్షిప్ • శక్తివంతమైన వాక్యోపదేశం • ప్రార్థన సహవాసం',
    verse: makeVerse({
      referenceTe: '1 తిమోతి 4:12',
      referenceEn: '1 Timothy 4:12',
      textTe: 'నీ యౌవనమును బట్టి ఎవడును నిన్ను తృణీకరింపనీయకుము గాని ప్రవర్తనయందును విశ్వాసమందును మాదిరిగా ఉండుము.',
      textEn: 'Do not let anyone look down on you because you are young, but set an example in faith and love.',
      bookCode: '1TI',
      chapter: 4,
      verseRange: '12',
    }),
    noteTe: 'యువతీ యువకులు & కళాశాల విద్యార్థులందరికీ ప్రత్యేక ఆహ్వానం',
  },
  {
    titleTe: 'రక్షణ & సువార్త ఉజ్జీవ సభలు',
    titleEn: 'Gospel Fire & Youth Awakening',
    subtitleTe: 'ఆత్మశక్తితో నూతన తరం • పాటలు • సాక్ష్యాలు • విమోచన ప్రార్థనలు',
    verse: makeVerse({
      referenceTe: 'కీర్తనలు 119:9',
      referenceEn: 'Psalm 119:9',
      textTe: 'యౌవనస్థులు తమ నడతను దేనిచేత శుద్ధిపరచుకొందురు? నీ వాక్యమునుబట్టి దానిని జాగ్రత్తగా చూచుకొనుట చేతనే గదా.',
      textEn: 'How can a young person stay on the path of purity? By living according to your word.',
      bookCode: 'PSA',
      chapter: 119,
      verseRange: '9',
    }),
    noteTe: 'సాయంత్రం 6:00 గం||లకు • స్నేహితులతో కలిసి రండి',
  },
];

export const SEASONAL_CALENDAR_SPECS: Record<SeasonalEventId, SeasonalEventMeta> = {
  'advent-carols': {
    id: 'advent-carols',
    nameTe: 'క్రిస్మస్ ఆగమన & క్యారల్స్ కాలం',
    nameEn: 'Advent & Christmas Carols',
    bannerTe: 'ఈ రోజు ప్రత్యేక క్రిస్మస్ క్యారల్స్ & ఆగమన ఆరాధన పోస్టర్లు సిద్ధంగా ఉన్నాయి',
    bannerEn: 'Advent & Christmas Carols previews ready for your congregation today',
    heroCards: [
      {
        badgeTe: 'క్రిస్మస్ క్యారల్స్ ప్రత్యేక ఆహ్వానం',
        badgeEn: 'Advent Carols',
        templateId: 'revival-gospel',
        formatId: 'whatsapp-status',
        themeId: 'deep-maroon',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'festive-sparkle',
        timeOfDayMode: 'night',
        borderFrameId: 'christmas-star-rays',
        portraitFrameStyle: 'starburst-crest',
        backdropId: 'scenic-candle-bokeh',
        eventTitleTe: 'క్రిస్మస్ క్యారల్స్ & ఆరాధన',
        eventTitleEn: 'Christmas Carols & Worship',
        subtitleTe: 'రక్షకుని జన్మదిన సువార్త కీర్తనలు • నాటికలు • క్రిస్మస్ సందేశం',
        dateTimeLabel: 'డిసెంబర్ 20 • సాయంత్రం 6:30 గం||లకు',
        secondaryTimingLabel: 'ప్రత్యేక కొయర్ గీతాలు • క్రిస్మస్ కానుకల పంపిణీ & ప్రేమ విందు',
        customNote: 'కుటుంబ సమేతంగా, స్నేహితులతో కలిసి పాల్గొనండి',
        verse: makeVerse({
          referenceTe: 'లూకా 2:10-11',
          referenceEn: 'Luke 2:10-11',
          textTe: 'భయపడకుడి; ఇదిగో ప్రజలందరికిని కలుగబోవు మహా సంతోషకరమైన సువర్తమానము నేను మీకు తెలియజేయుచున్నాను.',
          textEn: 'Do not be afraid. I bring you good news that will cause great joy for all the people.',
          bookCode: 'LUK',
          chapter: 2,
          verseRange: '10-11',
        }),
      },
      {
        badgeTe: 'క్యాండిల్‌లైట్ క్యారల్ నైట్',
        badgeEn: 'Candlelight Eve',
        templateId: 'all-night-prayer',
        formatId: 'whatsapp-group',
        themeId: 'royal-gold',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'royal-velvet',
        timeOfDayMode: 'night',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-starry-vigil',
        eventTitleTe: 'క్రిస్మస్ క్యాండిల్‌లైట్ ఆరాధన',
        eventTitleEn: 'Christmas Candlelight Carol Service',
        subtitleTe: 'బెత్లెహేము నక్షత్ర కాంతిలో ప్రశాంత ఆరాధన • పిల్లల క్యారల్స్ • ఆశీర్వాద ప్రార్థన',
        dateTimeLabel: 'డిసెంబర్ 24 • రాత్రి 7:00 గం||లకు',
        secondaryTimingLabel: 'రాత్రి 11:30 వరకు క్యారల్స్ & మిడ్‌నైట్ క్రిస్మస్ శుభాకాంక్షలు',
        customNote: 'ప్రతి కుటుంబమునకు ప్రత్యేక క్రిస్మస్ కేక్ & ఆశీర్వాదం',
        verse: makeVerse({
          referenceTe: 'యెషయా 9:6',
          referenceEn: 'Isaiah 9:6',
          textTe: 'ఏలయనగా మనకు శిశువు పుట్టెను, మనకు కుమారుడు అనుగ్రహింపబడెను; ఆయనకు సమాధానకర్తయగు అధిపతి అని పేరు పెట్టబడును.',
          textEn: 'For to us a child is born, to us a son is given, and he will be called Prince of Peace.',
          bookCode: 'ISA',
          chapter: 9,
          verseRange: '6',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'త్వరలో • నూతన సంవత్సర వాగ్దాన టీజర్',
      badgeEn: 'Upcoming Watchnight',
      templateId: 'sunday-worship',
      formatId: 'whatsapp-status',
      themeId: 'emerald-ivory',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'crisp-hdr',
      timeOfDayMode: 'night',
      borderFrameId: 'royal-filigree',
      portraitFrameStyle: 'octagon',
      backdropId: 'scenic-stained-light',
      eventTitleTe: 'వాచ్‌నైట్ & నూతన సంవత్సర ఆరాధన',
      eventTitleEn: 'Watchnight & New Year Promise Teaser',
      subtitleTe: 'డిసెంబర్ 31 రాత్రి కృతజ్ఞతతో వీడ్కోలు • జనవరి 1 నూతన వాగ్దాన ఆరాధన',
      dateTimeLabel: 'డిసెంబర్ 31 • రాత్రి 9:30 నుండి అర్ధరాత్రి 12:30 వరకు',
      secondaryTimingLabel: 'ప్రత్యేక వాగ్దాన కార్డులు • సంఘమంతా కలిసి నూతన సంవత్సర ప్రార్థన',
      customNote: 'ముందస్తు ఆహ్వానం • కుటుంబంతో సిద్ధపడండి',
      verse: makeVerse({
        referenceTe: 'కీర్తనలు 121:8',
        referenceEn: 'Psalm 121:8',
        textTe: 'ఇది మొదలుకొని నిరంతరము నీ రాకపోకలయందు యెహోవా నిన్ను కాపాడును.',
        textEn: 'The LORD will watch over your coming and going both now and forevermore.',
        bookCode: 'PSA',
        chapter: 121,
        verseRange: '8',
      }),
    },
  },
  'christmas-celebration': {
    id: 'christmas-celebration',
    nameTe: 'క్రిస్మస్ మహా వేడుకలు',
    nameEn: 'Christmas Celebration',
    bannerTe: 'క్రిస్మస్ మహా పండుగ శుభాకాంక్షలు! క్రిస్మస్ ఆరాధన & క్యాండిల్‌లైట్ పోస్టర్లు',
    bannerEn: 'Joyous Christmas Season! Ready-to-share Christmas service & blessing posters',
    heroCards: [
      {
        badgeTe: 'క్రిస్మస్ మహా ఆరాధన',
        badgeEn: 'Christmas Day',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-status',
        themeId: 'deep-maroon',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'festive-sparkle',
        timeOfDayMode: 'dawn',
        borderFrameId: 'christmas-star-rays',
        portraitFrameStyle: 'starburst-crest',
        backdropId: 'scenic-festive-floral',
        eventTitleTe: 'శుభ క్రిస్మస్ ఆరాధన',
        eventTitleEn: 'Blessed Christmas Worship Service',
        subtitleTe: 'ఇమ్మానుయేలు దేవుడు మనతో ఉన్నాడు • క్రిస్మస్ పండుగ ప్రత్యేక ఆరాధన',
        dateTimeLabel: 'డిసెంబర్ 25 • ఉదయం 9:00 గం||లకు',
        secondaryTimingLabel: 'మధ్యాహ్నం 12:30 గం||లకు సంఘమంతా కలిసి క్రిస్మస్ ప్రేమ విందు',
        customNote: 'మీకు మరియు మీ కుటుంబమునకు శుభ క్రిస్మస్ శుభాకాంక్షలు',
        verse: makeVerse({
          referenceTe: 'లూకా 2:14',
          referenceEn: 'Luke 2:14',
          textTe: 'సర్వోన్నతమైన స్థలములలో దేవునికి మహిమయు, భూమి మీద ఆయన కిష్టులైన మనుష్యులకు సమాధానమును కలుగును గాక.',
          textEn: 'Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.',
          bookCode: 'LUK',
          chapter: 2,
          verseRange: '14',
        }),
      },
      {
        badgeTe: 'క్రిస్మస్ సువార్త & కృతజ్ఞతా సభ',
        badgeEn: 'Christmas Eve & Praise',
        templateId: 'revival-gospel',
        formatId: 'whatsapp-group',
        themeId: 'royal-gold',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'golden-hour',
        timeOfDayMode: 'sunset',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-candle-bokeh',
        eventTitleTe: 'క్రిస్మస్ సంతోష సువార్త కూడిక',
        eventTitleEn: 'Christmas Joy & Peace Gathering',
        subtitleTe: 'లోకరక్షకుడైన యేసు క్రీస్తు జన్మదిన సంతోషమును అందరితో పంచుకుందాం',
        dateTimeLabel: 'డిసెంబర్ 25 • సాయంత్రం 6:00 గం||లకు',
        secondaryTimingLabel: 'పిల్లల ప్రత్యేక నృత్యాలు • బహుమతుల పంపిణీ • సువార్త సందేశం',
        customNote: 'అందరికీ ఉచిత ఆహ్వానం • నూతన ఆశీర్వాదాలతో రండి',
        verse: makeVerse({
          referenceTe: 'యోహాను 1:14',
          referenceEn: 'John 1:14',
          textTe: 'ఆ వాక్యము శరీరధారియై, కృపాసత్యసంపూర్ణుడుగా మన మధ్య నివసించెను.',
          textEn: 'The Word became flesh and made his dwelling among us, full of grace and truth.',
          bookCode: 'JHN',
          chapter: 1,
          verseRange: '14',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'త్వరలో • వాచ్‌నైట్ & నూతన సంవత్సరం',
      badgeEn: 'Next Week • Watchnight',
      templateId: 'all-night-prayer',
      formatId: 'whatsapp-status',
      themeId: 'royal-gold',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'midnight-indigo',
      timeOfDayMode: 'night',
      borderFrameId: 'royal-filigree',
      portraitFrameStyle: 'arch',
      backdropId: 'scenic-starry-vigil',
      eventTitleTe: 'డిసెంబర్ 31 వాచ్‌నైట్ ఆరాధన',
      eventTitleEn: 'New Year Watchnight Vigil',
      subtitleTe: 'సంవత్సర అంతమందు కృతజ్ఞతా ప్రార్థనలు • నూతన సంవత్సర వాగ్దాన వాక్యం',
      dateTimeLabel: 'డిసెంబర్ 31 • రాత్రి 9:30 నుండి అర్ధరాత్రి వరకు',
      secondaryTimingLabel: 'జనవరి 1 ఉదయం 8:00 గం||లకు ప్రథమ ఫల ఆరాధన',
      customNote: 'విశ్వాసులందరూ సిద్ధపడి రాగలరు',
      verse: makeVerse({
        referenceTe: 'కీర్తనలు 65:11',
        referenceEn: 'Psalm 65:11',
        textTe: 'నీ దయాకిరీటముతో సంవత్సరమును అలంకరించియున్నావు; నీ త్రోవలు సారమును వర్షించుచున్నవి.',
        textEn: 'You crown the year with your bounty, and your carts overflow with abundance.',
        bookCode: 'PSA',
        chapter: 65,
        verseRange: '11',
      }),
    },
  },
  'watchnight-newyear': {
    id: 'watchnight-newyear',
    nameTe: 'వాచ్‌నైట్ & నూతన సంవత్సర ఆరాధన',
    nameEn: 'Watchnight & New Year Promise',
    bannerTe: 'నూతన సంవత్సర వాగ్దాన ఆరాధన & వాచ్‌నైట్ జాగరణ పోస్టర్లు',
    bannerEn: 'New Year Promise & Watchnight Service cards ready for WhatsApp',
    heroCards: [
      {
        badgeTe: 'వాచ్‌నైట్ జాగరణ ఆరాధన',
        badgeEn: 'Watchnight Service',
        templateId: 'all-night-prayer',
        formatId: 'whatsapp-status',
        themeId: 'royal-gold',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'midnight-indigo',
        timeOfDayMode: 'night',
        borderFrameId: 'royal-filigree',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-starry-vigil',
        eventTitleTe: 'వాచ్‌నైట్ కృతజ్ఞతా ఆరాధన',
        eventTitleEn: 'Watchnight Thanksgiving Service',
        subtitleTe: 'గత సంవత్సరమంతా కాపాడిన ఎబెనెజర్ దేవునికి స్తుతి • నూతన సంవత్సర ఆహ్వానం',
        dateTimeLabel: 'డిసెంబర్ 31 • రాత్రి 9:30 నుండి 12:30 వరకు',
        secondaryTimingLabel: 'అర్ధరాత్రి 12:00 గం||లకు నూతన సంవత్సర వాగ్దాన వాక్యం & బల్ల ఆరాధన',
        customNote: 'కుటుంబ సమేతంగా ప్రార్థనలో అడుగుపెట్టండి',
        verse: makeVerse({
          referenceTe: 'విలాపవాక్యములు 3:22-23',
          referenceEn: 'Lamentations 3:22-23',
          textTe: 'యెహోవా కృప ఎడతెగక నిలుచును, అనుదినము ఆయన వాత్సల్యత నూతనముగా పుట్టుచున్నది; నీ నమ్మకత్వము గొప్పది.',
          textEn: 'Because of the LORD’s great love we are not consumed, for his compassions never fail. They are new every morning.',
          bookCode: 'LAM',
          chapter: 3,
          verseRange: '22-23',
        }),
      },
      {
        badgeTe: 'నూతన సంవత్సర వాగ్దాన ఆరాధన',
        badgeEn: 'New Year Promise',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-group',
        themeId: 'warm-sunrise',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'golden-hour',
        timeOfDayMode: 'dawn',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'arch',
        backdropId: 'scenic-golden-dawn',
        eventTitleTe: 'నూతన సంవత్సర వాగ్దాన ఆరాధన',
        eventTitleEn: 'New Year Promise & Firstfruit Worship',
        subtitleTe: 'సకల ఆశీర్వాదములతో కూడిన నూతన సంవత్సర ప్రథమ ఆరాధన కూడిక',
        dateTimeLabel: 'జనవరి 1 • ఉదయం 8:30 గం||లకు',
        secondaryTimingLabel: 'ప్రత్యేక వాగ్దాన వాక్య కార్డులు & కుటుంబ ఆశీర్వాద ప్రార్థనలు',
        customNote: 'నూతన సంవత్సర శుభాకాంక్షలతో మీ సంఘ కుటుంబం',
        verse: makeVerse({
          referenceTe: 'యిర్మీయా 29:11',
          referenceEn: 'Jeremiah 29:11',
          textTe: 'నేను మిమ్మును గూర్చి ఉద్దేశించిన ఆలోచనలు నేను ఎరుగుదును; అవి మీకు మేలు చేయునవియే గాని హాని చేయునవి కావు.',
          textEn: 'For I know the plans I have for you, declares the LORD, plans to prosper you and give you hope and a future.',
          bookCode: 'JER',
          chapter: 29,
          verseRange: '11',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'నూతన సంవత్సర ఉపవాస ప్రార్థనలు',
      badgeEn: '21-Day / Weekly Fasting',
      templateId: 'fasting-prayer',
      formatId: 'whatsapp-status',
      themeId: 'deep-maroon',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'cinema-vignette',
      timeOfDayMode: 'dawn',
      borderFrameId: 'double-gold',
      portraitFrameStyle: 'octagon',
      backdropId: 'scenic-mountain-peace',
      eventTitleTe: 'నూతన సంవత్సర ప్రతిష్ఠా ప్రార్థనలు',
      eventTitleEn: 'New Year Consecration Fasting Prayer',
      subtitleTe: 'సంవత్సర ప్రారంభంలో దేవుని చిత్తము కొరకు ప్రత్యేక ఉపవాస ప్రార్థన కూడిక',
      dateTimeLabel: 'జనవరి మొదటి వారం • ఉదయం 10:00 గం||లకు',
      secondaryTimingLabel: 'సంఘ క్షేమం • కుటుంబ భద్రత • ఆత్మీయ ఫలము కొరకు ప్రార్థన',
      customNote: 'మీ ప్రార్థనా అవసరతలను తెలియజేయండి',
      verse: makeVerse({
        referenceTe: 'యెషయా 43:19',
        referenceEn: 'Isaiah 43:19',
        textTe: 'ఇదిగో నేను ఒక నూతన క్రియ చేయుచున్నాను; ఇప్పుడే అది మొలచును, మీరు దానిని గమనింపరా?',
        textEn: 'See, I am doing a new thing! Now it springs up; do you not perceive it?',
        bookCode: 'ISA',
        chapter: 43,
        verseRange: '19',
      }),
    },
  },
  'republic-day-prayer': {
    id: 'republic-day-prayer',
    nameTe: 'గణతంత్ర దినోత్సవ దేశ ప్రార్థన',
    nameEn: 'Republic Day Nation Prayer',
    bannerTe: 'భారత గణతంత్ర దినోత్సవ దేశ క్షేమ ప్రార్థన & శాంతి ఆరాధన కార్డులు',
    bannerEn: 'Republic Day Prayer for the Nation & Peace flyers ready',
    heroCards: [
      {
        badgeTe: 'గణతంత్ర దినోత్సవ ప్రత్యేక ప్రార్థన',
        badgeEn: 'Republic Day Prayer',
        templateId: 'fasting-prayer',
        formatId: 'whatsapp-status',
        themeId: 'royal-gold',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'crisp-hdr',
        timeOfDayMode: 'dawn',
        borderFrameId: 'royal-filigree',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-golden-dawn',
        eventTitleTe: 'దేశ క్షేమం కొరకు ప్రత్యేక ప్రార్థన',
        eventTitleEn: 'Republic Day Prayer for India',
        subtitleTe: 'భారత దేశ సమాధానము, న్యాయము, పాలకులు & ప్రజల క్షేమం కొరకు విజ్ఞాపన ప్రార్థన',
        dateTimeLabel: 'జనవరి 26 • ఉదయం 8:30 గం||లకు',
        secondaryTimingLabel: 'జెండా వందనం అనంతరం సంఘమంతా కలిసి దేశ ప్రార్థన',
        customNote: 'రాజ్యాంగ విలువలు & ప్రేమతో దేశ సేవ చేద్దాం',
        verse: makeVerse({
          referenceTe: '1 తిమోతి 2:1-2',
          referenceEn: '1 Timothy 2:1-2',
          textTe: 'మనుష్యులందరి కొరకును రాజుల కొరకును అధికారము గల వారందరి కొరకును విజ్ఞాపనలను ప్రార్థనలను కృతజ్ఞతాస్తుతులను చేయవలెనని హెచ్చరించుచున్నాను.',
          textEn: 'I urge that petitions, prayers, intercession and thanksgiving be made for all people—for kings and all those in authority.',
          bookCode: '1TI',
          chapter: 2,
          verseRange: '1-2',
        }),
      },
      {
        badgeTe: 'శాంతి & ఐక్యతా ప్రార్థన కూడిక',
        badgeEn: 'Peace & Unity',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-group',
        themeId: 'emerald-ivory',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'soft-glow',
        timeOfDayMode: 'daylight',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'arch',
        backdropId: 'scenic-peaceful-sky',
        eventTitleTe: 'దేశ ఆశీర్వాద & శాంతి ఆరాధన',
        eventTitleEn: 'Nation Blessing & Peace Worship',
        subtitleTe: 'మన దేశంలో ప్రతి గ్రామం, పట్టణం దేవుని సమాధానముతో నింపబడాలని ప్రార్థిద్దాం',
        dateTimeLabel: 'జనవరి 26 • సాయంత్రం 6:00 గం||లకు',
        secondaryTimingLabel: 'దేశభక్తి గీతాలు • సంఘ ఐక్యతా ప్రార్థన • సహోదర ప్రేమ',
        customNote: 'సంఘ విశ్వాసులు & పొరుగువారందరికీ ఆహ్వానం',
        verse: makeVerse({
          referenceTe: 'కీర్తనలు 33:12',
          referenceEn: 'Psalm 33:12',
          textTe: 'యెహోవాను తమకు దేవునిగా గల జనులు ధన్యులు; ఆయన తన స్వాస్థ్యముగా ఏర్పరచుకొనిన జనులు ధన్యులు.',
          textEn: 'Blessed is the nation whose God is the LORD, the people he chose for his inheritance.',
          bookCode: 'PSA',
          chapter: 33,
          verseRange: '12',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'వారపు ఆత్మసంపన్న ఆరాధన',
      badgeEn: 'Weekend Fellowship',
      templateId: 'revival-gospel',
      formatId: 'whatsapp-status',
      themeId: 'warm-sunrise',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'golden-hour',
      timeOfDayMode: 'sunset',
      borderFrameId: 'arch-sanctuary',
      portraitFrameStyle: 'circle',
      backdropId: 'scenic-mountain-peace',
      eventTitleTe: 'సమాధాన సువార్త & ఉజ్జీవ కూడిక',
      eventTitleEn: 'Gospel of Peace Revival',
      subtitleTe: 'కుటుంబ సమాధానం & గ్రామ ఉజ్జీవం కొరకు ప్రత్యేక వాక్య పరిచర్య',
      dateTimeLabel: 'ఈ ఆదివారం • సాయంత్రం 6:00 గం||లకు',
      secondaryTimingLabel: 'ప్రత్యేక స్వస్థత మరియు ఆశీర్వాద ప్రార్థనలు',
      customNote: 'కుటుంబ సమేతంగా పాల్గొనండి',
      verse: makeVerse({
        referenceTe: 'సామెతలు 14:34',
        referenceEn: 'Proverbs 14:34',
        textTe: 'నీతి జనమును ఘనపరచును; పాపము ఏ ప్రజలకైనను అవమానకరము.',
        textEn: 'Righteousness exalts a nation, but sin condemns any people.',
        bookCode: 'PRO',
        chapter: 14,
        verseRange: '34',
      }),
    },
  },
  'lent-fasting': {
    id: 'lent-fasting',
    nameTe: 'లెంట్ & ఉపవాస ప్రార్థనా దినాలు',
    nameEn: 'Lent & Fasting Season',
    bannerTe: '40 రోజుల లెంట్ ఉపవాస దినాలు • పశ్చాత్తాప & విజ్ఞాపన ప్రార్థన పోస్టర్లు',
    bannerEn: '40-Day Lent & Fasting prayer posters tailored for prayer vigils',
    heroCards: [
      {
        badgeTe: 'లెంట్ ఉపవాస దినాలు',
        badgeEn: 'Lent Fasting Prayer',
        templateId: 'fasting-prayer',
        formatId: 'whatsapp-status',
        themeId: 'deep-maroon',
        designStyleId: 'classic-sanctuary',
        designStyleLabelTe: 'క్లాసిక్ సాంక్చురీ',
        designStyleLabelEn: 'Classic Sanctuary',
        filterId: 'cinema-vignette',
        timeOfDayMode: 'sunset',
        borderFrameId: 'double-gold',
        portraitFrameStyle: 'octagon',
        backdropId: 'scenic-stained-light',
        eventTitleTe: 'లెంట్ ప్రత్యేక ఉపవాస ప్రార్థన',
        eventTitleEn: 'Lent 40-Day Fasting Prayer',
        subtitleTe: 'వినయ హృదయముతో ప్రార్థన • సిలువ ధ్యానం • ఆత్మీయ నూతనత్వం',
        dateTimeLabel: 'ప్రతి శుక్రవారం • ఉదయం 10:00 గం||లకు',
        secondaryTimingLabel: 'ప్రతిరోజు సాయంత్రం 6:30 గం||లకు లెంట్ వాక్య ధ్యాన కూడిక',
        customNote: 'ఉపవాసముతో, ప్రార్థనతో ప్రభువు సన్నిధిని వెదకుదాం',
        verse: makeVerse({
          referenceTe: 'యోవేలు 2:12-13',
          referenceEn: 'Joel 2:12-13',
          textTe: 'ఇప్పుడైనను మీరు ఉపవాసముండి కన్నీరు విడుచుచు దుఃఖించుచు పూర్ణహృదయముతో నా యొద్దకు మళ్లుడని యెహోవా సెలవిచ్చుచున్నాడు.',
          textEn: 'Even now, declares the LORD, return to me with all your heart, with fasting and weeping and mourning.',
          bookCode: 'JOL',
          chapter: 2,
          verseRange: '12-13',
        }),
      },
      {
        badgeTe: 'అర్ధరాత్రి విజ్ఞాపన జాగరణ',
        badgeEn: 'Lent Night Vigil',
        templateId: 'all-night-prayer',
        formatId: 'whatsapp-group',
        themeId: 'royal-gold',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'royal-velvet',
        timeOfDayMode: 'night',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'arch',
        backdropId: 'scenic-starry-vigil',
        eventTitleTe: 'లెంట్ రాత్రి ఉపవాస ప్రార్థన',
        eventTitleEn: 'Lent Night Intercession Vigil',
        subtitleTe: 'గేత్సేమనే ప్రార్థనాత్మలో మెలకువగా ఉండి దేశం, సంఘం కొరకు విజ్ఞాపన చేద్దాం',
        dateTimeLabel: 'ఈ శుక్రవారం రాత్రి 9:30 నుండి తెల్లవారుజాము 4:30 వరకు',
        secondaryTimingLabel: 'ప్రత్యేక సిలువ గీతాలు & పశ్చాత్తాప ప్రార్థనలు',
        customNote: 'పవిత్ర జీవనం కొరకు ఆత్మీయ సిద్ధపాటు',
        verse: makeVerse({
          referenceTe: 'కీర్తనలు 51:10',
          referenceEn: 'Psalm 51:10',
          textTe: 'దేవా, నా యందు శుద్ధహృదయము కలుగజేయుము; నా అంతరంగములో స్థిరమైన మనస్సును నూతనముగా పుట్టించుము.',
          textEn: 'Create in me a pure heart, O God, and renew a steadfast spirit within me.',
          bookCode: 'PSA',
          chapter: 51,
          verseRange: '10',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'రాబోవు పవిత్ర వారం టీజర్',
      badgeEn: 'Upcoming Passion Week',
      templateId: 'sunday-worship',
      formatId: 'whatsapp-status',
      themeId: 'deep-maroon',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'vintage-sepia',
      timeOfDayMode: 'sunset',
      borderFrameId: 'arch-sanctuary',
      portraitFrameStyle: 'double-ring',
      backdropId: 'scenic-candle-bokeh',
      eventTitleTe: 'మట్టల ఆదివారం & శ్రమల వారం',
      eventTitleEn: 'Palm Sunday & Passion Week Preparation',
      subtitleTe: 'హోసన్నా స్తుతులతో ప్రారంభమగు పవిత్ర వారం ఆరాధనలకు సిద్ధపడండి',
      dateTimeLabel: 'త్వరలో • ఉదయం 9:00 గం||లకు ప్రత్యేక మట్టల ఊరేగింపు',
      secondaryTimingLabel: 'గుడ్ ఫ్రైడే & ఈస్టర్ పునరుత్థాన ఆరాధనల వివరాలు త్వరలో',
      customNote: 'లెంట్ దినములలో వాక్య పఠనంతో సిద్ధపడండి',
      verse: makeVerse({
        referenceTe: 'యెషయా 58:6',
        referenceEn: 'Isaiah 58:6',
        textTe: 'దుర్మార్గత కట్లను విప్పుటయు, నొగడి కట్లను విడిపించుటయు నేను ఏర్పరచుకొనిన ఉపవాసము గదా?',
        textEn: 'Is not this the kind of fasting I have chosen: to loose the chains of injustice and set the oppressed free?',
        bookCode: 'ISA',
        chapter: 58,
        verseRange: '6',
      }),
    },
  },
  'palm-good-friday': {
    id: 'palm-good-friday',
    nameTe: 'మట్టల ఆదివారం • శుభ శుక్రవారం',
    nameEn: 'Palm Sunday & Good Friday Passion',
    bannerTe: 'శ్రమల వారం & శుభ శుక్రవారం (గుడ్ ఫ్రైడే) సప్త వాక్కుల ధ్యాన పోస్టర్లు',
    bannerEn: 'Passion Week & Good Friday 7 Last Words meditation posters ready',
    heroCards: [
      {
        badgeTe: 'గుడ్ ఫ్రైడే • సప్త వాక్కుల ధ్యానం',
        badgeEn: 'Good Friday Service',
        templateId: 'fasting-prayer',
        formatId: 'whatsapp-status',
        themeId: 'deep-maroon',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'cinema-vignette',
        timeOfDayMode: 'sunset',
        borderFrameId: 'royal-filigree',
        portraitFrameStyle: 'oval',
        backdropId: 'scenic-stained-light',
        eventTitleTe: 'శుభ శుక్రవారం • కల్వరి సప్త వాక్కులు',
        eventTitleEn: 'Good Friday • Seven Words from the Cross',
        subtitleTe: 'కల్వరి సిలువపై ప్రభువు పలికిన ఏడు అమూల్య వాక్కుల భక్తిపూర్వక ధ్యానం',
        dateTimeLabel: 'శుభ శుక్రవారం • ఉదయం 10:00 నుండి మధ్యాహ్నం 3:00 వరకు',
        secondaryTimingLabel: 'మధ్యాహ్నం 12:00 – 3:00 వరకు ప్రత్యేక సిలువ ధ్యాన ఆరాధన & ప్రభువు బల్ల',
        customNote: 'సిలువ ప్రేమను స్మరించుకుంటూ భక్తిశ్రద్ధలతో పాల్గొనండి',
        verse: makeVerse({
          referenceTe: 'యెషయా 53:5',
          referenceEn: 'Isaiah 53:5',
          textTe: 'మన అతిక్రమక్రియలను బట్టి అతడు గాయపరచబడెను; మనకు సమాధానము కలుగజేయు శిక్ష అతని మీద పడెను.',
          textEn: 'He was pierced for our transgressions, he was crushed for our iniquities; by his wounds we are healed.',
          bookCode: 'ISA',
          chapter: 53,
          verseRange: '5',
        }),
      },
      {
        badgeTe: 'మట్టల ఆదివారం & పవిత్ర వార ఆరాధన',
        badgeEn: 'Palm Sunday & Maundy',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-group',
        themeId: 'royal-gold',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'vintage-sepia',
        timeOfDayMode: 'daylight',
        borderFrameId: 'arch-sanctuary',
        portraitFrameStyle: 'arch',
        backdropId: 'scenic-candle-bokeh',
        eventTitleTe: 'హోసన్నా! మట్టల ఆదివారం & శ్రమల వారం',
        eventTitleEn: 'Palm Sunday & Passion Week Worship',
        subtitleTe: 'దావీదు కుమారునికి హోసన్నా • ప్రతిరోజు సాయంత్రం శ్రమల వార ప్రత్యేక ధ్యానాలు',
        dateTimeLabel: 'మట్టల ఆదివారం ఉదయం 8:30 గం||లకు • రాత్రి 7:00 గం||లకు',
        secondaryTimingLabel: 'మాండీ గురువారం రాత్రి 7:00 గం||లకు పాద ప్రక్షాళన & ప్రభువు రాత్రి భోజనం',
        customNote: 'కుటుంబమంతా కలిసి పవిత్ర వార ఆరాధనలలో పాలుపొందండి',
        verse: makeVerse({
          referenceTe: 'యోహాను 19:30',
          referenceEn: 'John 19:30',
          textTe: 'యేసు ఆ చిరక పుచ్చుకొని — సమాప్తమైనదని చెప్పి తల వంచి ఆత్మను అప్పగించెను.',
          textEn: 'When he had received the drink, Jesus said, “It is finished.” With that, he bowed his head and gave up his spirit.',
          bookCode: 'JHN',
          chapter: 19,
          verseRange: '30',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'త్వరలో • ఈస్టర్ అరుణోదయ విజయోత్సవం',
      badgeEn: 'Upcoming Easter Dawn',
      templateId: 'revival-gospel',
      formatId: 'whatsapp-status',
      themeId: 'warm-sunrise',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'golden-hour',
      timeOfDayMode: 'dawn',
      borderFrameId: 'easter-halo-arch',
      portraitFrameStyle: 'starburst-crest',
      backdropId: 'scenic-golden-dawn',
      eventTitleTe: 'ఈస్టర్ అరుణోదయ పునరుత్థాన ఆరాధన',
      eventTitleEn: 'Easter Sunrise Resurrection Teaser',
      subtitleTe: 'మరణమును జయించి తిరిగి లేచిన సజీవ రక్షకుని విజయ ఆరాధన',
      dateTimeLabel: 'ఈస్టర్ ఆదివారం • తెల్లవారుజాము 5:00 గం||లకు',
      secondaryTimingLabel: 'ఉదయం 9:00 గం||లకు మహా ఈస్టర్ ఆరాధన & సంఘ ప్రేమ విందు',
      customNote: 'హల్లెలూయా! క్రీస్తు తిరిగి లేచెను',
      verse: makeVerse({
        referenceTe: 'జెకర్యా 9:9',
        referenceEn: 'Zechariah 9:9',
        textTe: 'సీయోను కుమారీ, మిగుల సంతోషించుము; ఇదిగో నీ రాజు నీతిపరుడును రక్షణ గలవాడునై నీ యొద్దకు వచ్చుచున్నాడు.',
        textEn: 'Rejoice greatly, Daughter Zion! See, your king comes to you, righteous and victorious.',
        bookCode: 'ZEC',
        chapter: 9,
        verseRange: '9',
      }),
    },
  },
  'easter-resurrection': {
    id: 'easter-resurrection',
    nameTe: 'పునరుత్థాన (ఈస్టర్) విజయోత్సవం',
    nameEn: 'Easter Resurrection Victory',
    bannerTe: 'క్రీస్తు తిరిగి లేచెను! ఈస్టర్ అరుణోదయ & పునరుత్థాన ఆరాధన పోస్టర్లు',
    bannerEn: 'He Is Risen! Easter Sunrise & Resurrection Worship flyers ready',
    heroCards: [
      {
        badgeTe: 'ఈస్టర్ మహా ఆరాధన',
        badgeEn: 'Easter Resurrection',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-status',
        themeId: 'warm-sunrise',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'golden-hour',
        timeOfDayMode: 'dawn',
        borderFrameId: 'easter-halo-arch',
        portraitFrameStyle: 'starburst-crest',
        backdropId: 'scenic-golden-dawn',
        eventTitleTe: 'పునరుత్థాన (ఈస్టర్) ఆరాధన',
        eventTitleEn: 'Easter Resurrection Worship Service',
        subtitleTe: 'ఆయన ఇక్కడ లేడు, తాను చెప్పినట్టే తిరిగి లేచెను! సజీవ రక్షకునికి స్తుతి',
        dateTimeLabel: 'ఈస్టర్ ఆదివారం • ఉదయం 5:30 గం||ల అరుణోదయ ఆరాధన',
        secondaryTimingLabel: 'ఉదయం 9:30 గం||లకు మహా పునరుత్థాన ఆరాధన • పిల్లల పాటలు & ప్రేమ విందు',
        customNote: 'హల్లెలూయా! మీకు శుభ ఈస్టర్ శుభాకాంక్షలు',
        verse: makeVerse({
          referenceTe: 'మత్తయి 28:6',
          referenceEn: 'Matthew 28:6',
          textTe: 'ఆయన ఇక్కడ లేడు; తాను చెప్పినట్టే ఆయన లేచియున్నాడు. రండి, ప్రభువు పండుకొనిన స్థలమును చూడుడి.',
          textEn: 'He is not here; he has risen, just as he said. Come and see the place where he lay.',
          bookCode: 'MAT',
          chapter: 28,
          verseRange: '6',
        }),
      },
      {
        badgeTe: 'అరుణోదయ విజయ గీతాలు',
        badgeEn: 'Sunrise Victory',
        templateId: 'revival-gospel',
        formatId: 'whatsapp-group',
        themeId: 'royal-gold',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'soft-glow',
        timeOfDayMode: 'dawn',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-mountain-peace',
        eventTitleTe: 'సజీవ క్రీస్తు • విజయ సువార్త సభ',
        eventTitleEn: 'Living Hope Easter Celebration',
        subtitleTe: 'పునరుత్థాన శక్తి మన కుటుంబాలకు నూతన జీవమును మరియు నిరీక్షణను అనుగ్రహించును',
        dateTimeLabel: 'ఈస్టర్ ఆదివారం • సాయంత్రం 6:00 గం||లకు',
        secondaryTimingLabel: 'విజయ సాక్ష్యాలు • ప్రత్యేక కొయర్ ఆరాధన • ఆశీర్వాద ప్రార్థన',
        customNote: 'స్నేహితులు & బంధువులతో కలిసి రండి',
        verse: makeVerse({
          referenceTe: 'యోహాను 11:25',
          referenceEn: 'John 11:25',
          textTe: 'యేసు — పునరుత్థానమును జీవమును నేనే; నా యందు విశ్వాసముంచువాడు చనిపోయినను బ్రతుకును.',
          textEn: 'Jesus said, “I am the resurrection and the life. The one who believes in me will live, even though they die.”',
          bookCode: 'JHN',
          chapter: 11,
          verseRange: '25',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'పునరుత్థాన వార ఆశీర్వాదం',
      badgeEn: 'Easter Week Praise',
      templateId: 'all-night-prayer',
      formatId: 'whatsapp-status',
      themeId: 'emerald-ivory',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'crisp-hdr',
      timeOfDayMode: 'night',
      borderFrameId: 'easter-halo-arch',
      portraitFrameStyle: 'arch',
      backdropId: 'scenic-peaceful-sky',
      eventTitleTe: 'విజయ స్తుతి & సాక్ష్య ఆరాధన',
      eventTitleEn: 'Resurrection Testimony & Praise',
      subtitleTe: 'మరణపు ముల్లును విరచిన క్రీస్తులో మనకు నిత్య జయము కలుగును గాక',
      dateTimeLabel: 'ఈ శుక్రవారం రాత్రి 8:00 గం||లకు',
      secondaryTimingLabel: 'ప్రత్యేక స్తుతి ఆరాధన & పెంతెకొస్తు ఆత్మ ఉజ్జీవ సిద్ధపాటు',
      customNote: 'మన ప్రభువైన యేసు క్రీస్తు ద్వారా జయము అనుగ్రహించు దేవునికి స్తోత్రం',
      verse: makeVerse({
        referenceTe: '1 కొరింథీయులకు 15:57',
        referenceEn: '1 Corinthians 15:57',
        textTe: 'అయినను మన ప్రభువైన యేసు క్రీస్తు మూలముగా మనకు జయము అనుగ్రహించుచున్న దేవునికి స్తోత్రము కలుగును గాక.',
        textEn: 'But thanks be to God! He gives us the victory through our Lord Jesus Christ.',
        bookCode: '1CO',
        chapter: 15,
        verseRange: '57',
      }),
    },
  },
  'pentecost-spirit': {
    id: 'pentecost-spirit',
    nameTe: 'పెంతెకొస్తు పరిశుద్ధాత్మ ఉజ్జీవం',
    nameEn: 'Pentecost Spirit Outpouring',
    bannerTe: 'పెంతెకొస్తు పరిశుద్ధాత్మ అభిషేక ఆరాధన & ఉజ్జీవ కూడికల పోస్టర్లు',
    bannerEn: 'Pentecost Sunday & Holy Spirit Revival posters ready today',
    heroCards: [
      {
        badgeTe: 'పెంతెకొస్తు ఆత్మ అభిషేక ఆరాధన',
        badgeEn: 'Pentecost Sunday',
        templateId: 'revival-gospel',
        formatId: 'whatsapp-status',
        themeId: 'deep-maroon',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'golden-hour',
        timeOfDayMode: 'dawn',
        borderFrameId: 'royal-filigree',
        portraitFrameStyle: 'starburst-crest',
        backdropId: 'scenic-candle-bokeh',
        eventTitleTe: 'పెంతెకొస్తు పరిశుద్ధాత్మ ఉజ్జీవం',
        eventTitleEn: 'Pentecost Holy Spirit Outpouring',
        subtitleTe: 'పైనుండి వచ్చు శక్తిని పొందుకుందాం • ప్రత్యేక అభిషేక వాక్యం & ఆత్మ ఆరాధన',
        dateTimeLabel: 'పెంతెకొస్తు ఆదివారం • ఉదయం 9:30 గం||లకు',
        secondaryTimingLabel: 'సాయంత్రం 6:00 గం||లకు అగ్ని అభిషేక ఉజ్జీవ కూడిక',
        customNote: 'సంఘమంతా ఏకమనస్సుతో ప్రార్థనలో పాలుపొందండి',
        verse: makeVerse({
          referenceTe: 'అపొ. కార్యములు 2:4',
          referenceEn: 'Acts 2:4',
          textTe: 'వారందరు పరిశుద్ధాత్మతో నిండినవారై ఆ ఆత్మ వారికి వాక్శక్తి అనుగ్రహించిన కొలది అన్యభాషలతో మాటలాడసాగిరి.',
          textEn: 'All of them were filled with the Holy Spirit and began to speak in other tongues as the Spirit enabled them.',
          bookCode: 'ACT',
          chapter: 2,
          verseRange: '4',
        }),
      },
      {
        badgeTe: 'మేడగది ఏకమనస్సు ప్రార్థన',
        badgeEn: 'Upper Room Vigil',
        templateId: 'all-night-prayer',
        formatId: 'whatsapp-group',
        themeId: 'royal-gold',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'royal-velvet',
        timeOfDayMode: 'night',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-stained-light',
        eventTitleTe: 'పరిశుద్ధాత్మ సన్నిధి జాగరణ',
        eventTitleEn: 'Upper Room Spirit Vigil',
        subtitleTe: 'ఆత్మ వరముల కొరకు, సంఘ ఉజ్జీవం కొరకు రాత్రి ప్రత్యేక ప్రార్థన',
        dateTimeLabel: 'ఈ శుక్రవారం రాత్రి 9:00 నుండి తెల్లవారుజాము వరకు',
        secondaryTimingLabel: 'నిరంతర స్తుతి • ఆత్మ నడిపింపు ప్రార్థనలు',
        customNote: 'యౌవనులు, కుటుంబాలు తప్పక పాల్గొనండి',
        verse: makeVerse({
          referenceTe: 'అపొ. కార్యములు 1:8',
          referenceEn: 'Acts 1:8',
          textTe: 'అయినను పరిశుద్ధాత్మ మీ మీదికి వచ్చునప్పుడు మీరు శక్తి నొందెదరు గనుక మీరు నాకు సాక్షులై యుందురు.',
          textEn: 'But you will receive power when the Holy Spirit comes on you; and you will be my witnesses.',
          bookCode: 'ACT',
          chapter: 1,
          verseRange: '8',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'ఆత్మఫల ఆరాధన',
      badgeEn: 'Spirit-Filled Sunday',
      templateId: 'sunday-worship',
      formatId: 'whatsapp-status',
      themeId: 'warm-sunrise',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'crisp-hdr',
      timeOfDayMode: 'daylight',
      borderFrameId: 'arch-sanctuary',
      portraitFrameStyle: 'arch',
      backdropId: 'scenic-peaceful-sky',
      eventTitleTe: 'ఆత్మ నడిపింపు ఆదివారం ఆరాధన',
      eventTitleEn: 'Spirit-Led Sunday Fellowship',
      subtitleTe: 'సకల జనములపై దేవుని ఆత్మ కుమ్మరింపబడే ఆశీర్వాద సమయం',
      dateTimeLabel: 'ఈ ఆదివారం • ఉదయం 9:30 గం||లకు',
      secondaryTimingLabel: 'సాయంత్రం 6:00 గం||లకు బైబిల్ పఠన కూడిక',
      customNote: 'విశ్వాసులందరికీ ప్రేమపూర్వక ఆహ్వానం',
      verse: makeVerse({
        referenceTe: 'యోవేలు 2:28',
        referenceEn: 'Joel 2:28',
        textTe: 'తరువాత నేను సర్వశరీరుల మీద నా ఆత్మను కుమ్మరింతును; మీ కుమారులును మీ కుమార్తెలును ప్రవచింతురు.',
        textEn: 'And afterward, I will pour out my Spirit on all people. Your sons and daughters will prophesy.',
        bookCode: 'JOL',
        chapter: 2,
        verseRange: '28',
      }),
    },
  },
  'vbs-summer': {
    id: 'vbs-summer',
    nameTe: 'VBS వేసవి బైబిల్ పాఠశాల సీజన్',
    nameEn: 'VBS Summer Bible Camp',
    bannerTe: 'పిల్లల VBS వేసవి బైబిల్ శిబిరం & సండే స్కూల్ ప్రత్యేక పోస్టర్లు',
    bannerEn: 'Joyful Vacation Bible School (VBS) summer camp flyers ready',
    heroCards: [
      {
        badgeTe: 'VBS వేసవి బైబిల్ శిబిరం',
        badgeEn: 'VBS Kids Camp',
        templateId: 'vbs-announcement',
        formatId: 'whatsapp-group',
        themeId: 'warm-sunrise',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'soft-glow',
        timeOfDayMode: 'daylight',
        borderFrameId: 'festive-floral',
        portraitFrameStyle: 'none',
        backdropId: 'scenic-peaceful-sky',
        eventTitleTe: 'VBS వేసవి బైబిల్ పాఠశాల',
        eventTitleEn: 'Vacation Bible School 2026',
        subtitleTe: 'బాలబాలికలకు ఆనందకర యాక్షన్ పాటలు • బైబిల్ కథలు • క్రాఫ్ట్స్ • ఆటలు & బహుమతులు',
        dateTimeLabel: 'మే 14 నుండి 19 వరకు • ఉదయం 9:00 నుండి మధ్యాహ్నం 12:30 వరకు',
        secondaryTimingLabel: 'చివరి రోజున తల్లిదండ్రుల సమక్షంలో గ్రాండ్ VBS ఫినాలే & బహుమతులు',
        customNote: '5 నుండి 15 సం|| పిల్లలందరికీ ఉచిత ప్రవేశం & స్నాక్స్',
        verse: makeVerse({
          referenceTe: 'సామెతలు 22:6',
          referenceEn: 'Proverbs 22:6',
          textTe: 'బాలుడు నడువవలసిన త్రోవను వానికి నేర్పుము; వాడు పెద్దవాడైనప్పుడు దాని నుండి తొలగిపోడు.',
          textEn: 'Start children off on the way they should go, and even when they are old they will not turn from it.',
          bookCode: 'PRO',
          chapter: 22,
          verseRange: '6',
        }),
      },
      {
        badgeTe: 'బాలల ఆశీర్వాద ఆదివారం',
        badgeEn: 'Children Blessing',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-status',
        themeId: 'emerald-ivory',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'crisp-hdr',
        timeOfDayMode: 'daylight',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'rounded',
        backdropId: 'scenic-festive-floral',
        eventTitleTe: 'VBS గ్రాడ్యుయేషన్ & పిల్లల ఆరాధన',
        eventTitleEn: 'VBS Finale & Children Sunday',
        subtitleTe: 'పిల్లల జ్ఞాపకార్థ వాక్యాల పోటీలు • ప్రత్యేక గీతాలాపన • బహుమతి ప్రదానం',
        dateTimeLabel: 'ఆదివారం ఉదయం 9:30 గం||లకు',
        secondaryTimingLabel: 'సండే స్కూల్ ఉపాధ్యాయుల సన్మానం & తల్లిదండ్రుల ప్రార్థన',
        customNote: 'తల్లిదండ్రులందరూ పిల్లలతో తప్పక హాజరుకాగలరు',
        verse: makeVerse({
          referenceTe: 'మత్తయి 19:14',
          referenceEn: 'Matthew 19:14',
          textTe: 'యేసు — చిన్న పిల్లలను నా యొద్దకు రానియ్యుడి, వారిని ఆటంకపరచకుడి; పరలోకరాజ్యము ఈలాటివారిదే అనెను.',
          textEn: 'Jesus said, “Let the little children come to me, and do not hinder them, for the kingdom of heaven belongs to such as these.”',
          bookCode: 'MAT',
          chapter: 19,
          verseRange: '14',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'త్వరలో • పెంతెకొస్తు ఆత్మ ఉజ్జీవం',
      badgeEn: 'Upcoming Pentecost',
      templateId: 'revival-gospel',
      formatId: 'whatsapp-status',
      themeId: 'deep-maroon',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'golden-hour',
      timeOfDayMode: 'sunset',
      borderFrameId: 'double-gold',
      portraitFrameStyle: 'circle',
      backdropId: 'scenic-golden-dawn',
      eventTitleTe: 'యూత్ & కుటుంబ ఆత్మ ఉజ్జీవ సభ',
      eventTitleEn: 'Summer Family & Pentecost Preparation',
      subtitleTe: 'వేసవిలో కుటుంబమంతా దేవుని వాక్య వెలుగులో ఆనందించు ప్రత్యేక కూడిక',
      dateTimeLabel: 'వచ్చే శని & ఆదివారాలు • సాయంత్రం 6:30 గం||లకు',
      secondaryTimingLabel: 'ప్రత్యేక యువజన గీతాలు & కుటుంబ ఆశీర్వాద ప్రార్థన',
      customNote: 'అందరికీ ప్రేమపూర్వక ఆహ్వానం',
      verse: makeVerse({
        referenceTe: 'కీర్తనలు 119:105',
        referenceEn: 'Psalm 119:105',
        textTe: 'నీ వాక్యము నా పాదములకు దీపమును నా త్రోవకు వెలుగునై యున్నది.',
        textEn: 'Your word is a lamp for my feet, a light on my path.',
        bookCode: 'PSA',
        chapter: 119,
        verseRange: '105',
      }),
    },
  },
  'independence-prayer': {
    id: 'independence-prayer',
    nameTe: 'స్వాతంత్ర్య దినోత్సవ దేశ క్షేమ ప్రార్థన',
    nameEn: 'Independence Day Nation Prayer',
    bannerTe: 'ఆగస్టు 15 స్వాతంత్ర్య దినోత్సవ దేశ ప్రార్థన & సమాధాన ఆరాధన పోస్టర్లు',
    bannerEn: 'Independence Day Prayer for India & Peace Service posters ready',
    heroCards: [
      {
        badgeTe: 'ఆగస్టు 15 దేశ క్షేమ ప్రార్థన',
        badgeEn: 'Independence Day Prayer',
        templateId: 'fasting-prayer',
        formatId: 'whatsapp-status',
        themeId: 'warm-sunrise',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'crisp-hdr',
        timeOfDayMode: 'dawn',
        borderFrameId: 'royal-filigree',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-golden-dawn',
        eventTitleTe: 'స్వాతంత్ర్య దినోత్సవ దేశ ప్రార్థన',
        eventTitleEn: 'Independence Day Prayer for Our Nation',
        subtitleTe: 'భారత దేశ సమగ్రత, ప్రజల క్షేమం, వర్షాలు & పంటల సమృద్ధి కొరకు ప్రత్యేక విజ్ఞాపన',
        dateTimeLabel: 'ఆగస్టు 15 • ఉదయం 8:30 గం||లకు',
        secondaryTimingLabel: 'జాతీయ జెండా వందనం • దేశభక్తి గీతాలు • సంఘ శాంతి ప్రార్థన',
        customNote: 'సత్యము మిమ్మును స్వతంత్రులనుగా చేయును — ఆగస్టు 15 శుభాకాంక్షలు',
        verse: makeVerse({
          referenceTe: '2 దినవృత్తాంతములు 7:14',
          referenceEn: '2 Chronicles 7:14',
          textTe: 'నా పేరు పెట్టబడిన నా జనులు తమ్మును తాము తగ్గించుకొని ప్రార్థన చేసినయెడల నేను వారి దేశమును స్వస్థపరచెదను.',
          textEn: 'If my people, who are called by my name, will humble themselves and pray, I will hear from heaven and heal their land.',
          bookCode: '2CH',
          chapter: 7,
          verseRange: '14',
        }),
      },
      {
        badgeTe: 'సమాధాన & కృతజ్ఞతా ఆరాధన',
        badgeEn: 'Freedom & Peace',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-group',
        themeId: 'emerald-ivory',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'soft-glow',
        timeOfDayMode: 'daylight',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'arch',
        backdropId: 'scenic-peaceful-sky',
        eventTitleTe: 'సమాధానకర దేశ ఆశీర్వాద ఆరాధన',
        eventTitleEn: 'Worship for Peace & Prosperity',
        subtitleTe: 'ప్రతి రాష్ట్రం, ప్రతి జిల్లా, ప్రతి కుటుంబంలో క్రీస్తు సమాధానము నిలిచియుండును గాక',
        dateTimeLabel: 'ఆగస్టు 15 • సాయంత్రం 6:00 గం||లకు',
        secondaryTimingLabel: 'రైతులు, కార్మికులు, విద్యార్థులు & పాలకుల కొరకు ప్రత్యేక ప్రార్థనలు',
        customNote: 'అందరికీ ప్రేమపూర్వక ఆహ్వానం',
        verse: makeVerse({
          referenceTe: 'కీర్తనలు 144:15',
          referenceEn: 'Psalm 144:15',
          textTe: 'ఇట్టి స్థితిగల జనులు ధన్యులు; యెహోవాను తమకు దేవునిగా గల జనులు ధన్యులు.',
          textEn: 'Blessed is the people of whom this is true; blessed is the people whose God is the LORD.',
          bookCode: 'PSA',
          chapter: 144,
          verseRange: '15',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'యువజన సేవ & సాక్ష్య కూడిక',
      badgeEn: 'Youth Nation Builders',
      templateId: 'revival-gospel',
      formatId: 'whatsapp-status',
      themeId: 'royal-gold',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'golden-hour',
      timeOfDayMode: 'sunset',
      borderFrameId: 'arch-sanctuary',
      portraitFrameStyle: 'octagon',
      backdropId: 'scenic-mountain-peace',
      eventTitleTe: 'నవ తరం • క్రీస్తులో నిజమైన స్వాతంత్ర్యం',
      eventTitleEn: 'True Freedom in Christ Rally',
      subtitleTe: 'వ్యసనాలు, భయాలు లేని నూతన జీవితం • యువతకు ఆత్మీయ విమోచన సభ',
      dateTimeLabel: 'ఈ ఆదివారం • సాయంత్రం 6:30 గం||లకు',
      secondaryTimingLabel: 'ప్రత్యేక సాక్ష్యాలు & యువజన ఆశీర్వాద ప్రార్థన',
      customNote: 'స్నేహితులతో తప్పక హాజరుకాగలరు',
      verse: makeVerse({
        referenceTe: 'గలతీయులకు 5:1',
        referenceEn: 'Galatians 5:1',
        textTe: 'ఈ స్వాతంత్ర్యము అనుభవించుటకు క్రీస్తు మనలను స్వతంత్రులనుగా చేసియున్నాడు.',
        textEn: 'It is for freedom that Christ has set us free. Stand firm, then.',
        bookCode: 'GAL',
        chapter: 5,
        verseRange: '1',
      }),
    },
  },
  'harvest-thanksgiving': {
    id: 'harvest-thanksgiving',
    nameTe: 'కోత & కృతజ్ఞతార్పణ పండుగ',
    nameEn: 'Harvest & Thanksgiving Festival',
    bannerTe: 'సంవత్సరపు కోత పండుగ & కృతజ్ఞతార్పణ ఆరాధన పోస్టర్లు సిద్ధం',
    bannerEn: 'Harvest & Thanksgiving Festival posters ready for your church',
    heroCards: [
      {
        badgeTe: 'కోత పండుగ & కృతజ్ఞతా ఆరాధన',
        badgeEn: 'Harvest Thanksgiving',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-status',
        themeId: 'warm-sunrise',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'golden-hour',
        timeOfDayMode: 'dawn',
        borderFrameId: 'festive-floral',
        portraitFrameStyle: 'starburst-crest',
        backdropId: 'scenic-festive-floral',
        eventTitleTe: 'కోత పండుగ & కృతజ్ఞతార్పణ',
        eventTitleEn: 'Harvest & Thanksgiving Sunday',
        subtitleTe: 'దేవుడు అనుగ్రహించిన పంటలు, ఆరోగ్యం & సకల మేలుల కొరకు కృతజ్ఞతా స్తుతి ఆరాధన',
        dateTimeLabel: 'ఈ ఆదివారం • ఉదయం 9:30 గం||లకు',
        secondaryTimingLabel: 'ప్రథమ ఫల కానుకల సమర్పణ • సంఘ ప్రేమ విందు (Thanksgiving Feast)',
        customNote: 'మీ కుటుంబ ఆశీర్వాద సాక్ష్యములతో రండి',
        verse: makeVerse({
          referenceTe: 'కీర్తనలు 100:4',
          referenceEn: 'Psalm 100:4',
          textTe: 'కృతజ్ఞతార్పణలు చెల్లించుచు ఆయన గుమ్మములలో ప్రవేశించుడి; కీర్తనలు పాడుచు ఆయన ఆవరణములలో ప్రవేశించుడి.',
          textEn: 'Enter his gates with thanksgiving and his courts with praise; give thanks to him and praise his name.',
          bookCode: 'PSA',
          chapter: 100,
          verseRange: '4',
        }),
      },
      {
        badgeTe: 'కుటుంబ కృతజ్ఞతా స్తుతి కూడిక',
        badgeEn: 'Thanksgiving Praise',
        templateId: 'house-dedication',
        formatId: 'whatsapp-group',
        themeId: 'emerald-ivory',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'crisp-hdr',
        timeOfDayMode: 'daylight',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'arch',
        backdropId: 'scenic-golden-dawn',
        eventTitleTe: 'కుటుంబ కృతజ్ఞతా విందు & ప్రార్థన',
        eventTitleEn: 'Family Harvest Thanksgiving Feast',
        subtitleTe: 'సంవత్సరమంతా నడిపించిన ప్రభువు దయను బట్టి కృతజ్ఞతా గీతాలు & సహవాస విందు',
        dateTimeLabel: 'శనివారం ఉదయం 10:30 గం||లకు',
        secondaryTimingLabel: 'మధ్యాహ్నం 1:00 గం||లకు సంఘమంతా కలిసి కృతజ్ఞతా విందు',
        customNote: 'ఆయన దయ నిరంతరము నిలుచును — అందరికీ ఆహ్వానం',
        verse: makeVerse({
          referenceTe: 'కీర్తనలు 107:1',
          referenceEn: 'Psalm 107:1',
          textTe: 'యెహోవా దయాళుడు, ఆయన కృప నిరంతరముండును; ఆయనకు కృతజ్ఞతాస్తుతులు చెల్లించుడి.',
          textEn: 'Give thanks to the LORD, for he is good; his love endures forever.',
          bookCode: 'PSA',
          chapter: 107,
          verseRange: '1',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'త్వరలో • సువార్త కోత మహా సభలు',
      badgeEn: 'Upcoming Gospel Harvest',
      templateId: 'revival-gospel',
      formatId: 'whatsapp-status',
      themeId: 'deep-maroon',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'cinema-vignette',
      timeOfDayMode: 'sunset',
      borderFrameId: 'royal-filigree',
      portraitFrameStyle: 'double-ring',
      backdropId: 'scenic-candle-bokeh',
      eventTitleTe: 'ఆత్మల కోత • మహా సువార్త సభలు',
      eventTitleEn: 'Great Gospel Harvest Crusade',
      subtitleTe: 'పంట విస్తారముగా ఉన్నది • రక్షణ సువార్త ఉజ్జీవ మహా సభల ముందస్తు ఆహ్వానం',
      dateTimeLabel: 'నవంబర్ చివరి వారం • సాయంత్రం 6:30 గం||లకు',
      secondaryTimingLabel: 'అనంతరం క్రిస్మస్ ఆగమన క్యారల్స్ సిద్ధపాటు',
      customNote: 'సువార్త విత్తనములు చల్లుదాం — ఆత్మల కోత కోయుదాం',
      verse: makeVerse({
        referenceTe: '2 కొరింథీయులకు 9:10-11',
        referenceEn: '2 Corinthians 9:10-11',
        textTe: 'విత్తువానికి విత్తనమును భుజించుటకు ఆహారమును దయచేయువాడు మీ విత్తనమును సమృద్ధిగా ఫలింపజేయును.',
        textEn: 'Now he who supplies seed to the sower will also supply and increase your store of seed and enlarge the harvest.',
        bookCode: '2CO',
        chapter: 9,
        verseRange: '10-11',
      }),
    },
  },
  'sunday-weekly': {
    id: 'sunday-weekly',
    nameTe: 'వారపు ఆరాధన & ఉపవాస ప్రార్థన',
    nameEn: 'Weekly Worship & Prayer',
    bannerTe: 'ఈ వారం ఆదివారం ఆరాధన, శుక్రవారం ఉపవాస ప్రార్థన & యూత్ కూడికల కార్డులు',
    bannerEn: 'Fresh Weekly Sunday Worship, Fasting Prayer & Discipleship cards',
    heroCards: [
      {
        badgeTe: 'ఈ ఆదివారం ప్రత్యేక ఆరాధన',
        badgeEn: 'Sunday Worship',
        templateId: 'sunday-worship',
        formatId: 'whatsapp-status',
        themeId: 'royal-gold',
        designStyleId: 'festive-ribbon',
        designStyleLabelTe: 'ఫెస్టివ్ రిబ్బన్',
        designStyleLabelEn: 'Festive Ribbon',
        filterId: 'golden-hour',
        timeOfDayMode: 'dawn',
        borderFrameId: 'royal-filigree',
        portraitFrameStyle: 'double-ring',
        backdropId: 'scenic-stained-light',
        eventTitleTe: 'ప్రభువు దిన ఆరాధన కూడిక',
        eventTitleEn: 'Sunday Sanctuary Worship',
        subtitleTe: 'ఉత్సాహధ్వనితో ప్రభువు సన్నిధిలోనికి రండి • స్తుతి ఆరాధన & జీవ వాక్యం',
        dateTimeLabel: 'ఈ ఆదివారం • ఉదయం 9:30 గం||లకు',
        secondaryTimingLabel: 'ఉదయం 8:30 గం||లకు సండే స్కూల్ • సాయంత్రం 6:00 గం||లకు సాయంకాల ఆరాధన',
        customNote: 'కుటుంబ సమేతంగా పాల్గొని దేవుని ఆశీర్వాదం పొందండి',
        verse: makeVerse({
          referenceTe: 'కీర్తనలు 95:1-2',
          referenceEn: 'Psalm 95:1-2',
          textTe: 'రండి, యెహోవాను గూర్చి ఉత్సాహధ్వని చేయుదము; మన రక్షణ దుర్గమును బట్టి ఉత్సాహగానము చేయుదము.',
          textEn: 'Come, let us sing for joy to the LORD; let us shout aloud to the Rock of our salvation.',
          bookCode: 'PSA',
          chapter: 95,
          verseRange: '1-2',
        }),
      },
      {
        badgeTe: 'ఈ శుక్రవారం ఉపవాస ప్రార్థన',
        badgeEn: 'Friday Fasting',
        templateId: 'fasting-prayer',
        formatId: 'whatsapp-group',
        themeId: 'deep-maroon',
        designStyleId: 'editorial-glass',
        designStyleLabelTe: 'ఎడిటోరియల్ గ్లాస్',
        designStyleLabelEn: 'Editorial Glass',
        filterId: 'royal-velvet',
        timeOfDayMode: 'sunset',
        borderFrameId: 'floating-glass',
        portraitFrameStyle: 'octagon',
        backdropId: 'scenic-candle-bokeh',
        eventTitleTe: 'శుక్రవారం ఉపవాస & విజ్ఞాపన ప్రార్థన',
        eventTitleEn: 'Friday Fasting & Intercession',
        subtitleTe: 'కుటుంబ కష్టాలు, వ్యాధులు, ఉద్యోగ & విద్యా అవసరతల కొరకు ప్రత్యేక ప్రార్థన',
        dateTimeLabel: 'ఈ శుక్రవారం • ఉదయం 10:00 నుండి మధ్యాహ్నం 1:00 వరకు',
        secondaryTimingLabel: 'ప్రతి వ్యక్తి కొరకు పాస్టర్ గారి ప్రత్యేక ప్రార్థన',
        customNote: 'మీ ప్రార్థనా అవసరతలను వాట్సాప్‌లో పంపండి',
        verse: makeVerse({
          referenceTe: 'యాకోబు 5:16',
          referenceEn: 'James 5:16',
          textTe: 'నీతిమంతుని విజ్ఞాపన మనఃపూర్వకమైనదై బహు బలముగలదై యుండును.',
          textEn: 'The prayer of a righteous person is powerful and effective.',
          bookCode: 'JAS',
          chapter: 5,
          verseRange: '16',
        }),
      },
    ],
    upcomingCard: {
      badgeTe: 'రాత్రి జాగరణ ప్రార్థన',
      badgeEn: 'Monthly Night Vigil',
      templateId: 'all-night-prayer',
      formatId: 'whatsapp-status',
      themeId: 'royal-gold',
      designStyleId: 'modern-split-hero',
      designStyleLabelTe: 'మోడర్న్ స్ప్లిట్ హీరో',
      designStyleLabelEn: 'Modern Split Hero',
      filterId: 'midnight-indigo',
      timeOfDayMode: 'night',
      borderFrameId: 'arch-sanctuary',
      portraitFrameStyle: 'arch',
      backdropId: 'scenic-starry-vigil',
      eventTitleTe: 'నెలసరి అర్ధరాత్రి అభిషేక ప్రార్థన',
      eventTitleEn: 'Monthly All-Night Vigil',
      subtitleTe: 'ఆత్మలో బలపడుటకు రాత్రి 9:30 నుండి తెల్లవారుజాము వరకు ప్రత్యేక జాగరణ',
      dateTimeLabel: 'ఈ నెల చివరి శుక్రవారం • రాత్రి 9:30 గం||లకు',
      secondaryTimingLabel: 'ప్రత్యేక స్తుతి • వాక్యోపదేశం • కుటుంబ ఆశీర్వాద అభిషేకం',
      customNote: 'విశ్వాసులందరూ ప్రార్థనతో సిద్ధపడండి',
      verse: makeVerse({
        referenceTe: 'హెబ్రీయులకు 10:25',
        referenceEn: 'Hebrews 10:25',
        textTe: 'సమాజముగా కూడుట మానక, ఒకనినొకడు హెచ్చరించుచు, ఆ దినము సమీపించుట చూచినకొలది మరి ఎక్కువగా ఆలాగు చేయుదము.',
        textEn: 'Not giving up meeting together, as some are in the habit of doing, but encouraging one another.',
        bookCode: 'HEB',
        chapter: 10,
        verseRange: '25',
      }),
    },
  },
};

function parseIsoParts(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function formatIsoParts(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a Date or YYYY-MM-DD input into a stable YYYY-MM-DD calendar date string.
 */
export function toIsoDateString(dateOrIso: Date | string = new Date()): string {
  if (typeof dateOrIso === 'string') {
    const parsed = parseIsoParts(dateOrIso);
    if (parsed) {
      return formatIsoParts(parsed.year, parsed.month, parsed.day);
    }
    const d = new Date(dateOrIso);
    if (!Number.isNaN(d.getTime())) {
      return toIsoDateString(d);
    }
    return toIsoDateString(new Date());
  }

  if (Number.isNaN(dateOrIso.getTime())) {
    return toIsoDateString(new Date());
  }

  const isUtcMidnight =
    dateOrIso.getUTCHours() === 0 &&
    dateOrIso.getUTCMinutes() === 0 &&
    dateOrIso.getUTCSeconds() === 0 &&
    dateOrIso.getUTCMilliseconds() === 0;

  const isLocalMidnight =
    dateOrIso.getHours() === 0 &&
    dateOrIso.getMinutes() === 0 &&
    dateOrIso.getSeconds() === 0 &&
    dateOrIso.getMilliseconds() === 0;

  if (!isUtcMidnight && isLocalMidnight) {
    return formatIsoParts(
      dateOrIso.getFullYear(),
      dateOrIso.getMonth() + 1,
      dateOrIso.getDate(),
    );
  }

  return formatIsoParts(
    dateOrIso.getUTCFullYear(),
    dateOrIso.getUTCMonth() + 1,
    dateOrIso.getUTCDate(),
  );
}

/**
 * Computes Gregorian Easter Sunday for any year using the Anonymous Gregorian Computus.
 * Returns a Date at 12:00:00 UTC so calendar day/month match across both UTC and local offsets.
 */
export function computeEasterSunday(year: number): Date {
  const y = Math.trunc(Number.isFinite(year) ? year : new Date().getUTCFullYear());
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, month - 1, day, 12, 0, 0));
}

export function computeEasterSundayIso(year: number): string {
  const easter = computeEasterSunday(year);
  return formatIsoParts(
    easter.getUTCFullYear(),
    easter.getUTCMonth() + 1,
    easter.getUTCDate(),
  );
}

function dayDiffBetweenIso(dateIsoA: string, dateIsoB: string): number {
  const a = parseIsoParts(dateIsoA);
  const b = parseIsoParts(dateIsoB);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcA - utcB) / MS_PER_DAY);
}

export function deterministicDayHash(dateIso: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateIso.length; i++) {
    hash ^= dateIso.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Resolves the active seasonal/liturgical event for any date string or Date.
 * Priority ensures Pentecost (Easter + 42..50) supersedes VBS Summer Camp when dates overlap.
 */
export function resolveSeasonForDate(dateOrIso: Date | string = new Date()): SeasonalEventMeta {
  const iso = toIsoDateString(dateOrIso);
  const parts = parseIsoParts(iso) ?? { year: 2026, month: 1, day: 1 };
  const { year, month, day } = parts;

  // Fixed seasonal windows
  if ((month === 11 && day >= 27) || (month === 12 && day <= 20)) {
    return SEASONAL_CALENDAR_SPECS['advent-carols'];
  }
  if (month === 12 && day >= 21 && day <= 26) {
    return SEASONAL_CALENDAR_SPECS['christmas-celebration'];
  }
  if ((month === 12 && day >= 27) || (month === 1 && day <= 7)) {
    return SEASONAL_CALENDAR_SPECS['watchnight-newyear'];
  }
  if (month === 1 && day >= 20 && day <= 27) {
    return SEASONAL_CALENDAR_SPECS['republic-day-prayer'];
  }
  if (month === 8 && day >= 8 && day <= 16) {
    return SEASONAL_CALENDAR_SPECS['independence-prayer'];
  }
  if ((month === 10 && day >= 15) || (month === 11 && day <= 18)) {
    return SEASONAL_CALENDAR_SPECS['harvest-thanksgiving'];
  }

  // Movable Easter-cycle windows
  const easterIso = computeEasterSundayIso(year);
  const easterDiff = dayDiffBetweenIso(iso, easterIso);

  if (easterDiff >= -46 && easterDiff <= -8) {
    return SEASONAL_CALENDAR_SPECS['lent-fasting'];
  }
  if (easterDiff >= -7 && easterDiff <= -1) {
    return SEASONAL_CALENDAR_SPECS['palm-good-friday'];
  }
  if (easterDiff >= 0 && easterDiff <= 7) {
    return SEASONAL_CALENDAR_SPECS['easter-resurrection'];
  }
  if (easterDiff >= 42 && easterDiff <= 50) {
    return SEASONAL_CALENDAR_SPECS['pentecost-spirit'];
  }

  // VBS Summer Camp (checked after Pentecost so Pentecost takes precedence on overlap)
  if ((month === 5 && day >= 1) || (month === 6 && day <= 15)) {
    return SEASONAL_CALENDAR_SPECS['vbs-summer'];
  }

  return SEASONAL_CALENDAR_SPECS['sunday-weekly'];
}

function resolveBackdropForCard(backdropId: string) {
  return (
    getOfflineBackdropById(backdropId) ??
    OFFLINE_SCENIC_BACKDROPS[0]
  );
}

function mergeAiSuggestionIntoConfig(
  config: PosterConfig,
  suggestion?: AiDailyCardSuggestion,
): PosterConfig {
  if (!suggestion) return config;

  const nextTitleTe = suggestion.eventTitleTe?.trim()
    ? nfc(suggestion.eventTitleTe.trim())
    : config.fields.eventTitleTe;
  const nextTitleEn = suggestion.eventTitleEn?.trim()
    ? nfc(suggestion.eventTitleEn.trim())
    : config.fields.eventTitleEn;
  const nextSubtitleTe = suggestion.subtitleTe?.trim()
    ? nfc(suggestion.subtitleTe.trim())
    : config.fields.subtitleTe;
  const nextDateTime = suggestion.dateTimeLabel?.trim()
    ? nfc(suggestion.dateTimeLabel.trim())
    : config.fields.dateTimeLabel;
  const nextSecondaryTiming = suggestion.secondaryTimingLabel?.trim()
    ? nfc(suggestion.secondaryTimingLabel.trim())
    : config.fields.secondaryTimingLabel;
  const nextCustomNote = suggestion.customNote?.trim()
    ? nfc(suggestion.customNote.trim())
    : config.fields.customNote;

  const hasAiVerse = Boolean(
    suggestion.verseTextTe?.trim() && suggestion.verseReferenceTe?.trim(),
  );
  const nextVerse: BibleVerseSelection = hasAiVerse
    ? {
        referenceTe: nfc(suggestion.verseReferenceTe!.trim()),
        referenceEn: nfc(
          suggestion.verseReferenceEn?.trim() || config.fields.verse.referenceEn,
        ),
        textTe: nfc(suggestion.verseTextTe!.trim()),
        textEn: nfc(suggestion.verseTextEn?.trim() || config.fields.verse.textEn),
        source: 'custom',
      }
    : { ...config.fields.verse };

  const validPoints =
    Array.isArray(suggestion.sermonPoints) &&
    suggestion.sermonPoints.length === 3 &&
    suggestion.sermonPoints.every((p) => typeof p === 'string' && p.trim().length > 0)
      ? ([
          nfc(suggestion.sermonPoints[0].trim()),
          nfc(suggestion.sermonPoints[1].trim()),
          nfc(suggestion.sermonPoints[2].trim()),
        ] as [string, string, string])
      : ([...config.fields.sermonPoints] as [string, string, string]);

  const nextApplication = suggestion.sermonApplication?.trim()
    ? nfc(suggestion.sermonApplication.trim())
    : config.fields.sermonApplication;

  return {
    ...config,
    fields: {
      ...config.fields,
      eventTitleTe: nextTitleTe,
      eventTitleEn: nextTitleEn,
      subtitleTe: nextSubtitleTe,
      dateTimeLabel: nextDateTime,
      secondaryTimingLabel: nextSecondaryTiming,
      customNote: nextCustomNote,
      verse: nextVerse,
      sermonPoints: validPoints,
      sermonApplication: nextApplication,
    },
  };
}

function buildShowcaseConfig(params: {
  id: string;
  templateId: TemplateId;
  formatId: ExportFormatId;
  themeId: ThemeId;
  designStyleId: PosterDesignStyleId;
  filterId: PosterFilterId;
  timeOfDayMode: TimeOfDayMode;
  borderFrameId: PosterBorderFrameId;
  portraitFrameStyle: PhotoFrameStyle;
  backdropId: string;
  church: SampleChurchProfile;
  portraitDataUrl?: string;
  showPortrait: boolean;
  eventTitleTe: string;
  eventTitleEn: string;
  subtitleTe: string;
  dateTimeLabel: string;
  secondaryTimingLabel: string;
  venueOrAddress?: string;
  speakerOrHonoreeName?: string;
  speakerHonorific?: string;
  customNote: string;
  verse: BibleVerseSelection;
  sermonPoints?: [string, string, string];
  sermonApplication?: string;
  showEnglishVerse?: boolean;
  backdropScrim?: number;
  backdropBlur?: number;
  filterIntensity?: number;
  suggestion?: AiDailyCardSuggestion;
  timestampMs: number;
}): PosterConfig {
  const isCondolence = params.templateId === 'condolence-memorial';
  const base = createDefaultPosterConfig(params.templateId, null);
  const backdrop = resolveBackdropForCard(params.backdropId);

  const built: PosterConfig = {
    ...base,
    id: params.id,
    templateId: params.templateId,
    formatId: params.formatId,
    themeId: isCondolence ? 'dignified-slate' : params.themeId,
    imageType: 'png',
    showSafeZones: false,
    showFooterCredit: isCondolence ? false : true,
    footerCreditText: isCondolence ? '' : DEFAULT_FOOTER_CREDIT_TEXT,
    customBackgroundDataUrl: backdrop.fullUrl,
    customBackgroundAttribution: backdrop.attribution,
    visualEffects: {
      filterId: params.filterId,
      timeOfDayMode: params.timeOfDayMode,
      filterIntensity: params.filterIntensity ?? 74,
      backdropScrim: params.backdropScrim ?? (isCondolence ? 56 : 46),
      backdropBlur: params.backdropBlur ?? 2,
      borderFrameId: params.borderFrameId,
      designStyleId: params.designStyleId,
    },
    fields: {
      ...base.fields,
      eventTitleTe: nfc(params.eventTitleTe),
      eventTitleEn: nfc(params.eventTitleEn),
      subtitleTe: nfc(params.subtitleTe),
      dateTimeLabel: nfc(params.dateTimeLabel),
      secondaryTimingLabel: nfc(params.secondaryTimingLabel),
      venueOrAddress: nfc(params.venueOrAddress ?? params.church.venueOrAddress),
      speakerOrHonoreeName: nfc(params.speakerOrHonoreeName ?? params.church.pastorNameTe),
      speakerHonorific: nfc(params.speakerHonorific ?? params.church.speakerHonorific),
      portraitDataUrl: params.showPortrait ? params.portraitDataUrl : undefined,
      portraitFrameStyle: params.portraitFrameStyle,
      showPortrait: params.showPortrait,
      verse: makeVerse(params.verse),
      showEnglishVerse: params.showEnglishVerse ?? true,
      customNote: nfc(params.customNote),
      sermonPoints: params.sermonPoints
        ? ([
            nfc(params.sermonPoints[0]),
            nfc(params.sermonPoints[1]),
            nfc(params.sermonPoints[2]),
          ] as [string, string, string])
        : base.fields.sermonPoints,
      sermonApplication: nfc(params.sermonApplication ?? base.fields.sermonApplication),
      churchNameTe: nfc(params.church.churchNameTe),
      churchNameEn: nfc(params.church.churchNameEn),
      contactPhone: nfc(params.church.phone),
    },
    updatedAt: params.timestampMs,
  };

  return mergeAiSuggestionIntoConfig(built, params.suggestion);
}

function findAiSuggestion(
  enrichments: AiDailyCardSuggestion[] | undefined,
  slot: AiDailyCardSuggestion['slot'],
): AiDailyCardSuggestion | undefined {
  if (!Array.isArray(enrichments)) return undefined;
  return enrichments.find((item) => item.slot === slot);
}

/**
 * Generates 8 distinct Ready-to-Use "Fake Preview" DailyShowcaseCard items for any date,
 * rotating sample churches, verses, and visual style/filter/border combinations deterministically.
 */
export function buildDailyShowcasePack(
  dateOrIso: Date | string = new Date(),
  options: BuildDailyShowcaseOptions = {},
): DailyShowcasePack {
  const dateIso = toIsoDateString(dateOrIso);
  const resolvedSeason = options.seasonOverride
    ? SEASONAL_CALENDAR_SPECS[options.seasonOverride] ?? resolveSeasonForDate(dateIso)
    : resolveSeasonForDate(dateIso);

  const hash = deterministicDayHash(`${dateIso}:${resolvedSeason.id}`);
  const parts = parseIsoParts(dateIso) ?? { year: 2026, month: 1, day: 1 };
  const timestampMs = Date.UTC(parts.year, parts.month - 1, parts.day, 5, 30, 0);

  const churchAt = (offset: number): SampleChurchProfile =>
    SAMPLE_CHURCH_PROFILES[(hash + offset) % SAMPLE_CHURCH_PROFILES.length];

  const flavorNuance = DAILY_HEADLINE_ACCENTS_TE[hash % DAILY_HEADLINE_ACCENTS_TE.length];
  const sermonSpec = DAILY_SERMON_RECAPS[hash % DAILY_SERMON_RECAPS.length];
  const youthSpec = DAILY_YOUTH_PRESETS[hash % DAILY_YOUTH_PRESETS.length];

  const hero1 = resolvedSeason.heroCards[0];
  const hero2 = resolvedSeason.heroCards[1];
  const upcoming = resolvedSeason.upcomingCard;

  const cards: DailyShowcaseCard[] = [];

  // 1. Seasonal Hero 1 (Festive Ribbon)
  cards.push({
    id: `showcase-${dateIso}-${resolvedSeason.id}-hero-1`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc(hero1.badgeTe),
    badgeEn: hero1.badgeEn,
    titleTe: nfc(hero1.eventTitleTe),
    titleEn: hero1.eventTitleEn,
    designStyleLabelTe: nfc(hero1.designStyleLabelTe),
    designStyleLabelEn: hero1.designStyleLabelEn,
    category: 'seasonal',
    backdropId: hero1.backdropId,
    sampleAttribution: 'Sample preview — replace with Your Church Brand in 1 tap',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-hero-1`,
      templateId: hero1.templateId,
      formatId: hero1.formatId,
      themeId: hero1.themeId,
      designStyleId: hero1.designStyleId,
      filterId: hero1.filterId,
      timeOfDayMode: hero1.timeOfDayMode,
      borderFrameId: hero1.borderFrameId,
      portraitFrameStyle: hero1.portraitFrameStyle,
      backdropId: hero1.backdropId,
      church: churchAt(0),
      portraitDataUrl: SAMPLE_PASTOR_PORTRAIT_WARM,
      showPortrait: hero1.templateId !== 'vbs-announcement',
      eventTitleTe: hero1.eventTitleTe,
      eventTitleEn: hero1.eventTitleEn,
      subtitleTe: hero1.subtitleTe,
      dateTimeLabel: hero1.dateTimeLabel,
      secondaryTimingLabel: hero1.secondaryTimingLabel,
      customNote: hero1.customNote,
      verse: hero1.verse,
      suggestion: findAiSuggestion(options.aiEnrichments, 'seasonal-primary'),
      timestampMs,
    }),
  });

  // 2. Seasonal Hero 2 (Editorial Glass)
  cards.push({
    id: `showcase-${dateIso}-${resolvedSeason.id}-hero-2`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc(hero2.badgeTe),
    badgeEn: hero2.badgeEn,
    titleTe: nfc(hero2.eventTitleTe),
    titleEn: hero2.eventTitleEn,
    designStyleLabelTe: nfc(hero2.designStyleLabelTe),
    designStyleLabelEn: hero2.designStyleLabelEn,
    category: 'seasonal',
    backdropId: hero2.backdropId,
    sampleAttribution: 'Sample preview — customizable church details & pastor portrait',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-hero-2`,
      templateId: hero2.templateId,
      formatId: hero2.formatId,
      themeId: hero2.themeId,
      designStyleId: hero2.designStyleId,
      filterId: hero2.filterId,
      timeOfDayMode: hero2.timeOfDayMode,
      borderFrameId: hero2.borderFrameId,
      portraitFrameStyle: hero2.portraitFrameStyle,
      backdropId: hero2.backdropId,
      church: churchAt(1),
      portraitDataUrl: SAMPLE_PASTOR_PORTRAIT_GOLD,
      showPortrait: true,
      eventTitleTe: hero2.eventTitleTe,
      eventTitleEn: hero2.eventTitleEn,
      subtitleTe: hero2.subtitleTe,
      dateTimeLabel: hero2.dateTimeLabel,
      secondaryTimingLabel: hero2.secondaryTimingLabel,
      customNote: hero2.customNote,
      verse: hero2.verse,
      backdropBlur: 4,
      suggestion: findAiSuggestion(options.aiEnrichments, 'seasonal-secondary'),
      timestampMs,
    }),
  });

  // 3. Seasonal Upcoming / Next Season Teaser (Modern Split Hero)
  cards.push({
    id: `showcase-${dateIso}-${resolvedSeason.id}-upcoming-3`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc(upcoming.badgeTe),
    badgeEn: upcoming.badgeEn,
    titleTe: nfc(upcoming.eventTitleTe),
    titleEn: upcoming.eventTitleEn,
    designStyleLabelTe: nfc(upcoming.designStyleLabelTe),
    designStyleLabelEn: upcoming.designStyleLabelEn,
    category: 'seasonal',
    backdropId: upcoming.backdropId,
    sampleAttribution: 'Sample preview — upcoming liturgical teaser',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-upcoming-3`,
      templateId: upcoming.templateId,
      formatId: upcoming.formatId,
      themeId: upcoming.themeId,
      designStyleId: upcoming.designStyleId,
      filterId: upcoming.filterId,
      timeOfDayMode: upcoming.timeOfDayMode,
      borderFrameId: upcoming.borderFrameId,
      portraitFrameStyle: upcoming.portraitFrameStyle,
      backdropId: upcoming.backdropId,
      church: churchAt(2),
      portraitDataUrl: SAMPLE_PASTOR_PORTRAIT_GOLD,
      showPortrait: true,
      eventTitleTe: upcoming.eventTitleTe,
      eventTitleEn: upcoming.eventTitleEn,
      subtitleTe: upcoming.subtitleTe,
      dateTimeLabel: upcoming.dateTimeLabel,
      secondaryTimingLabel: upcoming.secondaryTimingLabel,
      customNote: upcoming.customNote,
      verse: upcoming.verse,
      suggestion: findAiSuggestion(options.aiEnrichments, 'seasonal-upcoming'),
      timestampMs,
    }),
  });

  // 4. Weekly Worship or Fasting Prayer (Classic Sanctuary)
  const useFastingForWorshipSlot =
    hero1.templateId === 'sunday-worship' ||
    (hero1.templateId !== 'fasting-prayer' && hash % 2 === 1);
  cards.push({
    id: `showcase-${dateIso}-worship-4`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc(
      useFastingForWorshipSlot ? 'శుక్రవారం ఉపవాస ప్రార్థన' : 'ప్రభువు దిన ఆరాధన',
    ),
    badgeEn: useFastingForWorshipSlot ? 'Fasting Prayer' : 'Weekly Worship',
    titleTe: nfc(useFastingForWorshipSlot ? 'ఉపవాస & విజ్ఞాపన ప్రార్థన' : 'ఆదివారం ఆరాధన కూడిక'),
    titleEn: useFastingForWorshipSlot ? 'Friday Fasting Prayer' : 'Sunday Worship Service',
    designStyleLabelTe: nfc('క్లాసిక్ సాంక్చురీ'),
    designStyleLabelEn: 'Classic Sanctuary',
    category: 'worship',
    backdropId: useFastingForWorshipSlot ? 'scenic-mountain-peace' : 'scenic-stained-light',
    sampleAttribution: 'Sample preview — Classic Sanctuary style',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-worship-4`,
      templateId: useFastingForWorshipSlot ? 'fasting-prayer' : 'sunday-worship',
      formatId: 'whatsapp-status',
      themeId: useFastingForWorshipSlot ? 'deep-maroon' : 'royal-gold',
      designStyleId: 'classic-sanctuary',
      filterId: useFastingForWorshipSlot ? 'cinema-vignette' : 'golden-hour',
      timeOfDayMode: useFastingForWorshipSlot ? 'auto' : 'dawn',
      borderFrameId: 'arch-sanctuary',
      portraitFrameStyle: 'arch',
      backdropId: useFastingForWorshipSlot ? 'scenic-mountain-peace' : 'scenic-stained-light',
      church: churchAt(3),
      portraitDataUrl: SAMPLE_PASTOR_PORTRAIT_GOLD,
      showPortrait: true,
      eventTitleTe: useFastingForWorshipSlot
        ? 'ఉపవాస & విజ్ఞాపన ప్రార్థన'
        : 'ఆదివారం ఆరాధన కూడిక',
      eventTitleEn: useFastingForWorshipSlot
        ? 'Friday Fasting & Intercession'
        : 'Sunday Sanctuary Worship',
      subtitleTe: flavorNuance,
      dateTimeLabel: useFastingForWorshipSlot
        ? 'ప్రతి శుక్రవారం • ఉదయం 10:00 గం||లకు'
        : 'ప్రతి ఆదివారం • ఉదయం 9:30 గం||లకు',
      secondaryTimingLabel: useFastingForWorshipSlot
        ? 'మధ్యాహ్నం 1:00 గం|| వరకు కుటుంబ అవసరతల ప్రార్థన'
        : 'సాయంత్రం 6:00 గం||లకు సాయంకాల ఆరాధన',
      customNote: 'కుటుంబ సమేతంగా పాల్గొనండి • వాక్య ఆశీర్వాదం పొందండి',
      verse: useFastingForWorshipSlot
        ? makeVerse({
            referenceTe: '2 దినవృత్తాంతములు 7:14',
            referenceEn: '2 Chronicles 7:14',
            textTe:
              'నా పేరు పెట్టబడిన నా జనులు తమ్మును తాము తగ్గించుకొని ప్రార్థన చేసి నా ముఖమును వెదకినయెడల నేను వారి పాపమును క్షమించెదను.',
            textEn:
              'If my people, who are called by my name, will humble themselves and pray and seek my face, I will forgive their sin.',
            bookCode: '2CH',
            chapter: 7,
            verseRange: '14',
          })
        : makeVerse({
            referenceTe: 'కీర్తనలు 122:1',
            referenceEn: 'Psalm 122:1',
            textTe: 'యెహోవా మందిరమునకు వెళ్లుదమని వారు నాతో చెప్పినప్పుడు నేను సంతోషించితిని.',
            textEn: 'I rejoiced with those who said to me, “Let us go to the house of the LORD.”',
            bookCode: 'PSA',
            chapter: 122,
            verseRange: '1',
          }),
      timestampMs,
    }),
  });

  // 5. Youth Revival / Gospel Night (Minimal Bold Type)
  const youthChurch = churchAt(4);
  cards.push({
    id: `showcase-${dateIso}-youth-5`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc('యూత్ & ఉజ్జీవ సభ'),
    badgeEn: 'Youth Revival',
    titleTe: nfc(youthSpec.titleTe),
    titleEn: youthSpec.titleEn,
    designStyleLabelTe: nfc('మినిమల్ బోల్డ్ టైప్'),
    designStyleLabelEn: 'Minimal Bold Type',
    category: 'youth',
    backdropId: 'scenic-starry-vigil',
    sampleAttribution: 'Sample preview — Minimal Bold Type style',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-youth-5`,
      templateId: 'revival-gospel',
      formatId: 'whatsapp-status',
      themeId: 'royal-gold',
      designStyleId: 'minimal-bold-type',
      filterId: 'crisp-hdr',
      timeOfDayMode: 'night',
      borderFrameId: 'minimal-modern',
      portraitFrameStyle: 'circle',
      backdropId: 'scenic-starry-vigil',
      church: youthChurch,
      portraitDataUrl: SAMPLE_PASTOR_PORTRAIT_WARM,
      showPortrait: true,
      eventTitleTe: youthSpec.titleTe,
      eventTitleEn: youthSpec.titleEn,
      subtitleTe: youthSpec.subtitleTe,
      dateTimeLabel: 'ఈ శనివారం • సాయంత్రం 6:30 గం||లకు',
      secondaryTimingLabel: 'లైవ్ వర్షిప్ • యూత్ సాక్ష్యాలు • ప్రత్యేక ప్రార్థన',
      speakerOrHonoreeName: youthChurch.youthLeaderTe,
      speakerHonorific: 'యూత్ పరిచారకులు',
      customNote: youthSpec.noteTe,
      verse: youthSpec.verse,
      timestampMs,
    }),
  });

  // 6. Sermon Takeaway (Editorial Glass — Square 1:1)
  cards.push({
    id: `showcase-${dateIso}-sermon-6`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc('ఆదివారం వాక్య సారాంశం'),
    badgeEn: 'Sermon Takeaway',
    titleTe: nfc('వారపు వాక్య సారాంశ కార్డు'),
    titleEn: 'Sunday Sermon Takeaway',
    designStyleLabelTe: nfc('ఎడిటోరియల్ గ్లాస్'),
    designStyleLabelEn: 'Editorial Glass',
    category: 'editorial',
    backdropId: 'scenic-peaceful-sky',
    sampleAttribution: 'Sample preview — 3-point WhatsApp discipleship card',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-sermon-6`,
      templateId: 'sermon-takeaway',
      formatId: 'square',
      themeId: 'emerald-ivory',
      designStyleId: 'editorial-glass',
      filterId: 'matte-editorial',
      timeOfDayMode: 'daylight',
      borderFrameId: 'floating-glass',
      portraitFrameStyle: 'none',
      backdropId: 'scenic-peaceful-sky',
      church: churchAt(5),
      showPortrait: false,
      eventTitleTe: 'ఆదివారం వాక్య సారాంశం',
      eventTitleEn: 'Sunday Sermon Takeaway',
      subtitleTe: sermonSpec.topicTe,
      dateTimeLabel: `వాక్య ధ్యానం • ${dateIso}`,
      secondaryTimingLabel: 'కుటుంబ ప్రార్థనలో చదువుకొనుటకు షేర్ చేయండి',
      venueOrAddress: '',
      customNote: 'విశ్వాసుల ప్రోత్సాహం కొరకు షేర్ చేయండి',
      verse: sermonSpec.verse,
      sermonPoints: sermonSpec.points,
      sermonApplication: sermonSpec.applicationTe,
      backdropBlur: 5,
      suggestion: findAiSuggestion(options.aiEnrichments, 'sermon-takeaway'),
      timestampMs,
    }),
  });

  // 7. Family Blessing: rotates between House Dedication and Member Birthday Blessing
  const useBirthdaySlot = hash % 2 === 0;
  const familyChurch = churchAt(1);
  cards.push({
    id: `showcase-${dateIso}-family-7`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc(useBirthdaySlot ? 'సభ్యుల జన్మదిన ఆశీర్వాదం' : 'నూతన గృహ ప్రతిష్ట ఆహ్వానం'),
    badgeEn: useBirthdaySlot ? 'Birthday Blessing' : 'House Dedication',
    titleTe: nfc(useBirthdaySlot ? 'పుట్టినరోజు శుభాకాంక్షలు' : 'గృహ ప్రతిష్ట & కృతజ్ఞత'),
    titleEn: useBirthdaySlot ? 'Blessed Birthday Card' : 'House Dedication Invitation',
    designStyleLabelTe: nfc(useBirthdaySlot ? 'ఫెస్టివ్ రిబ్బన్' : 'మోడర్న్ స్ప్లిట్ హీరో'),
    designStyleLabelEn: useBirthdaySlot ? 'Festive Ribbon' : 'Modern Split Hero',
    category: 'worship',
    backdropId: 'scenic-festive-floral',
    sampleAttribution: 'Sample preview — family celebration card',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-family-7`,
      templateId: useBirthdaySlot ? 'birthday-blessing' : 'house-dedication',
      formatId: 'whatsapp-group',
      themeId: useBirthdaySlot ? 'emerald-ivory' : 'warm-sunrise',
      designStyleId: useBirthdaySlot ? 'festive-ribbon' : 'modern-split-hero',
      filterId: useBirthdaySlot ? 'soft-glow' : 'vintage-sepia',
      timeOfDayMode: 'daylight',
      borderFrameId: 'festive-floral',
      portraitFrameStyle: useBirthdaySlot ? 'polaroid' : 'rounded',
      backdropId: 'scenic-festive-floral',
      church: familyChurch,
      portraitDataUrl: SAMPLE_PASTOR_PORTRAIT_GOLD,
      showPortrait: useBirthdaySlot,
      eventTitleTe: useBirthdaySlot ? 'పుట్టినరోజు శుభాకాంక్షలు' : 'నూతన గృహ ప్రతిష్ట',
      eventTitleEn: useBirthdaySlot ? 'Blessed Birthday Wishes' : 'House Dedication & Praise',
      subtitleTe: useBirthdaySlot
        ? 'దేవుని కృప, సంపూర్ణ ఆరోగ్యం మరియు దీర్ఘాయుష్షు ఎల్లప్పుడూ తోడుండును గాక!'
        : 'నూతన గృహ ప్రారంభ మరియు కృతజ్ఞతా ప్రార్థన కూడికకు ప్రేమపూర్వక ఆహ్వానం',
      dateTimeLabel: useBirthdaySlot
        ? 'దేవుని దీవెనలతో నూతన సంవత్సరం'
        : 'శనివారం ఉదయం 10:30 గం||లకు',
      secondaryTimingLabel: useBirthdaySlot
        ? 'ప్రభువు సేవలో మరెన్నో ఆశీర్వాదకరమైన సంవత్సరాలు చూడాలని ప్రార్థిస్తున్నాము'
        : 'మధ్యాహ్నం 12:30 గం||లకు ప్రేమ విందు (Fellowship Lunch)',
      venueOrAddress: useBirthdaySlot
        ? ''
        : 'శ్రీ కె. దావీదు & కుటుంబం నివాసం, సత్యనారాయణపురం, విజయవాడ',
      speakerOrHonoreeName: useBirthdaySlot
        ? 'సహోదరులు కె. శామ్యూల్ గారు'
        : familyChurch.pastorNameTe,
      speakerHonorific: useBirthdaySlot ? 'ప్రియ విశ్వాసులు' : 'దైవజనులు',
      customNote: useBirthdaySlot
        ? 'ప్రేమపూర్వక శుభాకాంక్షలతో: పాస్టర్ & సంఘ విశ్వాసులు'
        : 'ఆహ్వానించువారు: కె. దావీదు & లక్ష్మీ ప్రసన్న కుటుంబం',
      verse: useBirthdaySlot
        ? makeVerse({
            referenceTe: 'సంఖ్యాకాండము 6:24-25',
            referenceEn: 'Numbers 6:24-25',
            textTe:
              'యెహోవా నిన్ను ఆశీర్వదించి నిన్ను కాపాడును గాక; యెహోవా నీకు తన సన్నిధిని ప్రకాశింపజేసి నిన్ను కరుణించును గాక.',
            textEn:
              'The LORD bless you and keep you; the LORD make his face shine upon you and be gracious to you.',
            bookCode: 'NUM',
            chapter: 6,
            verseRange: '24-25',
          })
        : makeVerse({
            referenceTe: 'యెహోషువ 24:15',
            referenceEn: 'Joshua 24:15',
            textTe: 'నేనును నా యింటివారును యెహోవాను సేవించెదము.',
            textEn: 'As for me and my house, we will serve the LORD.',
            bookCode: 'JOS',
            chapter: 24,
            verseRange: '15',
          }),
      timestampMs,
    }),
  });

  // 8. Dignified Memorial Card (strictly dignified-slate, ad-free & watermark-free)
  cards.push({
    id: `showcase-${dateIso}-memorial-8`,
    seasonId: resolvedSeason.id,
    badgeTe: nfc('సంతాప & ఓదార్పు ప్రకటన'),
    badgeEn: 'Dignified Memorial',
    titleTe: nfc('ప్రభువు నందు నిద్రించిన...'),
    titleEn: 'Homegoing Memorial Card',
    designStyleLabelTe: nfc('క్లాసిక్ సాంక్చురీ'),
    designStyleLabelEn: 'Classic Sanctuary',
    category: 'memorial',
    backdropId: 'scenic-quiet-silver',
    sampleAttribution: 'Sample preview — watermark-free dignified memorial notice',
    config: buildShowcaseConfig({
      id: `cfg-${dateIso}-memorial-8`,
      templateId: 'condolence-memorial',
      formatId: 'whatsapp-group',
      themeId: 'dignified-slate',
      designStyleId: 'classic-sanctuary',
      filterId: 'monochrome-grace',
      timeOfDayMode: 'auto',
      borderFrameId: 'solemn-ribbon',
      portraitFrameStyle: 'oval',
      backdropId: 'scenic-quiet-silver',
      church: churchAt(2),
      portraitDataUrl: SAMPLE_HONOREE_PORTRAIT_SLATE,
      showPortrait: true,
      eventTitleTe: 'ప్రభువు నందు నిద్రించిన...',
      eventTitleEn: 'In Loving Memory • Homegoing',
      subtitleTe:
        'విశ్వాస పోరాటమును తుదముట్టించి ప్రభువు సన్నిధికి చేరిన ప్రియ విశ్వాసిని స్మరించుకుంటూ',
      dateTimeLabel: 'ఆదరణ మరియు సంతాప ప్రార్థన: గురువారం సాయంత్రం 5:00 గం||లకు',
      secondaryTimingLabel: 'అంతిమ ప్రార్థన కార్యక్రమం: శుక్రవారం ఉదయం 10:00 గం||లకు',
      venueOrAddress: 'నివాస స్థలం: శాంతి నగర్, విజయవాడ',
      speakerOrHonoreeName: 'శ్రీమతి ఎం. గ్రేస్ రత్నం గారు (74 సం||)',
      speakerHonorific: 'కీర్తిశేషులు',
      customNote: 'కుటుంబ సభ్యులకు దేవుని ఓదార్పు మరియు సమాధానం కలుగును గాక',
      verse: makeVerse({
        referenceTe: 'ప్రకటన 14:13',
        referenceEn: 'Revelation 14:13',
        textTe:
          'ఇప్పటి నుండి ప్రభువు నందు మృతినొందు మృతులు ధన్యులని వ్రాయుము; వారు తమ ప్రయాసములు మాని విశ్రాంతి పొందుదురు.',
        textEn:
          'Blessed are the dead who die in the Lord from now on. They will rest from their labor.',
        bookCode: 'REV',
        chapter: 14,
        verseRange: '13',
      }),
      backdropScrim: 56,
      filterIntensity: 80,
      timestampMs,
    }),
  });

  return {
    dateIso,
    activeSeasonId: resolvedSeason.id,
    seasonNameTe: nfc(resolvedSeason.nameTe),
    seasonNameEn: resolvedSeason.nameEn,
    seasonBannerTe: nfc(resolvedSeason.bannerTe),
    seasonBannerEn: resolvedSeason.bannerEn,
    generatedBy: options.generatedBy ?? 'deterministic-calendar',
    updatedAtIso: options.updatedAtIso ?? new Date().toISOString(),
    cards,
  };
}

export const DAILY_ENRICHMENT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          slot: {
            type: 'string',
            enum: [
              'seasonal-primary',
              'seasonal-secondary',
              'seasonal-upcoming',
              'sermon-takeaway',
            ],
          },
          eventTitleTe: { type: 'string' },
          eventTitleEn: { type: 'string' },
          subtitleTe: { type: 'string' },
          dateTimeLabel: { type: 'string' },
          secondaryTimingLabel: { type: 'string' },
          customNote: { type: 'string' },
          verseReferenceTe: { type: 'string' },
          verseReferenceEn: { type: 'string' },
          verseTextTe: { type: 'string' },
          verseTextEn: { type: 'string' },
          sermonPoints: {
            type: 'array',
            items: { type: 'string' },
            minItems: 3,
            maxItems: 3,
          },
          sermonApplication: { type: 'string' },
        },
        required: ['slot', 'eventTitleTe', 'subtitleTe'],
      },
    },
  },
  required: ['suggestions'],
} as const;

export function buildDailyEnrichmentPrompt(
  dateOrIso: Date | string = new Date(),
  seasonOverride?: SeasonalEventId,
): string {
  const dateIso = toIsoDateString(dateOrIso);
  const season = seasonOverride
    ? SEASONAL_CALENDAR_SPECS[seasonOverride] ?? resolveSeasonForDate(dateIso)
    : resolveSeasonForDate(dateIso);

  return [
    `Date: ${dateIso}`,
    `Liturgical / Seasonal Focus: ${season.nameEn} (${season.nameTe}) [${season.id}]`,
    'Generate fresh, culturally authentic Telugu Unicode + English Christian church poster copy for 4 showcase slots:',
    '1. slot="seasonal-primary": Main church service/celebration poster for this season.',
    '2. slot="seasonal-secondary": Secondary evening/candlelight/vigil/fellowship poster for this season.',
    '3. slot="seasonal-upcoming": Upcoming weekend or next liturgical milestone teaser.',
    '4. slot="sermon-takeaway": 3-point Telugu sermon takeaway card with weekly family application and anchor verse.',
    'Rules: Keep Telugu titles concise (under 36 chars), warm, respectful church Telugu (no ads or watermarks), include accurate Telugu + English Bible verse text & references.',
  ].join('\n');
}

export const GEMINI_INTERACTIONS_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/interactions';
export const GEMINI_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_FALLBACK_MODEL = 'gemini-3.8-flash';

export interface GeminiInteractionContentPart {
  type?: unknown;
  text?: unknown;
}

export interface GeminiInteractionStep {
  type?: unknown;
  content?: unknown;
}

export interface GeminiInteractionResponse {
  steps?: unknown;
}

export interface ConceptEnrichmentMetadata {
  templateId: TemplateId;
  themeId: ThemeId;
  designStyleId: PosterDesignStyleId;
  filterId: PosterFilterId;
  borderFrameId: PosterBorderFrameId;
  eventTitleTe: string;
  eventTitleEn?: string;
  subtitleTe: string;
  sermonPoints?: [string, string, string];
  verseRef?: string;
  visualQuery: string;
}

const VALID_TEMPLATE_IDS: ReadonlySet<TemplateId> = new Set<TemplateId>([
  'sunday-worship',
  'fasting-prayer',
  'all-night-prayer',
  'house-dedication',
  'revival-gospel',
  'vbs-announcement',
  'birthday-blessing',
  'condolence-memorial',
  'sermon-takeaway',
]);

const VALID_THEME_IDS: ReadonlySet<ThemeId> = new Set<ThemeId>([
  'royal-gold',
  'warm-sunrise',
  'deep-maroon',
  'emerald-ivory',
  'dignified-slate',
]);

const VALID_DESIGN_STYLE_IDS: ReadonlySet<PosterDesignStyleId> =
  new Set<PosterDesignStyleId>([
    'classic-sanctuary',
    'modern-split-hero',
    'editorial-glass',
    'minimal-bold-type',
    'festive-ribbon',
  ]);

const VALID_FILTER_IDS: ReadonlySet<PosterFilterId> = new Set<PosterFilterId>([
  'auto-time',
  'clean',
  'golden-hour',
  'cinema-vignette',
  'matte-editorial',
  'midnight-indigo',
  'soft-glow',
  'monochrome-grace',
  'festive-sparkle',
  'royal-velvet',
  'crisp-hdr',
  'vintage-sepia',
]);

const VALID_BORDER_FRAME_IDS: ReadonlySet<PosterBorderFrameId> =
  new Set<PosterBorderFrameId>([
    'auto-optimal',
    'double-gold',
    'arch-sanctuary',
    'minimal-modern',
    'floating-glass',
    'festive-floral',
    'solemn-ribbon',
    'christmas-star-rays',
    'easter-halo-arch',
    'royal-filigree',
  ]);

export const CONCEPT_ENRICHMENT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    templateId: {
      type: 'string',
      enum: Array.from(VALID_TEMPLATE_IDS),
    },
    themeId: {
      type: 'string',
      enum: Array.from(VALID_THEME_IDS),
    },
    designStyleId: {
      type: 'string',
      enum: Array.from(VALID_DESIGN_STYLE_IDS),
    },
    filterId: {
      type: 'string',
      enum: Array.from(VALID_FILTER_IDS),
    },
    borderFrameId: {
      type: 'string',
      enum: Array.from(VALID_BORDER_FRAME_IDS),
    },
    eventTitleTe: { type: 'string' },
    eventTitleEn: { type: 'string' },
    subtitleTe: { type: 'string' },
    sermonPoints: {
      type: 'array',
      items: { type: 'string' },
      minItems: 3,
      maxItems: 3,
    },
    verseRef: { type: 'string' },
    visualQuery: { type: 'string' },
  },
  required: [
    'templateId',
    'themeId',
    'designStyleId',
    'filterId',
    'borderFrameId',
    'eventTitleTe',
    'subtitleTe',
    'visualQuery',
  ],
} as const;

export function buildConceptEnrichmentPrompt(
  conceptText: string,
  includeEnglishVerse = false,
): string {
  return [
    'You are a Telugu Christian Church Poster & Graphic Designer.',
    `User concept (may be Telugu, Tenglish, or English): "${conceptText.trim().slice(0, 400)}"`,
    `Include English verse preference: ${includeEnglishVerse ? 'yes' : 'no'}.`,
    'Return strict JSON selecting the best templateId, themeId, designStyleId, filterId, borderFrameId,',
    'concise NFC-normalized Telugu Unicode eventTitleTe (under 38 chars) and subtitleTe,',
    '3 concise Telugu sermonPoints (if relevant, otherwise 3 church blessing highlights),',
    'an accurate Bible verseRef in English (e.g. "Isaiah 41:10"), and a 2-4 word scenic English visualQuery for backdrop search.',
    'If the concept relates to memorial/condolence, strictly use templateId="condolence-memorial", themeId="dignified-slate", filterId="monochrome-grace", borderFrameId="solemn-ribbon".',
  ].join('\n');
}

export function sanitizeConceptEnrichment(
  raw: unknown,
): ConceptEnrichmentMetadata | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawTemplate = typeof obj.templateId === 'string' ? obj.templateId.trim() : '';
  const templateId: TemplateId = VALID_TEMPLATE_IDS.has(rawTemplate as TemplateId)
    ? (rawTemplate as TemplateId)
    : 'sunday-worship';

  const isCondolence = templateId === 'condolence-memorial';

  const rawTheme = typeof obj.themeId === 'string' ? obj.themeId.trim() : '';
  const themeId: ThemeId = isCondolence
    ? 'dignified-slate'
    : VALID_THEME_IDS.has(rawTheme as ThemeId)
      ? (rawTheme as ThemeId)
      : 'royal-gold';

  const rawDesign = typeof obj.designStyleId === 'string' ? obj.designStyleId.trim() : '';
  const designStyleId: PosterDesignStyleId = VALID_DESIGN_STYLE_IDS.has(
    rawDesign as PosterDesignStyleId,
  )
    ? (rawDesign as PosterDesignStyleId)
    : isCondolence
      ? 'classic-sanctuary'
      : 'festive-ribbon';

  const rawFilter = typeof obj.filterId === 'string' ? obj.filterId.trim() : '';
  const filterId: PosterFilterId = isCondolence
    ? 'monochrome-grace'
    : VALID_FILTER_IDS.has(rawFilter as PosterFilterId)
      ? (rawFilter as PosterFilterId)
      : 'auto-time';

  const rawBorder = typeof obj.borderFrameId === 'string' ? obj.borderFrameId.trim() : '';
  const borderFrameId: PosterBorderFrameId = isCondolence
    ? 'solemn-ribbon'
    : VALID_BORDER_FRAME_IDS.has(rawBorder as PosterBorderFrameId)
      ? (rawBorder as PosterBorderFrameId)
      : 'auto-optimal';

  const eventTitleTe =
    typeof obj.eventTitleTe === 'string' && obj.eventTitleTe.trim()
      ? nfc(obj.eventTitleTe.trim().slice(0, 80))
      : '';
  const subtitleTe =
    typeof obj.subtitleTe === 'string' && obj.subtitleTe.trim()
      ? nfc(obj.subtitleTe.trim().slice(0, 140))
      : '';

  if (!eventTitleTe && !subtitleTe) {
    return null;
  }

  const eventTitleEn =
    typeof obj.eventTitleEn === 'string' && obj.eventTitleEn.trim()
      ? nfc(obj.eventTitleEn.trim().slice(0, 80))
      : undefined;

  let sermonPoints: [string, string, string] | undefined;
  if (Array.isArray(obj.sermonPoints) && obj.sermonPoints.length >= 3) {
    const p0 = typeof obj.sermonPoints[0] === 'string' ? nfc(obj.sermonPoints[0].trim()) : '';
    const p1 = typeof obj.sermonPoints[1] === 'string' ? nfc(obj.sermonPoints[1].trim()) : '';
    const p2 = typeof obj.sermonPoints[2] === 'string' ? nfc(obj.sermonPoints[2].trim()) : '';
    if (p0 && p1 && p2) {
      sermonPoints = [p0, p1, p2];
    }
  }

  const verseRef =
    typeof obj.verseRef === 'string' && obj.verseRef.trim()
      ? nfc(obj.verseRef.trim().slice(0, 60))
      : undefined;

  const visualQuery =
    typeof obj.visualQuery === 'string' && obj.visualQuery.trim()
      ? obj.visualQuery.trim().slice(0, 60)
      : 'golden sunrise church light';

  return {
    templateId,
    themeId,
    designStyleId,
    filterId,
    borderFrameId,
    eventTitleTe: eventTitleTe || 'ప్రత్యేక ఆరాధన కూడిక',
    ...(eventTitleEn ? { eventTitleEn } : {}),
    subtitleTe: subtitleTe || 'కుటుంబ సమేతంగా పాల్గొనండి',
    ...(sermonPoints ? { sermonPoints } : {}),
    ...(verseRef ? { verseRef } : {}),
    visualQuery,
  };
}

/**
 * Extracts text from a Gemini Interactions REST response (`steps` with `type === "model_output"`).
 */
export function extractGeminiInteractionsText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const steps = (payload as GeminiInteractionResponse).steps;
  if (!Array.isArray(steps)) return '';

  const chunks: string[] = [];
  for (const rawStep of steps) {
    if (!rawStep || typeof rawStep !== 'object') continue;
    const step = rawStep as GeminiInteractionStep;
    if (step.type !== 'model_output') continue;
    if (typeof step.content === 'string') {
      chunks.push(step.content);
      continue;
    }
    if (!Array.isArray(step.content)) continue;
    for (const rawPart of step.content) {
      if (!rawPart || typeof rawPart !== 'object') continue;
      const part = rawPart as GeminiInteractionContentPart;
      if (part.type === 'text' && typeof part.text === 'string') {
        chunks.push(part.text);
      }
    }
  }
  return chunks.join('').trim();
}

/**
 * Parses a JSON object/value returned by a language model, stripping optional markdown code fences.
 */
export function parseJsonObjectFromModelText<T>(raw: unknown): T | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'object') {
    return raw as T;
  }
  if (typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate) as T;
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export interface GeminiInteractionsRequestOptions {
  apiKey: string;
  prompt: string;
  schema: Record<string, unknown>;
  systemInstruction?: string;
  fetcher?: typeof fetch;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface GeminiInteractionsJsonResult<T> {
  ok: boolean;
  model?: string;
  status?: number;
  data?: T;
}

/**
 * Calls the Gemini Interactions REST API (`gemini-3.5-flash-lite` primary, `gemini-3.8-flash` fallback)
 * using `store: false`, header `x-goog-api-key`, and structured `response_format`.
 */
export async function requestGeminiInteractionsJson<T>(
  options: GeminiInteractionsRequestOptions,
): Promise<GeminiInteractionsJsonResult<T>> {
  const apiKey = options.apiKey.trim();
  const fetcher = options.fetcher ?? globalThis.fetch;
  if (!apiKey || typeof fetcher !== 'function') {
    return { ok: false };
  }

  const models = [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL] as const;
  const timeoutMs = options.timeoutMs ?? 5000;
  let lastStatus: number | undefined;

  for (const model of models) {
    if (options.signal?.aborted) {
      return { ok: false, status: lastStatus };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const response = await fetcher(GEMINI_INTERACTIONS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model,
          input: options.prompt,
          ...(options.systemInstruction
            ? { system_instruction: options.systemInstruction }
            : {}),
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: options.schema,
          },
        }),
        signal: controller.signal,
      });

      lastStatus = response.status;
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          return { ok: false, status: response.status };
        }
        continue;
      }

      const body = (await response.json()) as unknown;
      const text = extractGeminiInteractionsText(body);
      const parsed = parseJsonObjectFromModelText<T>(text);
      if (parsed && typeof parsed === 'object') {
        return {
          ok: true,
          model,
          status: response.status,
          data: parsed,
        };
      }
    } catch {
      // Timeout, abort, or network error: try fallback model or exit cleanly.
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  return { ok: false, status: lastStatus };
}
