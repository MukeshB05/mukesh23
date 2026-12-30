import { applyPalette, GIFEncoder, quantize } from 'gifenc';

export type ExportFormat = 'png' | 'jpg' | 'gif';

export interface CapturedScreenshots {
  desktop: HTMLImageElement;
  tablet: HTMLImageElement;
  mobile: HTMLImageElement;
  landscape: boolean;
}

interface MicrolinkResponse {
  status?: string;
  data?: {
    screenshot?: {
      url?: string;
    };
  };
  message?: string;
}

const FONT_STACK = "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

function buildSafeFilename(rawUrl: string, suffix: string, ext: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '').replace(/[^a-zA-Z0-9-]+/g, '-');
    return `${host || 'website'}-${suffix}.${ext}`;
  } catch {
    return `website-${suffix}.${ext}`;
  }
}

function downloadBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

function loadCorsImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    let parsed: URL;
    try {
      parsed = new URL(src);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        reject(new Error('Invalid screenshot URL protocol.'));
        return;
      }
    } catch {
      reject(new Error('Invalid screenshot URL returned.'));
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load captured screenshot image.'));
    img.src = parsed.toString();
  });
}

async function fetchMicrolinkScreenshot(
  targetUrl: string,
  width: number,
  height: number,
  isMobile: boolean
): Promise<HTMLImageElement> {
  const params = new URLSearchParams({
    url: targetUrl,
    screenshot: 'true',
    meta: 'false',
    'viewport.width': String(width),
    'viewport.height': String(height)
  });
  if (isMobile) {
    params.set('viewport.isMobile', 'true');
  }

  const endpoint = `https://api.microlink.io/?${params.toString()}`;
  const response = await fetch(endpoint, { method: 'GET' });

  if (response.status === 429) {
    throw new Error('Screenshot rate limit reached — please wait a minute and try again.');
  }

  const payload = (await response.json().catch(() => null)) as MicrolinkResponse | null;
  const screenshotUrl = payload?.data?.screenshot?.url;

  if (!response.ok || payload?.status !== 'success' || !screenshotUrl) {
    throw new Error(
      payload?.message || 'Unable to capture a screenshot for this website right now.'
    );
  }

  return loadCorsImage(screenshotUrl);
}

