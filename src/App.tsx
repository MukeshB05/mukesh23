import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { BlogAdminModal } from './components/BlogAdminModal';
import { BlogSection } from './components/BlogSection';
import { ContactSection } from './components/ContactSection';
import { CursorFollower } from './components/CursorFollower';
import { HeroSection } from './components/HeroSection';
import { Loader } from './components/Loader';
import { MarioGamePage } from './components/MarioGamePage';
import { Navigation } from './components/Navigation';
import { PortfolioSection } from './components/PortfolioSection';
import { THEMES } from './data/siteData';
import { SectionId, ThemeId } from './types';

function isAdminLocation(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/^#/, '');
  return path === '/admin' || hash === 'admin';
}

function isMarioLocation(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/^#/, '');
  return path === '/mario' || path === '/mario/index.html' || hash === 'mario';
}

function getInitialSection(): SectionId {
  const hash = window.location.hash.replace(/^#/, '');
  const valid = Object.values(SectionId) as string[];
  return valid.includes(hash) ? (hash as SectionId) : SectionId.Home;
}

export function App() {
  const [activeSection, setActiveSection] = useState<SectionId>(getInitialSection);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminLocation);
  const [isMarioRoute, setIsMarioRoute] = useState<boolean>(isMarioLocation);
  const [themeId, setThemeId] = useState<ThemeId>(ThemeId.Red);
  const [menuOpen, setMenuOpen] = useState(false);
  const [breakerKey, setBreakerKey] = useState(0);
  const [splashDone, setSplashDone] = useState(false);
  const [blogRefreshKey, setBlogRefreshKey] = useState(0);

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
    const handleLocationChange = () => {
      const admin = isAdminLocation();
      const mario = isMarioLocation();
      setIsAdminRoute(admin);
      setIsMarioRoute(mario);
      if (!admin && !mario) {
        setActiveSection(getInitialSection());
      }
      window.scrollTo({ top: 0 });
    };

    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
      if (switchTimerRef.current !== undefined) window.clearTimeout(switchTimerRef.current);
      if (hideTimerRef.current !== undefined) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleExitAdmin = useCallback(() => {
    setIsAdminRoute(false);
    setActiveSection(SectionId.Blog);
    window.history.replaceState(null, '', '/#blog');
    window.scrollTo({ top: 0 });
  }, []);

  const handleExitMario = useCallback(() => {
    setIsMarioRoute(false);
    setActiveSection(SectionId.Portfolio);
    window.history.replaceState(null, '', '/#portfolio');
    window.scrollTo({ top: 0 });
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

  if (isAdminRoute) {
    return (
      <BlogAdminModal
        open
        standalone
        onClose={handleExitAdmin}
        onPostsChanged={() => setBlogRefreshKey((prev) => prev + 1)}
      />
    );
  }

  if (isMarioRoute) {
    return <MarioGamePage onExit={handleExitMario} />;
  }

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
          <BlogSection
            key={blogRefreshKey}
            themeId={themeId}
            onSelectTheme={setThemeId}
          />
        )}
        {activeSection === SectionId.Contact && (
          <ContactSection themeId={themeId} onSelectTheme={setThemeId} />
        )}
      </main>
    </div>
  );
}
