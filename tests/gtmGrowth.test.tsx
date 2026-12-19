import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExportArtifact, PosterConfig } from '../src/types/poster';

const { mockRenderPosterArtifact, mockRenderPosterToCanvas, mockTriggerFileDownload } =
  vi.hoisted(() => ({
    mockRenderPosterArtifact: vi.fn(),
    mockRenderPosterToCanvas: vi.fn(async () => undefined),
    mockTriggerFileDownload: vi.fn(),
  }));

vi.mock('../src/lib/poster', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/poster')>();
  mockRenderPosterArtifact.mockImplementation(
    async (config: PosterConfig): Promise<ExportArtifact> => {
      const format = actual.getExportFormat(config.formatId);
      const mimeType = config.imageType === 'jpeg' ? 'image/jpeg' : 'image/png';
      const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png';
      const blob = new Blob([new Uint8Array(256_000)], { type: mimeType });
      const file = new File(
        [blob],
        `telugu-church-${config.templateId}-${config.formatId}.${ext}`,
        { type: mimeType },
      );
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
    },
  );

  return {
    ...actual,
    renderPosterArtifact: mockRenderPosterArtifact,
    renderPosterToCanvas: mockRenderPosterToCanvas,
  };
});

vi.mock('../src/lib/share', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/share')>();
  mockTriggerFileDownload.mockImplementation(
    (...args: Parameters<typeof actual.triggerFileDownload>) =>
      actual.triggerFileDownload(...args),
  );
  return {
    ...actual,
    triggerFileDownload: mockTriggerFileDownload,
  };
});

import App from '../src/App';
import { createDefaultPosterConfig } from '../src/lib/poster';
import {
  CANONICAL_STUDIO_URL,
  buildPastorInviteText,
  buildPosterWhatsAppCaption,
  buildWhatsAppInviteUrl,
  resolveStudioShareUrl,
} from '../src/lib/share';
import { clearAllDrafts, clearBrandProfile, closeVaultDb } from '../src/lib/storage';

interface NodeFs {
  existsSync(path: string): boolean;
  readFileSync(path: string): Uint8Array;
}

interface NodePath {
  resolve(...segments: string[]): string;
}

async function importBuiltin<T>(specifier: string): Promise<T> {
  return (await import(/* @vite-ignore */ specifier)) as T;
}