export async function captureAllDeviceScreenshots(
  url: string,
  landscape: boolean,
  cache: Map<string, CapturedScreenshots>,
  onProgress?: (msg: string) => void
): Promise<CapturedScreenshots> {
  const cacheKey = `${url}|${landscape ? 'L' : 'P'}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const tabletW = landscape ? 820 : 1180;
  const tabletH = landscape ? 1180 : 820;
  const phoneW = landscape ? 844 : 390;
  const phoneH = landscape ? 390 : 844;

  // Reuse one 16:9 (1920x1080 -> 3840x2160) capture for both Desktop & 4K Smart TV
  // to stay comfortably under free API rate limits (3 calls total instead of 4).
  onProgress?.('Capturing Desktop & 4K Smart TV screenshot (1/3)...');
  const desktop = await fetchMicrolinkScreenshot(url, 1920, 1080, false);

  onProgress?.(`Capturing Tablet (${tabletW}×${tabletH}) screenshot (2/3)...`);
  const tablet = await fetchMicrolinkScreenshot(url, tabletW, tabletH, false);

  onProgress?.(`Capturing Phone (${phoneW}×${phoneH}) screenshot (3/3)...`);
  const mobile = await fetchMicrolinkScreenshot(url, phoneW, phoneH, true);

  const result: CapturedScreenshots = { desktop, tablet, mobile, landscape };
  cache.set(cacheKey, result);
  return result;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawScreenImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  ctx.save();
  roundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, w, h);

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = 0; // Keep top header anchored
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  url: string,
  subtitle: string
): void {
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, w * 0.05, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#222228');
  bg.addColorStop(0.55, '#131317');
  bg.addColorStop(1, '#09090b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient accent glow
  ctx.save();
  ctx.globalAlpha = 0.16;
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.42);
  glow.addColorStop(0, accent);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Header URL pill
  const headerY = Math.round(h * 0.048);
  let displayHost = url;
  try {
    displayHost = new URL(url).hostname;
  } catch {
    displayHost = url;
  }

  ctx.save();
  ctx.font = `600 ${Math.round(h * 0.025)}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelText = `${subtitle}  •  ${displayHost}`;
  const textW = ctx.measureText(labelText).width;
  const pillW = Math.min(w * 0.88, textW + 44);
  const pillH = Math.round(h * 0.048);
  const pillX = (w - pillW) / 2;
  const pillY = headerY;

  roundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  ctx.fillStyle = '#f5f5f5';
  ctx.fillText(labelText, w / 2, pillY + pillH / 2 + 1);
  ctx.restore();
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  label: string,
  cx: number,
  y: number,
  fontSize: number
): void {
  ctx.save();
  ctx.font = `500 ${fontSize}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(245, 245, 245, 0.78)';
  ctx.fillText(label, cx, y);
  ctx.restore();
}

function drawTvDevice(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;

  // Ultra-thin outer bezel
  const bezel = Math.max(4, Math.round(w * 0.01));
  const chin = Math.max(10, Math.round(w * 0.02));
  roundedRectPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = '#151519';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3a3a42';
  ctx.stroke();
  ctx.restore();

  drawScreenImage(ctx, img, x + bezel, y + bezel, w - bezel * 2, h - bezel - chin, 3);

  // Power LED
  const ledW = Math.max(10, Math.round(w * 0.022));
  const ledH = 3;
  ctx.save();
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 8;
  roundedRectPath(ctx, x + (w - ledW) / 2, y + h - chin / 2 - ledH / 2, ledW, ledH, 2);
  ctx.fill();
  ctx.restore();

  // Dual angled feet
  const footH = Math.max(12, Math.round(h * 0.055));
  const footY = y + h;
  const inset = w * 0.14;
  ctx.save();
  ctx.strokeStyle = '#484852';
  ctx.lineWidth = Math.max(3, Math.round(w * 0.008));
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(x + inset, footY);
  ctx.lineTo(x + inset - footH * 0.75, footY + footH);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + w - inset, footY);
  ctx.lineTo(x + w - inset + footH * 0.75, footY + footH);
  ctx.stroke();
  ctx.restore();
}

function drawDesktopDevice(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const padX = Math.max(6, Math.round(w * 0.015));
  const padTop = Math.max(10, Math.round(w * 0.022));
  const chin = Math.max(16, Math.round(w * 0.036));

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;

  roundedRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#1b1b20';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#42424a';
  ctx.stroke();
  ctx.restore();

  // Webcam dot
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + padTop / 2, Math.max(2, padTop * 0.18), 0, Math.PI * 2);
  ctx.fill();

  drawScreenImage(ctx, img, x + padX, y + padTop, w - padX * 2, h - padTop - chin, 4);

  // Chin dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - chin / 2, Math.max(2, chin * 0.16), 0, Math.PI * 2);
  ctx.fill();

  // Neck + Base stand
  const neckWTop = w * 0.12;
  const neckWBot = w * 0.17;
  const neckH = Math.max(16, Math.round(h * 0.075));
  const cx = x + w / 2;

  ctx.fillStyle = '#33333b';
  ctx.beginPath();
  ctx.moveTo(cx - neckWTop / 2, y + h);
  ctx.lineTo(cx + neckWTop / 2, y + h);
  ctx.lineTo(cx + neckWBot / 2, y + h + neckH);
  ctx.lineTo(cx - neckWBot / 2, y + h + neckH);
  ctx.closePath();
  ctx.fill();

  const baseW = w * 0.38;
  const baseH = Math.max(6, Math.round(h * 0.022));
  roundedRectPath(ctx, cx - baseW / 2, y + h + neckH - 1, baseW, baseH, baseH / 2);
  ctx.fillStyle = '#4a4a54';
  ctx.fill();
}

function drawTabletDevice(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const pad = Math.max(8, Math.round(Math.min(w, h) * 0.036));
  const outerR = Math.max(14, Math.round(Math.min(w, h) * 0.065));

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 14;
  roundedRectPath(ctx, x, y, w, h, outerR);
  ctx.fillStyle = '#18181c';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#44444d';
  ctx.stroke();
  ctx.restore();

  // Camera dot
  ctx.fillStyle = '#2d2d34';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + pad * 0.55, Math.max(2, pad * 0.18), 0, Math.PI * 2);
  ctx.fill();

  drawScreenImage(ctx, img, x + pad, y + pad * 1.15, w - pad * 2, h - pad * 2.15, outerR * 0.42);
}

function drawPhoneDevice(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  isLandscape: boolean
): void {
  const pad = Math.max(6, Math.round(Math.min(w, h) * 0.038));
  const outerR = Math.max(16, Math.round(Math.min(w, h) * 0.13));

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  roundedRectPath(ctx, x, y, w, h, outerR);
  ctx.fillStyle = '#0f0f13';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#565661';
  ctx.stroke();
  ctx.restore();

  if (isLandscape) {
    drawScreenImage(ctx, img, x + pad * 1.6, y + pad, w - pad * 2.6, h - pad * 2, outerR * 0.65);
    const pillW = Math.max(6, pad * 0.72);
    const pillH = h * 0.28;
    roundedRectPath(ctx, x + pad * 0.45, y + (h - pillH) / 2, pillW, pillH, pillW / 2);
    ctx.fillStyle = '#030304';
    ctx.fill();
  } else {
    drawScreenImage(ctx, img, x + pad, y + pad * 1.35, w - pad * 2, h - pad * 2.35, outerR * 0.65);
    // Dynamic Island
    const pillW = w * 0.26;
    const pillH = Math.max(7, pad * 0.85);
    roundedRectPath(ctx, x + (w - pillW) / 2, y + pad * 0.35, pillW, pillH, pillH / 2);
    ctx.fillStyle = '#030304';
    ctx.fill();

    // Home indicator
    const homeW = w * 0.32;
    const homeH = 3;
    roundedRectPath(ctx, x + (w - homeW) / 2, y + h - pad * 0.68, homeW, homeH, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.fill();
  }
}

export function renderAllDevicesComposite(
  canvas: HTMLCanvasElement,
  url: string,
  shots: CapturedScreenshots,
  accentColor: string
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawBackdrop(ctx, w, h, accentColor, url, 'All Devices Preview');

  const capSize = Math.round(h * 0.02);

  // Top Row: 4K Smart TV (left) & Desktop Monitor (right)
  const tvW = Math.round(w * 0.44);
  const tvH = Math.round(tvW * (9 / 16) + 8);
  const tvX = Math.round(w * 0.045);
  const tvY = Math.round(h * 0.135);
  drawTvDevice(ctx, shots.desktop, tvX, tvY, tvW, tvH, accentColor);
  drawCaption(ctx, '4K Smart TV  •  3840 × 2160', tvX + tvW / 2, tvY + tvH + h * 0.032, capSize);

  const deskW = Math.round(w * 0.42);
  const deskH = Math.round(deskW * (9 / 16) + 18);
  const deskX = Math.round(w * 0.535);
  const deskY = Math.round(h * 0.13);
  drawDesktopDevice(ctx, shots.desktop, deskX, deskY, deskW, deskH);
  drawCaption(
    ctx,
    'Desktop  •  1920 × 1080',
    deskX + deskW / 2,
    deskY + deskH + h * 0.045,
    capSize
  );

  // Bottom Row: Tablet (left) & Phone (right)
  const tabletIsPortrait = shots.landscape;
  const tabletW = tabletIsPortrait ? Math.round(w * 0.2) : Math.round(w * 0.34);
  const tabletH = tabletIsPortrait
    ? Math.round(tabletW * (1180 / 820))
    : Math.round(tabletW * (820 / 1180));
  const tabletMaxH = Math.round(h * 0.34);
  const finalTabletH = Math.min(tabletH, tabletMaxH);
  const finalTabletW = Math.round(finalTabletH * (tabletW / tabletH));
  const tabletX = Math.round(w * 0.17);
  const tabletY = Math.round(h * 0.61);
  drawTabletDevice(ctx, shots.tablet, tabletX, tabletY, finalTabletW, finalTabletH);
  drawCaption(
    ctx,
    tabletIsPortrait ? 'Tablet  •  820 × 1180' : 'Tablet  •  1180 × 820',
    tabletX + finalTabletW / 2,
    tabletY + finalTabletH + h * 0.014,
    capSize
  );

  const phoneIsLandscape = shots.landscape;
  const phoneMaxH = Math.round(h * 0.345);
  const phoneW = phoneIsLandscape ? Math.round(w * 0.34) : Math.round(phoneMaxH * (390 / 844));
  const phoneH = phoneIsLandscape ? Math.round(phoneW * (390 / 844)) : phoneMaxH;
  const phoneX = phoneIsLandscape ? Math.round(w * 0.56) : Math.round(w * 0.665);
  const phoneY = phoneIsLandscape ? Math.round(h * 0.64) : Math.round(h * 0.605);
  drawPhoneDevice(ctx, shots.mobile, phoneX, phoneY, phoneW, phoneH, phoneIsLandscape);
  drawCaption(
    ctx,
    phoneIsLandscape ? 'Phone  •  844 × 390' : 'Phone  •  390 × 844',
    phoneX + phoneW / 2,
    phoneY + phoneH + h * 0.014,
    capSize
  );
}

function renderFocusSlide(
  canvas: HTMLCanvasElement,
  url: string,
  accentColor: string,
  device: 'desktop' | 'tablet' | 'mobile' | 'tv',
  shots: CapturedScreenshots
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isRot = shots.landscape;
  const titleMap: Record<'desktop' | 'tablet' | 'mobile' | 'tv', string> = {
    desktop: 'Desktop  •  1920 × 1080',
    tablet: isRot ? 'Tablet  •  820 × 1180' : 'Tablet  •  1180 × 820',
    mobile: isRot ? 'Phone  •  844 × 390' : 'Phone  •  390 × 844',
    tv: '4K Smart TV  •  3840 × 2160'
  };

  drawBackdrop(ctx, w, h, accentColor, url, titleMap[device]);

  const availH = Math.round(h * 0.72);
  const topY = Math.round(h * 0.145);

  if (device === 'desktop') {
    const dw = Math.round(w * 0.72);
    const dh = Math.round(dw * (9 / 16) + 16);
    const finalH = Math.min(dh, availH - 22);
    const finalW = Math.round((finalH - 16) * (16 / 9));
    drawDesktopDevice(ctx, shots.desktop, (w - finalW) / 2, topY + (availH - 22 - finalH) / 2, finalW, finalH);
  } else if (device === 'tv') {
    const tw = Math.round(w * 0.78);
    const th = Math.round(tw * (9 / 16) + 10);
    const finalH = Math.min(th, availH - 18);
    const finalW = Math.round((finalH - 10) * (16 / 9));
    drawTvDevice(ctx, shots.desktop, (w - finalW) / 2, topY + (availH - 18 - finalH) / 2, finalW, finalH, accentColor);
  } else if (device === 'tablet') {
    const ratio = isRot ? 820 / 1180 : 1180 / 820;
    const th = Math.round(availH * 0.96);
    const tw = Math.round(th * ratio);
    const finalW = Math.min(tw, Math.round(w * 0.8));
    const finalH = Math.round(finalW / ratio);
    drawTabletDevice(ctx, shots.tablet, (w - finalW) / 2, topY + (availH - finalH) / 2, finalW, finalH);
  } else {
    const ratio = isRot ? 844 / 390 : 390 / 844;
    const ph = Math.round(availH * 0.98);
    const pw = Math.round(ph * ratio);
    const finalW = Math.min(pw, Math.round(w * 0.78));
    const finalH = Math.round(finalW / ratio);
    drawPhoneDevice(ctx, shots.mobile, (w - finalW) / 2, topY + (availH - finalH) / 2, finalW, finalH, isRot);
  }
}

export async function exportAllDevicesImage(
  format: 'png' | 'jpg',
  url: string,
  shots: CapturedScreenshots,
  accentColor: string
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;

  renderAllDevicesComposite(canvas, url, shots, accentColor);

  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'jpg' ? 0.92 : undefined;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Could not encode preview image.'));
      },
      mime,
      quality
    );
  });

  const filename = buildSafeFilename(url, 'all-devices', format);
  downloadBlob(blob, filename);
  return filename;
}

export async function exportAllDevicesGif(
  url: string,
  shots: CapturedScreenshots,
  accentColor: string,
  onProgress?: (msg: string) => void
): Promise<string> {
  onProgress?.('Building animated All Devices GIF...');

  const width = 960;
  const height = 540;

  const slideCanvases: HTMLCanvasElement[] = [];
  const createSlide = (
    draw: (canvas: HTMLCanvasElement) => void
  ): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    draw(c);
    return c;
  };

  slideCanvases.push(createSlide((c) => renderAllDevicesComposite(c, url, shots, accentColor)));
  slideCanvases.push(createSlide((c) => renderFocusSlide(c, url, accentColor, 'desktop', shots)));
  slideCanvases.push(createSlide((c) => renderFocusSlide(c, url, accentColor, 'tablet', shots)));
  slideCanvases.push(createSlide((c) => renderFocusSlide(c, url, accentColor, 'mobile', shots)));
  slideCanvases.push(createSlide((c) => renderFocusSlide(c, url, accentColor, 'tv', shots)));

  const blendCanvas = document.createElement('canvas');
  blendCanvas.width = width;
  blendCanvas.height = height;
  const blendCtx = blendCanvas.getContext('2d', { willReadFrequently: true });
  if (!blendCtx) {
    throw new Error('Could not initialize canvas for GIF export.');
  }

  const gif = GIFEncoder();

  const pushFrame = (delayMs: number, repeat?: number) => {
    const imageData = blendCtx.getImageData(0, 0, width, height);
    const palette = quantize(imageData.data, 128);
    const indexed = applyPalette(imageData.data, palette);
    gif.writeFrame(indexed, width, height, {
      palette,
      delay: delayMs,
      repeat
    });
  };

  const holdDurations = [1900, 1400, 1400, 1400, 1400];
  const fadeSteps = 3;

  for (let i = 0; i < slideCanvases.length; i++) {
    const current = slideCanvases[i];
    const next = slideCanvases[(i + 1) % slideCanvases.length];

    blendCtx.globalAlpha = 1;
    blendCtx.clearRect(0, 0, width, height);
    blendCtx.drawImage(current, 0, 0);
    pushFrame(holdDurations[i] ?? 1400, i === 0 ? 0 : undefined);

    for (let step = 1; step <= fadeSteps; step++) {
      const alpha = step / (fadeSteps + 1);
      blendCtx.globalAlpha = 1;
      blendCtx.drawImage(current, 0, 0);
      blendCtx.globalAlpha = alpha;
      blendCtx.drawImage(next, 0, 0);
      blendCtx.globalAlpha = 1;
      pushFrame(90);
    }

    // Yield briefly to keep UI responsive
    await new Promise((resolve) => window.setTimeout(resolve, 0));
  }

  gif.finish();
  const bytes = new Uint8Array(gif.bytes());
  const blob = new Blob([bytes], {
    type: 'image/gif'
  });

  const filename = buildSafeFilename(url, 'all-devices', 'gif');
  downloadBlob(blob, filename);
  return filename;
}
