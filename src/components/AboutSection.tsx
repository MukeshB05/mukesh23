import { EXPERIENCE_ITEMS, PROFILE_PHOTO_URL } from '../data/siteData';
import type { ThemeId } from '../types';
import { ColorChanger } from './ColorChanger';
import { Footer } from './Footer';

interface AboutSectionProps {
  themeId: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

export function AboutSection({ themeId, onSelectTheme }: AboutSectionProps) {
  return (
    <section id="about" aria-label="About">
      <ColorChanger themeId={themeId} onSelectTheme={onSelectTheme} />

      <div id="about-content">
        <div className="about-header">
          About <span className="color">Me</span>
          <span className="header-caption">
            Get to Know <span className="color">me.</span>
          </span>
        </div>

        <div className="about-profile-layout">
          <div className="about-bio-panel">
            <h2 className="about-welcome-title">
              Welcome to the official website of Mukesh B
            </h2>
            <p className="about-bio-text">
              Hello! I&rsquo;m Mukesh B, an elevator industry professional with 13 years of work
              experience. I currently work at KONE Elevator India Private Limited, and I previously
              worked at Schindler Elevators and Otis Elevator Company.
            </p>
            <p className="about-bio-text">
              I also create websites for music and entertainment.
            </p>

            <div className="about-experience">
              <h3 className="about-experience-title">Work experience</h3>
              <ul className="experience-timeline">
                {EXPERIENCE_ITEMS.map((item) => (
                  <li key={item.company} className="experience-item">
                    <span
                      className={item.current ? 'timeline-marker current' : 'timeline-marker'}
                      aria-hidden="true"
                    />
                    <p className="experience-company">{item.company}</p>
                    <p className="experience-status">{item.status}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="about-profile-photo">
            <img src={PROFILE_PHOTO_URL} alt="Mukesh B" decoding="async" />
          </div>
        </div>
      </div>

      <Footer />
    </section>
  );
}
