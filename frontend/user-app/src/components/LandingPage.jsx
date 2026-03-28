import { useMemo } from 'react';
import '../styles/LandingPage.css';

export default function LandingPage({ onOpenLogin }) {
  const features = useMemo(
    () => [
      {
        icon: '📦',
        title: 'Product Management',
        description: 'Add, edit, and manage store products with clear status and fast updates.',
        bullets: ['Edit', 'Delete', 'Stock status'],
      },
      {
        icon: '👥',
        title: 'Customer Management',
        description: 'Keep customer records organized for smooth transactions and better tracking.',
        bullets: ['Select customer', 'Clean history', 'No clutter'],
      },
      {
        icon: '📈',
        title: 'Sales Reporting',
        description: 'Daily, weekly, and monthly reports with accurate, non-duplicated time ranges.',
        bullets: ['Accurate periods', 'Revenue + discount', 'Recent transactions'],
      },
      {
        icon: '🧾',
        title: 'Admin & Cashier Tools',
        description: 'Role-based workflows for admins and cashiers so tasks stay simple and focused.',
        bullets: ['Admin dashboard', 'Cashier flow', 'Smooth navigation'],
      },
      {
        icon: '💸',
        title: 'Discount Insights',
        description: 'See who received discounts directly from report summaries.',
        bullets: ['Clickable totals', 'Customer breakdown', 'Period aware'],
      },
      {
        icon: '🛒',
        title: 'Smooth Checkout',
        description: 'A cashier-friendly purchase flow with a prompt when subtotal reaches ₱5,000.',
        bullets: ['Popup prompt', 'Quick confirmation', 'Less mistakes'],
      },
    ],
    []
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
                  Modern • Inventory • Reports
                </div>
                <h1 className="landing-hero-title landing-hero-title-simple">Sari-Sari Store</h1>
                <p className="landing-hero-subtitle landing-hero-subtitle-simple">
                  Inventory System • Manage your store inventory, track sales, and serve customers efficiently.
                </p>
                <button
                  type="button"
                  className="landing-btn landing-btn-primary landing-login-cta"
                  onClick={onOpenLogin}
                >
                  Login
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="landing-section landing-container landing-features-bottom" aria-label="System Features">
          <div className="landing-section-head">
            <h2 className="landing-section-title">System Features</h2>
            <p className="landing-section-subtitle">
              Everything is organized into clean modules so your team can work faster with accurate data.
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
              <div className="landing-footer-text">Inventory System • Built for daily store operations</div>
            </div>
            <div className="landing-footer-right">
              <button type="button" className="landing-footer-link" onClick={onOpenLogin}>
                Login
              </button>
              <button
                type="button"
                className="landing-footer-top"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                Back to top
              </button>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
