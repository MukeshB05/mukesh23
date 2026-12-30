import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { PREVIEW_DEVICES, PREVIEW_PRESETS } from '../data/siteData';
import { type DeviceKind, PreviewMode } from '../types';
import {
  type CapturedScreenshots,
  captureAllDeviceScreenshots,
  clearCachedScreenshotsForUrl,
  type ExportFormat,
  exportAllDevicesGif,
  exportAllDevicesImage
} from '../utils/previewExport';

const GIF_DURATION_OPTIONS = [1, 2, 3, 4, 5] as const;

interface WebsitePreviewerProps {
  externalUrl?: string;
  externalRequestId?: number;
}

const MODE_OPTIONS: Array<{ id: PreviewMode; label: string }> = [
  { id: PreviewMode.All, label: 'All Devices' },
  { id: PreviewMode.Desktop, label: 'Desktop' },
  { id: PreviewMode.Tablet, label: 'Tablet' },
  { id: PreviewMode.Mobile, label: 'Phone' },
  { id: PreviewMode.Tv, label: '4K Smart TV' }
];

function normalizePreviewUrl(raw: string): { url?: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: 'Please enter a website URL to preview.' };
  }

  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { error: 'Only http:// and https:// website URLs are supported.' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { error: 'Please enter a valid domain name (e.g. example.com).' };
    }
    return { url: parsed.toString() };
  } catch {
    return { error: 'Please enter a valid website URL (e.g. https://example.com).' };
  }
}

interface PreviewDeviceCardProps {
  id: DeviceKind;
  name: string;
  width: number;
  height: number;
  url: string;
  reloadKey: number;
}

