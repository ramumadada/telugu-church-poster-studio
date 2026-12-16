export {
  TELUGU_UNICODE_RANGE,
  normalizeTeluguNFC,
  containsTelugu,
  segmentGraphemes,
  countGraphemes,
} from './unicode';

export {
  TELUGU_SIGNS,
  TELUGU_DIGITS,
  TELUGU_PUNCTUATION,
  TELUGU_VOWEL_RULES,
  TELUGU_CONSONANT_RULES,
  TELUGU_CASE_SUFFIXES,
  CURATED_CHURCH_DICTIONARY,
  toTeluguDigits,
  lookupCuratedTeluguWord,
  type VowelMapping,
  type ConsonantMapping,
} from './phoneticRules';

export {
  transliterateWordOffline,
  transliteratePhraseOffline,
  fetchOnlineTeluguCandidates,
  getTransliterationSuggestions,
  clearOnlineTeluguCache,
  type OnlineTransliterationOptions,
} from './transliterate';

export {
  isSpeechRecognitionSupported,
  cleanVoiceTranscript,
  insertTranscriptAtCaret,
  mapSpeechErrorToBilingualMessage,
  createVoiceSession,
  type VoiceLanguageCode,
  type VoiceTypingStatus,
  type SpeechRecognitionAlternativeLike,
  type SpeechRecognitionResultLike,
  type SpeechRecognitionResultListLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionLike,
  type SpeechRecognitionConstructorLike,
  type BilingualSpeechError,
  type CleanVoiceTranscriptOptions,
  type CaretInsertResult,
  type VoiceSessionOptions,
  type VoiceSession,
} from './voiceTyping';
