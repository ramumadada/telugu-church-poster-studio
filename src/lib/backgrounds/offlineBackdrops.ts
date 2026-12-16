import type { FreeBackgroundItem, TemplateId } from '../../types/poster';

const SVG_WIDTH = 1080;
const SVG_HEIGHT = 1350;

function buildSvgBackdropDataUrl(innerMarkup: string): string {
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SVG_WIDTH}" height="${SVG_HEIGHT}" viewBox="0 0 ${SVG_WIDTH} ${SVG_HEIGHT}" preserveAspectRatio="xMidYMid slice">`,
    innerMarkup.trim(),
    '</svg>',
  ].join('');

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const OFFLINE_ATTRIBUTION = 'Built-in Offline Scenic Pack';
const OFFLINE_LICENSE = 'CC0 / Built-in Free';

const GOLDEN_DAWN_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#22132e"/>
      <stop offset="32%" stop-color="#6b2f45"/>
      <stop offset="68%" stop-color="#cb6e32"/>
      <stop offset="100%" stop-color="#f2ba63"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx="50%" cy="62%" r="48%">
      <stop offset="0%" stop-color="#fff5cc" stop-opacity="0.82"/>
      <stop offset="35%" stop-color="#ffd07b" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#cb6e32" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ray" x1="0.5" y1="1" x2="0.5" y2="0">
      <stop offset="0%" stop-color="#fff2bd" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#fff2bd" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="cloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffdba1" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#4e1f2d" stop-opacity="0.72"/>
    </linearGradient>
    <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#12091c" stop-opacity="0.5"/>
      <stop offset="45%" stop-color="#12091c" stop-opacity="0"/>
      <stop offset="100%" stop-color="#160a14" stop-opacity="0.62"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#sky)"/>
  <rect width="1080" height="1350" fill="url(#sunGlow)"/>
  <polygon points="540,860 120,0 320,0" fill="url(#ray)"/>
  <polygon points="540,860 440,0 640,0" fill="url(#ray)"/>
  <polygon points="540,860 760,0 960,0" fill="url(#ray)"/>
  <ellipse cx="260" cy="430" rx="340" ry="70" fill="#ffcf96" fill-opacity="0.1"/>
  <ellipse cx="810" cy="340" rx="320" ry="62" fill="#ffe1b0" fill-opacity="0.09"/>
  <path d="M0 950 Q240 870 500 930 T1080 910 L1080 1350 L0 1350 Z" fill="url(#cloud)"/>
  <path d="M0 1070 Q310 990 620 1055 T1080 1030 L1080 1350 L0 1350 Z" fill="#3b1623" fill-opacity="0.65"/>
  <path d="M0 1190 Q360 1130 720 1185 T1080 1165 L1080 1350 L0 1350 Z" fill="#1e0b16" fill-opacity="0.82"/>
  <rect width="1080" height="1350" fill="url(#vignette)"/>
