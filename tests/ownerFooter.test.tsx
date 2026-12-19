import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AboutLegalModal } from '../src/components/AboutLegalModal';
import { StudioFooter } from '../src/components/StudioFooter';
import { OWNER_INFO } from '../src/lib/brand/ownerInfo';

const tEn = (_te: string, en: string) => en;
const tTe = (te: string, _en: string) => te;

describe('Digital Flumbra Ownership, Copyright, Contact & Social Footer', () => {
  it('renders StudioFooter with verified Digital Flumbra identity, contact channels, socials, and open-license boundary', () => {
    const onOpenLegal = vi.fn();
    render(<StudioFooter onOpenLegal={onOpenLegal} t={tEn} />);

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('Digital Flumbra');
    expect(footer).toHaveTextContent('Built & Maintained by Digital Flumbra');
    expect(footer).toHaveTextContent(OWNER_INFO.addressSingleLine);
    expect(footer).toHaveTextContent(OWNER_INFO.copyrightText);
    expect(footer).toHaveTextContent('CC BY-SA 4.0');
    expect(footer).toHaveTextContent('SIL OFL 1.1');
    expect(footer).toHaveTextContent('Zero watermarks on exported posters');

    // Contact links
    expect(screen.getByRole('link', { name: /digitalflumbra@gmail\.com/i })).toHaveAttribute(
      'href',
      'mailto:digitalflumbra@gmail.com',
    );
    expect(screen.getByRole('link', { name: /\+91 62815 42107/i })).toHaveAttribute(
      'href',
      'tel:+916281542107',
    );
    const waLink = screen.getByRole('link', { name: /WhatsApp: \+91 77290 73663/i });
    expect(waLink).toHaveAttribute('href', 'https://wa.me/917729073663');
    expect(waLink).toHaveAttribute('rel', 'noopener noreferrer');

    // Official website link
    const websiteLink = screen.getByRole('link', { name: /Visit Digital Flumbra/i });
    expect(websiteLink).toHaveAttribute('href', 'https://digitalflumbra.netlify.app/');
    expect(websiteLink).toHaveAttribute('rel', 'noopener noreferrer');

    // All 4 verified social handles
    for (const social of OWNER_INFO.socialLinks) {
      const link = screen.getByRole('link', { name: social.ariaLabel });
      expect(link).toHaveAttribute('href', social.url);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }

    // Legal modal trigger
    fireEvent.click(screen.getByRole('button', { name: /Privacy & Licenses/i }));
    expect(onOpenLegal).toHaveBeenCalledTimes(1);
  });

  it('switches StudioFooter copy to Telugu and exposes thumb-dock safe bottom padding', () => {
    render(<StudioFooter onOpenLegal={vi.fn()} t={tTe} />);

    const footer = screen.getByRole('contentinfo');
    expect(footer.className).toContain('pb-24');
    expect(footer.className).toContain('lg:pb-8');
    expect(footer).toHaveTextContent('నిర్మాణం & నిర్వహణ');
    expect(footer).toHaveTextContent('సంప్రదింపు వివరాలు');
    expect(footer).toHaveTextContent('అధికారిక సోషల్ మీడియా');
  });

  it('shows Digital Flumbra owner card, Founder LinkedIn, and copyright inside AboutLegalModal', () => {
    render(
      <AboutLegalModal
        isOpen
        onClose={vi.fn()}
        isOnline
        t={tEn}
      />,
    );

    expect(screen.getByText(/Owner, Builder & Maintainer/i)).toBeInTheDocument();
    expect(screen.getByText(/Ramu Madadha/i)).toBeInTheDocument();
    expect(screen.getByText(/July 11, 2026/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Founder LinkedIn/i })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/ramumadadha/',
    );
    expect(screen.getByText(/© 2026 Digital Flumbra\. All rights reserved\./i)).toBeInTheDocument();
  });
});
