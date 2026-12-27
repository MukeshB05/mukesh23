import { useState } from 'react';
import { THEMES } from '../data/siteData';
import type { ThemeId } from '../types';

interface ColorChangerProps {
  themeId: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

export function ColorChanger({ themeId, onSelectTheme }: ColorChangerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={open ? 'color-changer color-changer-active' : 'color-changer'}>
      <button
        type="button"
        className="color-panel"
        aria-label="Toggle color theme selector"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <img src="/images/gear.png" alt="" />
      </button>

      <div className="color-selector">
        <div className="heading">Custom Colors</div>
        <div className="colors">
          <ul>
            {THEMES.map((theme) => (
              <li key={theme.id}>
                <button
                  type="button"
                  className="color-swatch-btn"
                  style={{ background: theme.swatch }}
                  aria-label={theme.label}
                  aria-pressed={themeId === theme.id}
                  title={theme.label}
                  onClick={() => onSelectTheme(theme.id)}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
