import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanVoiceTranscript,
  containsTelugu,
  createVoiceSession,
  insertTranscriptAtCaret,
  isSpeechRecognitionSupported,
  mapSpeechErrorToBilingualMessage,
  normalizeTeluguNFC,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
} from '../src/lib/telugu';

interface MockSpeechWindow {
  SpeechRecognition?: unknown;
  webkitSpeechRecognition?: unknown;
}

class MockSpeechRecognition implements SpeechRecognitionLike {
  lang = '';
  interimResults = false;
  continuous = false;
  onstart: (() => void) | null = null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null = null;
  onend: (() => void) | null = null;

  start = vi.fn(() => {
    this.onstart?.();
  });

  stop = vi.fn(() => {
    this.onend?.();
  });

  abort = vi.fn(() => {
    this.onend?.();
  });
}

function makeSpeechResultEvent(
  entries: Array<{ transcript: string; isFinal: boolean }>,
  resultIndex = 0
): SpeechRecognitionEventLike {
  const results = entries.map((entry) => ({
    isFinal: entry.isFinal,
    length: 1,
    0: { transcript: entry.transcript, confidence: 0.95 },
  }));
  return {
    resultIndex,
    results: Object.assign(results, { length: results.length }),
  };
}

describe('Telugu & Tenglish Voice Typing', () => {
  const speechWin = window as unknown as MockSpeechWindow;
  let originalSpeechRecognition: unknown;
  let originalWebkitSpeechRecognition: unknown;

  beforeEach(() => {
    originalSpeechRecognition = speechWin.SpeechRecognition;
    originalWebkitSpeechRecognition = speechWin.webkitSpeechRecognition;
    delete speechWin.SpeechRecognition;
    delete speechWin.webkitSpeechRecognition;
  });

  afterEach(() => {
    if (originalSpeechRecognition === undefined) {
      delete speechWin.SpeechRecognition;
    } else {
      speechWin.SpeechRecognition = originalSpeechRecognition;
    }
    if (originalWebkitSpeechRecognition === undefined) {
      delete speechWin.webkitSpeechRecognition;
    } else {
      speechWin.webkitSpeechRecognition = originalWebkitSpeechRecognition;
    }
    vi.restoreAllMocks();
  });

  describe('isSpeechRecognitionSupported', () => {
    it('returns false when neither SpeechRecognition nor webkitSpeechRecognition is defined', () => {
      expect(isSpeechRecognitionSupported()).toBe(false);
    });

    it('returns true when webkitSpeechRecognition is available', () => {
      speechWin.webkitSpeechRecognition = MockSpeechRecognition;
      expect(isSpeechRecognitionSupported()).toBe(true);
    });

    it('returns true when standard SpeechRecognition is available', () => {
      speechWin.SpeechRecognition = MockSpeechRecognition;
      expect(isSpeechRecognitionSupported()).toBe(true);
    });
  });

  describe('cleanVoiceTranscript', () => {
    it('normalizes Telugu spacing, punctuation, NFC, ZWJ/ZWNJ, and church STT variants for te-IN', () => {
      expect(cleanVoiceTranscript('  ఆది వారం   ఆరాధన , ప్రార్ధన ! ', 'te-IN')).toBe(
        'ఆదివారం ఆరాధన, ప్రార్థన!'
      );
      expect(cleanVoiceTranscript('పరిశుద్ద ఆత్మ   పుట్టిన రోజు  హల్లె లూయా', 'te-IN')).toBe(
        'పరిశుద్ధాత్మ పుట్టినరోజు హల్లెలూయా'
      );

      // Decomposed Telugu vowel sign + valid ZWJ/ZWNJ + stray control chars
      const raw = 'క్\u200Cష \u0C15\u0C46\u0C56\u0007\u200B  ర్\u200Dక';
      expect(cleanVoiceTranscript(raw, 'te-IN')).toBe('క్\u200Cష కై ర్\u200Dక');
    });

    it('cleans en-IN transcript without transliteration when transliterateEnToTe is false', () => {
      expect(cleanVoiceTranscript('  Aadivaram   Aaradhana , 9:30 am  ', 'en-IN')).toBe(
        'Aadivaram Aaradhana, 9:30 AM'
      );
    });

    it('transliterates Tenglish en-IN speech to clean Telugu when transliterateEnToTe is true', () => {
      expect(
        cleanVoiceTranscript('  aadivaram   aaradhana , 9:30 am ! ', 'en-IN', {
          transliterateEnToTe: true,
        })
      ).toBe('ఆదివారం ఆరాధన, 9:30 AM!');

      expect(
        cleanVoiceTranscript('yesayya prabhuvu upavasa prarthana', 'en-IN', {
          transliterateEnToTe: true,
        })
      ).toBe('యేసయ్య ప్రభువు ఉపవాస ప్రార్థన');
    });

    it('returns empty string for empty or whitespace-only transcripts', () => {
      expect(cleanVoiceTranscript('', 'te-IN')).toBe('');
      expect(cleanVoiceTranscript('   \t\n ', 'en-IN', { transliterateEnToTe: true })).toBe('');
    });
  });

  describe('insertTranscriptAtCaret', () => {
    it('inserts into an empty input cleanly', () => {
      expect(insertTranscriptAtCaret('', 'ఆదివారం', null)).toEqual({
        nextValue: 'ఆదివారం',
        nextCaretPos: 'ఆదివారం'.length,
      });
    });

    it('appends at end when caretPos is null with single-space padding', () => {
      const res = insertTranscriptAtCaret('ఆదివారం', 'ఆరాధన', null);
      expect(res).toEqual({
        nextValue: 'ఆదివారం ఆరాధన',
        nextCaretPos: 'ఆదివారం ఆరాధన'.length,
      });
    });

    it('inserts at start (caretPos = 0) with trailing single space', () => {
      const res = insertTranscriptAtCaret('ఆరాధన', 'ఆదివారం', 0);
      expect(res).toEqual({
        nextValue: 'ఆదివారం ఆరాధన',
        nextCaretPos: 'ఆదివారం'.length,
      });
    });

    it('inserts in the middle without duplicating existing spaces', () => {
      const firstWordLen = 'ఆదివారం'.length;
      const afterFirstSpace = 'ఆదివారం '.length;

      // Caret directly after first word before existing space
      const beforeSpace = insertTranscriptAtCaret('ఆదివారం ఆరాధన', 'ప్రత్యేక', firstWordLen);
      expect(beforeSpace).toEqual({
        nextValue: 'ఆదివారం ప్రత్యేక ఆరాధన',
        nextCaretPos: 'ఆదివారం ప్రత్యేక'.length,
      });

      // Caret directly after existing space before second word
      const afterSpace = insertTranscriptAtCaret('ఆదివారం ఆరాధన', 'ప్రత్యేక', afterFirstSpace);
      expect(afterSpace).toEqual({
        nextValue: 'ఆదివారం ప్రత్యేక ఆరాధన',
        nextCaretPos: 'ఆదివారం ప్రత్యేక'.length,
      });

      // Caret between unspaced words pads both sides
      const unspaced = insertTranscriptAtCaret('ఆదివారంఆరాధన', 'ప్రత్యేక', firstWordLen);
      expect(unspaced).toEqual({
        nextValue: 'ఆదివారం ప్రత్యేక ఆరాధన',
        nextCaretPos: 'ఆదివారం ప్రత్యేక'.length,
      });
    });

    it('avoids inserting stray space before punctuation and clamps out-of-range carets', () => {
      expect(insertTranscriptAtCaret('ఆదివారం!', 'ఆరాధన', 'ఆదివారం'.length)).toEqual({
        nextValue: 'ఆదివారం ఆరాధన!',
        nextCaretPos: 'ఆదివారం ఆరాధన'.length,
      });
      expect(insertTranscriptAtCaret('ఆదివారం', '!', 999)).toEqual({
        nextValue: 'ఆదివారం!',
        nextCaretPos: 'ఆదివారం!'.length,
      });
      expect(insertTranscriptAtCaret('ఆరాధన', '   ', -3)).toEqual({
        nextValue: 'ఆరాధన',
        nextCaretPos: 0,
      });
    });
  });

  describe('mapSpeechErrorToBilingualMessage', () => {
    it('maps all known Web Speech API error codes and unknown fallbacks to bilingual Telugu/English text', () => {
      const knownCodes = [
        'not-allowed',
        'service-not-allowed',
        'no-speech',
        'audio-capture',
        'network',
        'aborted',
      ];

      for (const code of knownCodes) {
        const mapped = mapSpeechErrorToBilingualMessage(code);
        expect(mapped.code).toBe(code);
        expect(containsTelugu(mapped.messageTe)).toBe(true);
        expect(mapped.messageTe).toBe(normalizeTeluguNFC(mapped.messageTe));
        expect(mapped.messageEn.length).toBeGreaterThan(10);
      }

      const fallback = mapSpeechErrorToBilingualMessage('unknown-device-fault');
      expect(fallback.code).toBe('unknown-device-fault');
      expect(containsTelugu(fallback.messageTe)).toBe(true);
      expect(fallback.messageEn.length).toBeGreaterThan(10);

      expect(mapSpeechErrorToBilingualMessage('').code).toBe('unknown');
    });
  });

  describe('createVoiceSession', () => {
    it('reports unsupported status and notifies onError if SpeechRecognition is missing', () => {
      const onError = vi.fn();
      const onStatusChange = vi.fn();

      const session = createVoiceSession({
        lang: 'te-IN',
        onError,
        onStatusChange,
      });

      expect(session.status).toBe('unsupported');
      session.start();
      expect(session.status).toBe('unsupported');
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0].code).toBe('unsupported');
    });

    it('runs full interim -> final -> stop lifecycle using mocked webkitSpeechRecognition', () => {
      let latestMock: MockSpeechRecognition | null = null;
      const MockCtor = vi.fn(() => {
        latestMock = new MockSpeechRecognition();
        return latestMock;
      });
      speechWin.webkitSpeechRecognition = MockCtor;

      const statuses: string[] = [];
      const onInterim = vi.fn();
      const onFinal = vi.fn();
      const onError = vi.fn();
      const onEnd = vi.fn();

      const session = createVoiceSession({
        lang: 'te-IN',
        continuous: true,
        onStatusChange: (status) => statuses.push(status),
        onInterim,
        onFinal,
        onError,
        onEnd,
      });

      expect(session.status).toBe('idle');

      session.start();
      expect(session.status).toBe('listening');
      expect(latestMock).not.toBeNull();
      expect(latestMock!.lang).toBe('te-IN');
      expect(latestMock!.interimResults).toBe(true);
      expect(latestMock!.continuous).toBe(true);
      expect(latestMock!.start).toHaveBeenCalledTimes(1);

      // Interim result
      latestMock!.onresult?.(
        makeSpeechResultEvent([{ transcript: 'ఆది వారం', isFinal: false }], 0)
      );
      expect(onInterim).toHaveBeenCalledWith('ఆదివారం');
      expect(onFinal).not.toHaveBeenCalled();

      // Final result
      latestMock!.onresult?.(
        makeSpeechResultEvent(
          [
            { transcript: 'ఆది వారం', isFinal: true },
            { transcript: 'ఆరాధన , ప్రార్ధన !', isFinal: true },
          ],
          0
        )
      );
      expect(onFinal).toHaveBeenCalledWith('ఆదివారం ఆరాధన, ప్రార్థన!');

      // Stop session cleanly
      session.stop();
      expect(latestMock!.stop).toHaveBeenCalledTimes(1);
      expect(session.status).toBe('idle');
      expect(onEnd).toHaveBeenCalledTimes(1);
      expect(onError).not.toHaveBeenCalled();
      expect(statuses).toEqual(['listening', 'idle']);
    });

    it('transliterates Tenglish en-IN live results and handles error/abort transitions cleanly', () => {
      let latestMock: MockSpeechRecognition | null = null;
      speechWin.webkitSpeechRecognition = vi.fn(() => {
        latestMock = new MockSpeechRecognition();
        return latestMock;
      });

      const onInterim = vi.fn();
      const onFinal = vi.fn();
      const onError = vi.fn();
      const onEnd = vi.fn();

      const session = createVoiceSession({
        lang: 'en-IN',
        transliterateEnToTe: true,
        onInterim,
        onFinal,
        onError,
        onEnd,
      });

      session.start();
      latestMock!.onresult?.(
        makeSpeechResultEvent([{ transcript: 'upavasa prarthana', isFinal: false }], 0)
      );
      expect(onInterim).toHaveBeenCalledWith('ఉపవాస ప్రార్థన');

      latestMock!.onresult?.(
        makeSpeechResultEvent([{ transcript: 'aadivaram aaradhana 9:30 am', isFinal: true }], 0)
      );
      expect(onFinal).toHaveBeenCalledWith('ఆదివారం ఆరాధన 9:30 AM');

      // Error followed by browser onend keeps error status until restarted
      latestMock!.onerror?.({ error: 'not-allowed' });
      latestMock!.onend?.();
      expect(session.status).toBe('error');
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0].code).toBe('not-allowed');
      expect(containsTelugu(onError.mock.calls[0][0].messageTe)).toBe(true);
      expect(onEnd).toHaveBeenCalledTimes(1);

      // Restart and abort
      session.start();
      expect(session.status).toBe('listening');
      session.abort();
      expect(latestMock!.abort).toHaveBeenCalledTimes(1);
      expect(session.status).toBe('idle');
    });
  });
});