`);

const STARRY_VIGIL_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#050919"/>
      <stop offset="48%" stop-color="#0d1b42"/>
      <stop offset="85%" stop-color="#192e64"/>
      <stop offset="100%" stop-color="#274178"/>
    </linearGradient>
    <radialGradient id="horizonGlow" cx="50%" cy="94%" r="55%">
      <stop offset="0%" stop-color="#e3b768" stop-opacity="0.34"/>
      <stop offset="48%" stop-color="#4e6fb0" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0d1b42" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="moonHalo" cx="76%" cy="22%" r="22%">
      <stop offset="0%" stop-color="#fff4d2" stop-opacity="0.28"/>
      <stop offset="55%" stop-color="#9cbcf7" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#0d1b42" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#nightSky)"/>
  <rect width="1080" height="1350" fill="url(#horizonGlow)"/>
  <rect width="1080" height="1350" fill="url(#moonHalo)"/>
  <ellipse cx="320" cy="420" rx="410" ry="130" transform="rotate(-18 320 420)" fill="#5c84d6" fill-opacity="0.07"/>
  <ellipse cx="740" cy="640" rx="380" ry="110" transform="rotate(14 740 640)" fill="#8aa9eb" fill-opacity="0.06"/>
  <g fill="#fff8dc">
    <circle cx="112" cy="118" r="2.2" fill-opacity="0.85"/>
    <circle cx="195" cy="240" r="1.5" fill-opacity="0.7"/>
    <circle cx="270" cy="95" r="2.8" fill-opacity="0.9"/>
    <circle cx="348" cy="196" r="1.6" fill-opacity="0.65"/>
    <circle cx="430" cy="130" r="2.1" fill-opacity="0.85"/>
    <circle cx="520" cy="82" r="2.6" fill-opacity="0.9"/>
    <circle cx="615" cy="175" r="1.8" fill-opacity="0.75"/>
    <circle cx="710" cy="112" r="2.4" fill-opacity="0.88"/>
    <circle cx="890" cy="138" r="2.1" fill-opacity="0.85"/>
    <circle cx="965" cy="210" r="1.7" fill-opacity="0.75"/>
    <circle cx="145" cy="365" r="2.0" fill-opacity="0.8"/>
    <circle cx="285" cy="320" r="1.4" fill-opacity="0.6"/>
    <circle cx="410" cy="405" r="2.3" fill-opacity="0.82"/>
    <circle cx="565" cy="340" r="1.6" fill-opacity="0.7"/>
    <circle cx="688" cy="415" r="2.0" fill-opacity="0.8"/>
    <circle cx="842" cy="355" r="1.5" fill-opacity="0.65"/>
    <circle cx="945" cy="440" r="2.5" fill-opacity="0.85"/>
    <circle cx="165" cy="545" r="1.8" fill-opacity="0.72"/>
    <circle cx="330" cy="590" r="2.2" fill-opacity="0.8"/>
    <circle cx="495" cy="525" r="1.4" fill-opacity="0.6"/>
    <circle cx="640" cy="610" r="2.1" fill-opacity="0.75"/>
    <circle cx="790" cy="540" r="1.7" fill-opacity="0.7"/>
    <circle cx="910" cy="655" r="2.0" fill-opacity="0.72"/>
    <circle cx="225" cy="760" r="1.6" fill-opacity="0.6"/>
    <circle cx="465" cy="740" r="1.9" fill-opacity="0.65"/>
    <circle cx="725" cy="790" r="1.5" fill-opacity="0.58"/>
    <circle cx="875" cy="835" r="1.8" fill-opacity="0.62"/>
  </g>
  <g fill="#fff4cb" fill-opacity="0.92">
    <path d="M820 265 L825 288 L848 293 L825 298 L820 321 L815 298 L792 293 L815 288 Z"/>
    <path d="M240 205 L243 220 L258 223 L243 226 L240 241 L237 226 L222 223 L237 220 Z" fill-opacity="0.78"/>
    <path d="M540 225 L543 242 L560 245 L543 248 L540 265 L537 248 L520 245 L537 242 Z" fill-opacity="0.82"/>
    <path d="M675 495 L678 508 L691 511 L678 514 L675 527 L672 514 L659 511 L672 508 Z" fill-opacity="0.68"/>
  </g>
  <path d="M0 1165 Q280 1105 540 1150 T1080 1135 L1080 1350 L0 1350 Z" fill="#060c1f" fill-opacity="0.92"/>
`);