describe('GTM Growth, OpenGraph Asset & Bilingual AEO Section', () => {
  const originalLocation = window.location;
  const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(
    window.navigator,
    'clipboard',
  );
  const originalShareDescriptor = Object.getOwnPropertyDescriptor(
    window.navigator,
    'share',
  );
  let anchorClickSpy: ReturnType<typeof vi.spyOn> | null = null;

  beforeEach(async () => {
    vi.clearAllMocks();
    window.localStorage.clear();
    Object.defineProperty(window.navigator, 'share', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    await clearBrandProfile();
    await clearAllDrafts();
  });

  afterEach(async () => {
    cleanup();
    anchorClickSpy?.mockRestore();
    anchorClickSpy = null;
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      configurable: true,
    });
    if (originalClipboardDescriptor) {
      Object.defineProperty(window.navigator, 'clipboard', originalClipboardDescriptor);
    } else {
      delete (window.navigator as unknown as { clipboard?: unknown }).clipboard;
    }
    if (originalShareDescriptor) {
      Object.defineProperty(window.navigator, 'share', originalShareDescriptor);
    } else {
      delete (window.navigator as unknown as { share?: unknown }).share;
    }
    await closeVaultDb();
  });

  it('verifies public/og-poster-studio.png PNG signature, exact 1200x630 IHDR dimensions, and fast mobile byte size', async () => {
    const fs = await importBuiltin<NodeFs>('node:fs');
    const path = await importBuiltin<NodePath>('node:path');
    const proc = (globalThis as unknown as { process: { cwd(): string } }).process;
    const ogPath = path.resolve(proc.cwd(), 'public', 'og-poster-studio.png');

    expect(fs.existsSync(ogPath)).toBe(true);
    const bytes = fs.readFileSync(ogPath);

    expect(bytes.byteLength).toBeGreaterThan(15_000);
    expect(bytes.byteLength).toBeLessThan(500_000);

    // Verify 8-byte PNG signature
    const expectedSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    for (let i = 0; i < expectedSig.length; i += 1) {
      expect(bytes[i]).toBe(expectedSig[i]);
    }

    // Verify IHDR chunk header and exact 1200x630 width & height
    const ihdrTag = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    expect(ihdrTag).toBe('IHDR');

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    expect(width).toBe(1200);
    expect(height).toBe(630);
  });

  it('resolves studio share URL dynamically and builds bilingual pastor invites & WhatsApp deep links cleanly', () => {
    Object.defineProperty(window, 'location', {
      value: {
        protocol: 'https:',
        origin: 'https://teluguchurchposters.dpdns.org',
      },
      configurable: true,
    });
    expect(resolveStudioShareUrl()).toBe('https://teluguchurchposters.dpdns.org/');

    Object.defineProperty(window, 'location', {
      value: {
        protocol: 'file:',
        origin: 'null',
      },
      configurable: true,
    });
    expect(resolveStudioShareUrl()).toBe(CANONICAL_STUDIO_URL);

    const teInvite = buildPastorInviteText('te', CANONICAL_STUDIO_URL);
    expect(teInvite).toContain('10 సెకన్లలో');
    expect(teInvite).toContain('వాటర్‌మార్క్');
    expect(teInvite).toContain('66 పుస్తకాల');
    expect(teInvite).toContain(CANONICAL_STUDIO_URL);

    const enInvite = buildPastorInviteText('en', CANONICAL_STUDIO_URL);
    expect(enInvite).toContain('10 seconds');
    expect(enInvite).toContain('Zero Watermarks');
    expect(enInvite).toContain('66-Book');
    expect(enInvite).toContain(CANONICAL_STUDIO_URL);

    const waUrl = buildWhatsAppInviteUrl(enInvite);
    expect(waUrl.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(waUrl.replace('https://wa.me/?text=', ''))).toBe(enInvite);
  });

  it('builds structured WhatsApp captions omitting empty lines and enforcing dignity on Condolence/Memorial', () => {
    const sundayConfig = createDefaultPosterConfig('sunday-worship', null);
    sundayConfig.fields.subtitleTe = '';
    sundayConfig.fields.secondaryTimingLabel = '';
    sundayConfig.fields.customNote = '';
    sundayConfig.fields.contactPhone = '';

    const sundayCaption = buildPosterWhatsAppCaption(sundayConfig, 'te');
    expect(sundayCaption).toContain('ఆదివారం ఆరాధన');
    expect(sundayCaption).toContain('కృపా ప్రార్థనా మందిరం');
    expect(sundayCaption).toContain('కీర్తనలు 122:1');
    expect(sundayCaption.split('\n').every((line) => line.trim().length > 0)).toBe(true);

    // Dignity Rule: condolence caption must never include promotional links or studio footer
    const memorialConfig = createDefaultPosterConfig('condolence-memorial', null);
    memorialConfig.showFooterCredit = true;
    const memorialCaption = buildPosterWhatsAppCaption(memorialConfig, 'te');
    expect(memorialCaption).toContain('ప్రభువు నందు నిద్రించిన');
    expect(memorialCaption).toContain('శ్రీమతి ఎం. గ్రేస్ రత్నం గారు');
    expect(memorialCaption).toContain('ప్రకటన 14:13');
    expect(memorialCaption.toLowerCase()).not.toContain('workers.dev');
    expect(memorialCaption.toLowerCase()).not.toContain('dpdns.org');
    expect(memorialCaption.toLowerCase()).not.toContain('poster studio');
    expect(memorialCaption.toLowerCase()).not.toContain('free');
  });

  it('renders StudioAeoGrowthSection below the studio grid, switches languages dynamically, preserves unique ARIA landmarks, and wires invite + caption copy CTAs', async () => {
    const user = userEvent.setup();
    const clipboardWriteMock = vi.fn<(text: string) => Promise<void>>(
      async () => undefined,
    );
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: clipboardWriteMock },
      configurable: true,
      writable: true,
    });
    render(<App />);

    // Home page lands cleanly with Open Poster Studio CTA and no editor switch/aside clutter
    expect(screen.getByRole('button', { name: /Open Poster Studio/i })).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

    const growthSection = document.getElementById('studio-guide-and-community') as HTMLElement;
    expect(growthSection).toBeTruthy();

    // Direct Answer Box, 3-Step Cards, Comparison Table, and 6 FAQ details render
    expect(
      within(growthSection).getByRole('heading', {
        name: /What is Telugu Church Poster Studio\?/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(growthSection).getByRole('heading', { name: /Pick 1 of 9 Templates/i }),
    ).toBeInTheDocument();

    const comparisonTable = within(growthSection).getByRole('table');
    expect(
      within(comparisonTable).getByRole('rowheader', { name: /Telugu Conjuncts/i }),
    ).toBeInTheDocument();
    expect(
      within(comparisonTable).getByRole('rowheader', { name: /66-Book IRV Bible/i }),
    ).toBeInTheDocument();
    expect(
      within(comparisonTable).getByRole('rowheader', { name: /WhatsApp 9:16 Safe Zones/i }),
    ).toBeInTheDocument();
    expect(
      within(comparisonTable).getByRole('rowheader', { name: /Zero Watermarks & Ads/i }),
    ).toBeInTheDocument();
    expect(
      within(comparisonTable).getByRole('rowheader', { name: /Offline PWA \+ Zero Login/i }),
    ).toBeInTheDocument();
    expect(within(comparisonTable).getByText(/₹0 Forever/i)).toBeInTheDocument();
    expect(growthSection.querySelectorAll('details')).toHaveLength(7);
    expect(within(growthSection).getByText(/Intl\.Segmenter/i)).toBeInTheDocument();
    expect(
      within(growthSection).getByText(
        /How do A\/B Comparison Studio and Quick Ideas work\?/i,
      ),
    ).toBeInTheDocument();

    // Only Telugu | EN switcher exists (no 3rd bilingual button)
    expect(
      screen.queryByRole('button', { name: 'Bilingual Telugu and English UI' }),
    ).not.toBeInTheDocument();

    expect(
      within(growthSection).getByRole('heading', {
        name: 'What is Telugu Church Poster Studio?',
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Telugu Only UI' }));
    expect(
      within(growthSection).getByRole('heading', {
        name: 'తెలుగు చర్చి పోస్టర్ స్టూడియో అంటే ఏమిటి?',
      }),
    ).toBeInTheDocument();

    // Copy Studio Invite button copies Telugu pastor invite text
    await user.click(
      within(growthSection).getByRole('button', { name: /స్టూడియో ఆహ్వానం కాపీ/i }),
    );
    await waitFor(() => {
      expect(clipboardWriteMock).toHaveBeenCalledTimes(1);
    });
    expect(clipboardWriteMock.mock.calls[0][0]).toContain('10 సెకన్లలో');

    // Copy WhatsApp Caption button copies Telugu event caption
    await user.click(
      within(growthSection).getByRole('button', { name: /వాట్సాప్ క్యాప్షన్ కాపీ/i }),
    );
    await waitFor(() => {
      expect(clipboardWriteMock).toHaveBeenCalledTimes(2);
    });
    expect(clipboardWriteMock.mock.calls[1][0]).toContain('ఆదివారం ఆరాధన');

    // Switch back to EN and test Invite Fellow Pastors fallback + Web Share
    await user.click(screen.getByRole('button', { name: 'English Only UI' }));
    await user.click(
      within(growthSection).getByRole('button', {
        name: /Invite Fellow Pastors on WhatsApp/i,
      }),
    );
    expect(anchorClickSpy).toHaveBeenCalled();

    const shareSpy = vi.fn(async () => undefined);
    Object.defineProperty(window.navigator, 'share', {
      value: shareSpy,
      configurable: true,
      writable: true,
    });
    await user.click(
      within(growthSection).getByRole('button', {
        name: /Invite Fellow Pastors on WhatsApp/i,
      }),
    );
    expect(shareSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('10 seconds'),
      }),
    );
  });

  it('deep-links initial template via ?template= URL query and falls back cleanly on unknown template IDs', () => {
    try {
      window.history.replaceState(null, '', '/?template=fasting-prayer');
      render(<App />);

      const fastingInput = screen.getByLabelText(/Prayer Title/i) as HTMLInputElement;
      expect(fastingInput.value).toBe('ఉపవాస ప్రార్థన');
      cleanup();

      window.history.replaceState(null, '', '/?template=unknown-layout');
      render(<App />);

      expect(screen.getByRole('button', { name: /Open Poster Studio/i })).toBeInTheDocument();
      cleanup();

      window.history.replaceState(null, '', '/?template=unknown-layout#studio');
      render(<App />);
      expect((screen.getByLabelText(/Service Title/i) as HTMLInputElement).value).toBe(
        'ఆదివారం ఆరాధన',
      );
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });
});
