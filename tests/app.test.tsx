import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExportArtifact, FreeBackgroundItem, PosterConfig } from '../src/types/poster';
import type {
  SpeechRecognitionErrorEventLike,
  SpeechRecognitionEventLike,
  SpeechRecognitionLike,
} from '../src/lib/telugu';

const {
  mockRenderPosterArtifact,
  mockRenderPosterToCanvas,
  mockSharePosterArtifact,
  mockTriggerFileDownload,
  mockSearchFreeBackgrounds,
  mockImportFreeBackgroundAsDataUrl,
  actualBackgroundsRef,
} = vi.hoisted(() => ({
  mockRenderPosterArtifact: vi.fn(),
  mockRenderPosterToCanvas: vi.fn(async () => undefined),
  mockSharePosterArtifact: vi.fn(),
  mockTriggerFileDownload: vi.fn(),
  mockSearchFreeBackgrounds: vi.fn(),
  mockImportFreeBackgroundAsDataUrl: vi.fn(),
  actualBackgroundsRef: {
    searchFreeBackgrounds: null as
      | null
      | ((...args: unknown[]) => Promise<unknown>),
  },
}));

vi.mock('../src/lib/poster', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/poster')>();
  mockRenderPosterArtifact.mockImplementation(async (config: PosterConfig): Promise<ExportArtifact> => {
    const format = actual.getExportFormat(config.formatId);
    const mimeType = config.imageType === 'jpeg' ? 'image/jpeg' : 'image/png';
    const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png';
    const blob = new Blob([new Uint8Array(312_000)], { type: mimeType });
    const file = new File([blob], `telugu-church-${config.templateId}-${config.formatId}.${ext}`, {
      type: mimeType,
    });
    return {
      blob,
      file,
      objectUrl: `blob:mock-${config.templateId}-${config.formatId}`,
      width: format.width,
      height: format.height,
      mimeType,
      byteSize: blob.size,
      qualityUsed: mimeType === 'image/jpeg' ? 0.82 : undefined,
      renderedAt: Date.now(),
      signature: actual.getPosterConfigSignature(config),
    };
  });

  return {
    ...actual,
    renderPosterArtifact: mockRenderPosterArtifact,
    renderPosterToCanvas: mockRenderPosterToCanvas,
  };
});

vi.mock('../src/lib/share', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/share')>();
  mockSharePosterArtifact.mockImplementation(async (...args: Parameters<typeof actual.sharePosterArtifact>) =>
    actual.sharePosterArtifact(...args),
  );
  mockTriggerFileDownload.mockImplementation((...args: Parameters<typeof actual.triggerFileDownload>) =>
    actual.triggerFileDownload(...args),
  );
  return {
    ...actual,
    sharePosterArtifact: mockSharePosterArtifact,
    triggerFileDownload: mockTriggerFileDownload,
  };
});

vi.mock('../src/lib/backgrounds', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/backgrounds')>();
  actualBackgroundsRef.searchFreeBackgrounds =
    actual.searchFreeBackgrounds as (...args: unknown[]) => Promise<unknown>;
  return {
    ...actual,
    searchFreeBackgrounds: mockSearchFreeBackgrounds,
    importFreeBackgroundAsDataUrl: mockImportFreeBackgroundAsDataUrl,
  };
});

import App from '../src/App';
import { getOfflineBackdropById } from '../src/lib/backgrounds';
import { clearBibleCache } from '../src/lib/bible';
import { TEMPLATE_LIST } from '../src/lib/poster';
import { buildDailyShowcasePack, loadGenAiSettings } from '../src/lib/showcase';
import {
  clearAllDrafts,
  clearBrandProfile,
  closeVaultDb,
  createDefaultBrandProfile,
  getBrandProfile,
  saveBrandProfile,
} from '../src/lib/storage';

const CHROME_ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36';
const WHATSAPP_WEBVIEW_UA =
  'Mozilla/5.0 (Linux; Android 12; Redmi Note 11; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.3.76';

function setNavigatorUserAgent(ua: string) {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: ua,
    configurable: true,
  });
}

function setShareApis(options: {
  canShare?: (data?: ShareData) => boolean;
  share?: (data?: ShareData) => Promise<void>;
}) {
  Object.defineProperty(window.navigator, 'canShare', {
    value: options.canShare,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window.navigator, 'share', {
    value: options.share,
    configurable: true,
    writable: true,
  });
}

interface MockSpeechWindow {
  SpeechRecognition?: unknown;
  webkitSpeechRecognition?: unknown;
}

class MockSpeechRecognition implements SpeechRecognitionLike {
  static latestInstance: MockSpeechRecognition | null = null;
  lang = '';
  interimResults = false;
  continuous = false;
  onstart: (() => void) | null = null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null = null;
  onend: (() => void) | null = null;

  constructor() {
    MockSpeechRecognition.latestInstance = this;
  }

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
  resultIndex = 0,
): SpeechRecognitionEventLike {
  const results = entries.map((entry) => ({
    isFinal: entry.isFinal,
    length: 1,
    0: { transcript: entry.transcript, confidence: 0.96 },
  }));
  return {
    resultIndex,
    results: Object.assign(results, { length: results.length }),
  };
}

interface NodeFs {
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: 'utf8'): string;
}

interface NodePath {
  resolve(...segments: string[]): string;
}

async function importBuiltin<T>(specifier: string): Promise<T> {
  return (await import(/* @vite-ignore */ specifier)) as T;
}

