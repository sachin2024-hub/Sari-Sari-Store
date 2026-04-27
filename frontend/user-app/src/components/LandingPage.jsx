import { useMemo, useRef, useEffect, useState } from 'react';
import '../styles/LandingPage.css';
import { getLandingContent } from '../i18n/appStrings.js';

export default function LandingPage({ onOpenLogin, language = 'English' }) {
  const content = useMemo(() => getLandingContent(language), [language]);
  const featuresRef = useRef(null);
  const aboutRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [featuresVisible, setFeaturesVisible] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const prefersReduced = useMemo(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  , []);

  const features = useMemo(() => content.features, [content]);

  const scrollToEl = (el) => {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleNav = (target) => {
    setMobileOpen(false);
    if (target === 'home') return scrollToEl(document.documentElement);
    if (target === 'about') return scrollToEl(aboutRef.current);
    if (target === 'features') return scrollToEl(featuresRef.current);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (prefersReduced) { setFeaturesVisible(true); return; }
    const el = featuresRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setFeaturesVisible(true); obs.disconnect(); } },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [prefersReduced]);

  const categories = [
    { icon: '🍪', name: 'Snacks & Candies', desc: 'Best sellers today',   img: '/deal-snacks.jpg',       tag: 'Popular'   },
    { icon: '🥤', name: 'Cold Drinks',       desc: 'Refreshments',         img: '/deal-drinks.jpg',       tag: 'Fresh'     },
    { icon: '🥫', name: 'Canned Goods',      desc: 'Pantry staples',       img: '/deal-canned.jpg',       tag: 'Essential' },
    { icon: '🧼', name: 'Household',         desc: 'Daily needs',          img: '/deal-household.jpg',    tag: 'Must-Have' },
    { icon: '🧴', name: 'Personal Care',     desc: 'Hygiene items',        img: '/deal-personal-care.jpg',tag: 'New'       },
  ];

  const stats = [
    { value: '500+',   label: 'Products Tracked'      },
    { value: '1,200+', label: 'Daily Transactions'    },
    { value: '3',      label: 'Languages Supported'   },
    { value: '99.9%',  label: 'System Uptime'         },
  ];

  const testimonials = [
    { name: 'Maria Santos', role: 'Store Owner', avatar: '👩', text: 'This system made managing my inventory so much easier. I can now track everything in real-time!' },
    { name: 'Jose Reyes',   role: 'Cashier',     avatar: '👨', text: 'The checkout process is very smooth and simple. My customers love the faster service.' },
    { name: 'Ana Cruz',     role: 'Admin',        avatar: '👩‍💼', text: 'Sales reports help me make better business decisions every day. Highly recommended!' },
  ];

  return (
    <div className="lp">

      {/* ── NAVBAR ── */}
      <header className={`lp-nav${scrolled ? ' lp-nav--solid' : ''}`}>
        <div className="lp-wrap lp-nav__inner">
          <div className="lp-nav__brand">
            <span className="lp-nav__icon">🏪</span>
            <span className="lp-nav__name">Sari-Sari Store</span>
          </div>

          <div className="lp-nav__right">
            <nav className="lp-nav__links" aria-label="Primary navigation">
              {['home','about','features'].map(t => (
                <button key={t} type="button" className="lp-nav__link" onClick={() => handleNav(t)}>
                  {t === 'home' ? content.navHome : t === 'about' ? content.navAbout : content.navFeatures}
                </button>
              ))}
            </nav>
            <div className="lp-nav__divider" aria-hidden="true" />
            <button type="button" id="nav-login-btn" className="lp-btn lp-btn--pill" onClick={onOpenLogin}>
              {content.login}
            </button>
            <button type="button" className={`lp-hamburger${mobileOpen ? ' open' : ''}`} aria-label="Menu" onClick={() => setMobileOpen(v => !v)}>
              <span/><span/><span/>
            </button>
          </div>
        </div>

        <div className={`lp-mobile-menu${mobileOpen ? ' lp-mobile-menu--open' : ''}`}>
          {['home','about','features'].map(t => (
            <button key={t} type="button" className="lp-mobile-menu__link" onClick={() => handleNav(t)}>
              {t === 'home' ? content.navHome : t === 'about' ? content.navAbout : content.navFeatures}
            </button>
          ))}
          <button type="button" className="lp-btn lp-btn--pill" onClick={() => { setMobileOpen(false); onOpenLogin(); }}>
            {content.login}
          </button>
        </div>
      </header>

      <main>

        {/* ── HERO ── */}
        <section className="lp-hero" aria-label="Hero">
          <div className="lp-hero__bg" style={{ backgroundImage: "url('/landing-bg.webp')" }} />
          <div className="lp-hero__overlay" />

          <div className="lp-wrap lp-hero__inner">
            <div className="lp-hero__content lp-anim lp-anim--d1">
              <div className="lp-hero__badge">✨ {content.heroBadge}</div>
              <h1 className="lp-hero__title">
                Your Smart<br/>
                <span className="lp-hero__accent">Sari-Sari</span> Store<br/>
                System
              </h1>
              <p className="lp-hero__sub">{content.heroSubtitle}</p>
              <div className="lp-hero__actions">
                <button type="button" id="hero-login-btn" className="lp-btn lp-btn--hero" onClick={onOpenLogin}>
                  Get Started Free <span>→</span>
                </button>
                <button type="button" className="lp-btn lp-btn--ghost" onClick={() => handleNav('features')}>
                  See Features
                </button>
              </div>
              <div className="lp-hero__trust">
                <div className="lp-trust__avatars" aria-hidden="true">
                  {['👩','👨','👩‍💼','👨‍💼'].map((a,i) => <span key={i} className="lp-trust__av">{a}</span>)}
                </div>
                <span className="lp-trust__text">Trusted by <strong>200+ store owners</strong> in the Philippines</span>
              </div>
            </div>

            <div className="lp-hero__visual lp-anim lp-anim--d3" aria-hidden="true">
              <div className="lp-hero__card">
                <img src="/landing-hero.jpg" alt="" className="lp-hero__card-img" />
                <div className="lp-hero__card-overlay">
                  <span className="lp-hero__live-dot" />
                  <span>Live Inventory</span>
                </div>
              </div>
              <div className="lp-hero__float lp-hero__float--tl">
                <span>📊</span>
                <div><div className="lp-float__label">Daily Sales</div><div className="lp-float__val">₱12,480</div></div>
              </div>
              <div className="lp-hero__float lp-hero__float--br">
                <span>✅</span>
                <div><div className="lp-float__label">Stock Updated</div><div className="lp-float__val">Just now</div></div>
              </div>
            </div>
          </div>

          <div className="lp-hero__scroll" aria-hidden="true"><span /></div>
        </section>

        {/* ── STATS ── */}
        <section className="lp-stats" aria-label="Statistics">
          <div className="lp-wrap lp-stats__grid">
            {stats.map((s,i) => (
              <div key={i} className="lp-stat">
                <div className="lp-stat__val">{s.value}</div>
                <div className="lp-stat__lbl">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── CATEGORIES ── */}
        <section className="lp-cats lp-wrap" aria-label="Product categories">
          <div className="lp-section-head">
            <div className="lp-tag">🛒 Our Products</div>
            <h2 className="lp-section-head__title">{content.dealTitle}</h2>
            <p className="lp-section-head__sub">{content.dealSubtitle}</p>
          </div>
          <div className="lp-cats__grid">
            {categories.map((c,i) => (
              <article key={i} className="lp-cat-card">
                <div className="lp-cat-card__img-wrap">
                  <img src={c.img} alt={c.name} className="lp-cat-card__img" onError={e => e.target.style.display='none'} />
                  <div className="lp-cat-card__icon" aria-hidden="true">{c.icon}</div>
                  <div className="lp-cat-card__tag">{c.tag}</div>
                </div>
                <div className="lp-cat-card__body">
                  <h3 className="lp-cat-card__name">{c.name}</h3>
                  <p className="lp-cat-card__desc">{c.desc}</p>
                  <div className="lp-cat-card__stars" aria-label="Rating 4.0">
                    ★★★★☆ <span>4.0</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ── ABOUT ── */}
        <section ref={aboutRef} id="about" className="lp-about" aria-label="About">
          <div className="lp-wrap lp-about__inner">
            <div className="lp-about__content">
              <div className="lp-tag">🏪 About Us</div>
              <h2 className="lp-about__title">{content.aboutTitle}</h2>
              <p className="lp-about__text">{content.aboutSubtitle}</p>
              <ul className="lp-about__list">
                {['Real-time inventory tracking','Multi-language support','Role-based access control','Complete sales analytics'].map(item => (
                  <li key={item} className="lp-about__item"><span className="lp-about__check">✓</span>{item}</li>
                ))}
              </ul>
              <button type="button" id="about-login-btn" className="lp-btn lp-btn--pill lp-about__cta" onClick={onOpenLogin}>
                Start Managing Your Store →
              </button>
            </div>
            <div className="lp-about__gallery" aria-label="Store gallery">
              <div className="lp-gallery">
                <div className="lp-gallery__img lp-gallery__img--tall"><img src="/deal-1.jpg" alt="Store" /></div>
                <div className="lp-gallery__img"><img src="/deal-2.jpg" alt="Store" /></div>
                <div className="lp-gallery__img"><img src="/deal-3.jpg" alt="Store" /></div>
              </div>
            </div>
          </div>
        </section>

        {/* ── FEATURES ── */}
        <section
          ref={featuresRef}
          id="features"
          className={`lp-features lp-wrap${featuresVisible ? ' lp-features--visible' : ''}`}
          aria-label="System Features"
        >
          <div className="lp-section-head">
            <div className="lp-tag">⚙️ System Features</div>
            <h2 className="lp-section-head__title">{content.featuresTitle}</h2>
            <p className="lp-section-head__sub">{content.featuresSubtitle}</p>
          </div>
          <div className="lp-features__grid">
            {features.map((f,i) => (
              <article key={f.title} className="lp-feat-card" style={{ transitionDelay: `${i*80}ms` }}>
                <div className="lp-feat-card__icon-wrap">
                  <span className="lp-feat-card__icon">{f.icon}</span>
                </div>
                <h3 className="lp-feat-card__title">{f.title}</h3>
                <p className="lp-feat-card__desc">{f.description}</p>
                <span className="lp-feat-card__arrow">→</span>
              </article>
            ))}
          </div>
        </section>

        {/* ── TESTIMONIALS ── */}
        <section className="lp-testi" aria-label="Testimonials">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <div className="lp-tag">💬 Testimonials</div>
              <h2 className="lp-section-head__title">What Store Owners Say</h2>
            </div>
            <div className="lp-testi__grid">
              {testimonials.map((t,i) => (
                <article key={i} className="lp-testi-card">
                  <div className="lp-testi-card__stars">★★★★★</div>
                  <p className="lp-testi-card__text">"{t.text}"</p>
                  <div className="lp-testi-card__author">
                    <span className="lp-testi-card__avatar">{t.avatar}</span>
                    <div>
                      <div className="lp-testi-card__name">{t.name}</div>
                      <div className="lp-testi-card__role">{t.role}</div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="lp-cta lp-wrap" aria-label="Call to action">
          <div className="lp-cta__inner">
            <h2 className="lp-cta__title">Ready to Run Your Store Smarter?</h2>
            <p className="lp-cta__sub">Join hundreds of sari-sari store owners who trust this system every day.</p>
            <button type="button" id="cta-login-btn" className="lp-btn lp-btn--cta" onClick={onOpenLogin}>
              Get Started Now →
            </button>
          </div>
        </section>

      </main>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-wrap lp-footer__inner">
          <div className="lp-footer__brand">
            <span>🏪</span>
            <span className="lp-nav__name">Sari-Sari Store</span>
          </div>
          <p className="lp-footer__tagline">Smart Inventory System for Filipino Sari-Sari Stores</p>
          <div className="lp-footer__links">
            {['home','about','features'].map(t => (
              <button key={t} type="button" className="lp-footer__link" onClick={() => handleNav(t)}>
                {t.charAt(0).toUpperCase()+t.slice(1)}
              </button>
            ))}
            <button type="button" className="lp-footer__link" onClick={onOpenLogin}>Login</button>
          </div>
          <div className="lp-footer__bottom">
            <span>© {new Date().getFullYear()} Sari-Sari Store System. All rights reserved.</span>
            <button type="button" className="lp-back-top" onClick={() => scrollToEl(document.documentElement)}>↑ Top</button>
          </div>
        </div>
      </footer>

    </div>
  );
}
