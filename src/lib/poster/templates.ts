import type {
  BibleVerseSelection,
  ChurchBrandProfile,
  ExportFormatId,
  FontPairId,
  PhotoFrameStyle,
  PosterConfig,
  PosterFields,
  TemplateId,
  ThemeId,
} from '../../types/poster';
import { getOptimalEffectsForTemplate } from './filters';

export type OrnamentStyle =
  | 'rays'
  | 'flame'
  | 'night-stars'
  | 'home-arch'
  | 'cross-banner'
  | 'vbs-sunburst'
  | 'garland'
  | 'candle-dove'
  | 'scripture-scroll';

export type PrimaryEditableFieldKey =
  | 'eventTitleTe'
  | 'subtitleTe'
  | 'dateTimeLabel'
  | 'secondaryTimingLabel'
  | 'venueOrAddress'
  | 'speakerOrHonoreeName'
  | 'verse'
  | 'customNote'
  | 'sermonPoints'
  | 'sermonApplication'
  | 'contactPhone';

export interface TemplateFieldPrompt {
  key: PrimaryEditableFieldKey;
  labelTe: string;
  labelEn: string;
  placeholderTe?: string;
}

export interface PosterTemplateSpec {
  id: TemplateId;
  nameTe: string;
  nameEn: string;
  badgeTe: string;
  categoryTe: string;
  categoryEn: string;
  descriptionTe: string;
  descriptionEn: string;
  defaultThemeId: ThemeId;
  defaultFormatId: ExportFormatId;
  defaultFontPairId: FontPairId;
  defaultShowFooterCredit: boolean;
  ornamentStyle: OrnamentStyle;
  usesChurchHostDefaults: boolean;
  usesPastorSpeakerDefault: boolean;
  supportsPortrait: boolean;
  defaultPortraitFrame: PhotoFrameStyle;
  primaryFields: TemplateFieldPrompt[];
  defaultFields: Omit<
    PosterFields,
    'churchNameTe' | 'churchNameEn' | 'churchLogoDataUrl' | 'contactPhone'
  > & {
    fallbackChurchNameTe: string;
    fallbackChurchNameEn: string;
    fallbackPhone: string;
  };
}

export const DEFAULT_FOOTER_CREDIT_TEXT = 'Created with Telugu Church Poster Studio';

const DEFAULT_FALLBACK_CHURCH_TE = 'కృపా ప్రార్థనా మందిరం';
const DEFAULT_FALLBACK_CHURCH_EN = 'Grace Prayer Fellowship';
const DEFAULT_FALLBACK_ADDRESS = 'మెయిన్ రోడ్, విజయవాడ - 520002';
const DEFAULT_FALLBACK_PHONE = '+91 98480 12345';
const DEFAULT_FALLBACK_PASTOR = 'పాస్టర్ పి. జాన్ పాల్ గారు';

function makeVerse(verse: BibleVerseSelection): BibleVerseSelection {
  return {
    ...verse,
    referenceTe: verse.referenceTe.normalize('NFC'),
    referenceEn: verse.referenceEn.normalize('NFC'),
    textTe: verse.textTe.normalize('NFC'),
    textEn: verse.textEn.normalize('NFC'),
  };
}