const CANDLE_BOKEH_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#170805"/>
      <stop offset="48%" stop-color="#351409"/>
      <stop offset="100%" stop-color="#1a0905"/>
    </linearGradient>
    <radialGradient id="amberCore" cx="50%" cy="68%" r="54%">
      <stop offset="0%" stop-color="#ffba52" stop-opacity="0.38"/>
      <stop offset="45%" stop-color="#b84a14" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#1a0905" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orbGold" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff0b8" stop-opacity="0.72"/>
      <stop offset="62%" stop-color="#f7aa3b" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#f7aa3b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orbSoft" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd580" stop-opacity="0.48"/>
      <stop offset="68%" stop-color="#d96b1c" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#d96b1c" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <rect width="1080" height="1350" fill="url(#amberCore)"/>
  <circle cx="170" cy="220" r="145" fill="url(#orbSoft)" fill-opacity="0.55"/>
  <circle cx="880" cy="195" r="165" fill="url(#orbSoft)" fill-opacity="0.5"/>
  <circle cx="420" cy="160" r="95" fill="url(#orbGold)" fill-opacity="0.42"/>
  <circle cx="715" cy="340" r="130" fill="url(#orbGold)" fill-opacity="0.38"/>
  <circle cx="240" cy="490" r="110" fill="url(#orbGold)" fill-opacity="0.4"/>
  <circle cx="920" cy="540" r="140" fill="url(#orbSoft)" fill-opacity="0.48"/>
  <circle cx="535" cy="585" r="175" fill="url(#orbSoft)" fill-opacity="0.3"/>
  <circle cx="145" cy="790" r="120" fill="url(#orbGold)" fill-opacity="0.45"/>
  <circle cx="825" cy="835" r="155" fill="url(#orbGold)" fill-opacity="0.42"/>
  <circle cx="385" cy="965" r="140" fill="url(#orbSoft)" fill-opacity="0.5"/>
  <circle cx="655" cy="1025" r="115" fill="url(#orbGold)" fill-opacity="0.52"/>
  <circle cx="540" cy="1140" r="190" fill="url(#orbGold)" fill-opacity="0.46"/>
  <circle cx="215" cy="1175" r="105" fill="url(#orbSoft)" fill-opacity="0.44"/>
  <circle cx="890" cy="1165" r="125" fill="url(#orbSoft)" fill-opacity="0.46"/>
  <circle cx="330" cy="355" r="46" fill="#ffe9ad" fill-opacity="0.22"/>
  <circle cx="615" cy="245" r="38" fill="#ffe29a" fill-opacity="0.24"/>
  <circle cx="760" cy="690" r="52" fill="#ffd27d" fill-opacity="0.2"/>
  <circle cx="455" cy="765" r="42" fill="#ffe9ad" fill-opacity="0.2"/>
`);

const MOUNTAIN_PEACE_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#173152"/>
      <stop offset="36%" stop-color="#356187"/>
      <stop offset="68%" stop-color="#8bb1c4"/>
      <stop offset="100%" stop-color="#f2cfa0"/>
    </linearGradient>
    <radialGradient id="valleyGlow" cx="50%" cy="58%" r="45%">
      <stop offset="0%" stop-color="#fff0cc" stop-opacity="0.68"/>
      <stop offset="55%" stop-color="#f5c689" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#8bb1c4" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f7efe4" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="#f7efe4" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#dawnSky)"/>
  <rect width="1080" height="1350" fill="url(#valleyGlow)"/>
  <path d="M0 780 L190 660 L370 735 L580 615 L790 715 L960 645 L1080 710 L1080 1350 L0 1350 Z" fill="#5e7f9c" fill-opacity="0.82"/>
  <rect x="0" y="755" width="1080" height="145" fill="url(#mist)"/>
  <path d="M0 890 L140 805 L330 885 L520 770 L740 875 L930 790 L1080 865 L1080 1350 L0 1350 Z" fill="#3b5a78" fill-opacity="0.9"/>
  <rect x="0" y="895" width="1080" height="150" fill="url(#mist)"/>
  <path d="M0 1015 L230 920 L460 1010 L690 910 L895 995 L1080 945 L1080 1350 L0 1350 Z" fill="#233c54" fill-opacity="0.95"/>
  <path d="M0 1150 Q280 1090 540 1140 T1080 1125 L1080 1350 L0 1350 Z" fill="#132233"/>
`);

