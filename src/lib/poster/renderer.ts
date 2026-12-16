import type {
  PhotoFrameStyle,
  PosterBorderFrameId,
  PosterConfig,
  PosterVisualEffects,
} from '../../types/poster';
import {
  resolveVisualEffects,
  type ResolvedPosterFilter,
} from './filters';
import { getExportFormat, getSafeContentRect, type SafeContentRect } from './formats';
import { getPosterTemplate, type OrnamentStyle } from './templates';
import {
  buildCanvasFont,
  ensurePosterFontsLoaded,
  fitTextBlock,
  formatVerseDisplayText,
  normalizePosterText,
  type FittedTextBlock,
} from './textLayout';
import { getFontPair, getPosterTheme, type PosterThemeSpec } from './themes';

export interface RenderPosterOptions {
  skipFontLoad?: boolean;
  previewMode?: boolean;
  now?: Date;
}

type ConcreteBorderFrameId = Exclude<PosterBorderFrameId, 'auto-optimal'>;

const IMAGE_LOAD_TIMEOUT_MS = 2500;

async function loadImageElement(src?: string): Promise<HTMLImageElement | null> {
  const trimmed = src?.trim();
  if (!trimmed || typeof Image === 'undefined') {
    return null;
  }

  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    let settled = false;

    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };

    const timer = setTimeout(() => finish(null), IMAGE_LOAD_TIMEOUT_MS);

    img.onload = () => finish(img.naturalWidth > 0 && img.naturalHeight > 0 ? img : null);
    img.onerror = () => finish(null);

    if (!trimmed.startsWith('data:') && !trimmed.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.src = trimmed;

    if (img.complete && img.naturalWidth > 0) {
      finish(img);
    }
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawArchPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  bottomRadius = 18,
): void {
  const r = Math.min(width / 2, height * 0.55);
  const br = Math.min(bottomRadius, width / 4, height / 4);
  const cx = x + width / 2;
  const archCenterY = y + r;

  ctx.beginPath();
  ctx.arc(cx, archCenterY, r, Math.PI, 0, false);
  ctx.lineTo(x + width, y + height - br);
  ctx.quadraticCurveTo(x + width, y + height, x + width - br, y + height);
  ctx.lineTo(x + br, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - br);
  ctx.lineTo(x, archCenterY);
  ctx.closePath();
}

function getPortraitBoxDimensions(
  size: number,
  style: PhotoFrameStyle,
): { width: number; height: number } {
  switch (style) {
    case 'arch':
      return { width: size, height: Math.round(size * 1.12) };
    case 'oval':
      return { width: Math.round(size * 0.84), height: Math.round(size * 1.12) };
    case 'polaroid':
      return { width: size, height: Math.round(size * 1.14) };
    default:
      return { width: size, height: size };
  }
}

function drawOvalPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const cx = x + width / 2;
  const cy = y + height / 2;
  const rx = width / 2;
  const ry = height / 2;
  if (typeof ctx.ellipse === 'function') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.closePath();
  ctx.restore();
}

function drawOctagonPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const cx = Math.min(width, height) * 0.29;
  ctx.beginPath();
  ctx.moveTo(x + cx, y);
  ctx.lineTo(x + width - cx, y);
  ctx.lineTo(x + width, y + cx);
  ctx.lineTo(x + width, y + height - cx);
  ctx.lineTo(x + width - cx, y + height);
  ctx.lineTo(x + cx, y + height);
  ctx.lineTo(x, y + height - cx);
  ctx.lineTo(x, y + cx);
  ctx.closePath();
}

function drawStarburstCrestPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  lobes = 12,
): void {
  const cx = x + width / 2;
  const cy = y + height / 2;
  const outerR = Math.min(width, height) / 2;
  const innerR = outerR * 0.87;
  const steps = lobes * 2;

  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const angle = (Math.PI * 2 * i) / steps - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

function drawPortraitShapePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  style: PhotoFrameStyle,
): void {
  if (style === 'circle' || style === 'double-ring') {
    const r = Math.min(width, height) / 2 - (style === 'double-ring' ? 8 : 0);
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, r, 0, Math.PI * 2);
    ctx.closePath();
  } else if (style === 'starburst-crest') {
    drawStarburstCrestPath(ctx, x, y, width, height, 12);
  } else if (style === 'arch') {
    drawArchPath(ctx, x, y, width, height, 20);
  } else if (style === 'oval') {
    drawOvalPath(ctx, x, y, width, height);
  } else if (style === 'octagon') {
    drawOctagonPath(ctx, x, y, width, height);
  } else {
    drawRoundedRectPath(ctx, x, y, width, height, Math.round(Math.min(width, height) * 0.14));
  }
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  verticalCropBias = 0.3,
): void {
  const iw = img.naturalWidth || img.width || width;
  const ih = img.naturalHeight || img.height || height;
  if (iw <= 0 || ih <= 0) return;

  const imgRatio = iw / ih;
  const boxRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (imgRatio > boxRatio) {
    sw = ih * boxRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / boxRatio;
    sy = Math.max(0, (ih - sh) * verticalCropBias);
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, width, height);
}

/**
 * Draws every line of a FittedTextBlock using a SINGLE ctx.fillText(line, x, y) call per line.
 * Never splits Telugu strings character-by-character so HarfBuzz shapes aksharas/conjuncts cleanly.
 */
function drawTextLines(
  ctx: CanvasRenderingContext2D,
  block: FittedTextBlock,
  x: number,
  startY: number,
  color: string,
  align: CanvasTextAlign = 'center',
  shadowColor?: string,
): void {
  if (block.lines.length === 0) return;

  ctx.save();
  ctx.font = block.fontString;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  if (shadowColor) {
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
  }

  for (let i = 0; i < block.lines.length; i += 1) {
    const line = normalizePosterText(block.lines[i]);
    if (line.length > 0) {
      ctx.fillText(line, x, startY + i * block.lineHeight);
    }
  }
  ctx.restore();
}

function drawCrossEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2.5, size * 0.14);
  ctx.lineCap = 'round';

  const halfH = size * 0.55;
  const halfW = size * 0.36;
  const crossBarY = cy - size * 0.12;

  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx, cy + halfH);
  ctx.moveTo(cx - halfW, crossBarY);
  ctx.lineTo(cx + halfW, crossBarY);
  ctx.stroke();

  ctx.restore();
}

function drawClockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.52);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + r * 0.44, cy + r * 0.24);
  ctx.stroke();
  ctx.restore();
}

function drawLocationPinIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.22, r * 0.62, Math.PI * 0.85, Math.PI * 0.15, false);
  ctx.lineTo(cx, cy + r * 0.92);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.22, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPhoneIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.5, cy - r * 0.55);
  ctx.quadraticCurveTo(cx - r * 0.72, cy, cx - r * 0.2, cy + r * 0.5);
  ctx.quadraticCurveTo(cx + r * 0.3, cy + r * 0.72, cx + r * 0.6, cy + r * 0.36);
  ctx.lineTo(cx + r * 0.32, cy + r * 0.12);
  ctx.lineTo(cx + r * 0.08, cy + r * 0.24);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.1, cx - r * 0.28, cy - r * 0.14);
  ctx.lineTo(cx - r * 0.16, cy - r * 0.36);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + dy * 28);
  ctx.quadraticCurveTo(x, y, x + dx * 28, y);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + dx * 9, y + dy * 9, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function parseRgbTuple(color: string): [number, number, number] {
  if (color.startsWith('#') && color.length === 7) {
    return [
      parseInt(color.slice(1, 3), 16),
      parseInt(color.slice(3, 5), 16),
      parseInt(color.slice(5, 7), 16),
    ];
  }
  const match = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(color);
  if (match) {
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return [10, 18, 34];
}

function setContextFilterSafely(ctx: CanvasRenderingContext2D, filterValue: string): void {
  if ('filter' in ctx) {
    try {
      (ctx as unknown as { filter: string }).filter = filterValue;
    } catch {
      // Ignore in restricted Canvas mocks
    }
  }
}

function drawBackgroundLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: PosterThemeSpec,
  bgImage: HTMLImageElement | null,
  effects: PosterVisualEffects,
  activeFilter: ResolvedPosterFilter,
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, theme.bgGradient[0]);
  grad.addColorStop(0.5, theme.bgGradient[1]);
  grad.addColorStop(1, theme.bgGradient[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (bgImage) {
    const blurPx = Math.max(0, Math.min(16, effects.backdropBlur));
    const filterParts: string[] = [];
    if (activeFilter.cssFilter !== 'none') {
      filterParts.push(activeFilter.cssFilter);
    }
    if (blurPx > 0) {
      filterParts.push(`blur(${blurPx}px)`);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    if (filterParts.length > 0) {
      setContextFilterSafely(ctx, filterParts.join(' '));
    }
    const pad = blurPx * 2;
    drawImageCover(ctx, bgImage, -pad, -pad, width + pad * 2, height + pad * 2, 0.5);
    setContextFilterSafely(ctx, 'none');
    ctx.restore();

    // Backdrop scrim preserving >= 4.5:1 / 7:1 Telugu typography contrast
    const scrimPct = Math.max(0, Math.min(85, effects.backdropScrim)) / 100;
    const [sr, sg, sb] = parseRgbTuple(theme.scrimColor);
    const scrimAlpha = theme.isLight
      ? Math.min(0.94, 0.35 + scrimPct * 0.6)
      : Math.min(0.9, scrimPct);
    if (scrimAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${Math.round(scrimAlpha * 1000) / 1000})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // Filter color-grade tint overlay (ensures consistent mood even when ctx.filter is unsupported)
  if (activeFilter.tintRgba !== 'rgba(0, 0, 0, 0)') {
    ctx.save();
    if (!bgImage) {
      ctx.globalAlpha = 0.45;
    }
    ctx.fillStyle = activeFilter.tintRgba;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Radial vignette around outer edges of background
  const vignetteStrength = bgImage
    ? activeFilter.vignetteStrength
    : activeFilter.vignetteStrength * 0.55;
  if (vignetteStrength > 0.01) {
    ctx.save();
    const cx = width / 2;
    const cy = height / 2;
    const outerRadius = Math.hypot(cx, cy);
    const vignette = ctx.createRadialGradient(
      cx,
      cy,
      outerRadius * 0.38,
      cx,
      cy,
      outerRadius,
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, `rgba(0, 0, 0, ${Math.min(0.7, vignetteStrength)})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function drawBlossomRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI * 2 * i) / 6;
    const px = cx + Math.cos(angle) * (radius * 0.55);
    const py = cy + Math.sin(angle) * (radius * 0.55);
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.34, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBethlehemStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI * 2 * i) / 8 - Math.PI / 2;
    const isCardinal = i % 2 === 0;
    const tipR = isCardinal ? radius * (i === 2 || i === 6 ? 1.1 : 1.35) : radius * 0.56;
    const midAngle = angle + Math.PI / 8;
    const innerR = radius * 0.22;
    const tipX = cx + Math.cos(angle) * tipR;
    const tipY = cy + Math.sin(angle) * tipR;
    const inX = cx + Math.cos(midAngle) * innerR;
    const inY = cy + Math.sin(midAngle) * innerR;
    if (i === 0) ctx.moveTo(tipX, tipY);
    else ctx.lineTo(tipX, tipY);
    ctx.lineTo(inX, inY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFestiveRibbonBanner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  height: number,
  fillColor: string,
  accentColor: string,
): void {
  const halfW = width / 2;
  const tailW = 28;
  const tailDrop = 10;

  ctx.save();
  // Left & right folded ribbon tails
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(cx - halfW + 10, cy + tailDrop);
  ctx.lineTo(cx - halfW - tailW, cy + tailDrop);
  ctx.lineTo(cx - halfW - tailW + 12, cy + height / 2 + tailDrop);
  ctx.lineTo(cx - halfW - tailW, cy + height + tailDrop);
  ctx.lineTo(cx - halfW + 10, cy + height + tailDrop);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + halfW - 10, cy + tailDrop);
  ctx.lineTo(cx + halfW + tailW, cy + tailDrop);
  ctx.lineTo(cx + halfW + tailW - 12, cy + height / 2 + tailDrop);
  ctx.lineTo(cx + halfW + tailW, cy + height + tailDrop);
  ctx.lineTo(cx + halfW - 10, cy + height + tailDrop);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  fillRoundedRect(ctx, cx - halfW, cy, width, height, height / 2, fillColor, accentColor, 1.5);
}

function drawOuterBorderFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  safeRect: SafeContentRect,
  theme: PosterThemeSpec,
  borderFrame: ConcreteBorderFrameId,
): void {
  const outerInset = 24;
  const innerInset = 36;

  if (borderFrame === 'christmas-star-rays') {
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 2.6;
    drawRoundedRectPath(ctx, outerInset, outerInset, width - outerInset * 2, height - outerInset * 2, 24);
    ctx.stroke();

    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, innerInset, innerInset, width - innerInset * 2, height - innerInset * 2, 16);
    ctx.stroke();

    // Golden starlight rays radiating from top center Bethlehem Star
    const starX = width / 2;
    const starY = outerInset + 24;
    ctx.strokeStyle = theme.ornamentColor;
    ctx.globalAlpha = 0.22;
    for (let i = -5; i <= 5; i += 1) {
      const angle = Math.PI / 2 + i * 0.19;
      ctx.lineWidth = i === 0 ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(starX + Math.cos(angle) * 28, starY + Math.sin(angle) * 28);
      ctx.lineTo(starX + Math.cos(angle) * 320, starY + Math.sin(angle) * 320);
      ctx.stroke();
    }
    ctx.restore();
    drawBethlehemStar(ctx, starX, starY, 22, theme.ornamentColor);
    drawFourPointSparkle(ctx, innerInset + 20, innerInset + 20, 10, theme.ornamentColor);
    drawFourPointSparkle(ctx, width - innerInset - 20, innerInset + 20, 10, theme.ornamentColor);
    return;
  }

  if (borderFrame === 'easter-halo-arch') {
    const cx = width / 2;
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 2.8;
    drawArchPath(ctx, outerInset, outerInset, width - outerInset * 2, height - outerInset * 2, 26);
    ctx.stroke();

    // Concentric Resurrection dawn halo arcs
    const haloCenterY = safeRect.y + 44;
    ctx.strokeStyle = theme.ornamentColor;
    const radii = [165, 225, 290];
    for (let idx = 0; idx < radii.length; idx += 1) {
      ctx.globalAlpha = 0.26 - idx * 0.06;
      ctx.lineWidth = 2.2 - idx * 0.3;
      ctx.beginPath();
      ctx.arc(cx, haloCenterY, radii[idx], Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
    }
    ctx.restore();
    drawCrossEmblem(ctx, cx, outerInset + 24, 18, theme.ornamentColor);
    return;
  }

  if (borderFrame === 'royal-filigree') {
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, outerInset, outerInset, width - outerInset * 2, height - outerInset * 2, 20);
    ctx.stroke();

    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.6;
    drawRoundedRectPath(ctx, innerInset, innerInset, width - innerInset * 2, height - innerInset * 2, 12);
    ctx.stroke();

    // Stepped ornate filigree corner brackets
    ctx.strokeStyle = theme.ornamentColor;
    ctx.fillStyle = theme.ornamentColor;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2.6;
    const stepBase = innerInset + 8;
    const corners: Array<[number, number, number, number]> = [
      [stepBase, stepBase, 1, 1],
      [width - stepBase, stepBase, -1, 1],
      [stepBase, height - stepBase, 1, -1],
      [width - stepBase, height - stepBase, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 44);
      ctx.lineTo(cx, cy + dy * 14);
      ctx.lineTo(cx + dx * 14, cy + dy * 14);
      ctx.lineTo(cx + dx * 14, cy);
      ctx.lineTo(cx + dx * 44, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + dx * 22, cy + dy * 22, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (borderFrame === 'arch-sanctuary') {
    const archW = width - outerInset * 2;
    const archH = height - outerInset * 2;
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 3;
    drawArchPath(ctx, outerInset, outerInset, archW, archH, 28);
    ctx.stroke();

    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 1.6;
    drawArchPath(ctx, innerInset, innerInset + 10, width - innerInset * 2, height - innerInset * 2 - 10, 20);
    ctx.stroke();
    ctx.restore();
    drawCrossEmblem(ctx, width / 2, outerInset + 22, 16, theme.ornamentColor);
    return;
  }

  if (borderFrame === 'minimal-modern') {
    const inset = 32;
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.8;
    drawRoundedRectPath(ctx, inset, inset, width - inset * 2, height - inset * 2, 14);
    ctx.stroke();

    // Clean corner ticks
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 3.2;
    const tick = 34;
    const corners: Array<[number, number, number, number]> = [
      [inset - 8, inset - 8, 1, 1],
      [width - inset + 8, inset - 8, -1, 1],
      [inset - 8, height - inset + 8, 1, -1],
      [width - inset + 8, height - inset + 8, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * tick);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * tick, cy);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (borderFrame === 'floating-glass') {
    const gx = Math.max(20, safeRect.x - 18);
    const gy = Math.max(20, safeRect.y - 18);
    const gw = Math.min(width - gx * 2, safeRect.width + 36);
    const gh = Math.min(height - gy * 2, safeRect.height + 36);

    ctx.save();
    const glassFill = theme.isLight
      ? 'rgba(255, 253, 248, 0.56)'
      : 'rgba(15, 23, 42, 0.42)';
    const glassStroke = theme.isLight
      ? 'rgba(180, 83, 9, 0.38)'
      : 'rgba(255, 255, 255, 0.28)';
    drawRoundedRectPath(ctx, gx, gy, gw, gh, 28);
    ctx.fillStyle = glassFill;
    ctx.fill();
    ctx.strokeStyle = glassStroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = theme.borderAccent;
    ctx.lineWidth = 1.4;
    drawRoundedRectPath(ctx, gx + 8, gy + 8, gw - 16, gh - 16, 22);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (borderFrame === 'festive-floral') {
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2.6;
    drawRoundedRectPath(ctx, outerInset, outerInset, width - outerInset * 2, height - outerInset * 2, 26);
    ctx.stroke();

    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, innerInset, innerInset, width - innerInset * 2, height - innerInset * 2, 18);
    ctx.stroke();
    ctx.restore();

    const rPad = innerInset + 16;
    drawBlossomRosette(ctx, rPad, rPad, 15, theme.ornamentColor);
    drawBlossomRosette(ctx, width - rPad, rPad, 15, theme.ornamentColor);
    drawBlossomRosette(ctx, rPad, height - rPad, 15, theme.ornamentColor);
    drawBlossomRosette(ctx, width - rPad, height - rPad, 15, theme.ornamentColor);
    return;
  }

  if (borderFrame === 'solemn-ribbon') {
    const inset = 28;
    ctx.save();
    ctx.strokeStyle = theme.borderAccent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, inset, inset, width - inset * 2, height - inset * 2, 12);
    ctx.stroke();

    // Mitered solemn corner ribbons
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 3;
    const rLen = 42;
    const corners: Array<[number, number, number, number]> = [
      [inset, inset, 1, 1],
      [width - inset, inset, -1, 1],
      [inset, height - inset, 1, -1],
      [width - inset, height - inset, -1, -1],
    ];
    for (const [x, y, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * rLen);
      ctx.lineTo(x + dx * rLen, y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Default: 'double-gold'
  ctx.save();
  ctx.strokeStyle = theme.borderAccent;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 2.6;
  drawRoundedRectPath(
    ctx,
    outerInset,
    outerInset,
    width - outerInset * 2,
    height - outerInset * 2,
    24,
  );
  ctx.stroke();

  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(
    ctx,
    innerInset,
    innerInset,
    width - innerInset * 2,
    height - innerInset * 2,
    16,
  );
  ctx.stroke();
  ctx.restore();

  const fPad = innerInset + 10;
  drawCornerFlourish(ctx, fPad, fPad, 1, 1, theme.ornamentColor);
  drawCornerFlourish(ctx, width - fPad, fPad, -1, 1, theme.ornamentColor);
  drawCornerFlourish(ctx, fPad, height - fPad, 1, -1, theme.ornamentColor);
  drawCornerFlourish(ctx, width - fPad, height - fPad, -1, -1, theme.ornamentColor);
}

function drawCulturalMotifs(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  safeRect: SafeContentRect,
  theme: PosterThemeSpec,
  ornamentStyle: OrnamentStyle,
  borderFrame: ConcreteBorderFrameId,
): void {
  const cx = width / 2;
  const haloY = safeRect.y + Math.min(260, safeRect.height * 0.22);

  // Soft radiant halo behind header/headline
  ctx.save();
  const radial = ctx.createRadialGradient(cx, haloY, 24, cx, haloY, width * 0.56);
  radial.addColorStop(0, theme.haloColor);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Template-specific subtle background motif
  ctx.save();
  ctx.globalAlpha = ornamentStyle === 'candle-dove' ? 0.16 : 0.14;
  ctx.strokeStyle = theme.ornamentColor;
  ctx.fillStyle = theme.ornamentColor;

  if (ornamentStyle === 'rays' || ornamentStyle === 'vbs-sunburst' || ornamentStyle === 'cross-banner') {
    const rayCount = ornamentStyle === 'vbs-sunburst' ? 14 : 10;
    for (let i = 0; i < rayCount; i += 1) {
      const angle = (Math.PI * 2 * i) / rayCount - Math.PI / 2;
      ctx.lineWidth = ornamentStyle === 'cross-banner' ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 60, haloY + Math.sin(angle) * 60);
      ctx.lineTo(cx + Math.cos(angle) * 440, haloY + Math.sin(angle) * 440);
      ctx.stroke();
    }
  } else if (ornamentStyle === 'night-stars') {
    const starCoords: Array<[number, number, number]> = [
      [0.16, 0.14, 3.5],
      [0.24, 0.21, 2.5],
      [0.82, 0.15, 3.5],
      [0.74, 0.23, 2.5],
      [0.14, 0.38, 2.5],
      [0.86, 0.36, 3],
      [0.32, 0.11, 2],
      [0.68, 0.11, 2.2],
    ];
    for (const [rx, ry, sr] of starCoords) {
      ctx.beginPath();
      ctx.arc(width * rx, height * ry, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, haloY + 30, 210, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (ornamentStyle === 'home-arch' || ornamentStyle === 'scripture-scroll') {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, haloY + 40, 200, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, haloY + 40, 232, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
  } else if (ornamentStyle === 'garland') {
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, safeRect.y - 40, 260, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  } else if (ornamentStyle === 'candle-dove') {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, haloY, 150, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ornamentStyle === 'flame') {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, haloY - 120);
    ctx.quadraticCurveTo(cx + 80, haloY - 20, cx, haloY + 75);
    ctx.quadraticCurveTo(cx - 80, haloY - 20, cx, haloY - 120);
    ctx.stroke();
  }
  ctx.restore();

  drawOuterBorderFrame(ctx, width, height, safeRect, theme, borderFrame);
}

function drawSafeZoneOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  safeRect: SafeContentRect,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.fillRect(0, 0, width, safeRect.y);
  ctx.fillRect(0, safeRect.bottom, width, height - safeRect.bottom);
  ctx.fillRect(0, safeRect.y, safeRect.x, safeRect.height);
  ctx.fillRect(safeRect.right, safeRect.y, width - safeRect.right, safeRect.height);

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  if (typeof ctx.setLineDash === 'function') {
    ctx.setLineDash([14, 10]);
  }
  ctx.strokeRect(safeRect.x, safeRect.y, safeRect.width, safeRect.height);
  if (typeof ctx.setLineDash === 'function') {
    ctx.setLineDash([]);
  }

  ctx.font = buildCanvasFont(700, 22, '"Anek Telugu", "Noto Sans Telugu", sans-serif', 'వాట్సాప్');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const pillW = 470;
  const pillH = 38;
  const pillX = (width - pillW) / 2;
  const topPillY = Math.max(16, safeRect.y - pillH - 12);
  fillRoundedRect(ctx, pillX, topPillY, pillW, pillH, 19, 'rgba(15, 23, 42, 0.88)', '#F59E0B', 1.5);
  ctx.fillStyle = '#FDE68A';
  ctx.fillText('వాట్సాప్ సేఫ్ జోన్ • Top Safe Margin', width / 2, topPillY + pillH / 2);

  const botPillY = Math.min(height - pillH - 16, safeRect.bottom + 12);
  fillRoundedRect(ctx, pillX, botPillY, pillW, pillH, 19, 'rgba(15, 23, 42, 0.88)', '#F59E0B', 1.5);
  ctx.fillStyle = '#FDE68A';
  ctx.fillText('సేఫ్ జోన్ క్రింది భాగం • Bottom Safe Margin', width / 2, botPillY + pillH / 2);
  ctx.restore();
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle: string,
  strokeStyle?: string,
  lineWidth = 1.5,
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawChurchLogo(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  cx: number,
  cy: number,
  size: number,
  ringColor: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.clip();
  drawImageCover(ctx, logoImg, cx - size / 2, cy - size / 2, size, size, 0.5);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFramedPortrait(
  ctx: CanvasRenderingContext2D,
  portraitImg: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  style: PhotoFrameStyle,
  ringColor: string,
  activeFilter: ResolvedPosterFilter,
): void {
  const effectiveStyle: PhotoFrameStyle = style === 'none' ? 'rounded' : style;
  const { width, height } = getPortraitBoxDimensions(size, effectiveStyle);

  if (effectiveStyle === 'polaroid') {
    const pad = Math.max(10, Math.round(width * 0.08));
    const bottomLip = Math.max(26, Math.round(height * 0.21));
    const photoW = width - pad * 2;
    const photoH = height - pad - bottomLip;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    drawRoundedRectPath(ctx, x, y, width, height, 10);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, x + pad, y + pad, photoW, photoH, 4);
    ctx.clip();
    if (activeFilter.cssFilter !== 'none') {
      setContextFilterSafely(ctx, activeFilter.cssFilter);
    }
    drawImageCover(ctx, portraitImg, x + pad, y + pad, photoW, photoH, 0.28);
    setContextFilterSafely(ctx, 'none');
    if (activeFilter.grayscale > 0.35) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.16)';
      ctx.fillRect(x + pad, y + pad, photoW, photoH);
    }
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, x, y, width, height, 10);
    ctx.strokeStyle = ringColor;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Subtle accent divider line inside the Polaroid bottom margin
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + width * 0.34, y + height - bottomLip * 0.5);
    ctx.lineTo(x + width * 0.66, y + height - bottomLip * 0.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  drawPortraitShapePath(ctx, x, y, width, height, effectiveStyle);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawPortraitShapePath(ctx, x, y, width, height, effectiveStyle);
  ctx.clip();
  if (activeFilter.cssFilter !== 'none') {
    setContextFilterSafely(ctx, activeFilter.cssFilter);
  }
  drawImageCover(ctx, portraitImg, x, y, width, height, 0.28);
  setContextFilterSafely(ctx, 'none');
  if (activeFilter.grayscale > 0.35) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.16)';
    ctx.fillRect(x, y, width, height);
  }
  ctx.restore();

  ctx.save();
  drawPortraitShapePath(ctx, x, y, width, height, effectiveStyle);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = effectiveStyle === 'double-ring' ? 4 : 5;
  ctx.stroke();

  if (effectiveStyle === 'double-ring') {
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, Math.min(width, height) / 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

type LayoutDensity = 'spacious' | 'balanced' | 'compact';

function getLayoutDensity(safeHeight: number): LayoutDensity {
  if (safeHeight >= 1400) return 'spacious';
  if (safeHeight >= 1100) return 'balanced';
  return 'compact';
}

/**
 * Deterministically renders any PosterConfig onto a 1080px HTML5 Canvas with native Telugu Unicode
 * shaping, aspect-fill photo framing, high-contrast cards, and optional preview-only safe-zone guides.
 */
export async function renderPosterToCanvas(
  canvas: HTMLCanvasElement,
  config: PosterConfig,
  options?: RenderPosterOptions,
): Promise<void> {
  if (!options?.skipFontLoad) {
    await ensurePosterFontsLoaded(config.fontPairId);
  }

  const format = getExportFormat(config.formatId);
  const theme = getPosterTheme(config.themeId);
  const fontPair = getFontPair(config.fontPairId);
  const templateSpec = getPosterTemplate(config.templateId);

  canvas.width = format.width;
  canvas.height = format.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for poster rendering.');
  }

  if (typeof ctx.setTransform === 'function') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  const [bgImage, logoImg, portraitImg] = await Promise.all([
    loadImageElement(config.customBackgroundDataUrl),
    loadImageElement(config.fields.churchLogoDataUrl),
    config.fields.showPortrait && config.fields.portraitFrameStyle !== 'none'
      ? loadImageElement(config.fields.portraitDataUrl)
      : Promise.resolve(null),
  ]);

  const safeRect = getSafeContentRect(format);
  const density = getLayoutDensity(safeRect.height);
  const cx = format.width / 2;
  const { effects, activeFilter, borderFrame, designStyleId } = resolveVisualEffects(
    config,
    options?.now,
  );
  const isMinimalBold = designStyleId === 'minimal-bold-type';
  const isSplitHero = designStyleId === 'modern-split-hero';
  const isEditorialGlass = designStyleId === 'editorial-glass';
  const isFestiveRibbon = designStyleId === 'festive-ribbon';
  const heroAlign: CanvasTextAlign = isMinimalBold ? 'left' : 'center';
  const heroTextX = isMinimalBold ? safeRect.x + 28 : cx;

  // 1. Background, filter grading, backdrop scrim/blur, and outer border frame
  drawBackgroundLayer(ctx, format.width, format.height, theme, bgImage, effects, activeFilter);
  drawCulturalMotifs(
    ctx,
    format.width,
    format.height,
    safeRect,
    theme,
    templateSpec.ornamentStyle,
    borderFrame,
  );

  if (isEditorialGlass && borderFrame !== 'floating-glass') {
    const gx = Math.max(20, safeRect.x - 14);
    const gy = Math.max(20, safeRect.y - 12);
    const gw = Math.min(format.width - gx * 2, safeRect.width + 28);
    const gh = Math.min(format.height - gy * 2, safeRect.height + 24);
    const glassFill = theme.isLight ? 'rgba(255, 253, 248, 0.56)' : 'rgba(15, 23, 42, 0.44)';
    const glassStroke = theme.isLight
      ? 'rgba(180, 83, 9, 0.34)'
      : 'rgba(255, 255, 255, 0.24)';
    fillRoundedRect(ctx, gx, gy, gw, gh, 26, glassFill, glassStroke, 2);
  }

  const fields = config.fields;
  const hasVisiblePortrait = Boolean(
    fields.showPortrait && fields.portraitFrameStyle !== 'none' && portraitImg,
  );
  const isSermonTakeaway = config.templateId === 'sermon-takeaway';

  // Normalize user fields once upfront
  const churchNameTe = normalizePosterText(fields.churchNameTe).trim();
  const churchNameEn = normalizePosterText(fields.churchNameEn).trim();
  const eventBadgeLabel = normalizePosterText(
    fields.eventTitleEn.trim() || templateSpec.badgeTe,
  ).trim();
  const eventTitleTe = normalizePosterText(fields.eventTitleTe).trim() || templateSpec.nameTe;
  const subtitleTe = normalizePosterText(fields.subtitleTe).trim();
  const honorific = normalizePosterText(fields.speakerHonorific).trim();
  const speakerName = normalizePosterText(fields.speakerOrHonoreeName).trim();
  const dateTimeLabel = normalizePosterText(fields.dateTimeLabel).trim();
  const secondaryTimingLabel = normalizePosterText(fields.secondaryTimingLabel).trim();
  const venueOrAddress = normalizePosterText(fields.venueOrAddress).trim();
  const customNote = normalizePosterText(fields.customNote).trim();
  const contactPhone = normalizePosterText(fields.contactPhone).trim();
  const verseTextTe = normalizePosterText(fields.verse.textTe).trim();
  const verseTextEn = normalizePosterText(fields.verse.textEn).trim();
  const verseRefTe = normalizePosterText(fields.verse.referenceTe).trim();
  const verseRefEn = normalizePosterText(fields.verse.referenceEn).trim();
  const sermonPoints = fields.sermonPoints
    .map((p) => normalizePosterText(p).trim())
    .filter((p) => p.length > 0);
  const sermonApplication = normalizePosterText(fields.sermonApplication).trim();
  const footerCredit =
    config.showFooterCredit && config.footerCreditText.trim().length > 0
      ? normalizePosterText(config.footerCreditText).trim()
      : '';

  // 2. Measure layout blocks deterministically so everything stays inside safeRect
  const logoSize = density === 'spacious' ? 72 : density === 'balanced' ? 62 : 54;
  const churchHeaderWidth = isMinimalBold
    ? safeRect.width - (logoImg ? logoSize + 52 : 48)
    : logoImg
      ? safeRect.width - logoSize - 24
      : safeRect.width - 40;

  const churchTeBlock = fitTextBlock(ctx, {
    text: churchNameTe,
    fontFamily: fontPair.bodyFont,
    fontWeight: 700,
    maxWidth: churchHeaderWidth,
    maxLines: 1,
    startFontSize: density === 'spacious' ? 38 : density === 'balanced' ? 35 : 33,
    minFontSize: 32,
    role: 'detail',
  });

  const churchEnBlock = fitTextBlock(ctx, {
    text: churchNameEn.toUpperCase(),
    fontFamily: fontPair.bodyFont,
    fontWeight: 600,
    maxWidth: churchHeaderWidth,
    maxLines: 1,
    startFontSize: density === 'compact' ? 20 : 22,
    minFontSize: 18,
    role: 'caption',
  });

  const churchBlockHeight = Math.max(
    logoImg ? logoSize : 36,
    churchTeBlock.totalHeight + (churchEnBlock.lines.length > 0 ? churchEnBlock.totalHeight + 4 : 0),
  );

  const badgeHeight = density === 'compact' ? 40 : 44;
  const badgeBlock = fitTextBlock(ctx, {
    text: eventBadgeLabel,
    fontFamily: fontPair.bodyFont,
    fontWeight: 700,
    maxWidth: safeRect.width - 120,
    maxLines: 1,
    startFontSize: density === 'compact' ? 22 : 24,
    minFontSize: 18,
    role: 'caption',
  });

  const headlineMaxWidth = isMinimalBold
    ? safeRect.width - 48
    : isSplitHero
      ? safeRect.width - 36
      : safeRect.width - 20;
  const headlineStartSize = isMinimalBold
    ? density === 'spacious'
      ? 122
      : density === 'balanced'
        ? 104
        : 86
    : density === 'spacious'
      ? 116
      : density === 'balanced'
        ? 98
        : 84;

  const headlineBlock = fitTextBlock(ctx, {
    text: eventTitleTe,
    fontFamily: fontPair.displayFont,
    fontWeight: 700,
    maxWidth: headlineMaxWidth,
    maxLines: 2,
    startFontSize: headlineStartSize,
    minFontSize: 68,
    lineHeightMultiplier: 1.18,
    role: 'headline',
  });

  const subtitleBlock = fitTextBlock(ctx, {
    text: subtitleTe,
    fontFamily: fontPair.bodyFont,
    fontWeight: 600,
    maxWidth: isMinimalBold ? safeRect.width - 52 : safeRect.width - 36,
    maxLines: density === 'compact' ? 1 : 2,
    startFontSize: density === 'spacious' ? 38 : density === 'balanced' ? 35 : 33,
    minFontSize: 32,
    lineHeightMultiplier: 1.24,
    role: 'detail',
  });

  // Portrait & Speaker block measurements
  const portraitSize = hasVisiblePortrait
    ? density === 'spacious'
      ? 220
      : density === 'balanced'
        ? 176
        : 138
    : 0;
  const { width: portraitWidth, height: portraitHeight } = hasVisiblePortrait
    ? getPortraitBoxDimensions(portraitSize, fields.portraitFrameStyle)
    : { width: 0, height: 0 };
  const isCompactSideBySidePortrait = hasVisiblePortrait && density === 'compact';

  const speakerMaxWidth = isCompactSideBySidePortrait
    ? safeRect.width - portraitWidth - 76
    : safeRect.width - 72;

  const honorificBlock = fitTextBlock(ctx, {
    text: speakerName ? honorific : '',
    fontFamily: fontPair.bodyFont,
    fontWeight: 700,
    maxWidth: speakerMaxWidth,
    maxLines: 1,
    startFontSize: 28,
    minFontSize: 24,
    role: 'caption',
  });

  const speakerBlock = fitTextBlock(ctx, {
    text: speakerName,
    fontFamily: fontPair.bodyFont,
    fontWeight: 700,
    maxWidth: speakerMaxWidth,
    maxLines: 2,
    startFontSize: density === 'spacious' ? 40 : density === 'balanced' ? 36 : 34,
    minFontSize: 32,
    lineHeightMultiplier: 1.2,
    role: 'detail',
  });

  const speakerTextHeight =
    speakerBlock.lines.length > 0
      ? (honorificBlock.lines.length > 0 ? honorificBlock.totalHeight + 4 : 0) +
        speakerBlock.totalHeight
      : 0;

  let portraitSectionHeight = 0;
  if (hasVisiblePortrait) {
    if (isCompactSideBySidePortrait) {
      portraitSectionHeight = Math.max(portraitHeight, speakerTextHeight + 16);
    } else {
      portraitSectionHeight =
        portraitHeight + (speakerTextHeight > 0 ? speakerTextHeight + 14 : 0);
    }
  } else if (speakerTextHeight > 0) {
    portraitSectionHeight = speakerTextHeight + 22;
  }

  // Body Section (Sermon Takeaway vs Standard Event Details)
  const cardPadX = 34;
  const cardPadY = density === 'spacious' ? 28 : density === 'balanced' ? 22 : 18;
  const cardContentWidth = safeRect.width - cardPadX * 2;

  const sermonPointBlocks: FittedTextBlock[] = [];
  let sermonAppBlock: FittedTextBlock | null = null;
  let primaryTimingBlock: FittedTextBlock | null = null;
  let secondaryTimingBlock: FittedTextBlock | null = null;
  let venueBlock: FittedTextBlock | null = null;
  let noteBlock: FittedTextBlock | null = null;
  let bodyCardHeight = 0;

  if (isSermonTakeaway) {
    const pointStart = density === 'spacious' ? 36 : 34;
    const pointMaxLines = density === 'compact' ? 2 : 3;
    for (const point of sermonPoints) {
      const block = fitTextBlock(ctx, {
        text: point,
        fontFamily: fontPair.bodyFont,
        fontWeight: 600,
        maxWidth: cardContentWidth - 26,
        maxLines: pointMaxLines,
        startFontSize: pointStart,
        minFontSize: 32,
        lineHeightMultiplier: 1.24,
        role: 'detail',
      });
      sermonPointBlocks.push(block);
    }

    if (sermonApplication) {
      sermonAppBlock = fitTextBlock(ctx, {
        text: sermonApplication,
        fontFamily: fontPair.bodyFont,
        fontWeight: 700,
        maxWidth: cardContentWidth - 28,
        maxLines: density === 'compact' ? 2 : 3,
        startFontSize: 34,
        minFontSize: 32,
        lineHeightMultiplier: 1.24,
        role: 'detail',
      });
    }

    const rowGap = density === 'spacious' ? 16 : 12;
    const pointsHeight = sermonPointBlocks.reduce((sum, b, idx) => {
      return sum + b.totalHeight + (idx > 0 ? rowGap : 0);
    }, 0);
    const appBoxHeight = sermonAppBlock ? sermonAppBlock.totalHeight + 26 + rowGap : 0;
    bodyCardHeight =
      sermonPointBlocks.length > 0 || sermonAppBlock
        ? cardPadY * 2 + pointsHeight + appBoxHeight
        : 0;
  } else {
    const detailRowGap = density === 'spacious' ? 14 : 10;
    if (dateTimeLabel) {
      primaryTimingBlock = fitTextBlock(ctx, {
        text: dateTimeLabel,
        fontFamily: fontPair.bodyFont,
        fontWeight: 700,
        maxWidth: cardContentWidth - 46,
        maxLines: 2,
        startFontSize: density === 'spacious' ? 40 : density === 'balanced' ? 36 : 34,
        minFontSize: 32,
        lineHeightMultiplier: 1.22,
        role: 'detail',
      });
    }
    if (secondaryTimingLabel) {
      secondaryTimingBlock = fitTextBlock(ctx, {
        text: secondaryTimingLabel,
        fontFamily: fontPair.bodyFont,
        fontWeight: 500,
        maxWidth: cardContentWidth - 46,
        maxLines: density === 'compact' ? 1 : 2,
        startFontSize: density === 'spacious' ? 35 : 33,
        minFontSize: 32,
        lineHeightMultiplier: 1.22,
        role: 'detail',
      });
    }
    if (venueOrAddress) {
      venueBlock = fitTextBlock(ctx, {
        text: venueOrAddress,
        fontFamily: fontPair.bodyFont,
        fontWeight: 600,
        maxWidth: cardContentWidth - 46,
        maxLines: 2,
        startFontSize: density === 'spacious' ? 36 : 33,
        minFontSize: 32,
        lineHeightMultiplier: 1.22,
        role: 'detail',
      });
    }
    if (customNote) {
      noteBlock = fitTextBlock(ctx, {
        text: customNote,
        fontFamily: fontPair.bodyFont,
        fontWeight: 600,
        maxWidth: cardContentWidth - 20,
        maxLines: density === 'compact' ? 1 : 2,
        startFontSize: density === 'spacious' ? 34 : 32,
        minFontSize: 32,
        lineHeightMultiplier: 1.22,
        role: 'detail',
      });
    }

    const detailBlocks = [primaryTimingBlock, secondaryTimingBlock, venueBlock, noteBlock].filter(
      (b): b is FittedTextBlock => Boolean(b && b.lines.length > 0),
    );
    if (detailBlocks.length > 0) {
      bodyCardHeight =
        cardPadY * 2 +
        detailBlocks.reduce(
          (sum, b, idx) => sum + b.totalHeight + (idx > 0 ? detailRowGap : 0),
          0,
        );
    }
  }

  // Verse Card
  const versePadY = density === 'spacious' ? 24 : density === 'balanced' ? 18 : 14;
  const verseTeBlock = fitTextBlock(ctx, {
    text: formatVerseDisplayText(verseTextTe, '“', '”'),
    fontFamily: fontPair.verseFont,
    fontWeight: 600,
    maxWidth: cardContentWidth - 16,
    maxLines: density === 'spacious' ? 4 : density === 'balanced' ? 3 : 2,
    startFontSize: density === 'spacious' ? 40 : density === 'balanced' ? 36 : 33,
    minFontSize: 32,
    lineHeightMultiplier: 1.28,
    role: 'verse',
  });

  const verseEnBlock =
    fields.showEnglishVerse && verseTextEn
      ? fitTextBlock(ctx, {
          text: formatVerseDisplayText(verseTextEn, '"', '"'),
          fontFamily: fontPair.bodyFont,
          fontWeight: 500,
          maxWidth: cardContentWidth - 24,
          maxLines: density === 'compact' ? 1 : 2,
          startFontSize: 25,
          minFontSize: 22,
          lineHeightMultiplier: 1.26,
          role: 'caption',
        })
      : null;

  const verseRefFormatted = verseRefTe
    ? `— ${verseRefTe}${fields.showEnglishVerse && verseRefEn ? ` (${verseRefEn})` : ''}`
    : verseRefEn
      ? `— ${verseRefEn}`
      : '';

  const verseRefBlock = fitTextBlock(ctx, {
    text: verseRefFormatted,
    fontFamily: fontPair.bodyFont,
    fontWeight: 700,
    maxWidth: cardContentWidth - 20,
    maxLines: 1,
    startFontSize: density === 'compact' ? 32 : 34,
    minFontSize: 32,
    role: 'verse',
  });

  const hasVerseCard =
    verseTeBlock.lines.length > 0 || verseRefBlock.lines.length > 0;
  const verseCardHeight = hasVerseCard
    ? versePadY * 2 +
      verseTeBlock.totalHeight +
      (verseEnBlock && verseEnBlock.lines.length > 0 ? verseEnBlock.totalHeight + 8 : 0) +
      (verseRefBlock.lines.length > 0 ? verseRefBlock.totalHeight + 10 : 0)
    : 0;

  // Footer contact + optional credit
  const contactBlock = fitTextBlock(ctx, {
    text: contactPhone,
    fontFamily: fontPair.bodyFont,
    fontWeight: 700,
    maxWidth: safeRect.width - 120,
    maxLines: 1,
    startFontSize: density === 'compact' ? 32 : 34,
    minFontSize: 32,
    role: 'detail',
  });

  const footerCreditHeight = footerCredit ? 24 : 0;
  const contactHeight = contactBlock.lines.length > 0 ? Math.max(46, contactBlock.totalHeight + 10) : 0;

  // Assemble vertical section list and ensure everything stays strictly inside safeRect
  const computeSections = (
    cHeight: number,
    hHeight: number,
    pHeight: number,
    bHeight: number,
    vHeight: number,
  ) =>
    [
      { id: 'church', height: cHeight },
      { id: 'badge', height: badgeBlock.lines.length > 0 ? badgeHeight : 0 },
      { id: 'headline', height: hHeight },
      { id: 'subtitle', height: subtitleBlock.totalHeight },
      { id: 'portrait', height: pHeight },
      { id: 'bodyCard', height: bHeight },
      { id: 'verseCard', height: vHeight },
      { id: 'contact', height: contactHeight },
    ].filter((s) => s.height > 0);

  let effectiveHeadlineBlock = headlineBlock;
  let effectivePortraitSize = portraitSize;
  let effectivePortraitWidth = portraitWidth;
  let effectivePortraitHeight = portraitHeight;
  let effectivePortraitSectionHeight = portraitSectionHeight;
  let effectiveCardPadY = cardPadY;
  let effectiveBodyCardHeight = bodyCardHeight;
  let effectiveVersePadY = versePadY;
  let effectiveVerseCardHeight = verseCardHeight;

  const usableHeight = safeRect.height - (footerCreditHeight > 0 ? footerCreditHeight + 6 : 0);
  let sections = computeSections(
    churchBlockHeight,
    effectiveHeadlineBlock.totalHeight,
    effectivePortraitSectionHeight,
    effectiveBodyCardHeight,
    effectiveVerseCardHeight,
  );
  let sumSectionHeights = sections.reduce((acc, s) => acc + s.height, 0);
  let gapCount = Math.max(1, sections.length - 1);
  const minRequiredGap = 6;

  if (sumSectionHeights + minRequiredGap * gapCount > usableHeight) {
    // 1. Tighten card vertical padding first
    if (effectiveBodyCardHeight > 0 && effectiveCardPadY > 12) {
      const saved = (effectiveCardPadY - 12) * 2;
      effectiveCardPadY = 12;
      effectiveBodyCardHeight = Math.max(0, effectiveBodyCardHeight - saved);
    }
    if (effectiveVerseCardHeight > 0 && effectiveVersePadY > 10) {
      const saved = (effectiveVersePadY - 10) * 2;
      effectiveVersePadY = 10;
      effectiveVerseCardHeight = Math.max(0, effectiveVerseCardHeight - saved);
    }

    // 2. Proportionally scale down portrait frame slightly if present
    if (hasVisiblePortrait) {
      effectivePortraitSize = Math.max(108, Math.round(portraitSize * 0.8));
      const scaledDims = getPortraitBoxDimensions(effectivePortraitSize, fields.portraitFrameStyle);
      effectivePortraitWidth = scaledDims.width;
      effectivePortraitHeight = scaledDims.height;
      effectivePortraitSectionHeight = isCompactSideBySidePortrait
        ? Math.max(effectivePortraitHeight, speakerTextHeight + 12)
        : effectivePortraitHeight + (speakerTextHeight > 0 ? speakerTextHeight + 12 : 0);
    }

    // 3. Step headline down gently toward 68px floor if multi-line headline pushed height
    if (effectiveHeadlineBlock.fontSize > 68) {
      const targetHeadlineSize = Math.max(68, effectiveHeadlineBlock.fontSize - 14);
      effectiveHeadlineBlock = fitTextBlock(ctx, {
        text: eventTitleTe,
        fontFamily: fontPair.displayFont,
        fontWeight: 700,
        maxWidth: headlineMaxWidth,
        maxLines: 2,
        startFontSize: targetHeadlineSize,
        minFontSize: 68,
        lineHeightMultiplier: 1.16,
        role: 'headline',
      });
    }

    sections = computeSections(
      churchBlockHeight,
      effectiveHeadlineBlock.totalHeight,
      effectivePortraitSectionHeight,
      effectiveBodyCardHeight,
      effectiveVerseCardHeight,
    );
    sumSectionHeights = sections.reduce((acc, s) => acc + s.height, 0);
    gapCount = Math.max(1, sections.length - 1);
  }

  const remainingSlack = Math.max(0, usableHeight - sumSectionHeights);
  const maxGap = density === 'spacious' ? 30 : density === 'balanced' ? 22 : 14;
  const minGap = remainingSlack < minRequiredGap * gapCount ? Math.floor(remainingSlack / gapCount) : minRequiredGap;
  const gap = Math.max(0, Math.min(maxGap, Math.floor(remainingSlack / (gapCount + 1))));
  const effectiveGap = Math.max(minGap, gap);

  const totalBlockHeight = sumSectionHeights + effectiveGap * gapCount;
  let cursorY = safeRect.y + Math.max(0, Math.floor((usableHeight - totalBlockHeight) / 2));

  // Design-Style structural backdrop accents behind hero section
  const heroSectionSpan =
    (churchBlockHeight > 0 ? churchBlockHeight + effectiveGap : 0) +
    (badgeBlock.lines.length > 0 ? badgeHeight + effectiveGap : 0) +
    effectiveHeadlineBlock.totalHeight +
    (subtitleBlock.lines.length > 0 ? effectiveGap + subtitleBlock.totalHeight : 0);

  if (isSplitHero && heroSectionSpan > 0) {
    const heroBandX = safeRect.x;
    const heroBandY = Math.max(safeRect.y - 10, cursorY - 12);
    const heroBandH = heroSectionSpan + 24;
    fillRoundedRect(
      ctx,
      heroBandX,
      heroBandY,
      safeRect.width,
      heroBandH,
      20,
      theme.cardSurface,
      theme.borderAccent,
      2,
    );
    fillRoundedRect(ctx, heroBandX, heroBandY, safeRect.width, 7, 4, theme.badgeBg);
  } else if (isMinimalBold && heroSectionSpan > 0) {
    ctx.save();
    ctx.fillStyle = theme.ornamentColor;
    drawRoundedRectPath(ctx, safeRect.x + 6, cursorY + 4, 8, Math.max(40, heroSectionSpan - 8), 4);
    ctx.fill();
    ctx.restore();
  } else if (isFestiveRibbon && heroSectionSpan > 0) {
    drawFourPointSparkle(ctx, safeRect.x + 26, cursorY + 26, 11, theme.ornamentColor);
    drawFourPointSparkle(ctx, safeRect.right - 26, cursorY + 26, 11, theme.ornamentColor);
    drawFourPointSparkle(ctx, safeRect.x + 48, cursorY + heroSectionSpan - 12, 8, theme.accentText);
    drawFourPointSparkle(ctx, safeRect.right - 48, cursorY + heroSectionSpan - 12, 8, theme.accentText);
  }

  // 3. Paint every section sequentially inside safeRect
  // 3a. Church Header
  if (churchBlockHeight > 0) {
    if (isMinimalBold) {
      if (logoImg) {
        drawChurchLogo(
          ctx,
          logoImg,
          safeRect.x + 28 + logoSize / 2,
          cursorY + churchBlockHeight / 2,
          logoSize,
          theme.borderAccent,
        );
        const textLeftX = safeRect.x + 28 + logoSize + 18;
        const textStackHeight =
          churchTeBlock.totalHeight +
          (churchEnBlock.lines.length > 0 ? churchEnBlock.totalHeight + 4 : 0);
        const textY = cursorY + Math.max(0, (churchBlockHeight - textStackHeight) / 2);
        drawTextLines(ctx, churchTeBlock, textLeftX, textY, theme.primaryText, 'left');
        if (churchEnBlock.lines.length > 0) {
          drawTextLines(
            ctx,
            churchEnBlock,
            textLeftX,
            textY + churchTeBlock.totalHeight + 4,
            theme.accentText,
            'left',
          );
        }
      } else {
        drawTextLines(ctx, churchTeBlock, heroTextX, cursorY + 4, theme.primaryText, 'left');
        if (churchEnBlock.lines.length > 0) {
          drawTextLines(
            ctx,
            churchEnBlock,
            heroTextX,
            cursorY + 4 + churchTeBlock.totalHeight + 2,
            theme.accentText,
            'left',
          );
        }
      }
    } else if (logoImg) {
      const textWidthEst = Math.max(
        churchTeBlock.lines[0]
          ? (() => {
              ctx.save();
              ctx.font = churchTeBlock.fontString;
              const w = ctx.measureText(churchTeBlock.lines[0]).width;
              ctx.restore();
              return w;
            })()
          : 0,
        240,
      );
      const headerGroupWidth = Math.min(safeRect.width, logoSize + 18 + textWidthEst);
      const startX = cx - headerGroupWidth / 2;
      drawChurchLogo(
        ctx,
        logoImg,
        startX + logoSize / 2,
        cursorY + churchBlockHeight / 2,
        logoSize,
        theme.borderAccent,
      );
      const textCenterX = startX + logoSize + 18 + (headerGroupWidth - logoSize - 18) / 2;
      const textStackHeight =
        churchTeBlock.totalHeight +
        (churchEnBlock.lines.length > 0 ? churchEnBlock.totalHeight + 4 : 0);
      const textY = cursorY + Math.max(0, (churchBlockHeight - textStackHeight) / 2);
      drawTextLines(ctx, churchTeBlock, textCenterX, textY, theme.primaryText, 'center');
      if (churchEnBlock.lines.length > 0) {
        drawTextLines(
          ctx,
          churchEnBlock,
          textCenterX,
          textY + churchTeBlock.totalHeight + 4,
          theme.accentText,
          'center',
        );
      }
    } else {
      drawCrossEmblem(ctx, cx, cursorY - 6, 16, theme.ornamentColor);
      drawTextLines(ctx, churchTeBlock, cx, cursorY + 8, theme.primaryText, 'center');
      if (churchEnBlock.lines.length > 0) {
        drawTextLines(
          ctx,
          churchEnBlock,
          cx,
          cursorY + 8 + churchTeBlock.totalHeight + 2,
          theme.accentText,
          'center',
        );
      }
    }
    cursorY += churchBlockHeight + effectiveGap;
  }

  // 3b. Event Category Badge Pill
  if (badgeBlock.lines.length > 0) {
    ctx.save();
    ctx.font = badgeBlock.fontString;
    const textW = ctx.measureText(badgeBlock.lines[0]).width;
    ctx.restore();
    const pillW = Math.min(safeRect.width - 64, Math.max(220, textW + 56));
    const pillX = isMinimalBold ? heroTextX : cx - pillW / 2;
    if (isFestiveRibbon) {
      drawFestiveRibbonBanner(
        ctx,
        cx,
        cursorY,
        pillW,
        badgeHeight,
        theme.badgeBg,
        theme.ornamentColor,
      );
    } else {
      fillRoundedRect(
        ctx,
        pillX,
        cursorY,
        pillW,
        badgeHeight,
        isMinimalBold ? 8 : badgeHeight / 2,
        theme.badgeBg,
      );
    }
    drawTextLines(
      ctx,
      badgeBlock,
      isMinimalBold ? pillX + 24 : cx,
      cursorY + Math.max(4, Math.floor((badgeHeight - badgeBlock.fontSize) / 2) - 1),
      theme.badgeText,
      heroAlign,
    );
    cursorY += badgeHeight + effectiveGap;
  }

  // 3c. Hero Telugu Headline
  if (effectiveHeadlineBlock.lines.length > 0) {
    const shadow = theme.isLight ? 'rgba(124, 45, 18, 0.14)' : 'rgba(0, 0, 0, 0.45)';
    drawTextLines(
      ctx,
      effectiveHeadlineBlock,
      heroTextX,
      cursorY,
      theme.headlineText,
      heroAlign,
      shadow,
    );
    cursorY += effectiveHeadlineBlock.totalHeight + effectiveGap;
  }

  // 3d. Subtitle
  if (subtitleBlock.lines.length > 0) {
    drawTextLines(ctx, subtitleBlock, heroTextX, cursorY, theme.secondaryText, heroAlign);
    cursorY += subtitleBlock.totalHeight + effectiveGap;
  }

  // 3e. Portrait & Speaker/Honoree Nameplate
  if (effectivePortraitSectionHeight > 0) {
    if (hasVisiblePortrait && portraitImg) {
      if (isCompactSideBySidePortrait) {
        const groupGap = 24;
        const innerW = safeRect.width - 36;
        const portraitX = safeRect.x + 28;
        const portraitY =
          cursorY + Math.max(0, (effectivePortraitSectionHeight - effectivePortraitHeight) / 2);
        drawFramedPortrait(
          ctx,
          portraitImg,
          portraitX,
          portraitY,
          effectivePortraitSize,
          fields.portraitFrameStyle,
          theme.portraitRing,
          activeFilter,
        );

        const textX = portraitX + effectivePortraitWidth + groupGap;
        const boxW = innerW - effectivePortraitWidth - groupGap;
        const boxY = cursorY + Math.max(0, (effectivePortraitSectionHeight - speakerTextHeight) / 2);
        const textCenterX = textX + boxW / 2;

        if (honorificBlock.lines.length > 0) {
          drawTextLines(ctx, honorificBlock, textCenterX, boxY, theme.accentText, 'center');
        }
        if (speakerBlock.lines.length > 0) {
          drawTextLines(
            ctx,
            speakerBlock,
            textCenterX,
            boxY + (honorificBlock.lines.length > 0 ? honorificBlock.totalHeight + 4 : 0),
            theme.primaryText,
            'center',
          );
        }
      } else {
        const portraitX = cx - effectivePortraitWidth / 2;
        drawFramedPortrait(
          ctx,
          portraitImg,
          portraitX,
          cursorY,
          effectivePortraitSize,
          fields.portraitFrameStyle,
          theme.portraitRing,
          activeFilter,
        );
        let textY = cursorY + effectivePortraitHeight + 12;
        if (honorificBlock.lines.length > 0) {
          drawTextLines(ctx, honorificBlock, cx, textY, theme.accentText, 'center');
          textY += honorificBlock.totalHeight + 4;
        }
        if (speakerBlock.lines.length > 0) {
          drawTextLines(ctx, speakerBlock, cx, textY, theme.primaryText, 'center');
        }
      }
    } else if (speakerTextHeight > 0) {
      // Cleanly omit portrait frame and reallocate space as an elevated nameplate card
      const plateW = Math.min(safeRect.width - 40, Math.max(460, speakerMaxWidth * 0.85));
      const plateX = cx - plateW / 2;
      fillRoundedRect(
        ctx,
        plateX,
        cursorY,
        plateW,
        effectivePortraitSectionHeight,
        18,
        theme.cardSurface,
        theme.cardBorder,
        1.5,
      );
      let textY = cursorY + 11;
      if (honorificBlock.lines.length > 0) {
        drawTextLines(ctx, honorificBlock, cx, textY, theme.accentText, 'center');
        textY += honorificBlock.totalHeight + 4;
      }
      if (speakerBlock.lines.length > 0) {
        drawTextLines(ctx, speakerBlock, cx, textY, theme.primaryText, 'center');
      }
    }
    cursorY += effectivePortraitSectionHeight + effectiveGap;
  }

  // 3f. Body Card (Sermon Takeaway 3-point card OR Event Details card)
  if (effectiveBodyCardHeight > 0) {
    if (isMinimalBold) {
      // Unboxed editorial details block with sleek top & bottom rules
      ctx.save();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(safeRect.x + 8, cursorY);
      ctx.lineTo(safeRect.right - 8, cursorY);
      ctx.moveTo(safeRect.x + 8, cursorY + effectiveBodyCardHeight);
      ctx.lineTo(safeRect.right - 8, cursorY + effectiveBodyCardHeight);
      ctx.stroke();
      ctx.restore();
    } else {
      const cardRadius = isSplitHero ? 14 : isEditorialGlass ? 18 : 24;
      fillRoundedRect(
        ctx,
        safeRect.x,
        cursorY,
        safeRect.width,
        effectiveBodyCardHeight,
        cardRadius,
        theme.cardSurface,
        theme.cardBorder,
        2,
      );
      if (isSplitHero) {
        fillRoundedRect(
          ctx,
          safeRect.x,
          cursorY + 14,
          7,
          Math.max(24, effectiveBodyCardHeight - 28),
          4,
          theme.badgeBg,
        );
      }
    }

    let innerY = cursorY + effectiveCardPadY;
    if (isSermonTakeaway) {
      const rowGap = density === 'spacious' ? 16 : 12;
      const pointLeftX = safeRect.x + cardPadX + 24;
      for (let idx = 0; idx < sermonPointBlocks.length; idx += 1) {
        const pBlock = sermonPointBlocks[idx];
        const firstLine = pBlock.lines[0] ?? '';
        const hasLeadingNumber = /^\d+[.)]/.test(firstLine);

        if (hasLeadingNumber) {
          // Subtle golden diamond accent beside already-numbered point
          ctx.save();
          ctx.fillStyle = theme.accentText;
          ctx.beginPath();
          ctx.arc(safeRect.x + cardPadX + 8, innerY + pBlock.fontSize * 0.52, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // Numbered circular badge for unnumbered points
          const badgeR = 14;
          const bCx = safeRect.x + cardPadX + 8;
          const bCy = innerY + pBlock.fontSize * 0.52;
          ctx.save();
          ctx.fillStyle = theme.badgeBg;
          ctx.beginPath();
          ctx.arc(bCx, bCy, badgeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = buildCanvasFont(700, 19, fontPair.bodyFont);
          ctx.fillStyle = theme.badgeText;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(idx + 1), bCx, bCy);
          ctx.restore();
        }

        drawTextLines(ctx, pBlock, pointLeftX, innerY, theme.primaryText, 'left');
        innerY += pBlock.totalHeight + rowGap;
      }

      if (sermonAppBlock && sermonAppBlock.lines.length > 0) {
        const appBoxH = sermonAppBlock.totalHeight + 24;
        fillRoundedRect(
          ctx,
          safeRect.x + cardPadX,
          innerY,
          cardContentWidth,
          appBoxH,
          16,
          theme.verseSurface,
          theme.verseBorder,
          1.5,
        );
        drawTextLines(
          ctx,
          sermonAppBlock,
          cx,
          innerY + 12,
          theme.verseReferenceText,
          'center',
        );
      }
    } else {
      const detailRowGap = density === 'spacious' ? 14 : 10;
      if (primaryTimingBlock && primaryTimingBlock.lines.length > 0) {
        const iconY = innerY + primaryTimingBlock.fontSize * 0.52;
        drawClockIcon(ctx, safeRect.x + cardPadX + 16, iconY, 13, theme.accentText);
        drawTextLines(
          ctx,
          primaryTimingBlock,
          safeRect.x + cardPadX + 42,
          innerY,
          theme.primaryText,
          'left',
        );
        innerY += primaryTimingBlock.totalHeight + detailRowGap;
      }

      if (secondaryTimingBlock && secondaryTimingBlock.lines.length > 0) {
        drawTextLines(
          ctx,
          secondaryTimingBlock,
          safeRect.x + cardPadX + 42,
          innerY,
          theme.secondaryText,
          'left',
        );
        innerY += secondaryTimingBlock.totalHeight + detailRowGap;
      }

      if (venueBlock && venueBlock.lines.length > 0) {
        const iconY = innerY + venueBlock.fontSize * 0.52;
        drawLocationPinIcon(ctx, safeRect.x + cardPadX + 16, iconY, 13, theme.accentText);
        drawTextLines(
          ctx,
          venueBlock,
          safeRect.x + cardPadX + 42,
          innerY,
          theme.primaryText,
          'left',
        );
        innerY += venueBlock.totalHeight + detailRowGap;
      }

      if (noteBlock && noteBlock.lines.length > 0) {
        drawTextLines(ctx, noteBlock, cx, innerY, theme.accentText, 'center');
      }
    }

    cursorY += effectiveBodyCardHeight + effectiveGap;
  }

  // 3g. Highlighted Bible Verse Card
  if (hasVerseCard) {
    const verseRadius = isSplitHero ? 14 : isMinimalBold ? 12 : 22;
    fillRoundedRect(
      ctx,
      safeRect.x,
      cursorY,
      safeRect.width,
      effectiveVerseCardHeight,
      verseRadius,
      theme.verseSurface,
      theme.verseBorder,
      isMinimalBold ? 1 : 2,
    );
    if (isMinimalBold || isSplitHero) {
      fillRoundedRect(
        ctx,
        safeRect.x,
        cursorY + 12,
        6,
        Math.max(24, effectiveVerseCardHeight - 24),
        3,
        theme.verseBorder,
      );
    }

    let vY = cursorY + effectiveVersePadY;
    if (verseTeBlock.lines.length > 0) {
      drawTextLines(ctx, verseTeBlock, cx, vY, theme.verseText, 'center');
      vY += verseTeBlock.totalHeight + 8;
    }
    if (verseEnBlock && verseEnBlock.lines.length > 0) {
      drawTextLines(ctx, verseEnBlock, cx, vY, theme.verseSecondaryText, 'center');
      vY += verseEnBlock.totalHeight + 8;
    }
    if (verseRefBlock.lines.length > 0) {
      drawTextLines(ctx, verseRefBlock, cx, vY, theme.verseReferenceText, 'center');
    }

    cursorY += effectiveVerseCardHeight + effectiveGap;
  }

  // 3h. Bottom Contact Strip
  if (contactHeight > 0 && contactBlock.lines.length > 0) {
    ctx.save();
    ctx.font = contactBlock.fontString;
    const phoneW = ctx.measureText(contactBlock.lines[0]).width;
    ctx.restore();

    const stripW = Math.min(safeRect.width, phoneW + 84);
    const stripX = cx - stripW / 2;
    fillRoundedRect(
      ctx,
      stripX,
      cursorY,
      stripW,
      contactHeight,
      contactHeight / 2,
      theme.cardSurface,
      theme.cardBorder,
      1.5,
    );

    const iconX = cx - phoneW / 2 - 14;
    const iconY = cursorY + contactHeight / 2;
    drawPhoneIcon(ctx, iconX, iconY, 12, theme.accentText);
    drawTextLines(
      ctx,
      contactBlock,
      cx + 12,
      cursorY + Math.max(4, Math.floor((contactHeight - contactBlock.fontSize) / 2) - 1),
      theme.primaryText,
      'center',
    );
  }

  // 3i. Optional Removable Footer Credit (never shown for Condolence by default)
  if (footerCredit) {
    const creditBlock = fitTextBlock(ctx, {
      text: footerCredit,
      fontFamily: fontPair.bodyFont,
      fontWeight: 500,
      maxWidth: safeRect.width,
      maxLines: 1,
      startFontSize: 18,
      minFontSize: 16,
      role: 'caption',
    });
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawTextLines(
      ctx,
      creditBlock,
      cx,
      safeRect.bottom - creditBlock.totalHeight - 2,
      theme.mutedText,
      'center',
    );
    ctx.restore();
  }

  // 4. Preview-Only Safe-Zone Guide Overlay (strictly excluded from final exported image)
  if (options?.previewMode && config.showSafeZones) {
    drawSafeZoneOverlay(ctx, format.width, format.height, safeRect);
  }
}
