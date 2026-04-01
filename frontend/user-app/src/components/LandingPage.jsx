import { useMemo } from 'react';
import '../styles/LandingPage.css';
import { getLandingContent } from '../i18n/appStrings.js';

export default function LandingPage({ onOpenLogin, language = 'English' }) {
  const content = useMemo(() => getLandingContent(language), [language]);

  const features = useMemo(
    () => content.features,
    [content]
  );

  return (
    <div className="landing-page landing-page-simple">
      <main className="landing-simple-main">
        <section className="landing-hero landing-hero-simple" aria-label="Hero section">
          <div className="landing-container landing-hero-simple-inner">
            <div className="landing-hero-row">
              <div className="landing-hero-art" aria-hidden="true">
                <img
                  className="landing-hero-art-img"
                  src="/sari_sari.jpg"
                  alt=""
                />
              </div>
              <div className="landing-hero-center landing-hero-copy">
                <div className="landing-hero-badge" aria-hidden="true">
                  {content.heroBadge}
                </div>
                <h1 className="landing-hero-title landing-hero-title-simple">{content.heroTitle}</h1>
                <p className="landing-hero-subtitle landing-hero-subtitle-simple">
                  {content.heroSubtitle}
                </p>
                <button
                  type="button"
                  className="landing-btn landing-btn-primary landing-login-cta"
                  onClick={onOpenLogin}
                >
                  {content.login}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="landing-section landing-container landing-features-bottom" aria-label="System Features">
          <div className="landing-section-head">
            <h2 className="landing-section-title">{content.featuresTitle}</h2>
            <p className="landing-section-subtitle">
              {content.featuresSubtitle}
            </p>
          </div>

          <div className="landing-system-grid landing-system-grid-simple">
            {features.map((f, idx) => (
              <article
                key={f.title}
                className="landing-system-card landing-animate-on-load"
                style={{ animationDelay: `${idx * 70}ms` }}
              >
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
              <div className="landing-footer-brand">🏪 Sari-Sari Store</div>
              <div className="landing-footer-text">{content.footerText}</div>
            </div>
            <div className="landing-footer-right">
              <button type="button" className="landing-footer-link" onClick={onOpenLogin}>
                {content.login}
              </button>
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