function PreviewDeviceCard({ id, name, width, height, url, reloadKey }: PreviewDeviceCardProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(width);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;

    const updateWidth = () => {
      const next = Math.floor(node.clientWidth);
      if (next > 0) setContainerWidth(next);
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(node);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const isLandscape = width > height;
  const exactScale = Math.min(1, containerWidth / width);
  const scaledWidth = Math.max(1, Math.floor(width * exactScale));
  const scaledHeight = Math.max(100, Math.floor(height * exactScale));
  const renderScale =
    exactScale < 1
      ? Math.min(1, Math.max((scaledWidth + 1) / width, (scaledHeight + 1) / height))
      : 1;

  return (
    <div
      className="wsp-device-card"
      data-device={id}
      data-orientation={isLandscape ? 'landscape' : 'portrait'}
    >
      <div className="wsp-device-bar">
        <span className="wsp-device-name">{name}</span>
        <span className="wsp-device-size">
          {width} &times; {height}
        </span>
      </div>

      <div className="wsp-device-stage">
        <div className="wsp-device-shell">
          <div className="wsp-device-bezel">
            <span className="wsp-device-sensor" aria-hidden="true" />

            <div ref={viewportRef} className="wsp-viewport">
              <div
                className="wsp-frame-wrap"
                style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
              >
                <iframe
                  key={`${id}-${reloadKey}-${url}`}
                  src={url}
                  title={`${name} preview of ${url}`}
                  className="wsp-frame"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  style={{
                    width: `${width}px`,
                    height: `${height}px`,
                    transform: `scale(${renderScale})`
                  }}
                />
              </div>
            </div>

            {id === 'mobile' && <span className="wsp-home-indicator" aria-hidden="true" />}
            {id === 'desktop' && <span className="wsp-monitor-chin" aria-hidden="true" />}
            {id === 'tv' && <span className="wsp-tv-led" aria-hidden="true" />}
          </div>

          {id === 'desktop' && (
            <div className="wsp-desktop-stand" aria-hidden="true">
              <span className="wsp-desktop-neck" />
              <span className="wsp-desktop-base" />
            </div>
          )}

          {id === 'tv' && (
            <div className="wsp-tv-stand" aria-hidden="true">
              <span className="wsp-tv-foot wsp-tv-foot-left" />
              <span className="wsp-tv-foot wsp-tv-foot-right" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function WebsitePreviewer({
  externalUrl,
  externalRequestId
}: WebsitePreviewerProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [loadedUrl, setLoadedUrl] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusKind, setStatusKind] = useState<'idle' | 'ok' | 'err'>('idle');
  const [mode, setMode] = useState<PreviewMode>(PreviewMode.All);
  const [landscape, setLandscape] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [gifSeconds, setGifSeconds] = useState<number>(2);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const screenshotCacheRef = useRef<Map<string, CapturedScreenshots>>(new Map());

  const loadUrl = (raw: string, scrollIntoView = false) => {
    const result = normalizePreviewUrl(raw);
    if (result.error || !result.url) {
      setStatusKind('err');
      setStatusMessage(result.error ?? 'Please enter a valid website URL.');
      return;
    }

    setInputValue(result.url);
    setLoadedUrl(result.url);
    setReloadKey((prev) => prev + 1);
    setStatusKind('ok');
    setStatusMessage(`Previewing ${result.url}`);

    if (scrollIntoView) {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (!externalUrl || !externalRequestId) return;
    loadUrl(externalUrl, true);
  }, [externalUrl, externalRequestId]);

  const visibleDevices = useMemo(() => {
    const list =
      mode === PreviewMode.All
        ? PREVIEW_DEVICES
        : PREVIEW_DEVICES.filter((device) => device.id === mode);

    return list.map((device) => {
      if (device.rotatable && landscape) {
        return { ...device, width: device.height, height: device.width };
      }
      return device;
    });
  }, [mode, landscape]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    loadUrl(inputValue);
  };

  const handleReload = () => {
    if (!loadedUrl) {
      setStatusKind('err');
      setStatusMessage('Enter a website URL first before reloading.');
      return;
    }
    clearCachedScreenshotsForUrl(screenshotCacheRef.current, loadedUrl);
    setReloadKey((prev) => prev + 1);
    setStatusKind('ok');
    setStatusMessage(`Reloaded ${loadedUrl}`);
  };

  const handleExport = async (format: ExportFormat) => {
    if (!loadedUrl || exportingFormat) return;

    setExportingFormat(format);
    setStatusKind('idle');

    try {
      const accentColor =
        window.getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() ||
        '#c70039';

      const shots = await captureAllDeviceScreenshots(
        loadedUrl,
        landscape,
        screenshotCacheRef.current,
        (msg) => setStatusMessage(msg)
      );

      let filename: string;
      if (format === 'gif') {
        filename = await exportAllDevicesGif(
          loadedUrl,
          shots,
          accentColor,
          gifSeconds,
          (msg) => setStatusMessage(msg)
        );
      } else {
        setStatusMessage(`Generating ${format.toUpperCase()} showcase image...`);
        filename = await exportAllDevicesImage(format, loadedUrl, shots, accentColor);
      }

      setStatusKind('ok');
      setStatusMessage(`Downloaded ${filename}`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to export preview right now.';
      setStatusKind('err');
      setStatusMessage(message);
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div id="website-previewer" ref={sectionRef} className="wsp-section">
      <div className="wsp-header">
        <h2>
          Online Website <span className="color">Preview</span>
        </h2>
        <p>
          Enter any website URL to test how it looks across Desktop, Tablet, Phone, and 4K Smart TV
          screens simultaneously.
        </p>
      </div>

      <form className="wsp-form" onSubmit={handleSubmit} noValidate>
        <input
          type="url"
          className="wsp-input"
          placeholder="https://example.com"
          aria-label="Website URL to preview"
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
        />
        <button type="submit" className="wsp-submit-btn">
          Preview
        </button>
      </form>

      <p
        className={
          statusKind === 'ok'
            ? 'wsp-status ok'
            : statusKind === 'err'
              ? 'wsp-status err'
              : 'wsp-status'
        }
        role="status"
        aria-live="polite"
      >
        {statusMessage}
      </p>

      <div className="wsp-controls">
        <div className="wsp-modes" role="tablist" aria-label="Device preview modes">
          {MODE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={mode === option.id}
              className={mode === option.id ? 'wsp-tab active' : 'wsp-tab'}
              onClick={() => setMode(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="wsp-actions">
          <button
            type="button"
            className="wsp-action-btn"
            aria-pressed={landscape}
            onClick={() => setLandscape((prev) => !prev)}
          >
            {landscape ? 'Rotate: Landscape' : 'Rotate: Portrait'}
          </button>
          <button type="button" className="wsp-action-btn" onClick={handleReload}>
            Reload
          </button>
          {loadedUrl && (
            <a
              href={loadedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="wsp-action-btn"
            >
              Open in New Tab
            </a>
          )}
        </div>
      </div>

      <div className="wsp-presets">
        <span className="wsp-presets-label">Quick preview:</span>
        {PREVIEW_PRESETS.map((preset) => (
          <button
            key={preset.url}
            type="button"
            className="wsp-preset"
            onClick={() => loadUrl(preset.url)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {loadedUrl && mode === PreviewMode.All && (
        <div className="wsp-export-bar" aria-label="Download All Devices preview">
          <span className="wsp-export-label">Download All Devices:</span>
          <div className="wsp-export-buttons">
            <button
              type="button"
              className="wsp-export-btn"
              disabled={exportingFormat !== null}
              onClick={() => void handleExport('png')}
            >
              {exportingFormat === 'png' ? 'Preparing PNG...' : 'PNG'}
            </button>
            <button
              type="button"
              className="wsp-export-btn"
              disabled={exportingFormat !== null}
              onClick={() => void handleExport('jpg')}
            >
              {exportingFormat === 'jpg' ? 'Preparing JPG...' : 'JPG'}
            </button>
            <div className="wsp-gif-group">
              <select
                aria-label="GIF screen time in seconds"
                className="wsp-gif-select"
                value={gifSeconds}
                disabled={exportingFormat !== null}
                onChange={(event) => setGifSeconds(Number(event.target.value))}
              >
                {GIF_DURATION_OPTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}s / screen
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="wsp-export-btn"
                disabled={exportingFormat !== null}
                onClick={() => void handleExport('gif')}
              >
                {exportingFormat === 'gif' ? 'Creating GIF...' : 'GIF'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className={
          mode === PreviewMode.All ? 'wsp-stage mode-all' : `wsp-stage mode-${mode}`
        }
      >
        {!loadedUrl ? (
          <div className="wsp-empty">
            <p className="wsp-empty-title">Ready to preview any website</p>
            <p className="wsp-empty-sub">
              Paste a web address above or click a quick preview button to inspect responsive
              layouts across Desktop, Tablet, Phone, and 4K Smart TV.
            </p>
          </div>
        ) : (
          <div className="wsp-grid">
            {visibleDevices.map((device) => (
              <PreviewDeviceCard
                key={device.id}
                id={device.id}
                name={device.name}
                width={device.width}
                height={device.height}
                url={loadedUrl}
                reloadKey={reloadKey}
              />
            ))}
          </div>
        )}
      </div>

      <p className="wsp-note">
        Note: Some external websites block embedded framing via security headers—if a frame stays
        blank, use &ldquo;Open in New Tab&rdquo;. PNG, JPG, and animated GIF downloads capture live
        device screenshots for each screen size in parallel.
      </p>
    </div>
  );
}