const STAINED_LIGHT_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="cathedralBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#091324"/>
      <stop offset="50%" stop-color="#142644"/>
      <stop offset="100%" stop-color="#0c172b"/>
    </linearGradient>
    <linearGradient id="archLight" x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#ffe7ad" stop-opacity="0.46"/>
      <stop offset="65%" stop-color="#dba34d" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#142644" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="sunBeam" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff4cc" stop-opacity="0.28"/>
      <stop offset="65%" stop-color="#ffd07b" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#ffd07b" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#cathedralBg)"/>
  <path d="M350 760 L350 310 A190 190 0 0 1 730 310 L730 760 Z" fill="url(#archLight)"/>
  <path d="M390 740 L390 320 A150 150 0 0 1 690 320 L690 740 Z" fill="none" stroke="#f7d58b" stroke-opacity="0.2" stroke-width="4"/>
  <path d="M135 840 L135 450 A110 110 0 0 1 355 450 L355 840 Z" fill="url(#archLight)" fill-opacity="0.5"/>
  <path d="M725 840 L725 450 A110 110 0 0 1 945 450 L945 840 Z" fill="url(#archLight)" fill-opacity="0.5"/>
  <polygon points="430,190 650,190 1080,1040 720,1350" fill="url(#sunBeam)"/>
  <polygon points="390,220 560,220 420,1350 40,1180" fill="url(#sunBeam)"/>
  <g fill="#fff3c7" fill-opacity="0.55">
    <circle cx="485" cy="410" r="3"/>
    <circle cx="565" cy="520" r="2.5"/>
    <circle cx="430" cy="640" r="3.2"/>
    <circle cx="645" cy="705" r="2.8"/>
    <circle cx="360" cy="830" r="2.5"/>
    <circle cx="715" cy="895" r="3.5"/>
    <circle cx="525" cy="960" r="2.2"/>
  </g>
`);

const FESTIVE_FLORAL_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="festiveBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#361812"/>
      <stop offset="48%" stop-color="#612f1b"/>
      <stop offset="100%" stop-color="#2c130d"/>
    </linearGradient>
    <radialGradient id="champagneGlow" cx="50%" cy="46%" r="56%">
      <stop offset="0%" stop-color="#fff0c9" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="#d69442" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#361812" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="petalGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff7e2" stop-opacity="0.72"/>
      <stop offset="70%" stop-color="#f2ba61" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#f2ba61" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#festiveBg)"/>
  <rect width="1080" height="1350" fill="url(#champagneGlow)"/>
  <path d="M0 0 Q270 155 540 52 Q810 155 1080 0 L1080 90 Q810 210 540 105 Q270 210 0 90 Z" fill="#f7c873" fill-opacity="0.14"/>
  <g fill="url(#petalGlow)">
    <ellipse cx="120" cy="145" rx="74" ry="30" transform="rotate(-24 120 145)"/>
    <ellipse cx="165" cy="185" rx="68" ry="26" transform="rotate(28 165 185)"/>
    <ellipse cx="92" cy="215" rx="60" ry="24" transform="rotate(52 92 215)"/>
    <ellipse cx="955" cy="145" rx="74" ry="30" transform="rotate(24 955 145)"/>
    <ellipse cx="910" cy="185" rx="68" ry="26" transform="rotate(-28 910 185)"/>
    <ellipse cx="985" cy="215" rx="60" ry="24" transform="rotate(-52 985 215)"/>
    <ellipse cx="150" cy="1175" rx="82" ry="32" transform="rotate(20 150 1175)"/>
    <ellipse cx="220" cy="1225" rx="70" ry="28" transform="rotate(-18 220 1225)"/>
    <ellipse cx="930" cy="1175" rx="82" ry="32" transform="rotate(-20 930 1175)"/>
    <ellipse cx="860" cy="1225" rx="70" ry="28" transform="rotate(18 860 1225)"/>
  </g>
  <g fill="#fff5d4" fill-opacity="0.65">
    <circle cx="285" cy="140" r="4"/>
    <circle cx="795" cy="140" r="4"/>
    <circle cx="540" cy="115" r="5"/>
    <circle cx="195" cy="485" r="3"/>
    <circle cx="885" cy="485" r="3"/>
    <circle cx="145" cy="895" r="3.5"/>
    <circle cx="935" cy="895" r="3.5"/>
  </g>
`);

