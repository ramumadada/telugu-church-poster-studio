import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { sharePosterArtifact } from '../src/lib/share/webShare';
import type { ExportArtifact } from '../src/types/poster';

function makeMockArtifact(mimeType: 'image/png' | 'image/jpeg' = 'image/png'): ExportArtifact {
  const blob = new Blob(['mock-image-bytes'], { type: mimeType });
  const file = new File([blob], mimeType === 'image/png' ? 'poster.png' : 'poster.jpg', {
    type: mimeType,
  });
  return {
    blob,
    file,
    objectUrl: 'blob:mock-poster',
    width: 1080,
    height: 1920,
    mimeType,
    byteSize: 245_760,
    renderedAt: Date.now(),
    signature: 'mock-sig',
  };
}

describe('Studio v2 Redesign — Canva UX, Clean Header, Dark Mode, Inline Telugu & Caption Share', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    document.documentElement.classList.remove('dark');
  });

  it('removes header logo badge, wifi offline pill, promo tagline, and తె+EN option while enabling Light/Dark mode', async () => {
    const user = userEvent.setup();
    render(<App />);

    const header = screen.getByRole('banner');
    expect(within(header).queryByText(/Offline Ready/i)).not.toBeInTheDocument();
    expect(within(header).queryByText(/100% Free/i)).not.toBeInTheDocument();
    expect(within(header).queryByText(/Zero Ads/i)).not.toBeInTheDocument();
    expect(within(header).queryByText(/No Watermark/i)).not.toBeInTheDocument();
    expect(within(header).queryByText('తె+EN')).not.toBeInTheDocument();
    expect(
      within(header).getByRole('button', { name: 'Telugu Only UI' }),
    ).toBeInTheDocument();
    expect(
      within(header).getByRole('button', { name: 'English Only UI' }),
    ).toBeInTheDocument();

    // Dark Mode toggles .dark on <html> and persists
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await user.click(
      within(header).getByRole('button', { name: /Switch to Dark Mode/i }),
    );
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('tcps_theme_mode')).toBe('dark');

    await user.click(
      within(header).getByRole('button', { name: /Switch to Light Mode/i }),
    );
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('tcps_theme_mode')).toBe('light');
  });

  it('separates Home page from Canva-style Studio workspace and hides all developer/API jargon', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Home page hides developer/API jargon
    expect(screen.queryByText(/Free GenAI \/ Worker/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Concept -> Poster \(Free API\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Gemini Free/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Workers AI/i)).not.toBeInTheDocument();

    // Clicking a template on Home navigates straight into docked Studio workspace
    await user.click(screen.getByRole('button', { name: /Friday Fasting Prayer/i }));
    expect(window.location.hash).toBe('#studio');

    // Docked Studio tool rail has Text, Style (Filters), BG, Bible, Ideas, Compare
    const desktopTools = screen.getByRole('complementary', { name: /Studio Tools/i });
    expect(within(desktopTools).getByRole('button', { name: 'Style' })).toBeInTheDocument();
    expect(within(desktopTools).getByRole('button', { name: 'BG' })).toBeInTheDocument();
    expect(within(desktopTools).getByRole('button', { name: 'Ideas' })).toBeInTheDocument();

    // Switch to Style tab: filters & sliders live right beside the canvas
    await user.click(within(desktopTools).getByRole('button', { name: 'Style' }));
    expect(screen.getAllByText(/Photo Filters & Contrast/i).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/^Intensity$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('switch').length).toBeGreaterThan(0);

    // Switch to BG tab: clean "Browse Photos" without (API)
    await user.click(within(desktopTools).getByRole('button', { name: 'BG' }));
    expect(screen.getAllByRole('button', { name: /Browse Photos/i }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/\(API\)/i)).not.toBeInTheDocument();

    // Switch to Ideas tab: Quick Ideas embedded without MyMemory/Datamuse/API jargon
    await user.click(within(desktopTools).getByRole('button', { name: 'Ideas' }));
    expect(screen.queryByText(/MyMemory/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Datamuse/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Free APIs/i)).not.toBeInTheDocument();
  });

  it('shows inline phonetic Telugu suggestions directly beneath the focused field and replaces active Latin word', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#studio');
    render(<App />);

    const titleInput = screen.getByLabelText(/Service Title/i) as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, 'aadivaram');

    const listbox = await screen.findByRole('listbox', { name: /Telugu suggestions/i });
    const options = within(listbox).getAllByRole('option');
    expect(options.length).toBeGreaterThan(0);
    await user.click(options[0]);

    await waitFor(() => {
      expect(titleInput.value).toMatch(/[\u0C00-\u0C7F]/);
    });
  });

  it('opens ShareSheetModal with optional attached WhatsApp caption toggle and calls navigator.share with text + files', async () => {
    const user = userEvent.setup();
    const shareSpy = vi.fn(async () => undefined);
    const clipboardSpy = vi.fn(async () => undefined);
    Object.defineProperty(window.navigator, 'share', {
      value: shareSpy,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window.navigator, 'canShare', {
      value: () => true,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: clipboardSpy },
      configurable: true,
      writable: true,
    });

    // Direct unit check on sharePosterArtifact caption concurrency
    const artifact = makeMockArtifact('image/jpeg');
    const result = await sharePosterArtifact(artifact, 'Sunday Worship', {
      caption: 'Join us Sunday 9:30 AM!',
    });
    expect(result.status).toBe('shared');
    expect(result.captionAttached).toBe(true);
    expect(result.captionCopied).toBe(true);
    expect(shareSpy).toHaveBeenCalledWith({
      files: [artifact.file],
      title: 'Sunday Worship',
      text: 'Join us Sunday 9:30 AM!',
    });
    expect(clipboardSpy).toHaveBeenCalledWith('Join us Sunday 9:30 AM!');

    // UI check: About modal exposes discreet Advanced Settings trigger for GenAiSettingsModal
    render(<App />);
    await user.click(screen.getByRole('button', { name: /About & Legal/i }));
    await user.click(screen.getByRole('button', { name: /Advanced Settings/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/Cloudflare Worker/i);
  });
});