describe('Telugu Church Poster Studio UI Integration', () => {
  const originalUa = window.navigator.userAgent;
  const speechWin = window as unknown as MockSpeechWindow;
  const originalSpeechRecognition = speechWin.SpeechRecognition;
  const originalWebkitSpeechRecognition = speechWin.webkitSpeechRecognition;
  let anchorClickSpy: ReturnType<typeof vi.spyOn> | null = null;
  let fetchSpy: { mockRestore(): void } | null = null;

  beforeEach(async () => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    setNavigatorUserAgent(CHROME_ANDROID_UA);
    setShareApis({
      canShare: () => true,
      share: vi.fn(async () => undefined),
    });
    mockSearchFreeBackgrounds.mockResolvedValue({
      items: [
        {
          id: 'wikimedia-101',
          provider: 'wikimedia',
          titleTe: 'రాత్రి ఆకాశ దృశ్యం',
          titleEn: 'Starry Night Sky Sanctuary',
          category: 'night',
          previewUrl: 'https://upload.wikimedia.org/mock-thumb.jpg',
          fullUrl: 'https://upload.wikimedia.org/mock-full.jpg',
          attribution: 'John Photographer (CC BY-SA 4.0)',
          license: 'CC BY-SA 4.0',
        },
        {
          id: 'picsum-202',
          provider: 'picsum',
          titleTe: 'ప్రకృతి దృశ్య చిత్రం',
          titleEn: 'Scenic Photo by Grace Studio',
          category: 'nature',
          previewUrl: 'https://picsum.photos/id/202/360/480',
          fullUrl: 'https://picsum.photos/id/202/1080/1920',
          attribution: 'Photo by Grace Studio (Lorem Picsum)',
          license: 'Unsplash / Picsum Free',
        },
      ] satisfies FreeBackgroundItem[],
      degradedOffline: false,
    });
    mockImportFreeBackgroundAsDataUrl.mockImplementation(
      async (item: FreeBackgroundItem) => ({
        dataUrl: `data:image/jpeg;base64,IMPORTED_${item.id}`,
        attribution: item.attribution,
      }),
    );
    clearBibleCache();
    await clearBrandProfile();
    await clearAllDrafts();
  });

  afterEach(async () => {
    cleanup();
    anchorClickSpy?.mockRestore();
    anchorClickSpy = null;
    fetchSpy?.mockRestore();
    fetchSpy = null;
    MockSpeechRecognition.latestInstance = null;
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
    clearBibleCache();
    await closeVaultDb();
    setNavigatorUserAgent(originalUa);
    setShareApis({ canShare: undefined, share: undefined });
  });

  async function clickStudioTab(
    user: ReturnType<typeof userEvent.setup>,
    name: 'Templates' | 'Text' | 'Style' | 'BG' | 'Bible' | 'Ideas' | 'Compare',
  ) {
    const desktopTools = screen.getByRole('complementary', { name: /Studio Tools/i });
    await user.click(within(desktopTools).getByRole('button', { name }));
  }

  async function waitForExportReady() {
    await waitFor(() => {
      expect(screen.getByText(/\d+\s*(KB|MB)\s+(PNG|JPEG)/i)).toBeInTheDocument();
    });
  }

  it('renders initial studio with Sunday Worship selected and all 9 template buttons visible', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await clickStudioTab(user, 'Templates');

    for (const tpl of TEMPLATE_LIST) {
      const btn = screen.getByRole('button', { name: new RegExp(tpl.nameEn, 'i') });
      expect(btn).toBeInTheDocument();
    }

    const sundayBtn = screen.getByRole('button', { name: /Sunday Worship/i });
    expect(sundayBtn).toHaveAttribute('aria-pressed', 'true');

    await waitForExportReady();
    expect(mockRenderPosterArtifact).toHaveBeenCalled();

    // Switching to Telugu Only UI renders all 9 template names in Telugu
    await user.click(screen.getByRole('button', { name: 'Telugu Only UI' }));
    for (const tpl of TEMPLATE_LIST) {
      const btn = screen.getByRole('button', { name: new RegExp(tpl.nameTe) });
      expect(btn).toBeInTheDocument();
    }
  });

  it('disables footer credit by default and enforces Dignified Slate theme when switching to Condolence/Memorial', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await clickStudioTab(user, 'Style');
    const footerSwitch = screen.getByRole('switch');
    expect(footerSwitch).toHaveAttribute('aria-checked', 'true');

    await clickStudioTab(user, 'Templates');
    const condolenceBtn = screen.getByRole('button', { name: /Condolence \/ Memorial/i });
    await user.click(condolenceBtn);
    expect(condolenceBtn).toHaveAttribute('aria-pressed', 'true');

    await clickStudioTab(user, 'Style');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');

    const slateThemeBtn = screen.getByRole('button', { name: /Dignified Slate/i });
    expect(slateThemeBtn).toHaveAttribute('aria-pressed', 'true');

    // Switching back to Sunday Worship restores footer credit ON
    await clickStudioTab(user, 'Templates');
    await user.click(screen.getByRole('button', { name: /Sunday Worship/i }));
    await clickStudioTab(user, 'Style');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  it('reveals 3-point sermon summary and weekly application fields when switching to Sunday Sermon Takeaway', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    expect(screen.queryByLabelText(/Point 1/i)).not.toBeInTheDocument();

    await clickStudioTab(user, 'Templates');
    const sermonBtn = screen.getByRole('button', { name: /Sunday Sermon Takeaway/i });
    await user.click(sermonBtn);

    await clickStudioTab(user, 'Text');
    const point1 = screen.getByLabelText(/Point 1/i) as HTMLInputElement;
    const point2 = screen.getByLabelText(/Point 2/i) as HTMLInputElement;
    const point3 = screen.getByLabelText(/Point 3/i) as HTMLInputElement;
    const application = screen.getByLabelText(/Weekly Application/i) as HTMLTextAreaElement;

    expect(point1.value).toContain('శ్రమలలో భయపడకు');
    expect(point2.value).toContain('విశ్వాసముతో వేచి ఉండు');
    expect(point3.value).toContain('కృతజ్ఞతతో స్తుతించు');
    expect(application.value).toContain('ఈ వారపు అన్వయం');

    await user.clear(point1);
    await user.type(point1, '1. దేవుని వాక్యం విశ్వసించు');
    expect(point1.value).toBe('1. దేవుని వాక్యం విశ్వసించు');
  });

  it('provides live phonetic Telugu typing suggestions inline and inserts candidates into the active title field', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    const titleInput = screen.getByLabelText(/Service Title/i) as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, 'aadivaram');

    const listbox = await screen.findByRole('listbox', { name: /Telugu suggestions/i });
    const candidateBtn = await within(listbox).findByRole('option', { name: 'ఆదివారం' });
    await user.click(candidateBtn);

    expect(titleInput.value.trim()).toBe('ఆదివారం');

    // Verify chained inline replacement on a second phonetic word
    await user.type(titleInput, 'aaradhana');
    const secondListbox = await screen.findByRole('listbox', { name: /Telugu suggestions/i });
    const worshipOption = await within(secondListbox).findByRole('option', { name: 'ఆరాధన' });
    await user.click(worshipOption);
    expect(titleInput.value.trim()).toBe('ఆదివారం ఆరాధన');
  });

  it('opens My Church Brand Vault, saves & applies brand to posters, and exports/restores JSON backup', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await user.click(screen.getByRole('button', { name: /My Church Brand/i }));

    const dialog = screen.getByRole('dialog', { name: /My Church Brand Vault/i });
    const churchTeInput = within(dialog).getByLabelText(/Church Name \(Telugu\)/i);
    const pastorTeInput = within(dialog).getByLabelText(/Pastor Name \(Telugu\)/i);
    const phoneInput = within(dialog).getByLabelText(/Default Contact Phone/i);

    await user.clear(churchTeInput);
    await user.type(churchTeInput, 'బేతేలు ప్రార్థనా మందిరం');
    await user.clear(pastorTeInput);
    await user.type(pastorTeInput, 'పాస్టర్ కె. ఎలీషా గారు');
    await user.clear(phoneInput);
    await user.type(phoneInput, '+91 99887 76655');

    await user.click(
      within(dialog).getByRole('button', { name: /Save & Apply to Current Poster/i }),
    );

    await waitFor(async () => {
      const saved = await getBrandProfile();
      expect(saved?.churchNameTe).toBe('బేతేలు ప్రార్థనా మందిరం');
    });

    const speakerInput = screen.getByLabelText(/Speaker \/ Pastor/i) as HTMLInputElement;
    expect(speakerInput.value).toBe('పాస్టర్ కె. ఎలీషా గారు');

    // Switching templates automatically preserves saved brand defaults
    await clickStudioTab(user, 'Templates');
    await user.click(screen.getByRole('button', { name: /Friday Fasting Prayer/i }));
    await clickStudioTab(user, 'Text');
    expect((screen.getByLabelText(/Prayer Leader/i) as HTMLInputElement).value).toBe(
      'పాస్టర్ కె. ఎలీషా గారు',
    );

    // Re-open Vault to test Export JSON Backup and Restore JSON Backup
    await user.click(screen.getByRole('button', { name: /My Church Brand/i }));
    const vaultDialog = screen.getByRole('dialog', { name: /My Church Brand Vault/i });

    await user.click(within(vaultDialog).getByRole('button', { name: /Export JSON Backup/i }));
    await waitFor(() => {
      expect(mockTriggerFileDownload).toHaveBeenCalledTimes(1);
    });
    expect(mockTriggerFileDownload.mock.calls[0][1]).toMatch(/^church-poster-backup-.*\.json$/);

    // Restore JSON backup into vault
    const restoredProfile = {
      ...createDefaultBrandProfile(),
      churchNameTe: 'సీయోను సువార్త మందిరం',
      churchNameEn: 'Zion Gospel Church',
      pastorNameTe: 'పాస్టర్ టి. శామ్యూల్ గారు',
    };
    const backupPayload = JSON.stringify({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      brand: restoredProfile,
      drafts: [],
    });
    const backupFile = new File([backupPayload], 'church-backup.json', {
      type: 'application/json',
    });

    const restoreInput = within(vaultDialog).getByLabelText(/Restore JSON Backup/i);
    await user.upload(restoreInput, backupFile);

    await waitFor(async () => {
      const restored = await getBrandProfile();
      expect(restored?.churchNameTe).toBe('సీయోను సువార్త మందిరం');
      expect(within(vaultDialog).getByLabelText(/Church Name \(Telugu\)/i)).toHaveValue(
        'సీయోను సువార్త మందిరం',
      );
    });
  });

  it('shows Open in Chrome banner in WhatsApp WebView on Home and opens ShareSheetModal to share with or without caption', async () => {
    setNavigatorUserAgent(WHATSAPP_WEBVIEW_UA);
    const user = userEvent.setup();

    render(<App />);

    expect(screen.getByText(/Open in Chrome for 1-Tap Share/i)).toBeInTheDocument();
    expect(screen.getByText(/inside WhatsApp/i)).toBeInTheDocument();

    // Enter Studio from Home CTA
    await user.click(screen.getByRole('button', { name: /Open Poster Studio/i }));

    // Wait for debounced pre-rendered export artifact to be ready
    await waitForExportReady();

    const shareButton = screen.getByRole('button', { name: /Share to WhatsApp/i });
    expect(shareButton).toBeEnabled();
    await user.click(shareButton);

    const shareDialog = screen.getByRole('dialog', { name: /Share to WhatsApp/i });
    const attachCheckbox = within(shareDialog).getByRole('checkbox', {
      name: /Attach WhatsApp caption/i,
    });
    expect(attachCheckbox).toBeChecked();

    await user.click(within(shareDialog).getByRole('button', { name: /Send Image \+ Caption/i }));
    await waitFor(() => {
      expect(mockSharePosterArtifact).toHaveBeenCalledTimes(1);
    });
    const [artifactArg, titleArg, optionsArg] = mockSharePosterArtifact.mock.calls[0];
    expect(artifactArg.width).toBe(1080);
    expect(artifactArg.height).toBe(1920);
    expect(titleArg).toBe('ఆదివారం ఆరాధన');
    expect(optionsArg?.caption).toContain('Sunday Worship Service');

    // Toggle caption off and verify image-only share
    await user.click(attachCheckbox);
    expect(attachCheckbox).not.toBeChecked();
    await user.click(within(shareDialog).getByRole('button', { name: /Send Image Only/i }));
    await waitFor(() => {
      expect(mockSharePosterArtifact).toHaveBeenCalledTimes(2);
    });
    expect(mockSharePosterArtifact.mock.calls[1][2]).toBeUndefined();
  });

  it('switches UI text dynamically with the bilingual UI switcher (తెలుగు / EN) and opens Bible & About modals', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await waitForExportReady();

    // Confirm legacy 3rd bilingual button is gone
    expect(
      screen.queryByRole('button', { name: 'Bilingual Telugu and English UI' }),
    ).not.toBeInTheDocument();

    const teOnlyBtn = screen.getByRole('button', { name: 'Telugu Only UI' });
    await user.click(teOnlyBtn);
    expect(teOnlyBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('వివరాలు నమోదు చేయండి')).toBeInTheDocument();

    const enOnlyBtn = screen.getByRole('button', { name: 'English Only UI' });
    await user.click(enOnlyBtn);
    expect(enOnlyBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Edit Poster Details')).toBeInTheDocument();

    // Open Bible Verse Modal and apply custom BSI verse
    await user.click(screen.getByRole('button', { name: /Pick Bible Verse/i }));
    const bibleDialog = screen.getByRole('dialog', { name: /1-Tap Bible Verse Picker/i });
    await user.click(within(bibleDialog).getByRole('tab', { name: /Edit \/ Paste Custom/i }));

    const customVerseText = within(bibleDialog).getByLabelText(/Verse Text \(Telugu\)/i);
    await user.clear(customVerseText);
    await user.type(customVerseText, 'యెహోవా నా కాపరి; నాకు లేమి కలుగదు.');
    await user.click(within(bibleDialog).getByRole('button', { name: /Apply Custom Verse/i }));
    expect(screen.getByText(/యెహోవా నా కాపరి; నాకు లేమి కలుగదు\./)).toBeInTheDocument();

    // Open About & Legal modal to confirm FCRA-safe, zero-ads, and open attributions
    await user.click(screen.getByRole('button', { name: /About & Legal/i }));
    const aboutDialog = screen.getByRole('dialog');
    expect(within(aboutDialog).getByText(/100% Free Forever/i)).toBeInTheDocument();
    expect(within(aboutDialog).getByText(/CC BY-SA 4\.0/i)).toBeInTheDocument();
    expect(within(aboutDialog).getByText(/SIL OFL 1\.1/i)).toBeInTheDocument();

    await waitForExportReady();
  });

  it('auto-fills saved Brand Vault on initial launch and saves/opens drafts in Drafts Drawer', async () => {
    await saveBrandProfile({
      ...createDefaultBrandProfile(),
      churchNameTe: 'హోసన్నా ప్రార్థనా మందిరం',
      pastorNameTe: 'పాస్టర్ ఎం. జోసెఫ్ గారు',
    });

    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await waitFor(
      () => {
        expect((screen.getByLabelText(/Speaker \/ Pastor/i) as HTMLInputElement).value).toBe(
          'పాస్టర్ ఎం. జోసెఫ్ గారు',
        );
      },
      { timeout: 4000 },
    );

    await user.click(screen.getByRole('button', { name: /Save Draft/i }));
    await waitFor(() => {
      expect(screen.getByText(/Saved!/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Drafts/i }));
    const draftsDialog = screen.getByRole('dialog', { name: /Recent Flyers & Drafts/i });
    expect(within(draftsDialog).getByText(/హోసన్నా ప్రార్థనా మందిరం/)).toBeInTheDocument();
  });

  it('supports Time-of-Day filter switching, Golden Hour filter chip, secular sliders, Floating Glass & Polaroid frames, and Auto-Optimize Look', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await waitForExportReady();

    await clickStudioTab(user, 'Style');

    // Switch Time-of-Day mode to Golden Sunset and Dawn
    const timeGroup = screen.getByRole('group', { name: /Time-of-Day Mode/i });
    const sunsetPill = within(timeGroup).getByRole('button', { name: /Golden Sunset/i });
    await user.click(sunsetPill);
    expect(sunsetPill).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Auto by Time resolves to:/i).parentElement).toHaveTextContent(
      /Golden Hour/i,
    );

    const dawnPill = within(timeGroup).getByRole('button', { name: /Dawn/i });
    await user.click(dawnPill);
    expect(dawnPill).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Auto by Time resolves to:/i).parentElement).toHaveTextContent(
      /Soft Dawn Glow/i,
    );

    // Select direct Golden Hour filter chip
    const filterGroup = screen.getByRole('group', { name: /Filter Mood/i });
    const goldenHourBtn = within(filterGroup).getByRole('button', { name: /Golden Hour/i });
    await user.click(goldenHourBtn);
    expect(goldenHourBtn).toHaveAttribute('aria-pressed', 'true');

    // Adjust the 3 secular sliders
    fireEvent.change(screen.getByLabelText(/^Intensity$/i), { target: { value: '88' } });
    fireEvent.change(screen.getByLabelText(/^Scrim$/i), { target: { value: '64' } });
    fireEvent.change(screen.getByLabelText(/^Blur$/i), { target: { value: '8' } });
    expect(screen.getByText('88%')).toBeInTheDocument();
    expect(screen.getByText('64%')).toBeInTheDocument();
    expect(screen.getByText('8 px')).toBeInTheDocument();

    // Select Floating Glass poster border frame
    const borderGroup = screen.getByRole('group', { name: /Border Frames/i });
    const floatingGlassBtn = within(borderGroup).getByRole('button', {
      name: /Floating Glass/i,
    });
    await user.click(floatingGlassBtn);
    expect(floatingGlassBtn).toHaveAttribute('aria-pressed', 'true');

    // Select Polaroid portrait frame in Text tab
    await clickStudioTab(user, 'Text');
    const portraitGroup = screen.getByRole('group', { name: /Portrait Frame Style/i });
    const polaroidBtn = within(portraitGroup).getByRole('button', { name: /Polaroid/i });
    await user.click(polaroidBtn);
    expect(polaroidBtn).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      const latestConfig = mockRenderPosterArtifact.mock.calls.at(-1)?.[0] as
        | PosterConfig
        | undefined;
      expect(latestConfig?.visualEffects?.filterId).toBe('golden-hour');
      expect(latestConfig?.visualEffects?.filterIntensity).toBe(88);
      expect(latestConfig?.visualEffects?.backdropScrim).toBe(64);
      expect(latestConfig?.visualEffects?.backdropBlur).toBe(8);
      expect(latestConfig?.visualEffects?.borderFrameId).toBe('floating-glass');
      expect(latestConfig?.fields.portraitFrameStyle).toBe('polaroid');
    });

    // 1-Tap Auto-Optimize Look restores template optimal filter & arch portrait frame
    await clickStudioTab(user, 'Style');
    await user.click(screen.getByRole('button', { name: /Auto-Optimize Look/i }));
    await clickStudioTab(user, 'Text');
    const restoredPortraitGroup = screen.getByRole('group', { name: /Portrait Frame Style/i });
    expect(
      within(restoredPortraitGroup).getByRole('button', { name: /Sanctuary Arch/i }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens Backgrounds modal, selects offline scenic backdrop (scenic-golden-dawn), and searches/imports mocked online photos', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await waitForExportReady();

    await clickStudioTab(user, 'BG');

    // Open Backgrounds modal and select scenic-golden-dawn
    await user.click(screen.getByRole('button', { name: /Browse Photos/i }));
    const bgDialog = screen.getByRole('dialog', { name: /^Backgrounds$/i });

    const goldenDawnBtn = within(bgDialog).getByRole('button', {
      name: /Golden Sanctuary Dawn/i,
    });
    await user.click(goldenDawnBtn);

    expect(screen.queryByRole('dialog', { name: /^Backgrounds$/i })).not.toBeInTheDocument();

    const expectedGoldenDawnUrl = getOfflineBackdropById('scenic-golden-dawn')?.fullUrl;
    await waitFor(() => {
      const latestConfig = mockRenderPosterArtifact.mock.calls.at(-1)?.[0] as
        | PosterConfig
        | undefined;
      expect(latestConfig?.customBackgroundDataUrl).toBe(expectedGoldenDawnUrl);
      expect(latestConfig?.customBackgroundAttribution).toBeUndefined();
    });

    // Re-open modal, switch to Search Photos tab, search mocked photos, and apply one
    await user.click(screen.getByRole('button', { name: /Browse Photos/i }));
    const reopenedDialog = screen.getByRole('dialog', { name: /^Backgrounds$/i });

    await user.click(
      within(reopenedDialog).getByRole('tab', { name: /Search Photos/i }),
    );

    const searchInput = within(reopenedDialog).getByLabelText(/Search photos/i);
    await user.clear(searchInput);
    await user.type(searchInput, 'Night Sky');
    await user.click(within(reopenedDialog).getByRole('button', { name: /వెతుకు|Search/i }));

    await waitFor(() => {
      expect(mockSearchFreeBackgrounds).toHaveBeenCalledWith(
        'Night Sky',
        'whatsapp-status',
        expect.objectContaining({ limit: 12 }),
      );
    });

    const onlineCard = await within(reopenedDialog).findByRole('button', {
      name: /Starry Night Sky Sanctuary/i,
    });
    expect(onlineCard).toHaveTextContent('John Photographer (CC BY-SA 4.0)');

    await user.click(onlineCard);

    await waitFor(() => {
      expect(mockImportFreeBackgroundAsDataUrl).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'wikimedia-101' }),
        expect.any(Object),
      );
      expect(screen.queryByRole('dialog', { name: /^Backgrounds$/i })).not.toBeInTheDocument();
    });

    expect(screen.getByText('John Photographer (CC BY-SA 4.0)')).toBeInTheDocument();

    await waitFor(() => {
      const latestConfig = mockRenderPosterArtifact.mock.calls.at(-1)?.[0] as
        | PosterConfig
        | undefined;
      expect(latestConfig?.customBackgroundDataUrl).toBe(
        'data:image/jpeg;base64,IMPORTED_wikimedia-101',
      );
      expect(latestConfig?.customBackgroundAttribution).toBe(
        'John Photographer (CC BY-SA 4.0)',
      );
    });

    // Clear background via Backgrounds modal's Clear Background button
    await user.click(screen.getByRole('button', { name: /Browse Photos/i }));
    const clearDialog = screen.getByRole('dialog', { name: /^Backgrounds$/i });
    await user.click(within(clearDialog).getByRole('button', { name: /Clear Background/i }));
    expect(screen.queryByRole('dialog', { name: /^Backgrounds$/i })).not.toBeInTheDocument();
    expect(screen.queryByText('John Photographer (CC BY-SA 4.0)')).not.toBeInTheDocument();
  });

  it('runs A/B Comparison Studio workflow: A | B Split slider, Auto-Suggest Option B, Side-by-Side, Swap A ↔ B, and picking Option B', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await waitForExportReady();

    // Edit shared text copy on Option A and confirm it syncs when picking Option B later
    const titleInput = screen.getByLabelText(/Service Title/i) as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, 'ప్రత్యేక ఆదివారం ఆరాధన');

    await clickStudioTab(user, 'Compare');

    const optionABtn = screen.getByRole('button', { name: 'Option A' });
    const optionBBtn = screen.getByRole('button', { name: 'Option B' });
    expect(optionABtn).toHaveAttribute('aria-pressed', 'true');
    expect(optionBBtn).toHaveAttribute('aria-pressed', 'false');

    // Enter A | B Split mode and drag comparison range slider
    const splitBtn = screen.getByRole('button', { name: /A \| B Split/i });
    await user.click(splitBtn);
    expect(splitBtn).toHaveAttribute('aria-pressed', 'true');

    const splitSlider = screen.getByRole('slider', { name: /A B split slider/i });
    const splitStage = splitSlider.previousElementSibling as HTMLElement;
    expect(splitStage.querySelector('[style*="width: 50%"]')).not.toBeNull();

    fireEvent.change(splitSlider, { target: { value: '30' } });
    expect(splitStage.querySelector('[style*="width: 30%"]')).not.toBeNull();
    expect(splitStage.querySelector('[style*="left: 30%"]')).not.toBeNull();

    // Click Auto-Suggest Option B while comparing
    await user.click(screen.getByRole('button', { name: /Auto-Suggest Option B/i }));
    expect(splitBtn).toHaveAttribute('aria-pressed', 'true');

    // Switch to Side-by-Side mode and verify both variant previews render
    const sideBySideBtn = screen.getByRole('button', { name: /Side-by-Side/i });
    await user.click(sideBySideBtn);
    expect(sideBySideBtn).toHaveAttribute('aria-pressed', 'true');
    const stageSection = screen.getByRole('region', { name: /Live Poster Canvas/i });
    expect(stageSection.querySelectorAll('canvas')).toHaveLength(2);

    // Swap A ↔ B and confirm Option A's theme swaps away from Royal Navy & Gold, then swap back
    await user.click(screen.getByRole('button', { name: /Swap A ↔ B/i }));
    await user.click(screen.getByRole('button', { name: 'Option A' }));
    await clickStudioTab(user, 'Style');
    expect(screen.getByRole('button', { name: /Royal Navy & Gold/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await clickStudioTab(user, 'Compare');
    await user.click(screen.getByRole('button', { name: /Swap A ↔ B/i }));

    // Pick Option B winner and verify Option B becomes active while preserving shared text copy
    await user.click(screen.getByRole('button', { name: 'Use Option B' }));
    expect(screen.getByRole('button', { name: 'Option B' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await clickStudioTab(user, 'Text');
    expect((screen.getByLabelText(/Service Title/i) as HTMLInputElement).value).toBe(
      'ప్రత్యేక ఆదివారం ఆరాధన',
    );

    // Changing theme on Option B keeps Option A's theme independent
    await clickStudioTab(user, 'Style');
    await user.click(screen.getByRole('button', { name: /Emerald & Ivory/i }));
    expect(screen.getByRole('button', { name: /Emerald & Ivory/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await clickStudioTab(user, 'Compare');
    await user.click(screen.getByRole('button', { name: 'Option A' }));
    await clickStudioTab(user, 'Style');
    expect(screen.getByRole('button', { name: /Royal Navy & Gold/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: /Emerald & Ivory/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('supports Telugu Voice Typing via webkitSpeechRecognition in InlineTeluguInput and inserts final speech into active Service Title field', async () => {
    speechWin.webkitSpeechRecognition = MockSpeechRecognition;
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await waitForExportReady();

    const titleInput = screen.getByLabelText(/Service Title/i) as HTMLInputElement;
    await user.clear(titleInput);

    // Start inline Voice Typing inside Service Title field
    const micBtn = within(titleInput.parentElement!).getByRole('button', {
      name: 'Voice typing',
    });
    await user.click(micBtn);

    const instance = MockSpeechRecognition.latestInstance;
    expect(instance).not.toBeNull();
    expect(instance?.lang).toBe('te-IN');
    expect(screen.getByText(/Listening\.\.\. Speak Telugu/i)).toBeInTheDocument();

    // Emit interim transcript and verify live preview pill updates
    act(() => {
      instance?.onresult?.(
        makeSpeechResultEvent([{ transcript: 'ఆది వారం', isFinal: false }]),
      );
    });
    expect(screen.getByText(/“ఆదివారం”/)).toBeInTheDocument();

    // Emit final Telugu transcript and verify insertion into active Service Title field
    act(() => {
      instance?.onresult?.(
        makeSpeechResultEvent([
          { transcript: 'ఆదివారం ప్రత్యేక ప్రార్థన', isFinal: true },
        ]),
      );
      instance?.onend?.();
    });

    expect(titleInput.value).toBe('ఆదివారం ప్రత్యేక ప్రార్థన');
  });

  it('generates Option A and B via embedded Ideas tab using mocked MyMemory, Datamuse, Wikimedia/Picsum, and IRV Bible while preserving saved Church Brand', async () => {
    await saveBrandProfile({
      ...createDefaultBrandProfile(),
      churchNameTe: 'హోసన్నా ప్రార్థనా మందిరం',
      churchNameEn: 'Hosanna Prayer House',
      pastorNameTe: 'పాస్టర్ ఎం. జోసెఫ్ గారు',
      defaultPhone: '+91 98480 99999',
    });

    if (actualBackgroundsRef.searchFreeBackgrounds) {
      mockSearchFreeBackgrounds.mockImplementation(
        actualBackgroundsRef.searchFreeBackgrounds as (...args: unknown[]) => Promise<unknown>,
      );
    }

    const fs = await importBuiltin<NodeFs>('node:fs');
    const path = await importBuiltin<NodePath>('node:path');
    const proc = (globalThis as unknown as { process: { cwd(): string } }).process;

    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input: RequestInfo | URL): Promise<Response> => {
        const urlStr = typeof input === 'string' ? input : input.toString();

        if (urlStr.startsWith('https://api.mymemory.translated.net/')) {
          return new Response(
            JSON.stringify({
              responseStatus: 200,
              responseData: { translatedText: 'యువజన ఉజ్జీవ అగ్ని' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (urlStr.startsWith('https://api.datamuse.com/')) {
          return new Response(
            JSON.stringify([
              { word: 'revival', score: 920 },
              { word: 'youth', score: 870 },
              { word: 'fire', score: 820 },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (urlStr.startsWith('https://commons.wikimedia.org/')) {
          return new Response(
            JSON.stringify({
              query: {
                pages: {
                  '701': {
                    pageid: 701,
                    index: 0,
                    title: 'File:Youth_Revival_Worship_Light.jpg',
                    imageinfo: [
                      {
                        mime: 'image/jpeg',
                        width: 1280,
                        height: 1920,
                        thumburl: 'https://upload.wikimedia.org/mock-youth-revival.jpg',
                        url: 'https://upload.wikimedia.org/mock-youth-revival-full.jpg',
                        extmetadata: {
                          Artist: { value: 'Grace Media' },
                          LicenseShortName: { value: 'CC BY-SA 4.0' },
                        },
                      },
                    ],
                  },
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (urlStr.startsWith('https://picsum.photos/v2/list')) {
          return new Response(
            JSON.stringify([
              { id: '88', author: 'Sanctuary Lens', width: 1080, height: 1920 },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        const relPath = urlStr.replace(/^\/+/, '');
        const fullPath = path.resolve(proc.cwd(), 'public', relPath);
        if (fs.existsSync(fullPath)) {
          return new Response(fs.readFileSync(fullPath, 'utf8'), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        return new Response('Not Found', { status: 404 });
      });

    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    await waitFor(
      () => {
        expect((screen.getByLabelText(/Speaker \/ Pastor/i) as HTMLInputElement).value).toBe(
          'పాస్టర్ ఎం. జోసెఫ్ గారు',
        );
      },
      { timeout: 4000 },
    );

    // Open embedded Quick Ideas panel inside Ideas drawer
    await clickStudioTab(user, 'Ideas');

    // Click a quick preset chip first to verify 12 presets work
    const fastingPreset = screen.getByRole('button', {
      name: /Family Blessing Fasting Prayer/i,
    });
    await user.click(fastingPreset);
    const conceptInput = screen.getByLabelText(
      /Your church event or sermon topic/i,
    ) as HTMLTextAreaElement;
    expect(conceptInput.value).toBe('కుటుంబ ఆశీర్వాద ఉపవాస ప్రార్థన');

    // Type "Youth Revival Fire" and enable English Bible verse
    await user.clear(conceptInput);
    await user.type(conceptInput, 'Youth Revival Fire');
    await user.click(screen.getByLabelText(/Include English Bible verse/i));

    await user.click(screen.getByRole('button', { name: /Generate Poster A & B/i }));

    // Friendly status banner confirms generation without exposing developer/API jargon
    await waitFor(() => {
      expect(
        screen.getByText(/Created Option A and Option B from your idea/i),
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/MyMemory/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Datamuse/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/IRV Bible/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Wikimedia/i)).not.toBeInTheDocument();

    // Verify Option A applied Revival & Gospel template with preserved Church Brand
    expect((screen.getByLabelText(/Crusade Title/i) as HTMLInputElement).value).toBe(
      'యువజన ఉజ్జీవ అగ్ని',
    );
    expect((screen.getByLabelText(/Guest \/ Main Speaker/i) as HTMLInputElement).value).toBe(
      'పాస్టర్ ఎం. జోసెఫ్ గారు',
    );
    await clickStudioTab(user, 'Templates');
    expect(
      screen.getByRole('button', { name: /Revival & Gospel Meeting/i }),
    ).toHaveAttribute('aria-pressed', 'true');

    // Switch to Option B and confirm Church Brand & shared concept copy are preserved with a distinct theme
    await clickStudioTab(user, 'Compare');
    await user.click(screen.getByRole('button', { name: 'Option B' }));
    expect(screen.getByRole('button', { name: 'Option B' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await clickStudioTab(user, 'Text');
    expect((screen.getByLabelText(/Crusade Title/i) as HTMLInputElement).value).toBe(
      'యువజన ఉజ్జీవ అగ్ని',
    );
    expect((screen.getByLabelText(/Guest \/ Main Speaker/i) as HTMLInputElement).value).toBe(
      'పాస్టర్ ఎం. జోసెఫ్ గారు',
    );
    await clickStudioTab(user, 'Style');
    expect(screen.getByRole('button', { name: /Deep Maroon & Gold/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('displays Daily Event Showcase fake-preview cards, switches seasons, customizes a sample poster with saved brand, and selects new design styles/filters/frames', async () => {
    await saveBrandProfile({
      ...createDefaultBrandProfile(),
      churchNameTe: 'సీయోను ప్రార్థనా మందిరం',
      churchNameEn: 'Zion Prayer Sanctuary',
      pastorNameTe: 'పాస్టర్ కె. సామ్యూల్ గారు',
      defaultPhone: '+91 98490 77777',
    });

    const user = userEvent.setup();
    render(<App />);

    // Wait for brand hydration and verify Daily Event Showcase renders on Home
    await waitFor(() => {
      expect(screen.getByText(/Daily Seasonal Showcase/i)).toBeInTheDocument();
    });

    const showcaseSection = screen.getByText(/Daily Seasonal Showcase/i).closest('section')!;
    const seasonSelect = within(showcaseSection).getByLabelText(/Season Preview/i) as HTMLSelectElement;

    // Switch Season Preview to Christmas & Advent Celebration
    await user.selectOptions(seasonSelect, 'christmas-celebration');
    await waitFor(() => {
      expect(
        within(showcaseSection).getByRole('heading', { name: /Christmas Celebration/i }),
      ).toBeInTheDocument();
    });
    expect(mockRenderPosterToCanvas).toHaveBeenCalled();

    // Click "Customize This Poster" on the first sample fake-preview card
    const customizeButtons = within(showcaseSection).getAllByRole('button', {
      name: /Customize This Poster/i,
    });
    expect(customizeButtons.length).toBeGreaterThanOrEqual(4);
    await user.click(customizeButtons[0]);

    // Verify navigation to docked Studio and saved Church Brand applied
    expect(window.location.hash).toBe('#studio');
    await waitFor(
      () => {
        expect((screen.getByLabelText(/Speaker \/ Pastor/i) as HTMLInputElement).value).toBe(
          'పాస్టర్ కె. సామ్యూల్ గారు',
        );
      },
      { timeout: 4000 },
    );

    // Select new Portrait Frame on Text tab
    const portraitGroup = screen.getByRole('group', { name: /Portrait Frame Style/i });
    const doubleRingBtn = within(portraitGroup).getByRole('button', { name: /Double Gold Ring/i });
    await user.click(doubleRingBtn);
    expect(doubleRingBtn).toHaveAttribute('aria-pressed', 'true');

    // Switch Poster Design Style, new Filter Mood, and new Border Frame on Style tab
    await clickStudioTab(user, 'Style');
    const designStyleGroup = screen.getByRole('group', { name: /Poster Design Style/i });
    const splitHeroBtn = within(designStyleGroup).getByRole('button', { name: /Modern Split Hero/i });
    await user.click(splitHeroBtn);
    expect(splitHeroBtn).toHaveAttribute('aria-pressed', 'true');

    const filterGroup = screen.getByRole('group', { name: /Filter Mood/i });
    const sparkleBtn = within(filterGroup).getByRole('button', { name: /Festive Warm Sparkle/i });
    await user.click(sparkleBtn);
    expect(sparkleBtn).toHaveAttribute('aria-pressed', 'true');

    const borderGroup = screen.getByRole('group', { name: /Border Frames/i });
    const bethlehemBtn = within(borderGroup).getByRole('button', {
      name: /Bethlehem Star & Rays/i,
    });
    await user.click(bethlehemBtn);
    expect(bethlehemBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens Free GenAI / Worker modal via About & Legal -> Advanced Settings, saves Worker URL & BYO Gemini key, and refreshes Daily Showcase from Worker API', async () => {
    const workerPack = buildDailyShowcasePack('2026-12-25', {
      seasonOverride: 'christmas-celebration',
      generatedBy: 'gemini-free',
    });

    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input: RequestInfo | URL): Promise<Response> => {
        const urlStr = typeof input === 'string' ? input : input.toString();
        if (urlStr.startsWith('https://poster-worker.example.workers.dev/api/daily-showcase')) {
          return new Response(JSON.stringify(workerPack), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('Not Found', { status: 404 });
      });

    const user = userEvent.setup();
    render(<App />);

    // Confirm no developer/API controls clutter the main Home showcase
    expect(screen.queryByRole('button', { name: /Free GenAI \/ Worker/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Gemini Free')).not.toBeInTheDocument();

    // Open discreet Advanced Settings via About & Legal modal
    await user.click(screen.getByRole('button', { name: /About & Legal/i }));
    await user.click(screen.getByRole('button', { name: /Advanced Settings/i }));

    const modal = screen.getByRole('dialog', { name: /Free GenAI & Worker Setup/i });
    await user.type(
      within(modal).getByLabelText(/Cloudflare Worker Backend URL/i),
      'https://poster-worker.example.workers.dev',
    );
    await user.type(
      within(modal).getByLabelText(/Optional BYO Google AI Studio Free Key/i),
      'AIzaTestSavedFreeKey',
    );
    await user.click(
      within(modal).getByRole('button', { name: /Save & Refresh Showcase/i }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /Free GenAI & Worker Setup/i }),
      ).not.toBeInTheDocument();
    });

    expect(loadGenAiSettings()).toEqual({
      backendWorkerUrl: 'https://poster-worker.example.workers.dev',
      geminiFreeApiKey: 'AIzaTestSavedFreeKey',
    });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('https://poster-worker.example.workers.dev/api/daily-showcase'),
        expect.any(Object),
      );
    });
    expect(screen.queryByText('Gemini Free')).not.toBeInTheDocument();
  });

  it('supports 10-second mobile quick edits: 1-tap timing chips, honorific chips, field clear, inline Next Verse swap, and ShareSheet share/download', async () => {
    const curatedPresets = [
      {
        id: 'sw-1',
        templateId: 'sunday-worship',
        labelTe: 'కీర్తన 100:2',
        labelEn: 'Psalm 100:2',
        selection: {
          bookCode: 'PSA',
          chapter: 100,
          verseStart: 2,
          referenceTe: 'కీర్తనలు 100:2',
          referenceEn: 'Psalm 100:2',
          textTe: 'సంతోషముతో యెహోవాను సేవించుడి; ఉత్సాహగానముతో ఆయన సన్నిధికి రండి.',
          textEn: 'Serve the LORD with gladness: come before his presence with singing.',
          source: 'irv-te',
        },
      },
      {
        id: 'sw-2',
        templateId: 'sunday-worship',
        labelTe: 'కీర్తన 95:1',
        labelEn: 'Psalm 95:1',
        selection: {
          bookCode: 'PSA',
          chapter: 95,
          verseStart: 1,
          referenceTe: 'కీర్తనలు 95:1',
          referenceEn: 'Psalm 95:1',
          textTe: 'రండి, యెహోవాకు ఉత్సాహగానము చేయుదము.',
          textEn: 'O come, let us sing unto the LORD.',
          source: 'irv-te',
        },
      },
    ];

    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input: RequestInfo | URL): Promise<Response> => {
        const urlStr = typeof input === 'string' ? input : input.toString();
        if (urlStr.includes('/bible/curated-verses.json')) {
          return new Response(JSON.stringify(curatedPresets), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('Not Found', { status: 404 });
      });

    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    // 1-Tap timing preset updates Date & Time immediately without typing
    const timingGroup = screen.getByRole('group', { name: /1-Tap Timing Presets/i });
    const firstChip = within(timingGroup).getAllByRole('button')[0]!;
    await user.click(firstChip);
    const dateInput = screen.getByLabelText(/Date & Timings/i) as HTMLInputElement;
    expect(dateInput.value).toContain('9:30 AM');

    // Quick honorific chip fills honorific cleanly
    await user.click(screen.getByRole('button', { name: 'పాస్టర్' }));
    const honorificInput = screen.getByLabelText(/Speaker Honorific/i) as HTMLInputElement;
    expect(honorificInput.value).toBe('పాస్టర్');

    // Clear icon empties Service Title in 1 tap
    const clearTitleBtn = screen.getByRole('button', { name: /Clear heading text/i });
    await user.click(clearTitleBtn);
    expect((screen.getByLabelText(/Service Title/i) as HTMLInputElement).value).toBe('');

    // Inline 1-tap Next Verse cycles curated verses without opening modal
    await user.click(screen.getByRole('button', { name: /Next Verse/i }));
    await waitFor(() => {
      expect(screen.getByText(/సంతోషముతో యెహోవాను సేవించుడి/i)).toBeInTheDocument();
    });

    // Wait for pre-rendered export artifact, then test ShareSheetModal Share & Download
    await waitForExportReady();
    await user.click(screen.getByRole('button', { name: /Share to WhatsApp/i }));
    const shareDialog = screen.getByRole('dialog', { name: /Share to WhatsApp/i });
    await user.click(within(shareDialog).getByRole('button', { name: /Send Image \+ Caption/i }));
    await waitFor(() => {
      expect(mockSharePosterArtifact).toHaveBeenCalledTimes(1);
    });

    await user.click(within(shareDialog).getByRole('button', { name: /Download Image/i }));
    expect(mockTriggerFileDownload).toHaveBeenCalledTimes(1);
  });
});
