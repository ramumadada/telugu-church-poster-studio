import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CURATED_CHURCH_DICTIONARY,
  TELUGU_DIGITS,
  TELUGU_PUNCTUATION,
  clearOnlineTeluguCache,
  containsTelugu,
  countGraphemes,
  fetchOnlineTeluguCandidates,
  getTransliterationSuggestions,
  normalizeTeluguNFC,
  segmentGraphemes,
  toTeluguDigits,
  transliteratePhraseOffline,
  transliterateWordOffline,
} from '../src/lib/telugu';

describe('Telugu Unicode utilities', () => {
  it('normalizes decomposed Telugu characters to canonical NFC', () => {
    // U+0C48 (ై) decomposes in NFD to U+0C46 (ె) + U+0C56 (ౖ)
    const decomposed = '\u0C15\u0C46\u0C56';
    expect(decomposed).not.toBe('కై');
    expect(normalizeTeluguNFC(decomposed)).toBe('కై');
  });

  it('preserves valid ZWJ, ZWNJ, newlines, carriage returns, and tabs while stripping stray control chars', () => {
    const withZwj = 'క్\u200Dష ర్\u200Dక';
    const withZwnj = 'క్\u200Cష';
    const withWhitespace = 'ఆదివారం\n\tఆరాధన\r\n9:30 AM';

    expect(normalizeTeluguNFC(withZwj)).toBe(withZwj);
    expect(normalizeTeluguNFC(withZwnj)).toBe(withZwnj);
    expect(normalizeTeluguNFC(withWhitespace)).toBe(withWhitespace);

    const withStrayControls = 'ప్ర\u0000\u0007\u001Bా\u007F\u009F\u200B\uFEFFర్థన';
    expect(normalizeTeluguNFC(withStrayControls)).toBe('ప్రార్థన');
  });

  it('detects Telugu Unicode characters accurately', () => {
    expect(containsTelugu('ఆదివారం ఆరాధన')).toBe(true);
    expect(containsTelugu('Sunday ఆరాధన 9:30 AM')).toBe(true);
    expect(containsTelugu('Aadivaram Aaradhana 9:30 AM')).toBe(false);
    expect(containsTelugu('12345 !@#')).toBe(false);
    expect(containsTelugu('')).toBe(false);
  });

  it('segments complex Telugu conjuncts and syllables without splitting mid-akshara', () => {
    expect(segmentGraphemes('క్ష')).toEqual(['క్ష']);
    expect(segmentGraphemes('శ్రీ')).toEqual(['శ్రీ']);
    expect(segmentGraphemes('త్ర')).toEqual(['త్ర']);
    expect(segmentGraphemes('జ్ఞ')).toEqual(['జ్ఞ']);
    expect(segmentGraphemes('ప్ర')).toEqual(['ప్ర']);
    expect(segmentGraphemes('స్త్రీ')).toEqual(['స్త్రీ']);
    expect(segmentGraphemes('ర్క')).toEqual(['ర్క']);
    expect(segmentGraphemes('ప్రార్థన')).toEqual(['ప్రా', 'ర్థ', 'న']);
    expect(segmentGraphemes('గుణింతాలు')).toEqual(['గు', 'ణిం', 'తా', 'లు']);
    expect(segmentGraphemes('బాప్టిస్ట్')).toEqual(['బా', 'ప్టి', 'స్ట్']);
    expect(segmentGraphemes('క్\u200Cష')).toEqual(['క్\u200C', 'ష']);
    expect(segmentGraphemes('క్\u200Dష')).toEqual(['క్\u200Dష']);

    expect(countGraphemes('స్త్రీ')).toBe(1);
    expect(countGraphemes('ప్రార్థన')).toBe(3);
    expect(countGraphemes('')).toBe(0);
  });

  it('preserves Telugu aksharas in fallback mode when Intl.Segmenter is unavailable', () => {
    const originalIntl = globalThis.Intl;
    vi.stubGlobal('Intl', {
      ...originalIntl,
      Segmenter: undefined,
    });

    try {
      expect(segmentGraphemes('క్ష')).toEqual(['క్ష']);
      expect(segmentGraphemes('శ్రీ')).toEqual(['శ్రీ']);
      expect(segmentGraphemes('త్ర')).toEqual(['త్ర']);
      expect(segmentGraphemes('జ్ఞ')).toEqual(['జ్ఞ']);
      expect(segmentGraphemes('ప్ర')).toEqual(['ప్ర']);
      expect(segmentGraphemes('స్త్రీ')).toEqual(['స్త్రీ']);
      expect(segmentGraphemes('ర్క')).toEqual(['ర్క']);
      expect(segmentGraphemes('ప్రార్థన')).toEqual(['ప్రా', 'ర్థ', 'న']);
      expect(segmentGraphemes('గుణింతాలు')).toEqual(['గు', 'ణిం', 'తా', 'లు']);
      expect(segmentGraphemes('క్\u200Cష')).toEqual(['క్\u200C', 'ష']);
      expect(segmentGraphemes('క్\u200Dష')).toEqual(['క్\u200Dష']);
      expect(countGraphemes('ప్రార్థన')).toBe(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('merges conjuncts if an older Intl.Segmenter splits across Telugu virama', () => {
    const originalIntl = globalThis.Intl;
    class OlderIcuSegmenter {
      segment(input: string) {
        if (input === 'క్ష') {
          return [{ segment: 'క్' }, { segment: 'ష' }];
        }
        if (input === 'క్\u200Cష') {
          return [{ segment: 'క్\u200C' }, { segment: 'ష' }];
        }
        return Array.from(input).map((segment) => ({ segment }));
      }
    }

    vi.stubGlobal('Intl', {
      ...originalIntl,
      Segmenter: OlderIcuSegmenter,
    });

    try {
      expect(segmentGraphemes('క్ష')).toEqual(['క్ష']);
      expect(segmentGraphemes('క్\u200Cష')).toEqual(['క్\u200C', 'ష']);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('Telugu phonetic rules & Christian vocabulary dictionary', () => {
  it('provides a rich curated Christian & church dictionary (100+ entries, all NFC Telugu)', () => {
    const keys = Object.keys(CURATED_CHURCH_DICTIONARY);
    expect(keys.length).toBeGreaterThanOrEqual(100);

    for (const key of keys) {
      const candidates = CURATED_CHURCH_DICTIONARY[key];
      expect(candidates.length).toBeGreaterThan(0);
      for (const word of candidates) {
        expect(word).toBe(normalizeTeluguNFC(word));
        expect(containsTelugu(word)).toBe(true);
      }
    }
  });

  it('accurately converts required Christian, liturgical, and church vocabulary words', () => {
    const expectedTopMatches: Record<string, string> = {
      aadivaram: 'ఆదివారం',
      aaradhana: 'ఆరాధన',
      upavasa: 'ఉపవాస',
      prarthana: 'ప్రార్థన',
      rathri: 'రాత్రి',
      gruha: 'గృహ',
      pratishta: 'ప్రతిష్ట',
      suvartha: 'సువార్త',
      sabhalu: 'సభలు',
      puttinaroju: 'పుట్టినరోజు',
      subhakankshalu: 'శుభాకాంక్షలు',
      prabhuvu: 'ప్రభువు',
      nandu: 'నందు',
      nidrinchina: 'నిద్రించిన',
      gnapakartham: 'జ్ఞాపకార్థం',
      vakya: 'వాక్య',
      saramsam: 'సారాంశం',
      anvayam: 'అన్వయం',
      vesavi: 'వేసవి',
      baibil: 'బైబిల్',
      pathashala: 'పాఠశాల',
      daivajanulu: 'దైవజనులు',
      pastar: 'పాస్టర్',
      sangham: 'సంఘం',
      viswasulu: 'విశ్వాసులు',
      yuvajana: 'యువజన',
      mahila: 'మహిళా',
      baala: 'బాల',
      yesayya: 'యేసయ్య',
      yesu: 'యేసు',
      kreesthu: 'క్రీస్తు',
      devuni: 'దేవుని',
      devudu: 'దేవుడు',
      parisuddha: 'పరిశుద్ధ',
      athma: 'ఆత్మ',
      sthuthi: 'స్తుతి',
      hallelujah: 'హల్లెలూయా',
      amen: 'ఆమెన్',
      krupa: 'కృప',
      shanti: 'శాంతి',
      prema: 'ప్రేమ',
      rakshana: 'రక్షణ',
      aasirvadam: 'ఆశీర్వాదం',
      keerthana: 'కీర్తన',
      yohanu: 'యోహాను',
      mattayi: 'మత్తయి',
      marku: 'మార్కు',
      luka: 'లూకా',
      apothala: 'అపొస్తలుల',
      aaseervadinchu: 'ఆశీర్వదించు',
      subhavartha: 'శుభవార్త',
      kalyana: 'కల్యాణ',
      vivaha: 'వివాహ',
      vaarsikotsavam: 'వార్షికోత్సవం',
      telugu: 'తెలుగు',
      baaptist: 'బాప్టిస్ట్',
      lutheran: 'లూథరన్',
    };

    for (const [roman, expectedTe] of Object.entries(expectedTopMatches)) {
      const results = transliterateWordOffline(roman);
      expect(results[0], `Failed for "${roman}"`).toBe(expectedTe);
      // Multi-candidate uniqueness & NFC invariant
      expect(new Set(results).size).toBe(results.length);
      for (const candidate of results) {
        expect(candidate).toBe(normalizeTeluguNFC(candidate));
      }
    }
  });

  it('handles inflected church words with Telugu case suffixes', () => {
    expect(transliterateWordOffline('yesayyaku')[0]).toBe('యేసయ్యకు');
    expect(transliterateWordOffline('devuniki')[0]).toBe('దేవునికి');
    expect(transliterateWordOffline('sanghamlo')[0]).toBe('సంఘంలో');
    expect(transliterateWordOffline('aaradhanalo')[0]).toBe('ఆరాధనలో');
    expect(transliterateWordOffline('prabhuvutho')[0]).toBe('ప్రభువుతో');
  });

  it('handles deterministic phonetic rules for vowels, retroflexes, palatals, conjuncts, anusvara, visarga, and virama', () => {
    // Retroflexes T/D/N/Th/Dh vs dentals t/d/n
    expect(transliterateWordOffline('maaTa')[0]).toBe('మాట');
    expect(transliterateWordOffline('baDi')[0]).toBe('బడి');
    expect(transliterateWordOffline('guNam')[0]).toBe('గుణం');
    expect(transliterateWordOffline('vANi')[0]).toBe('వాణి');
    expect(transliterateWordOffline('aNDa')[0]).toBe('అండ');
    expect(transliterateWordOffline('aNDa')).toContain('అణ్డ');
    expect(transliterateWordOffline('pAThaM')[0]).toBe('పాఠం');
    expect(transliterateWordOffline('DhaMkaa')[0]).toBe('ఢంకా');

    // Palatals c/ch/chh/j/jh
    expect(transliterateWordOffline('chhaya')[0]).toBe('ఛయ');
    expect(transliterateWordOffline('jhari')[0]).toBe('ఝరి');
    expect(transliterateWordOffline('chaitanyam')[0]).toBe('చైతన్యం');

    // Conjuncts ksh/x, gn/jn, tr, sr/shr, st/sth, pr
    expect(transliterateWordOffline('aksharalu')[0]).toBe('అక్షరలు');
    expect(transliterateWordOffline('xatriya')[0]).toBe('క్షత్రియ');
    expect(transliterateWordOffline('jnanam')).toContain('జ్ఞానం');
    expect(transliterateWordOffline('gnanam')).toContain('జ్ఞానం');
    expect(transliterateWordOffline('yajnam')[0]).toBe('యజ్ఞం');
    expect(transliterateWordOffline('jnani')).toContain('జ్ఞాని');
    expect(transliterateWordOffline('stree')[0]).toBe('స్త్రీ');
    expect(transliterateWordOffline('sthalam')[0]).toBe('స్థలం');
    expect(transliterateWordOffline('stuti')).toContain('స్తుతి');
    expect(transliterateWordOffline('sri')[0]).toBe('శ్రీ');
    expect(transliterateWordOffline('mitram')[0]).toBe('మిత్రం');
    expect(transliterateWordOffline('prabhu')[0]).toBe('ప్రభు');

    // Anusvara & nasalization / classical -amu variants
    const anandam = transliterateWordOffline('anandam');
    expect(anandam).toContain('ఆనందం');
    const sangham = transliterateWordOffline('sangham');
    expect(sangham).toContain('సంఘం');
    expect(sangham).toContain('సంఘము');

    // Dental vs retroflex variants on non-dictionary words
    const pataVariants = transliterateWordOffline('pata');
    expect(pataVariants).toContain('పత');
    expect(pataVariants).toContain('పట');

    // Visarga `H` and Virama
    expect(transliterateWordOffline('namaH')[0]).toBe('నమః');
    expect(transliterateWordOffline('baal')[0]).toBe('బాల్');
  });

  it('supports Telugu digits & punctuation mappings', () => {
    expect(TELUGU_DIGITS['0']).toBe('౦');
    expect(TELUGU_DIGITS['9']).toBe('౯');
    expect(TELUGU_PUNCTUATION['|']).toBe('।');
    expect(TELUGU_PUNCTUATION['||']).toBe('॥');
    expect(toTeluguDigits('2026')).toBe('౨౦౨౬');
    expect(transliterateWordOffline('2026')).toEqual(['2026', '౨౦౨౬']);
  });

  it('transliterates phrases while preserving numbers, time markers, punctuation, whitespace, and existing Telugu text', () => {
    expect(transliteratePhraseOffline('Aadivaram Aaradhana')).toBe('ఆదివారం ఆరాధన');
    expect(transliteratePhraseOffline('Aadivaram Aaradhana 9:30 AM')).toBe(
      'ఆదివారం ఆరాధన 9:30 AM'
    );
    expect(transliteratePhraseOffline('YESU PRABHUVU!')).toBe('యేసు ప్రభువు!');
    expect(transliteratePhraseOffline('యేసు Prabhuvu - 2026\nUpavasa Prarthana 6:00 PM')).toBe(
      'యేసు ప్రభువు - 2026\nఉపవాస ప్రార్థన 6:00 PM'
    );
    expect(transliteratePhraseOffline('')).toBe('');
  });
});

describe('Online Google Input Tools candidate fetcher & hybrid suggestions', () => {
  beforeEach(() => {
    clearOnlineTeluguCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('queries Google Input Tools with expected parameters and caches successful results in memory', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        'SUCCESS',
        [['venkateswara', ['వెంకటేశ్వర', 'వెంకటేశ్వరా'], [], {}]],
      ],
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await fetchOnlineTeluguCandidates('venkateswara');
    const second = await fetchOnlineTeluguCandidates('Venkateswara');

    expect(first).toEqual(['వెంకటేశ్వర', 'వెంకటేశ్వరా']);
    expect(second).toEqual(['వెంకటేశ్వర', 'వెంకటేశ్వరా']);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl).toBe(
      'https://inputtools.google.com/request?text=venkateswara&itc=te-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8'
    );
  });

  it('falls back silently to [] when fetch fails, returns HTTP error, returns malformed JSON, or navigator is offline', async () => {
    // Network rejection
    const rejectMock = vi.fn().mockRejectedValue(new Error('Network down'));
    vi.stubGlobal('fetch', rejectMock);
    expect(await fetchOnlineTeluguCandidates('prarthana')).toEqual([]);

    // Non-OK HTTP response
    const httpErrMock = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    vi.stubGlobal('fetch', httpErrMock);
    expect(await fetchOnlineTeluguCandidates('prarthana')).toEqual([]);

    // Malformed payload
    const badJsonMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ['FAILED', []],
    });
    vi.stubGlobal('fetch', badJsonMock);
    expect(await fetchOnlineTeluguCandidates('prarthana')).toEqual([]);

    // Failed responses must NOT poison cache
    const okMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ['SUCCESS', [['prarthana', ['ప్రార్థన'], [], {}]]],
    });
    vi.stubGlobal('fetch', okMock);
    expect(await fetchOnlineTeluguCandidates('prarthana')).toEqual(['ప్రార్థన']);
    expect(okMock).toHaveBeenCalledTimes(1);

    // Offline navigator guard
    clearOnlineTeluguCache();
    vi.stubGlobal('navigator', { onLine: false });
    expect(await fetchOnlineTeluguCandidates('aaradhana')).toEqual([]);
    expect(okMock).toHaveBeenCalledTimes(1);
  });

  it('enforces strict 1500ms AbortController timeout and external AbortSignal cancellation', async () => {
    vi.useFakeTimers();

    const hangingFetch = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', hangingFetch);

    const pendingPromise = fetchOnlineTeluguCandidates('subhakankshalu');
    await vi.advanceTimersByTimeAsync(1500);
    await expect(pendingPromise).resolves.toEqual([]);
    expect(hangingFetch).toHaveBeenCalledTimes(1);

    // External signal abort
    const externalController = new AbortController();
    const abortedPromise = fetchOnlineTeluguCandidates('yesayya', {
      signal: externalController.signal,
    });
    externalController.abort();
    await expect(abortedPromise).resolves.toEqual([]);
  });

  it('merges offline + online suggestions cleanly without duplicates', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        'SUCCESS',
        [['prarthana', ['ప్రార్థన', 'ప్రార్థనా'], [], {}]],
      ],
    });
    vi.stubGlobal('fetch', fetchMock);

    // Offline mode makes zero network calls
    const offlineOnly = await getTransliterationSuggestions('prarthana', false);
    expect(offlineOnly[0]).toBe('ప్రార్థన');
    expect(fetchMock).not.toHaveBeenCalled();

    // Online-enabled mode merges curated church dictionary + online candidates uniquely
    const mergedCurated = await getTransliterationSuggestions('prarthana', true);
    expect(mergedCurated[0]).toBe('ప్రార్థన');
    expect(mergedCurated).toContain('ప్రార్థనా');
    expect(mergedCurated).toContain('ప్రార్ధన');
    expect(new Set(mergedCurated).size).toBe(mergedCurated.length);

    // Non-curated word ranks online suggestion ahead of heuristic rule candidates
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        'SUCCESS',
        [['satyanarayana', ['సత్యనారాయణ'], [], {}]],
      ],
    });
    const mergedGeneral = await getTransliterationSuggestions('satyanarayana', true);
    expect(mergedGeneral[0]).toBe('సత్యనారాయణ');
    expect(mergedGeneral.length).toBeGreaterThan(1);
  });
});
