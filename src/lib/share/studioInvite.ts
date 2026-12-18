import type { PosterConfig, UiLanguage } from '../../types/poster';

export const CANONICAL_STUDIO_URL =
  'https://telugu-church-poster-studio.cspchurch2020.workers.dev/';

function pickLocalizedPair(
  te: string,
  en: string,
  uiLang: UiLanguage,
): string {
  const cleanTe = te.trim();
  const cleanEn = en.trim();
  if (uiLang === 'te') return cleanTe || cleanEn;
  if (uiLang === 'en') return cleanEn || cleanTe;
  if (cleanTe && cleanEn && cleanTe.toLowerCase() !== cleanEn.toLowerCase()) {
    return `${cleanTe} (${cleanEn})`;
  }
  return cleanTe || cleanEn;
}

/**
 * Resolves the live origin URL on HTTP/HTTPS hosts so shared invites preserve
 * both workers.dev and future custom domains, falling back to CANONICAL_STUDIO_URL.
 */
export function resolveStudioShareUrl(): string {
  if (
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    window.location.origin &&
    window.location.origin !== 'null'
  ) {
    return `${window.location.origin.replace(/\/+$/, '')}/`;
  }
  return CANONICAL_STUDIO_URL;
}

/**
 * Builds an authentic, zero-hype bilingual/Telugu/English invitation message
 * for pastors and church media volunteers.
 */
export function buildPastorInviteText(
  uiLang: UiLanguage,
  shareUrl?: string,
): string {
  const url = shareUrl?.trim() || resolveStudioShareUrl();

  if (uiLang === 'te') {
    return [
      '🙏 వందనాలు పాస్టర్ గారు / సంఘ మీడియా సహోదరులారా,',
      '',
      'మీ చర్చి ఆదివారం ఆరాధన, ఉపవాస ప్రార్థన, సువార్త సభలు & VBS వాట్సాప్ పోస్టర్లను 10 సెకన్లలో ఉచితంగా తయారు చేసుకోండి:',
      '• 100% ఉచితం • వాటర్‌మార్క్ & ప్రకటనలు లేవు',
      '• స్వచ్ఛమైన తెలుగు యూనికోడ్ + తెలుగు వాయిస్ & ఫోనెటిక్ టైపింగ్',
      '• 66 పుస్తకాల ఆఫ్‌లైన్ తెలుగు బైబిల్ (IRV) + 9 టెంప్లేట్లు',
      '• మీ ఫోన్‌లోనే సేవ్ అయ్యే "My Church Brand"',
      '',
      `ఇక్కడ ఉపయోగించండి: ${url}`,
    ].join('\n');
  }

  if (uiLang === 'en') {
    return [
      'Greetings Pastors & Church Media Volunteers,',
      '',
      'Create WhatsApp-ready Telugu & English church posters in 10 seconds—completely free:',
      '• 100% Free Forever • Zero Watermarks • Zero Ads',
      '• Native Telugu Unicode + Phonetic & Voice Typing',
      '• Offline 66-Book IRV Telugu & KJV Bible + 9 Church Templates',
      '• Saved "My Church Brand" Vault (Private & Offline PWA)',
      '',
      `Open Studio: ${url}`,
    ].join('\n');
  }

  return [
    '🙏 వందనాలు Pastors & Church Media Volunteers,',
    '',
    '10 సెకన్లలో చర్చి వాట్సాప్ పోస్టర్లు ఉచితంగా తయారు చేసుకోండి (Sunday Worship, Fasting Prayer, Revival, VBS):',
    '• 100% Free Forever • Zero Watermarks • Zero Ads',
    '• స్వచ్ఛమైన తెలుగు యూనికోడ్ + Phonetic & Voice Typing',
    '• 66-Book Offline IRV Bible + 9 Church Templates',
    '',
    `Open Studio: ${url}`,
  ].join('\n');
}

/**
 * Builds a clean WhatsApp deep link prefilled with the pastor invite text.
 */
export function buildWhatsAppInviteUrl(inviteText: string): string {
  return `https://wa.me/?text=${encodeURIComponent(inviteText)}`;
}

/**
 * Formats active poster details into a ready-to-paste WhatsApp caption,
 * omitting empty lines and enforcing solemn dignity for Condolence/Memorial.
 */
export function buildPosterWhatsAppCaption(
  config: PosterConfig,
  uiLang: UiLanguage,
): string {
  const { fields, templateId } = config;
  const isMemorial = templateId === 'condolence-memorial';

  const churchName = pickLocalizedPair(
    fields.churchNameTe,
    fields.churchNameEn,
    uiLang,
  );
  const title = pickLocalizedPair(
    fields.eventTitleTe,
    fields.eventTitleEn,
    uiLang,
  );
  const subtitle = fields.subtitleTe.trim();
  const dateTimeLabel = fields.dateTimeLabel.trim();
  const secondaryTimingLabel = fields.secondaryTimingLabel.trim();
  const venueLabel = fields.venueOrAddress.trim();
  const speakerName = fields.speakerOrHonoreeName.trim();
  const honorific = fields.speakerHonorific.trim();
  const speakerLine =
    speakerName && honorific && !speakerName.includes(honorific)
      ? `${honorific} ${speakerName}`
      : speakerName;

  const bibleReference = pickLocalizedPair(
    fields.verse.referenceTe,
    fields.verse.referenceEn,
    uiLang,
  );
  const contactPhone = fields.contactPhone.trim();
  const customNote = fields.customNote.trim();

  if (isMemorial) {
    // Dignity Rule: solemn, respectful memorial notice with zero promotional links or marketing text
    const lines: string[] = [];
    if (title) lines.push(`*${title}*`);
    if (speakerLine) lines.push(speakerLine);
    if (subtitle) lines.push(subtitle);
    if (dateTimeLabel) lines.push(dateTimeLabel);
    if (secondaryTimingLabel) lines.push(secondaryTimingLabel);
    if (venueLabel) lines.push(venueLabel);
    if (bibleReference) lines.push(bibleReference);
    if (customNote) lines.push(customNote);
    if (churchName) lines.push(churchName);
    if (contactPhone) lines.push(contactPhone);
    return lines.join('\n');
  }

  const lines: string[] = [];
  if (churchName) lines.push(`⛪ ${churchName}`);
  if (title) lines.push(`*${title}*`);
  if (subtitle) lines.push(subtitle);
  if (dateTimeLabel) lines.push(`📅 ${dateTimeLabel}`);
  if (secondaryTimingLabel) lines.push(`🕒 ${secondaryTimingLabel}`);
  if (venueLabel) lines.push(`📍 ${venueLabel}`);
  if (speakerLine) lines.push(`🎙️ ${speakerLine}`);

  if (templateId === 'sermon-takeaway') {
    const validPoints = fields.sermonPoints
      .map((point) => point.trim())
      .filter(Boolean);
    if (validPoints.length > 0) {
      lines.push(...validPoints);
    }
    if (fields.sermonApplication.trim()) {
      lines.push(fields.sermonApplication.trim());
    }
  }

  if (bibleReference) lines.push(`📖 ${bibleReference}`);
  if (customNote) lines.push(customNote);
  if (contactPhone) lines.push(`📞 ${contactPhone}`);

  return lines.join('\n');
}

/**
 * Safely copies plain text to the system clipboard with execCommand fallback.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback
    }
  }

  if (typeof document !== 'undefined' && document.body) {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.select();
      const copied =
        typeof document.execCommand === 'function' &&
        document.execCommand('copy');
      document.body.removeChild(textarea);
      return Boolean(copied);
    } catch {
      return false;
    }
  }

  return false;
}
