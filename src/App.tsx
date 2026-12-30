import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { BlogSection } from './components/BlogSection';
import { ContactSection } from './components/ContactSection';
import { CursorFollower } from './components/CursorFollower';
import { HeroSection } from './components/HeroSection';
import { Loader } from './components/Loader';
import { Navigation } from './components/Navigation';
import { PortfolioSection } from './components/PortfolioSection';
import { THEMES } from './data/siteData';
import { SectionId, ThemeId } from './types';

function getInitialSection(): SectionId {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'admin') return SectionId.Blog;
  const valid = Object.values(SectionId) as string[];
  return valid.includes(hash) ? (hash as SectionId) : SectionId.Home;
}

export function App() {
  const [activeSection, setActiveSection] = useState<SectionId>(getInitialSection);
  const [themeId, setThemeId] = useState<ThemeId>(ThemeId.Red);
  const [menuOpen, setMenuOpen] = useState(false);
  const [breakerKey, setBreakerKey] = useState(0);
  const [splashDone, setSplashDone] = useState(false);

  const switchTimerRef = useRef<number | undefined>(undefined);
  const hideTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const theme = THEMES.find((item) => item.id === themeId) ?? THEMES[0];
    if (!theme) return;
    const root = document.documentElement;
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-soft', theme.soft);
    root.style.setProperty('--accent-border', theme.border);
  }, [themeId]);

  useEffect(() => {
    const handleHashChange = () => {
      const next = getInitialSection();
      setActiveSection(next);
      window.scrollTo({ top: 0 });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      if (switchTimerRef.current !== undefined) window.clearTimeout(switchTimerRef.current);
      if (hideTimerRef.current !== undefined) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleNavigate = useCallback(
    (target: SectionId) => {
      setMenuOpen(false);
      if (target === activeSection) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (switchTimerRef.current !== undefined) window.clearTimeout(switchTimerRef.current);
      if (hideTimerRef.current !== undefined) window.clearTimeout(hideTimerRef.current);

      setBreakerKey((prev) => prev + 1);

      switchTimerRef.current = window.setTimeout(() => {
        setActiveSection(target);
        if (window.location.hash !== `#${target}`) {
          window.history.replaceState(null, '', target === SectionId.Home ? '#header' : `#${target}`);
        }
        window.scrollTo({ top: 0 });
      }, 450);

      hideTimerRef.current = window.setTimeout(() => {
        setBreakerKey(0);
      }, 1450);
    },
    [activeSection]
  );

  return (
    <div id="all">
      <CursorFollower />
      <Loader onExitStart={() => setSplashDone(true)} />
      {breakerKey > 0 && <div id="breaker" key={breakerKey} aria-hidden="true" />}

      <Navigation
        activeSection={activeSection}
        menuOpen={menuOpen}
        showLogo={splashDone}
        onToggleMenu={setMenuOpen}
        onNavigate={handleNavigate}
      />

      <main>
        {activeSection === SectionId.Home && <HeroSection />}
        {activeSection === SectionId.About && (
          <AboutSection themeId={themeId} onSelectTheme={setThemeId} />
        )}
        {activeSection === SectionId.Portfolio && <PortfolioSection />}
        {activeSection === SectionId.Blog && (
          <BlogSection themeId={themeId} onSelectTheme={setThemeId} />
        )}
        {activeSection === SectionId.Contact && (
          <ContactSection themeId={themeId} onSelectTheme={setThemeId} />
        )}
      </main>
    </div>
  );
}
