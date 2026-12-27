import { useEffect, useState } from 'react';
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_RAW,
  HERO_ROTATING_WORDS,
  HERO_SLIDES,
  SOCIAL_LINKS
} from '../data/siteData';
import { ParticlesCanvas } from './ParticlesCanvas';

function useTypewriter(words: string[]): string {
  const [text, setText] = useState(words[0]?.trimStart() ?? '');

  useEffect(() => {
    if (words.length === 0) return;

    let wordIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timerId = 0;

    const tick = () => {
      const current = words[wordIndex] ?? '';
      if (!deleting) {
        charIndex += 1;
        setText(current.slice(0, charIndex));
        if (charIndex >= current.length) {
          deleting = true;
          timerId = window.setTimeout(tick, 1800);
          return;
        }
        timerId = window.setTimeout(tick, 120);
      } else {
        charIndex -= 1;
        setText(current.slice(0, Math.max(0, charIndex)));
        if (charIndex <= 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          timerId = window.setTimeout(tick, 450);
          return;
        }
        timerId = window.setTimeout(tick, 75);
      }
    };

    timerId = window.setTimeout(tick, 900);
    return () => window.clearTimeout(timerId);
  }, [words]);

  return text;
}

export function HeroSection() {
  const [activeSlide, setActiveSlide] = useState(0);
  const typedText = useTypewriter(HERO_ROTATING_WORDS);

  useEffect(() => {
    if (HERO_SLIDES.length <= 1) return;

    const intervalId = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3500);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section id="header" aria-label="Home">
      <ParticlesCanvas />

      <div className="social-media-links">
        {SOCIAL_LINKS.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
          >
            <img src={link.icon} className="social-media" alt={link.alt} />
          </a>
        ))}
      </div>

      <div className="header-content">
        <div className="header-content-box">
          <div className="secondline">
            Hi,
            <span className="txt-rotate color">{typedText}</span>
            <span className="slash">|</span>
          </div>
          <div className="contact">
            <a href={`mailto:${CONTACT_EMAIL}`} aria-label="Email Mukesh B">
              <img src="/images/mail.png" alt="email" className="contactpic" />
            </a>
            <a href={`tel:${CONTACT_PHONE_RAW}`} aria-label="Call Mukesh B">
              <img src="/images/call.png" alt="phone" className="contactpic" />
            </a>
          </div>
        </div>
      </div>

      <div className="header-image header-slider" aria-hidden="true">
        {HERO_SLIDES.map((slide, index) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            className={index === activeSlide ? 'slide active' : 'slide'}
            fetchPriority={index === 0 ? 'high' : undefined}
            decoding={index === 0 ? 'sync' : 'async'}
          />
        ))}
      </div>
    </section>
  );
}