const PEACEFUL_SKY_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="cerulean" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#113863"/>
      <stop offset="44%" stop-color="#29679c"/>
      <stop offset="78%" stop-color="#76acd6"/>
      <stop offset="100%" stop-color="#e3f1fb"/>
    </linearGradient>
    <radialGradient id="skyRadiance" cx="50%" cy="42%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.58"/>
      <stop offset="52%" stop-color="#bfe1fa" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#29679c" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cloudSoft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.68"/>
      <stop offset="100%" stop-color="#b5d6ef" stop-opacity="0.22"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#cerulean)"/>
  <rect width="1080" height="1350" fill="url(#skyRadiance)"/>
  <g fill="url(#cloudSoft)">
    <ellipse cx="220" cy="290" rx="280" ry="72"/>
    <ellipse cx="350" cy="260" rx="185" ry="62"/>
    <ellipse cx="835" cy="360" rx="290" ry="76"/>
    <ellipse cx="715" cy="330" rx="175" ry="58"/>
    <path d="M0 1010 Q180 915 380 980 Q560 905 760 975 Q940 925 1080 990 L1080 1350 L0 1350 Z"/>
    <path d="M0 1140 Q270 1055 540 1125 Q820 1055 1080 1135 L1080 1350 L0 1350 Z" fill="#ffffff" fill-opacity="0.46"/>
  </g>
`);

const QUIET_SILVER_SVG = buildSvgBackdropDataUrl(`
  <defs>
    <linearGradient id="slateBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#141b26"/>
      <stop offset="46%" stop-color="#273242"/>
      <stop offset="82%" stop-color="#3c4a5e"/>
      <stop offset="100%" stop-color="#1a222e"/>
    </linearGradient>
    <radialGradient id="pearlHalo" cx="50%" cy="38%" r="48%">
      <stop offset="0%" stop-color="#eef2f7" stop-opacity="0.28"/>
      <stop offset="55%" stop-color="#9aa8ba" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#273242" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="silverMist" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#dce4ee" stop-opacity="0.06"/>
      <stop offset="50%" stop-color="#f2f6fa" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#dce4ee" stop-opacity="0.06"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#slateBg)"/>
  <rect width="1080" height="1350" fill="url(#pearlHalo)"/>
  <path d="M0 860 Q290 795 560 855 T1080 835 L1080 1350 L0 1350 Z" fill="url(#silverMist)"/>
  <path d="M0 1020 Q320 960 610 1015 T1080 990 L1080 1350 L0 1350 Z" fill="#c7d2e0" fill-opacity="0.11"/>
  <path d="M0 1175 Q300 1125 560 1170 T1080 1150 L1080 1350 L0 1350 Z" fill="#0f151e" fill-opacity="0.65"/>
  <g fill="#e8eef5" fill-opacity="0.14">
    <ellipse cx="120" cy="1215" rx="54" ry="18" transform="rotate(-32 120 1215)"/>
    <ellipse cx="168" cy="1238" rx="46" ry="15" transform="rotate(-14 168 1238)"/>
    <ellipse cx="960" cy="1215" rx="54" ry="18" transform="rotate(32 960 1215)"/>
    <ellipse cx="912" cy="1238" rx="46" ry="15" transform="rotate(14 912 1238)"/>
  </g>