export const TEMPLATE_LIST: PosterTemplateSpec[] = [
  {
    id: 'sunday-worship',
    nameTe: 'ఆదివారం ఆరాధన',
    nameEn: 'Sunday Worship',
    badgeTe: 'ప్రభువు దిన ఆరాధన',
    categoryTe: 'వారపు ఆరాధన',
    categoryEn: 'Weekly Service',
    descriptionTe: 'ప్రతి ఆదివారం ఉదయం & సాయంత్రం ఆరాధన కూడిక ఆహ్వానం',
    descriptionEn: 'Weekly Sunday worship invitation with timings, speaker, and verse',
    defaultThemeId: 'royal-gold',
    defaultFormatId: 'whatsapp-status',
    defaultFontPairId: 'ramabhadra-anek',
    defaultShowFooterCredit: true,
    ornamentStyle: 'rays',
    usesChurchHostDefaults: true,
    usesPastorSpeakerDefault: true,
    supportsPortrait: true,
    defaultPortraitFrame: 'arch',
    primaryFields: [
      { key: 'eventTitleTe', labelTe: 'కూడిక శీర్షిక', labelEn: 'Service Title' },
      { key: 'dateTimeLabel', labelTe: 'తేదీ & సమయం', labelEn: 'Date & Timings' },
      { key: 'venueOrAddress', labelTe: 'మందిర చిరునామా', labelEn: 'Church Venue' },
      { key: 'speakerOrHonoreeName', labelTe: 'వాక్య పరిచారకులు', labelEn: 'Speaker / Pastor' },
      { key: 'verse', labelTe: 'ప్రధాన వాక్యం', labelEn: 'Key Bible Verse' },
      { key: 'contactPhone', labelTe: 'సంప్రదింపు నంబర్', labelEn: 'Contact Phone' },
    ],
    defaultFields: {
      eventTitleTe: 'ఆదివారం ఆరాధన',
      eventTitleEn: 'Sunday Worship Service',
      subtitleTe: 'విశ్వాసముతో ఆరాధిద్దాం • కుటుంబ సమేతంగా రండి',
      dateTimeLabel: 'ప్రతి ఆదివారం • ఉదయం 9:30 గం||లకు',
      secondaryTimingLabel: 'సాయంత్రం 6:00 గం||లకు సాయంకాల ఆరాధన',
      venueOrAddress: DEFAULT_FALLBACK_ADDRESS,
      speakerOrHonoreeName: DEFAULT_FALLBACK_PASTOR,
      speakerHonorific: 'దైవజనులు',
      portraitFrameStyle: 'arch',
      showPortrait: true,
      verse: makeVerse({
        referenceTe: 'కీర్తనలు 122:1',
        referenceEn: 'Psalm 122:1',
        textTe: 'యెహోవా మందిరమునకు వెళ్లుదమని వారు నాతో చెప్పినప్పుడు నేను సంతోషించితిని.',
        textEn: 'I was glad when they said to me, "Let us go to the house of the LORD."',
        source: 'irv-te',
        bookCode: 'PSA',
        chapter: 122,
        verseRange: '1',
      }),
      showEnglishVerse: false,
      customNote: 'ఆదివారపు పాఠశాల (Sunday School) ఉదయం 8:30 గం||లకు',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'fasting-prayer',
    nameTe: 'ఉపవాస ప్రార్థన',
    nameEn: 'Friday Fasting Prayer',
    badgeTe: 'ప్రత్యేక విజ్ఞాపన కూడిక',
    categoryTe: 'ప్రార్థన కూడిక',
    categoryEn: 'Prayer Meeting',
    descriptionTe: 'శుక్రవారం ఉపవాస మరియు విజ్ఞాపన ప్రార్థనల పోస్టర్',
    descriptionEn: 'Weekly or special fasting & intercessory prayer flyer',
    defaultThemeId: 'deep-maroon',
    defaultFormatId: 'whatsapp-status',
    defaultFontPairId: 'ramabhadra-anek',
    defaultShowFooterCredit: true,
    ornamentStyle: 'flame',
    usesChurchHostDefaults: true,
    usesPastorSpeakerDefault: true,
    supportsPortrait: true,
    defaultPortraitFrame: 'octagon',
    primaryFields: [
      { key: 'eventTitleTe', labelTe: 'కూడిక శీర్షిక', labelEn: 'Prayer Title' },
      { key: 'dateTimeLabel', labelTe: 'తేదీ & సమయం', labelEn: 'Date & Time' },
      { key: 'subtitleTe', labelTe: 'ప్రార్థనా అంశాలు', labelEn: 'Prayer Focus' },
      { key: 'venueOrAddress', labelTe: 'వేదిక', labelEn: 'Location' },
      { key: 'speakerOrHonoreeName', labelTe: 'ప్రార్థనా నడిపింపు', labelEn: 'Prayer Leader' },
      { key: 'verse', labelTe: 'వాగ్దాన వాక్యం', labelEn: 'Promise Verse' },
    ],
    defaultFields: {
      eventTitleTe: 'ఉపవాస ప్రార్థన',
      eventTitleEn: 'Friday Fasting Prayer',
      subtitleTe: 'కుటుంబ ఆశీర్వాదం • సంఘ ఉజ్జీవం • దేశ క్షేమం కొరకు ప్రార్థిద్దాం',
      dateTimeLabel: 'ప్రతి శుక్రవారం • ఉదయం 10:00 గం||లకు',
      secondaryTimingLabel: 'మధ్యాహ్నం 1:00 గం|| వరకు విజ్ఞాపన ప్రార్థనలు',
      venueOrAddress: DEFAULT_FALLBACK_ADDRESS,
      speakerOrHonoreeName: DEFAULT_FALLBACK_PASTOR,
      speakerHonorific: 'దైవజనులు',
      portraitFrameStyle: 'octagon',
      showPortrait: true,
      verse: makeVerse({
        referenceTe: '2 దినవృత్తాంతములు 7:14',
        referenceEn: '2 Chronicles 7:14',
        textTe:
          'నా పేరు పెట్టబడిన నా జనులు తమ్మును తాము తగ్గించుకొని ప్రార్థన చేసి నా ముఖమును వెదకినయెడల నేను ఆకాశము నుండి విని వారి పాపమును క్షమించెదను.',
        textEn:
          'If my people, who are called by my name, humble themselves and pray and seek my face, I will hear from heaven and heal their land.',
        source: 'irv-te',
        bookCode: '2CH',
        chapter: 7,
        verseRange: '14',
      }),
      showEnglishVerse: false,
      customNote: 'మీ ప్రార్థనా అవసరతలను ముందుగా తెలియజేయండి',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'all-night-prayer',
    nameTe: 'రాత్రి ప్రార్థన',
    nameEn: 'All-Night Prayer',
    badgeTe: 'మెలకువ ప్రార్థన',
    categoryTe: 'ప్రార్థన కూడిక',
    categoryEn: 'Night Vigil',
    descriptionTe: 'రాత్రి 9:30 నుండి తెల్లవారుజాము వరకు ప్రత్యేక జాగరణ ప్రార్థన',
    descriptionEn: 'Night vigil & anointed worship poster with serene night motif',
    defaultThemeId: 'royal-gold',
    defaultFormatId: 'whatsapp-status',
    defaultFontPairId: 'ramabhadra-mandali',
    defaultShowFooterCredit: true,
    ornamentStyle: 'night-stars',
    usesChurchHostDefaults: true,
    usesPastorSpeakerDefault: true,
    supportsPortrait: true,
    defaultPortraitFrame: 'arch',
    primaryFields: [
      { key: 'eventTitleTe', labelTe: 'రాత్రి ప్రార్థన శీర్షిక', labelEn: 'Vigil Title' },
      { key: 'dateTimeLabel', labelTe: 'రాత్రి సమయం', labelEn: 'Night Schedule' },
      { key: 'venueOrAddress', labelTe: 'మందిర చిరునామా', labelEn: 'Venue' },
      { key: 'speakerOrHonoreeName', labelTe: 'వాక్య పరిచర్య', labelEn: 'Speaker' },
      { key: 'verse', labelTe: 'వాక్య భాగము', labelEn: 'Scripture' },
      { key: 'customNote', labelTe: 'ప్రత్యేక సమాచారం', labelEn: 'Special Note' },
    ],
    defaultFields: {
      eventTitleTe: 'రాత్రి ప్రార్థన',
      eventTitleEn: 'All-Night Prayer Vigil',
      subtitleTe: 'మెలకువగా ఉండి ప్రార్థన చేద్దాం • ఆత్మలో నూతన శక్తిని పొందుదాం',
      dateTimeLabel: 'ఈ శుక్రవారం రాత్రి 9:30 నుండి తెల్లవారుజాము 4:30 వరకు',
      secondaryTimingLabel: 'ప్రత్యేక స్తుతి ఆరాధన • అభిషేక వాక్య ధ్యానం',
      venueOrAddress: DEFAULT_FALLBACK_ADDRESS,
      speakerOrHonoreeName: DEFAULT_FALLBACK_PASTOR,
      speakerHonorific: 'దైవజనులు',
      portraitFrameStyle: 'arch',
      showPortrait: true,
      verse: makeVerse({
        referenceTe: 'మత్తయి 26:41',
        referenceEn: 'Matthew 26:41',
        textTe: 'మీరు శోధనలో ప్రవేశించకుండునట్లు మెలకువగా ఉండి ప్రార్థన చేయుడి.',
        textEn: 'Watch and pray that you may not enter into temptation.',
        source: 'irv-te',
        bookCode: 'MAT',
        chapter: 26,
        verseRange: '41',
      }),
      showEnglishVerse: false,
      customNote: 'కుటుంబ సభ్యులందరితో కలిసి పాల్గొనండి',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'house-dedication',
    nameTe: 'గృహ ప్రతిష్ట',
    nameEn: 'House Dedication',
    badgeTe: 'ఆహ్వాన పత్రిక',
    categoryTe: 'కుటుంబ వేడుక',
    categoryEn: 'Family Blessing',
    descriptionTe: 'నూతన గృహ ప్రవేశ మరియు కృతజ్ఞతా ప్రార్థన ఆహ్వానం',
    descriptionEn: 'Warm family house dedication & thanksgiving prayer invitation',
    defaultThemeId: 'warm-sunrise',
    defaultFormatId: 'whatsapp-group',
    defaultFontPairId: 'peddana-anek',
    defaultShowFooterCredit: true,
    ornamentStyle: 'home-arch',
    usesChurchHostDefaults: false,
    usesPastorSpeakerDefault: true,
    supportsPortrait: true,
    defaultPortraitFrame: 'arch',
    primaryFields: [
      { key: 'eventTitleTe', labelTe: 'వేడుక శీర్షిక', labelEn: 'Occasion Title' },
      { key: 'dateTimeLabel', labelTe: 'ముహూర్తం / సమయం', labelEn: 'Date & Time' },
      { key: 'venueOrAddress', labelTe: 'నూతన గృహ చిరునామా', labelEn: 'New Home Address' },
      { key: 'speakerOrHonoreeName', labelTe: 'ప్రతిష్ట ప్రార్థన చేయువారు', labelEn: 'Officiating Pastor' },
      { key: 'customNote', labelTe: 'ఆహ్వానించు కుటుంబం', labelEn: 'Host Family / Fellowship Meal' },
      { key: 'verse', labelTe: 'ఆశీర్వాద వాక్యం', labelEn: 'Blessing Verse' },
    ],
    defaultFields: {
      eventTitleTe: 'గృహ ప్రతిష్ట',
      eventTitleEn: 'House Dedication & Thanksgiving',
      subtitleTe: 'నూతన గృహ ప్రారంభ మరియు కృతజ్ఞతా ప్రార్థన కూడికకు ప్రేమపూర్వక ఆహ్వానం',
      dateTimeLabel: 'శనివారం ఉదయం 10:30 గం||లకు',
      secondaryTimingLabel: 'మధ్యాహ్నం 12:30 గం||లకు ప్రేమ విందు (Fellowship Lunch)',
      venueOrAddress: 'శ్రీ కె. దావీదు & కుటుంబం నివాసం, సత్యనారాయణపురం, విజయవాడ',
      speakerOrHonoreeName: DEFAULT_FALLBACK_PASTOR,
      speakerHonorific: 'దైవజనులు',
      portraitFrameStyle: 'arch',
      showPortrait: false,
      verse: makeVerse({
        referenceTe: 'యెహోషువ 24:15',
        referenceEn: 'Joshua 24:15',
        textTe: 'నేనును నా యింటివారును యెహోవాను సేవించెదము.',
        textEn: 'As for me and my house, we will serve the LORD.',
        source: 'irv-te',
        bookCode: 'JOS',
        chapter: 24,
        verseRange: '15',
      }),
      showEnglishVerse: false,
      customNote: 'ఆహ్వానించువారు: కె. దావీదు & లక్ష్మీ ప్రసన్న కుటుంబం',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'revival-gospel',
    nameTe: 'సువార్త సభలు',
    nameEn: 'Revival & Gospel Meeting',
    badgeTe: 'మహా సువార్త సభలు',
    categoryTe: 'సువార్త & ఉజ్జీవం',
    categoryEn: 'Evangelism',
    descriptionTe: 'మూడు దినముల ఉజ్జీవ మరియు స్వస్థత సువార్త సభల ప్రచార పోస్టర్',
    descriptionEn: 'High-impact multi-day gospel & revival crusade announcement',
    defaultThemeId: 'deep-maroon',
    defaultFormatId: 'whatsapp-status',
    defaultFontPairId: 'ramabhadra-anek',
    defaultShowFooterCredit: true,
    ornamentStyle: 'cross-banner',
    usesChurchHostDefaults: true,
    usesPastorSpeakerDefault: true,
    supportsPortrait: true,
    defaultPortraitFrame: 'octagon',
    primaryFields: [
      { key: 'eventTitleTe', labelTe: 'సభల శీర్షిక', labelEn: 'Crusade Title' },
      { key: 'dateTimeLabel', labelTe: 'తేదీలు & సమయం', labelEn: 'Dates & Timings' },
      { key: 'venueOrAddress', labelTe: 'సభ స్థలం', labelEn: 'Ground / Church Venue' },
      { key: 'speakerOrHonoreeName', labelTe: 'ముఖ్య ప్రసంగీకులు', labelEn: 'Guest / Main Speaker' },
      { key: 'verse', labelTe: 'సువార్త వాక్యం', labelEn: 'Gospel Verse' },
      { key: 'contactPhone', labelTe: 'వివరాలకు ఫోన్', labelEn: 'Helpline Phone' },
    ],
    defaultFields: {
      eventTitleTe: 'సువార్త సభలు',
      eventTitleEn: 'Revival & Gospel Meetings',
      subtitleTe: 'మూడు దినముల ప్రత్యేక ఉజ్జీవ, స్వస్థత మరియు రక్షణ సువార్త మహా సభలు',
      dateTimeLabel: 'నవంబర్ 14, 15, 16 • ప్రతిరోజు సాయంత్రం 6:30 గం||లకు',
      secondaryTimingLabel: 'ప్రత్యేక గీతాలాపన • వాక్యోపదేశం • వ్యాధిగ్రస్తుల కొరకు ప్రార్థన',
      venueOrAddress: 'ప్రభుత్వ ఉన్నత పాఠశాల మైదానం, గుంటూరు రోడ్',
      speakerOrHonoreeName: DEFAULT_FALLBACK_PASTOR,
      speakerHonorific: 'దైవజనులు',
      portraitFrameStyle: 'octagon',
      showPortrait: true,
      verse: makeVerse({
        referenceTe: 'రోమీయులకు 1:16',
        referenceEn: 'Romans 1:16',
        textTe:
          'సువార్తను గూర్చి నేను సిగ్గుపడువాడను కాను; ఏలయనగా నమ్ము ప్రతివానికి రక్షణ కలుగజేయుటకు అది దేవుని శక్తియై యున్నది.',
        textEn:
          'For I am not ashamed of the gospel, because it is the power of God that brings salvation to everyone who believes.',
        source: 'irv-te',
        bookCode: 'ROM',
        chapter: 1,
        verseRange: '16',
      }),
      showEnglishVerse: false,
      customNote: 'అందరికీ ఆహ్వానం • ఉచిత బైబిళ్లు అందజేయబడును',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'vbs-announcement',
    nameTe: 'VBS వేసవి బైబిల్ పాఠశాల',
    nameEn: 'VBS Announcement',
    badgeTe: 'బాలబాలికల ప్రత్యేక శిబిరం',
    categoryTe: 'పిల్లల పరిచర్య',
    categoryEn: 'Children Ministry',
    descriptionTe: 'పిల్లల వేసవి బైబిల్ పాఠశాల (VBS) నమోదు & తేదీల ఆహ్వానం',
    descriptionEn: 'Joyful Vacation Bible School poster for kids, songs, and crafts',
    defaultThemeId: 'warm-sunrise',
    defaultFormatId: 'whatsapp-group',
    defaultFontPairId: 'anek-noto',
    defaultShowFooterCredit: true,
    ornamentStyle: 'vbs-sunburst',
    usesChurchHostDefaults: true,
    usesPastorSpeakerDefault: false,
    supportsPortrait: false,
    defaultPortraitFrame: 'rounded',
    primaryFields: [
      { key: 'eventTitleTe', labelTe: 'VBS శీర్షిక', labelEn: 'VBS Title' },
      { key: 'subtitleTe', labelTe: 'థీమ్ / కార్యక్రమాలు', labelEn: 'Theme & Activities' },
      { key: 'dateTimeLabel', labelTe: 'తేదీలు & సమయం', labelEn: 'Dates & Timings' },
      { key: 'venueOrAddress', labelTe: 'జరుగు స్థలం', labelEn: 'Venue' },
      { key: 'customNote', labelTe: 'వయసు & ఉచిత రిజిస్ట్రేషన్', labelEn: 'Age Group & Registration' },
      { key: 'contactPhone', labelTe: 'పేరు నమోదు ఫోన్', labelEn: 'Registration Phone' },
    ],
    defaultFields: {
      eventTitleTe: 'VBS వేసవి బైబిల్ పాఠశాల',
      eventTitleEn: 'Vacation Bible School',
      subtitleTe: 'పిల్లల కొరకు ఆనందకరమైన యాక్షన్ పాటలు, బైబిల్ కథలు, ఆటలు & బహుమతులు',
      dateTimeLabel: 'మే 12 నుండి 17 వరకు • ఉదయం 9:00 నుండి మధ్యాహ్నం 12:30 వరకు',
      secondaryTimingLabel: 'ముగింపు దినమున ప్రత్యేక ప్రదర్శన & బహుమతుల పంపిణీ',
      venueOrAddress: DEFAULT_FALLBACK_ADDRESS,
      speakerOrHonoreeName: 'సండే స్కూల్ & పిల్లల పరిచర్య బృందం',
      speakerHonorific: 'నిర్వాహకులు',
      portraitFrameStyle: 'rounded',
      showPortrait: false,
      verse: makeVerse({
        referenceTe: 'సామెతలు 22:6',
        referenceEn: 'Proverbs 22:6',
        textTe: 'బాలుడు నడువవలసిన త్రోవను వానికి నేర్పుము; వాడు పెద్దవాడైనప్పుడు దాని నుండి తొలగిపోడు.',
        textEn: 'Train up a child in the way he should go; even when he is old he will not depart from it.',
        source: 'irv-te',
        bookCode: 'PRO',
        chapter: 22,
        verseRange: '6',
      }),
      showEnglishVerse: false,
      customNote: '5 నుండి 15 సం|| బాలబాలికలకు ఉచిత ప్రవేశం & మధ్యాహ్న భోజనం',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'birthday-blessing',
    nameTe: 'పుట్టినరోజు శుభాకాంక్షలు',
    nameEn: 'Member Birthday Blessing',
    badgeTe: 'సంఘ ఆశీర్వాద శుభాకాంక్షలు',
    categoryTe: 'సభ్యుల వేడుక',
    categoryEn: 'Member Milestone',
    descriptionTe: 'సంఘ విశ్వాసుల జన్మదిన ఆశీర్వాద ఫోటో కార్డు',
    descriptionEn: 'Heartfelt birthday blessing card with member portrait and scripture',
    defaultThemeId: 'emerald-ivory',
    defaultFormatId: 'square',
    defaultFontPairId: 'peddana-anek',
    defaultShowFooterCredit: true,
    ornamentStyle: 'garland',
    usesChurchHostDefaults: false,
    usesPastorSpeakerDefault: false,
    supportsPortrait: true,
    defaultPortraitFrame: 'polaroid',
    primaryFields: [
      { key: 'speakerOrHonoreeName', labelTe: 'జన్మదినం జరుపుకుంటున్న వారి పేరు', labelEn: 'Honoree Name' },
      { key: 'eventTitleTe', labelTe: 'శుభాకాంక్షల శీర్షిక', labelEn: 'Greeting Heading' },
      { key: 'subtitleTe', labelTe: 'ఆశీర్వాద సందేశం', labelEn: 'Blessing Message' },
      { key: 'dateTimeLabel', labelTe: 'తేదీ / సంవత్సరం', labelEn: 'Birthday Date' },
      { key: 'verse', labelTe: 'ఆశీర్వాద వాక్యం', labelEn: 'Blessing Verse' },
      { key: 'customNote', labelTe: 'శుభాకాంక్షలు తెలుపువారు', labelEn: 'From Church / Family' },
    ],
    defaultFields: {
      eventTitleTe: 'పుట్టినరోజు శుభాకాంక్షలు',
      eventTitleEn: 'Blessed Birthday Wishes',
      subtitleTe: 'దేవుని కృప, సంపూర్ణ ఆరోగ్యం మరియు దీర్ఘాయుష్షు ఎల్లప్పుడూ తోడుండును గాక!',
      dateTimeLabel: 'ఈ రోజు • దేవుని దీవెనలతో నూతన సంవత్సరం',
      secondaryTimingLabel: 'ప్రభువు సేవలో మరెన్నో ఆశీర్వాదకరమైన సంవత్సరాలు చూడాలని ప్రార్థిస్తున్నాము',
      venueOrAddress: '',
      speakerOrHonoreeName: 'సహోదరులు కె. శామ్యూల్ గారు',
      speakerHonorific: 'ప్రియ విశ్వాసులు',
      portraitFrameStyle: 'polaroid',
      showPortrait: true,
      verse: makeVerse({
        referenceTe: 'సంఖ్యాకాండము 6:24-25',
        referenceEn: 'Numbers 6:24-25',
        textTe:
          'యెహోవా నిన్ను ఆశీర్వదించి నిన్ను కాపాడును గాక; యెహోవా నీకు తన సన్నిధిని ప్రకాశింపజేసి నిన్ను కరుణించును గాక.',
        textEn:
          'The LORD bless you and keep you; the LORD make his face shine upon you and be gracious to you.',
        source: 'irv-te',
        bookCode: 'NUM',
        chapter: 6,
        verseRange: '24-25',
      }),
      showEnglishVerse: false,
      customNote: 'ప్రేమపూర్వక శుభాకాంక్షలతో: పాస్టర్ & సంఘ విశ్వాసులు',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'condolence-memorial',
    nameTe: 'ప్రభువు నందు నిద్రించిన...',
    nameEn: 'Condolence / Memorial',
    badgeTe: 'సంతాప & ఓదార్పు ప్రకటన',
    categoryTe: 'సంతాప ప్రకటన',
    categoryEn: 'Memorial & Comfort',
    descriptionTe: 'ప్రభువు నందు నిద్రించిన విశ్వాసుల గౌరవప్రదమైన జ్ఞాపకార్థ కార్డు',
    descriptionEn: 'Respectful, ad-free & watermark-free memorial notice in dignified slate',
    defaultThemeId: 'dignified-slate',
    defaultFormatId: 'whatsapp-group',
    defaultFontPairId: 'ramabhadra-mandali',
    defaultShowFooterCredit: false,
    ornamentStyle: 'candle-dove',
    usesChurchHostDefaults: false,
    usesPastorSpeakerDefault: false,
    supportsPortrait: true,
    defaultPortraitFrame: 'oval',
    primaryFields: [
      { key: 'speakerOrHonoreeName', labelTe: 'ప్రభువు నందు నిద్రించిన వారి పేరు', labelEn: 'Beloved Name & Age' },
      { key: 'eventTitleTe', labelTe: 'శీర్షిక', labelEn: 'Memorial Heading' },
      { key: 'dateTimeLabel', labelTe: 'సంతాప / అంతిమ యాత్ర సమయం', labelEn: 'Memorial / Funeral Time' },
      { key: 'venueOrAddress', labelTe: 'స్థలం / చిరునామా', labelEn: 'Location / Residence' },
      { key: 'verse', labelTe: 'ఆదరణ వాక్యం', labelEn: 'Comforting Scripture' },
      { key: 'contactPhone', labelTe: 'కుటుంబ / సంఘ సంప్రదింపు', labelEn: 'Family Contact' },
    ],
    defaultFields: {
      eventTitleTe: 'ప్రభువు నందు నిద్రించిన...',
      eventTitleEn: 'In Loving Memory • Homegoing',
      subtitleTe: 'విశ్వాస పోరాటమును తుదముట్టించి ప్రభువు సన్నిధికి చేరిన ప్రియ విశ్వాసిని స్మరించుకుంటూ',
      dateTimeLabel: 'ఆదరణ మరియు సంతాప ప్రార్థన: గురువారం సాయంత్రం 5:00 గం||లకు',
      secondaryTimingLabel: 'అంతిమ ప్రార్థన & దహన/సమాధి కార్యక్రమం: శుక్రవారం ఉదయం 10:00 గం||లకు',
      venueOrAddress: 'నివాస స్థలం: శాంతి నగర్, విజయవాడ',
      speakerOrHonoreeName: 'శ్రీమతి ఎం. గ్రేస్ రత్నం గారు (74 సం||)',
      speakerHonorific: 'కీర్తిశేషులు',
      portraitFrameStyle: 'oval',
      showPortrait: true,
      verse: makeVerse({
        referenceTe: 'ప్రకటన 14:13',
        referenceEn: 'Revelation 14:13',
        textTe:
          'ఇప్పటి నుండి ప్రభువు నందు మృతినొందు మృతులు ధన్యులని వ్రాయుము; వారు తమ ప్రయాసములు మాని విశ్రాంతి పొందుదురు.',
        textEn:
          'Blessed are the dead who die in the Lord from now on. They will rest from their labor.',
        source: 'irv-te',
        bookCode: 'REV',
        chapter: 14,
        verseRange: '13',
      }),
      showEnglishVerse: false,
      customNote: 'కుటుంబ సభ్యులకు దేవుని ఓదార్పు మరియు సమాధానం కలుగును గాక',
      sermonPoints: ['', '', ''],
      sermonApplication: '',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
  {
    id: 'sermon-takeaway',
    nameTe: 'ఆదివారం వాక్య సారాంశం',
    nameEn: 'Sunday Sermon Takeaway',
    badgeTe: 'వాక్య సారాంశ కార్డు',
    categoryTe: 'విశ్వాసుల ప్రోత్సాహం',
    categoryEn: 'Discipleship Card',
    descriptionTe: 'ఆదివారపు ప్రసంగంలోని 3 ముఖ్యాంశాలు & వారపు అన్వయం WhatsApp కార్డు',
    descriptionEn: 'Shareable 1-page sermon recap with 3 key points & weekly application',
    defaultThemeId: 'emerald-ivory',
    defaultFormatId: 'whatsapp-group',
    defaultFontPairId: 'anek-noto',
    defaultShowFooterCredit: true,
    ornamentStyle: 'scripture-scroll',
    usesChurchHostDefaults: true,
    usesPastorSpeakerDefault: true,
    supportsPortrait: false,
    defaultPortraitFrame: 'circle',
    primaryFields: [
      { key: 'eventTitleTe', labelTe: 'వాక్య సారాంశ శీర్షిక', labelEn: 'Card Heading' },
      { key: 'subtitleTe', labelTe: 'ప్రసంగ అంశం (Sermon Topic)', labelEn: 'Sermon Topic' },
      { key: 'sermonPoints', labelTe: '3 ముఖ్యాంశాలు', labelEn: '3 Key Sermon Points' },
      { key: 'sermonApplication', labelTe: 'ఈ వారపు అన్వయం', labelEn: 'Weekly Application' },
      { key: 'verse', labelTe: 'ప్రధానాధార వాక్యం', labelEn: 'Anchor Verse' },
      { key: 'speakerOrHonoreeName', labelTe: 'వాక్య పరిచారకులు', labelEn: 'Preacher' },
    ],
    defaultFields: {
      eventTitleTe: 'ఆదివారం వాక్య సారాంశం',
      eventTitleEn: 'Sunday Sermon Takeaway',
      subtitleTe: 'అంశం: తుఫానులోనూ తోడుగా నడిచే దేవుడు',
      dateTimeLabel: 'ఆదివారం వాక్య ధ్యానం • 12 నవంబర్',
      secondaryTimingLabel: 'కుటుంబ ప్రార్థనలో చదువుకొనుటకు షేర్ చేయండి',
      venueOrAddress: '',
      speakerOrHonoreeName: DEFAULT_FALLBACK_PASTOR,
      speakerHonorific: 'దైవజనులు',
      portraitFrameStyle: 'circle',
      showPortrait: false,
      verse: makeVerse({
        referenceTe: 'యెషయా 41:10',
        referenceEn: 'Isaiah 41:10',
        textTe: 'నీవు భయపడకుము, నేను నీకు తోడైయున్నాను; దిగులుపడకుము, నేను నీ దేవుడనై యున్నాను.',
        textEn: 'Fear not, for I am with you; be not dismayed, for I am your God.',
        source: 'irv-te',
        bookCode: 'ISA',
        chapter: 41,
        verseRange: '10',
      }),
      showEnglishVerse: false,
      customNote: '',
      sermonPoints: [
        '1. శ్రమలలో భయపడకు: మన పడవలో యేసు ఉన్నాడు (మార్కు 4:39)',
        '2. విశ్వాసముతో వేచి ఉండు: దేవుని సమయం ఎన్నడూ ఆలస్యం కాదు',
        '3. కృతజ్ఞతతో స్తుతించు: ప్రతి పరిస్థితిలో దేవుని వాగ్దానము స్థిరమైనది',
      ],
      sermonApplication:
        'ఈ వారపు అన్వయం: ప్రతిరోజు ఉదయం 10 నిమిషాలు కుటుంబంతో కలిసి కీర్తనలు 46 చదివి ప్రార్థించండి.',
      fallbackChurchNameTe: DEFAULT_FALLBACK_CHURCH_TE,
      fallbackChurchNameEn: DEFAULT_FALLBACK_CHURCH_EN,
      fallbackPhone: DEFAULT_FALLBACK_PHONE,
    },
  },
];

export const TEMPLATES_BY_ID: Record<TemplateId, PosterTemplateSpec> = TEMPLATE_LIST.reduce(
  (acc, spec) => {
    acc[spec.id] = spec;
    return acc;
  },
  {} as Record<TemplateId, PosterTemplateSpec>,
);

export function getPosterTemplate(templateId: TemplateId): PosterTemplateSpec {
  return TEMPLATES_BY_ID[templateId] ?? TEMPLATES_BY_ID['sunday-worship'];
}

export function createDefaultPosterConfig(
  templateId: TemplateId,
  existingBrand?: ChurchBrandProfile | null,
): PosterConfig {
  const spec = getPosterTemplate(templateId);
  const {
    fallbackChurchNameTe,
    fallbackChurchNameEn,
    fallbackPhone,
    ...templateDefaults
  } = spec.defaultFields;

  const isCondolence = templateId === 'condolence-memorial';
  const churchNameTe = existingBrand?.churchNameTe?.trim() || fallbackChurchNameTe;
  const churchNameEn = existingBrand?.churchNameEn?.trim() || fallbackChurchNameEn;
  const contactPhone = existingBrand?.defaultPhone?.trim() || fallbackPhone;

  const speakerOrHonoreeName =
    spec.usesPastorSpeakerDefault && existingBrand
      ? existingBrand.pastorNameTe?.trim() ||
        existingBrand.pastorNameEn?.trim() ||
        templateDefaults.speakerOrHonoreeName
      : templateDefaults.speakerOrHonoreeName;

  const speakerHonorific =
    spec.usesPastorSpeakerDefault && existingBrand
      ? existingBrand.useDaivajanuluHonorific
        ? 'దైవజనులు'
        : ''
      : templateDefaults.speakerHonorific;

  const venueOrAddress =
    spec.usesChurchHostDefaults && existingBrand?.defaultAddress?.trim()
      ? existingBrand.defaultAddress.trim()
      : templateDefaults.venueOrAddress;

  const dateTimeLabel =
    templateId === 'sunday-worship' && existingBrand?.defaultTimings?.trim()
      ? existingBrand.defaultTimings.trim()
      : templateDefaults.dateTimeLabel;

  const portraitDataUrl =
    spec.usesPastorSpeakerDefault && existingBrand?.pastorPhotoDataUrl
      ? existingBrand.pastorPhotoDataUrl
      : undefined;

  const portraitFrameStyle: PhotoFrameStyle =
    spec.usesPastorSpeakerDefault && existingBrand?.pastorFrameStyle
      ? existingBrand.pastorFrameStyle
      : spec.defaultPortraitFrame;

  // Condolence/Memorial enforces dignified-slate theme and no footer credit by default
  const themeId: ThemeId = isCondolence
    ? 'dignified-slate'
    : existingBrand?.preferredTheme || spec.defaultThemeId;

  const fontPairId: FontPairId = existingBrand?.preferredFontPair || spec.defaultFontPairId;

  const now = Date.now();

  return {
    id: `poster-${templateId}-${now}`,
    templateId: spec.id,
    formatId: spec.defaultFormatId,
    themeId,
    fontPairId,
    imageType: 'png',
    showSafeZones: spec.defaultFormatId === 'whatsapp-status',
    showFooterCredit: isCondolence ? false : spec.defaultShowFooterCredit,
    footerCreditText: isCondolence ? '' : DEFAULT_FOOTER_CREDIT_TEXT,
    customBackgroundDataUrl: undefined,
    visualEffects: getOptimalEffectsForTemplate(spec.id),
    fields: {
      ...templateDefaults,
      eventTitleTe: templateDefaults.eventTitleTe.normalize('NFC'),
      eventTitleEn: templateDefaults.eventTitleEn.normalize('NFC'),
      subtitleTe: templateDefaults.subtitleTe.normalize('NFC'),
      dateTimeLabel: dateTimeLabel.normalize('NFC'),
      secondaryTimingLabel: templateDefaults.secondaryTimingLabel.normalize('NFC'),
      venueOrAddress: venueOrAddress.normalize('NFC'),
      speakerOrHonoreeName: speakerOrHonoreeName.normalize('NFC'),
      speakerHonorific: speakerHonorific.normalize('NFC'),
      portraitDataUrl,
      portraitFrameStyle,
      showPortrait: spec.supportsPortrait && (Boolean(portraitDataUrl) || templateDefaults.showPortrait),
      verse: makeVerse(templateDefaults.verse),
      customNote: templateDefaults.customNote.normalize('NFC'),
      sermonPoints: [
        templateDefaults.sermonPoints[0].normalize('NFC'),
        templateDefaults.sermonPoints[1].normalize('NFC'),
        templateDefaults.sermonPoints[2].normalize('NFC'),
      ],
      sermonApplication: templateDefaults.sermonApplication.normalize('NFC'),
      churchNameTe: churchNameTe.normalize('NFC'),
      churchNameEn: churchNameEn.normalize('NFC'),
      churchLogoDataUrl: existingBrand?.logoDataUrl,
      contactPhone: contactPhone.normalize('NFC'),
    },
    updatedAt: now,
  };
}
