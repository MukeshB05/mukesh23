import { useEffect } from 'react';
import { LOGO_GIF_URL } from '../data/siteData';
import { SectionId } from '../types';

interface NavigationProps {
  activeSection: SectionId;
  menuOpen: boolean;
  showLogo?: boolean;
  onToggleMenu: (open: boolean) => void;
  onNavigate: (section: SectionId) => void;
}

const NAV_ITEMS: Array<{ id: SectionId; label: string; dataText: string }> = [
  { id: SectionId.Home, label: 'HOME', dataText: 'HOME' },
  { id: SectionId.About, label: 'ABOUT', dataText: 'ABOUT' },
  { id: SectionId.Blog, label: 'BLOG', dataText: 'BLOG' },
  { id: SectionId.Portfolio, label: 'My Creative Corner', dataText: 'PORTFOLIO' },
  { id: SectionId.Contact, label: 'CONTACT', dataText: 'CONTACT' }
];

export function Navigation({
  activeSection,
  menuOpen,
  showLogo = true,
  onToggleMenu,
  onNavigate
}: NavigationProps) {
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onToggleMenu(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen, onToggleMenu]);

  const handleLinkClick = (section: SectionId) => {
    onToggleMenu(false);
    onNavigate(section);
  };

  return (
    <>
      <nav
        id="navigation-content"
        className={menuOpen ? 'open' : undefined}
        aria-label="Main navigation"
        aria-hidden={!menuOpen}
      >
        <div className="logo">
          {showLogo && (
            <button
              type="button"
              className="logo-btn"
              aria-label="Go to Home"
              onClick={() => handleLinkClick(SectionId.Home)}
            >
              <img
                src={LOGO_GIF_URL}
                alt="Mukesh B Logo"
                className="site-logo-gif"
                decoding="async"
              />
            </button>
          )}
        </div>

        <button
          type="button"
          className="navigation-close"
          aria-label="Close navigation menu"
          onClick={() => onToggleMenu(false)}
        >
          <span className="close-first" />
          <span className="close-second" />
        </button>

        <div className="navigation-links">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              data-text={item.dataText}
              className={activeSection === item.id ? 'active' : undefined}
              aria-current={activeSection === item.id ? 'page' : undefined}
              onClick={(event) => {
                event.preventDefault();
                handleLinkClick(item.id);
              }}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <header id="navigation-bar">
        {showLogo && (
          <button
            type="button"
            className="logo-btn"
            aria-label="Go to Home"
            onClick={() => handleLinkClick(SectionId.Home)}
          >
            <img
              src={LOGO_GIF_URL}
              alt="Mukesh B Logo"
              className="site-logo-gif"
              decoding="async"
            />
          </button>
        )}

        <button
          type="button"
          className="menubar"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="navigation-content"
          onClick={() => onToggleMenu(true)}
        >
          <span className="first-span" />
          <span className="second-span" />
          <span className="third-span" />
        </button>
      </header>
    </>
  );
}
