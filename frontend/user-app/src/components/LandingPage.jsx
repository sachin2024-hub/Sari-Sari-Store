import { useMemo, useRef, useEffect, useState } from 'react';
import '../styles/LandingPage.css';
import { getLandingContent } from '../i18n/appStrings.js';

export default function LandingPage({ onOpenLogin, language = 'English' }) {
  const content = useMemo(() => getLandingContent(language), [language]);
  const featuresRef = useRef(null);
  const aboutRef = useRef(null);
  const prefersReduced = useMemo(() => {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
  }, []);

  const [featuresVisible, setFeaturesVisible] = useState(prefersReduced);

  const features = useMemo(() => content.features, [content]);

  const scrollToEl = (el) => {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleNav = (target) => {
    if (target === 'home') {
      scrollToEl(document.documentElement);
      return;
    }
    if (target === 'about') {
      scrollToEl(aboutRef.current);
      return;
    }
    if (target === 'features') {
      scrollToEl(featuresRef.current);
    }
  };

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
          <div className="landing-nav-left landing-animate-in landing-delay-0">
            <div className="landing-logo-wrap" aria-label="Brand">
              <span className="landing-logo-icon" aria-hidden="true">🏪</span>
              <span className="landing-logo-text">Sari-Sari Store</span>
            </div>

            <nav className="landing-nav-links" aria-label="Primary">
              <button type="button" className="landing-nav-link" onClick={() => handleNav('home')}>
                {content.navHome}
              </button>
              <button type="button" className="landing-nav-link" onClick={() => handleNav('about')}>
                {content.navAbout}
              </button>
              <button type="button" className="landing-nav-link" onClick={() => handleNav('features')}>
                {content.navFeatures}
              </button>
            </nav>
          </div>

          <div className="landing-nav-cta landing-animate-in landing-delay-2">
            <button type="button" className="landing-nav-login" onClick={onOpenLogin}>
            {content.login}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero" aria-label="Hero section">
          <div className="landing-hero-bg" aria-hidden="true" />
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
                <img src="/landing-hero.jpg" alt="" className="landing-hero-orb-image" />
              </div>
            </div>
          </div>
        </section>

        <section className="landing-deal landing-container" aria-label="Deal of the day">
          <div className="landing-deal-head">
            <div className="landing-deal-copy">
              <h2 className="landing-deal-title">{content.dealTitle}</h2>
              <p className="landing-deal-subtitle">{content.dealSubtitle}</p>
            </div>
          </div>

          <div className="landing-deal-grid" aria-label="Featured items">
            <article className="landing-deal-card">
              <div className="landing-deal-thumb">
                <span className="landing-deal-thumb-icon" aria-hidden="true">🍪</span>
              </div>
              <div className="landing-deal-meta">
                <span className="landing-deal-badge">★ 4.0</span>
                <h3 className="landing-deal-name">Snacks & Candies</h3>
                <p className="landing-deal-sub">Best sellers today</p>
              </div>
              <div className="landing-deal-price">$56</div>
            </article>

            <article className="landing-deal-card">
              <div className="landing-deal-thumb">
                <span className="landing-deal-thumb-icon" aria-hidden="true">🥤</span>
              </div>
              <div className="landing-deal-meta">
                <span className="landing-deal-badge">★ 4.0</span>
                <h3 className="landing-deal-name">Cold Drinks</h3>
                <p className="landing-deal-sub">Refreshments</p>
              </div>
              <div className="landing-deal-price">$46</div>
            </article>

            <article className="landing-deal-card">
              <div className="landing-deal-thumb">
                <span className="landing-deal-thumb-icon" aria-hidden="true">🥫</span>
              </div>
              <div className="landing-deal-meta">
                <span className="landing-deal-badge">★ 4.0</span>
                <h3 className="landing-deal-name">Canned Goods</h3>
                <p className="landing-deal-sub">Pantry essentials</p>
              </div>
              <div className="landing-deal-price">$16</div>
            </article>

            <article className="landing-deal-card">
              <div className="landing-deal-thumb">
                <span className="landing-deal-thumb-icon" aria-hidden="true">🧼</span>
              </div>
              <div className="landing-deal-meta">
                <span className="landing-deal-badge">★ 4.0</span>
                <h3 className="landing-deal-name">Household</h3>
                <p className="landing-deal-sub">Daily needs</p>
              </div>
              <div className="landing-deal-price">$60</div>
            </article>

            <article className="landing-deal-card">
              <div className="landing-deal-thumb">
                <span className="landing-deal-thumb-icon" aria-hidden="true">🧴</span>
              </div>
              <div className="landing-deal-meta">
                <span className="landing-deal-badge">★ 4.0</span>
                <h3 className="landing-deal-name">Personal Care</h3>
                <p className="landing-deal-sub">Hygiene items</p>
              </div>
              <div className="landing-deal-price">$32</div>
            </article>
          </div>
        </section>

        <section
          ref={aboutRef}
          id="about"
          className="landing-section landing-container"
          aria-label="About the system"
        >
          <div className="landing-section-head landing-animate-in landing-delay-2">
            <h2 className="landing-section-title">{content.aboutTitle}</h2>
            <p className="landing-section-subtitle">{content.aboutSubtitle}</p>
          </div>

          <div className="landing-about-gallery" aria-label="Store gallery">
            <div className="landing-about-photo">
              <img src="/deal-1.jpg" alt="" className="landing-about-img" />
            </div>
            <div className="landing-about-photo">
              <img src="/deal-2.jpg" alt="" className="landing-about-img" />
            </div>
            <div className="landing-about-photo">
              <img src="/deal-3.jpg" alt="" className="landing-about-img" />
            </div>
            <div className="landing-about-photo">
              <img src="/deal-4.jpg" alt="" className="landing-about-img" />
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
