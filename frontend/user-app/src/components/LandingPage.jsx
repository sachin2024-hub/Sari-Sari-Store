import { useMemo, useRef, useEffect, useState } from 'react';
import '../styles/LandingPage.css';
import { getLandingContent } from '../i18n/appStrings.js';

export default function LandingPage({ onOpenLogin, language = 'English' }) {
  const content = useMemo(() => getLandingContent(language), [language]);
  const featuresRef = useRef(null);
  const [featuresVisible, setFeaturesVisible] = useState(false);

  const features = useMemo(() => content.features, [content]);

  useEffect(() => {
    const el = featuresRef.current;
    if (!el) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setFeaturesVisible(true);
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
  }, []);

  return (
    <div className="landing-page landing-page-simple">
      <header className="landing-top-bar" aria-label="Top navigation">
        <div className="landing-container landing-top-bar-inner">
          <button
            type="button"
            className="landing-top-login"
            onClick={onOpenLogin}
          >
            {content.login}
          </button>
        </div>
      </header>

      <main className="landing-simple-main">
        <section className="landing-hero landing-hero-simple" aria-label="Hero section">
          <div className="landing-container landing-hero-simple-inner">
            <div className="landing-hero-center landing-hero-copy landing-hero-copy-centered">
              <div className="landing-hero-badge" aria-hidden="true">
                {content.heroBadge}
              </div>
              <h1 className="landing-hero-title landing-hero-title-simple">{content.heroTitle}</h1>
              <p className="landing-hero-subtitle landing-hero-subtitle-simple">
                {content.heroSubtitle}
              </p>
            </div>
          </div>
        </section>

        <section
          ref={featuresRef}
          id="features"
          className={`landing-section landing-container landing-features-bottom landing-features-reveal ${
            featuresVisible ? 'landing-features-reveal--visible' : 'landing-features-reveal--pending'
          }`}
          aria-label="System Features"
        >
          <div className="landing-section-head">
            <h2 className="landing-section-title">{content.featuresTitle}</h2>
            <p className="landing-section-subtitle">
              {content.featuresSubtitle}
            </p>
          </div>

          <div className="landing-system-grid landing-system-grid-simple">
            {features.map((f) => (
              <article key={f.title} className="landing-system-card">
                <div className="landing-system-illustration" aria-hidden="true">
                  <span className="landing-system-emoji">{f.icon}</span>
                </div>
                <div className="landing-system-body">
                  <h3 className="landing-system-title">{f.title}</h3>
                  <p className="landing-system-desc">{f.description}</p>
                  <div className="landing-system-badges" aria-label={`${f.title} key points`}>
                    {f.bullets.map((b) => (
                      <span key={b} className="landing-system-badge">
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="landing-footer" aria-label="Footer">
          <div className="landing-footer-inner landing-container">
            <div className="landing-footer-brand-wrap">
              <div className="landing-footer-brand">Sari-Sari Store</div>
              <div className="landing-footer-text">{content.footerText}</div>
            </div>
            <div className="landing-footer-right">
              <button
                type="button"
                className="landing-footer-top"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                {content.backToTop}
              </button>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
