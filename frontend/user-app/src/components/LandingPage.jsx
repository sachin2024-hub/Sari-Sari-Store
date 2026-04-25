import { useMemo, useRef, useEffect, useState } from 'react';
import '../styles/LandingPage.css';
import { getLandingContent } from '../i18n/appStrings.js';

export default function LandingPage({ onOpenLogin, language = 'English' }) {
  const content = useMemo(() => getLandingContent(language), [language]);
  const featuresRef = useRef(null);
  const prefersReduced = useMemo(() => {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
  }, []);

  const [featuresVisible, setFeaturesVisible] = useState(prefersReduced);

  const features = useMemo(() => content.features, [content]);

  useEffect(() => {
    const el = featuresRef.current;
    if (!el) return undefined;

    if (prefersReduced) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setFeaturesVisible(true);
          observer.disconnect();
        }
      },
      { root: null, rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReduced]);

  return (
    <div className="landing-page">
      <header className="landing-nav" aria-label="Top navigation">
        <div className="landing-container landing-nav-inner">
          <div className="landing-logo-wrap landing-animate-in landing-delay-0" aria-label="Brand">
            <span className="landing-logo-icon" aria-hidden="true">🏪</span>
            <span className="landing-logo-text">Sari-Sari Store</span>
          </div>

          <button type="button" className="landing-nav-login landing-animate-in landing-delay-1" onClick={onOpenLogin}>
            {content.login}
          </button>
        </div>
      </header>

      <main>
        <section className="landing-hero" aria-label="Hero section">
          <div className="landing-container landing-hero-inner">
            <div className="landing-hero-content landing-animate-in landing-delay-1">
              <div className="landing-hero-badge landing-animate-in landing-delay-2" aria-hidden="true">
                {content.heroBadge}
              </div>
              <h1 className="landing-hero-title landing-animate-in landing-delay-3">{content.heroTitle}</h1>
              <p className="landing-hero-subtitle landing-animate-in landing-delay-4">
                {content.heroSubtitle}
              </p>
            </div>

            <div className="landing-hero-illustration landing-animate-in landing-delay-3" aria-hidden="true">
              <div className="landing-hero-orb">
                <img src="/sari_sari.jpg" alt="" className="landing-hero-orb-image" />
              </div>
            </div>
          </div>
        </section>

        <section
          ref={featuresRef}
          id="features"
          className={`landing-section landing-container landing-features-reveal ${
            featuresVisible ? 'landing-features-reveal--visible' : 'landing-features-reveal--pending'
          }`}
          aria-label="System Features"
        >
          <div className="landing-section-head">
            <h2 className="landing-section-title">{content.featuresTitle}</h2>
            <p className="landing-section-subtitle">{content.featuresSubtitle}</p>
          </div>

          <div className="landing-system-grid">
            {features.map((f) => (
              <article key={f.title} className="landing-system-card">
                <div className="landing-system-icon" aria-hidden="true">
                  <span className="landing-system-emoji">{f.icon}</span>
                </div>
                <h3 className="landing-system-title">{f.title}</h3>
                <p className="landing-system-desc">{f.description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
