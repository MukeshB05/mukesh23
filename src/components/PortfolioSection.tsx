import { useState } from 'react';
import { PORTFOLIO_PROJECTS } from '../data/siteData';
import type { ThemeId } from '../types';
import { ColorChanger } from './ColorChanger';
import { Footer } from './Footer';
import { WebsitePreviewer } from './WebsitePreviewer';

interface PortfolioSectionProps {
  themeId: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

export function PortfolioSection({ themeId, onSelectTheme }: PortfolioSectionProps) {
  const [previewRequest, setPreviewRequest] = useState<{ url: string; id: number }>({
    url: '',
    id: 0
  });

  const handleLivePreview = (url: string) => {
    setPreviewRequest((prev) => ({ url, id: prev.id + 1 }));
  };

  return (
    <section id="portfolio" aria-label="My Creative Corner">
      <ColorChanger themeId={themeId} onSelectTheme={onSelectTheme} />

      <div className="portfolio-header">
        <span className="color">My</span> Creative Corner
        <span className="header-caption">
          Some Of My <span className="color">Works</span>
        </span>
      </div>

      <div id="portfolio-content">
        {PORTFOLIO_PROJECTS.map((project) => (
          <article key={project.id} className="portfolio">
            <div
              className={
                project.imageFit === 'contain'
                  ? 'portfolio-image portfolio-image-contain'
                  : 'portfolio-image'
              }
            >
              <img src={project.image} alt={project.imageAlt} loading="lazy" decoding="async" />
            </div>

            <div className="portfolio-text">
              <h2>{project.title}</h2>
              <p>{project.description}</p>
              <div className="button">
                {project.disabled ? (
                  <button type="button" className="portfolio-btn" disabled>
                    <span className="index">{project.ctaLabel}</span>
                  </button>
                ) : (
                  <a
                    href={project.href}
                    className="portfolio-btn"
                    target={project.external ? '_blank' : undefined}
                    rel={project.external ? 'noopener noreferrer' : undefined}
                  >
                    <span className="index">{project.ctaLabel}</span>
                  </a>
                )}

                {project.previewUrl && (
                  <button
                    type="button"
                    className="portfolio-btn"
                    onClick={() => handleLivePreview(project.previewUrl ?? '')}
                  >
                    <span className="index">Live Preview</span>
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}

        <WebsitePreviewer
          externalUrl={previewRequest.url}
          externalRequestId={previewRequest.id}
        />
      </div>

      <Footer />
    </section>
  );
}