`);

export const OFFLINE_SCENIC_BACKDROPS: FreeBackgroundItem[] = [
  {
    id: 'scenic-golden-dawn',
    provider: 'offline-scenic',
    titleTe: 'బంగారు అరుణోదయ కాంతి',
    titleEn: 'Golden Sanctuary Dawn',
    category: 'sunrise',
    previewUrl: GOLDEN_DAWN_SVG,
    fullUrl: GOLDEN_DAWN_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
  {
    id: 'scenic-starry-vigil',
    provider: 'offline-scenic',
    titleTe: 'నక్షత్రాల రాత్రి జాగరణ',
    titleEn: 'Starry Night Vigil',
    category: 'night',
    previewUrl: STARRY_VIGIL_SVG,
    fullUrl: STARRY_VIGIL_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
  {
    id: 'scenic-candle-bokeh',
    provider: 'offline-scenic',
    titleTe: 'వెచ్చని దీపపు వెలుగు',
    titleEn: 'Warm Candlelight Bokeh',
    category: 'sanctuary',
    previewUrl: CANDLE_BOKEH_SVG,
    fullUrl: CANDLE_BOKEH_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
  {
    id: 'scenic-mountain-peace',
    provider: 'offline-scenic',
    titleTe: 'మంచు కొండల ఉదయం',
    titleEn: 'Misty Mountain Dawn',
    category: 'nature',
    previewUrl: MOUNTAIN_PEACE_SVG,
    fullUrl: MOUNTAIN_PEACE_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
  {
    id: 'scenic-stained-light',
    provider: 'offline-scenic',
    titleTe: 'ప్రార్థన మందిర కిరణాలు',
    titleEn: 'Cathedral Light Beams',
    category: 'sanctuary',
    previewUrl: STAINED_LIGHT_SVG,
    fullUrl: STAINED_LIGHT_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
  {
    id: 'scenic-festive-floral',
    provider: 'offline-scenic',
    titleTe: 'పండుగ బంగారు పుష్ప కాంతి',
    titleEn: 'Festive Gold & Ivory Petals',
    category: 'celebration',
    previewUrl: FESTIVE_FLORAL_SVG,
    fullUrl: FESTIVE_FLORAL_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
  {
    id: 'scenic-peaceful-sky',
    provider: 'offline-scenic',
    titleTe: 'శాంతియుత ఆకాశ మేఘాలు',
    titleEn: 'Peaceful Dove Sky',
    category: 'nature',
    previewUrl: PEACEFUL_SKY_SVG,
    fullUrl: PEACEFUL_SKY_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
  {
    id: 'scenic-quiet-silver',
    provider: 'offline-scenic',
    titleTe: 'నిశ్శబ్ద వెండి మంచు',
    titleEn: 'Quiet Silver Mist',
    category: 'memorial',
    previewUrl: QUIET_SILVER_SVG,
    fullUrl: QUIET_SILVER_SVG,
    attribution: OFFLINE_ATTRIBUTION,
    license: OFFLINE_LICENSE,
  },
];

const TEMPLATE_CATEGORY_PRIORITY: Record<TemplateId, FreeBackgroundItem['category'][]> = {
  'sunday-worship': ['sanctuary', 'sunrise', 'nature'],
  'fasting-prayer': ['sunrise', 'sanctuary', 'nature'],
  'all-night-prayer': ['night', 'sanctuary', 'sunrise'],
  'house-dedication': ['celebration', 'sunrise', 'sanctuary'],
  'revival-gospel': ['sunrise', 'sanctuary', 'night'],
  'vbs-announcement': ['nature', 'celebration', 'sunrise'],
  'birthday-blessing': ['celebration', 'sunrise', 'nature'],
  'condolence-memorial': ['memorial', 'nature', 'night'],
  'sermon-takeaway': ['nature', 'sanctuary', 'sunrise'],
};

/**
 * Returns the 8 built-in offline scenic backdrops sorted with template-matching categories first.
 */
export function getRecommendedBackdropsForTemplate(
  templateId?: TemplateId,
): FreeBackgroundItem[] {
  if (!templateId || !(templateId in TEMPLATE_CATEGORY_PRIORITY)) {
    return [...OFFLINE_SCENIC_BACKDROPS];
  }

  const priority = TEMPLATE_CATEGORY_PRIORITY[templateId];
  return OFFLINE_SCENIC_BACKDROPS.map((item, index) => ({
    item,
    index,
    rank: priority.indexOf(item.category),
  }))
    .sort((a, b) => {
      const rankA = a.rank === -1 ? Number.MAX_SAFE_INTEGER : a.rank;
      const rankB = b.rank === -1 ? Number.MAX_SAFE_INTEGER : b.rank;
      if (rankA !== rankB) return rankA - rankB;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

/**
 * Looks up a built-in offline scenic backdrop by its stable ID.
 */
export function getOfflineBackdropById(id: string): FreeBackgroundItem | undefined {
  return OFFLINE_SCENIC_BACKDROPS.find((item) => item.id === id);
}
