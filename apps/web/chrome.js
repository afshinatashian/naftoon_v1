/* Naftoon shared chrome — injected header & footer + page scaler */
(function () {
  const MOBILE_BREAKPOINT = 1100;

  // Clean URLs (root-relative). Nginx redirects legacy /pages/*.html paths to these.
  const NAV = [
    { label: 'Home', href: '/', id: 'home' },
    { label: 'Our Services', href: '/services', id: 'services' },
    { label: 'Products', href: '/products', id: 'products' },
    { label: 'Supply', href: '/supply', id: 'supply' },
    { label: 'Sales', href: '/sales', id: 'sales' },
    { label: 'Operations', href: '/operations', id: 'operations' },
    { label: 'Pricing', href: '/pricing', id: 'pricing' },
    { label: 'About us', href: '/about', id: 'about' },
    { label: 'News & Media', href: '/news', id: 'news' },
    { label: 'Contact us', href: '/contact', id: 'contact' },
  ];

  const SERVICES_MENU = [
    { title: 'Renewable and green energies', items: null, href: '/services#renewable' },
    { title: 'Logistics', items: ['Warehousing', 'Transportation', 'Customs clearance', 'Industrial packaging'] },
    { title: 'Industrial Equipment', items: ['Oil and petrochemical industries', 'Agricultural machinery', 'Laboratory equipment', 'Packaging and processing machinery'] },
    { title: 'Transportation', items: ['Warehousing', 'Customs clearance', 'Industrial packaging'] },
    { title: 'Agriculture', items: ['Fertilizers', 'Pesticides and pesticides', 'Export products', 'Seeds and inputs'] },
    { title: 'Basic commodities', items: ['Grains', 'Oilseeds and oils', 'Sugar and legumes', 'Livestock and poultry feed', 'Basic agricultural commodities', 'Logistics equipment'] },
    { title: 'Raw materials', items: ['Oil and gas', 'Petrochemicals', 'Industries Chemical', 'Cosmetic', 'Mineral'] },
  ];
  window.NAFTOON_SERVICES_MENU = SERVICES_MENU;

  function inPages() {
    return !!location.pathname.match(/\/pages\//);
  }

  function rel(href) {
    // Absolute (root-relative) paths pass through — they work from any depth
    // and let Nginx resolve them via the clean-URL rewrites.
    if (typeof href === 'string' && href.startsWith('/')) return href;
    // Legacy fallback for any caller still using filename refs.
    if (href === 'index.html') return inPages() ? '../index.html' : 'index.html';
    if (inPages()) return href.replace(/^pages\//, '');
    return href;
  }

  function assetPath(p) {
    return (inPages() ? '../' : '') + p;
  }

  // Services links currently point to anchors that don't all exist on services.html.
  // To avoid 404 anchors, all sub-items deep-link to the services page (no hash).
  function servicesHref(href) {
    if (href) return rel(href);
    return '/services';
  }

  function servicesMegaMenu() {
    const cols = SERVICES_MENU.map((c) => {
      const titleHref = c.href ? rel(c.href) : '/services';
      const sub = c.items
        ? `<ul>${c.items
            .map(
              (i) =>
                `<li><a href="/services">${i}</a></li>`,
            )
            .join('')}</ul>`
        : `<div class="mm-tag">Overview</div>`;
      return `<div class="mm-col">
        <a class="mm-title" href="${titleHref}">${c.title}</a>
        ${sub}
      </div>`;
    }).join('');
    return `<div class="mega-menu" data-mm><div class="mm-grid">${cols}</div></div>`;
  }

  function header(activeId, onDark) {
    const ul = NAV.map((n) => {
      const hasMega = n.id === 'services';
      const active = n.id === activeId ? 'is-active' : '';
      const ariaCurrent = n.id === activeId ? ' aria-current="page"' : '';
      const inner = `<a href="${rel(n.href)}" class="${active}"${ariaCurrent}>${n.label}${hasMega ? ' <span class="caret" aria-hidden="true">▾</span>' : ''}</a>`;
      const mega = hasMega ? servicesMegaMenu() : '';
      return `<li class="${hasMega ? 'has-mega' : ''}">${inner}${mega}</li>`;
    }).join('');
    const logoSrc = assetPath('assets/naftoon-logo.png');
    return `
      <header class="site-header ${onDark ? 'on-dark' : ''}" role="banner">
        <a class="logo-badge" href="${rel('index.html')}" aria-label="Naftoon — Home">
          <div class="shield" aria-hidden="true"></div>
          <img src="${logoSrc}" alt="" width="129" height="129"/>
          <div class="name">Naftoon</div>
        </a>
        <nav class="site-nav" aria-label="Primary">
          <ul>${ul}</ul>
        </nav>
        <a class="header-pill" href="tel:+9821123" aria-label="Call us">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16.5v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 1.12 3.82 2 2 0 0 1 3.11 1.64h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 9.55a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2z"/></svg>
          <span class="num">+9821123</span>
        </a>
        <button class="header-search" type="button" aria-label="Search (coming soon)" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        </button>
        <button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
      </header>`;
  }

  function mobileNav(activeId) {
    const links = NAV.map((n) => {
      const active = n.id === activeId ? 'is-active' : '';
      const ariaCurrent = n.id === activeId ? ' aria-current="page"' : '';
      if (n.id === 'services') {
        const subId = `mn-sub-${n.id}`;
        const subContent = SERVICES_MENU.map((c) => {
          const titleHref = c.href ? rel(c.href) : '/services';
          const items = c.items
            ? c.items
                .map((i) => `<a href="/services">${i}</a>`)
                .join('')
            : '';
          return `<div class="sub-group">
            <a class="sub-title" href="${titleHref}">${c.title}</a>
            ${items}
          </div>`;
        }).join('');
        return `<li>
          <button type="button" class="${active}" aria-expanded="false" aria-controls="${subId}" data-expand>
            ${n.label}
            <span aria-hidden="true">+</span>
          </button>
          <div class="sub" id="${subId}">${subContent}</div>
        </li>`;
      }
      return `<li><a href="${rel(n.href)}" class="${active}"${ariaCurrent}>${n.label}</a></li>`;
    }).join('');

    return `
      <aside class="mobile-nav" id="mobile-nav" role="dialog" aria-label="Site navigation" aria-modal="true">
        <div class="mobile-nav-header">
          <a class="brand" href="${rel('index.html')}">
            <img src="${assetPath('assets/naftoon-logo.png')}" alt="" width="30" height="30"/>
            <span>Naftoon</span>
          </a>
          <button type="button" class="close-btn" aria-label="Close menu" data-close>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
        <ul>${links}</ul>
        <div class="nav-extras">
          <a href="tel:+9821123">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 16.5v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 1.12 3.82 2 2 0 0 1 3.11 1.64h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 9.55a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2z"/></svg>
            +98 21 123
          </a>
        </div>
      </aside>`;
  }

  function footer() {
    const r = inPages() ? '../' : '';
    return `
      <footer class="site-footer" role="contentinfo">
        <div class="footer-grid">
          <div class="footer-desc">We are a leading producer of the energy and chemicals that drive global commerce and enhance the lives of people around the globe.</div>
          <div class="footer-logo">
            <div class="pad" aria-hidden="true"></div>
            <img src="${r}assets/naftoon-logo.png" alt="" width="197" height="197"/>
            <span>Naftoon<br/>Company</span>
          </div>
          <div class="social" aria-label="Follow us on social media">
            <a href="https://twitter.com/" target="_blank" rel="noopener noreferrer" aria-label="Twitter"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 5.8c-.7.3-1.5.5-2.4.6.9-.5 1.5-1.3 1.8-2.3-.8.5-1.7.8-2.6 1-.8-.8-1.9-1.3-3.1-1.3-2.4 0-4.3 1.9-4.3 4.3 0 .3 0 .7.1 1C7.7 8.9 4.1 7 1.7 4.1c-.4.6-.6 1.4-.6 2.2 0 1.5.8 2.8 1.9 3.6-.7 0-1.4-.2-2-.5v.1c0 2.1 1.5 3.8 3.5 4.2-.4.1-.7.1-1.1.1-.3 0-.5 0-.8-.1.5 1.7 2.1 2.9 4 3-1.5 1.1-3.3 1.8-5.3 1.8H0c2 1.3 4.3 2 6.7 2 8.1 0 12.5-6.7 12.5-12.5v-.6c.9-.6 1.6-1.4 2.2-2.3z"/></svg></a>
            <a href="https://t.me/" target="_blank" rel="noopener noreferrer" aria-label="Telegram"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 3 2 11l5 2 2 6 3-3 5 4 5-17z"/></svg></a>
            <a href="https://wa.me/" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2zm5.4 14.2c-.2.6-1.2 1.2-1.7 1.3-.4 0-1 0-1.6-.2-.4-.1-.9-.3-1.5-.6a11 11 0 0 1-4.3-3.8c-.3-.5-.7-1.1-.8-1.7s0-1.1.2-1.5c.2-.3.4-.5.6-.6h.5c.2 0 .3 0 .5.4l.7 1.7c0 .2 0 .3-.1.4l-.3.4c-.1.2-.3.3-.1.5.5.8 1 1.4 1.7 1.9.8.6 1.5.7 1.7.8s.4 0 .6-.2l.7-.8c.2-.2.3-.2.6-.1l1.6.8c.3.1.4.2.5.3 0 .1 0 .6-.2 1.1z"/></svg></a>
            <a href="https://instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></a>
          </div>
        </div>

        <div class="footer-up">
          <button type="button" onclick="window.scrollTo({top:0,behavior:'smooth'})" aria-label="Back to top">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>
          </button>
        </div>

        <div class="footer-companies">
          <a class="footer-company" href="#" rel="noopener"><img src="${r}assets/petronaftoon-logo.png" alt="" width="84" loading="lazy"/><span>PetroNaftoon<br/>Company</span></a>
          <a class="footer-company" href="#" rel="noopener"><img src="${r}assets/koohrang-logo.png" alt="" width="84" loading="lazy"/><span>koohrang<br/>Company</span></a>
        </div>

        <div class="footer-copyright">Copyright © 2010-<span data-current-year>${new Date().getFullYear()}</span> Naftoon Company. All rights reserved.</div>
      </footer>`;
  }

  function priceWidget() {
    const pricingHref = '/pricing';
    if (window.NaftoonPriceWidget && typeof window.NaftoonPriceWidget.markup === 'function') {
      return window.NaftoonPriceWidget.markup({ pricingHref });
    }
    // If the widget script hasn't loaded yet, emit a placeholder that the
    // widget will hydrate on mount.
    return '<section class="price-widget" data-pw-pending data-pricing-href="' + pricingHref + '"></section>';
  }

  // Only scale the page on desktop; on tablet/mobile we hand off to CSS.
  function scaleStage() {
    const stage = document.querySelector('.stage');
    if (!stage) return;
    const page = stage.querySelector('.page');
    if (!page) return;
    const fit = () => {
      if (window.innerWidth < MOBILE_BREAKPOINT) {
        page.style.transform = '';
        stage.style.height = '';
        return;
      }
      const scale = window.innerWidth / 1440;
      page.style.transform = `scale(${scale})`;
      stage.style.height = page.offsetHeight * scale + 'px';
    };
    new ResizeObserver(fit).observe(page);
    window.addEventListener('resize', fit);
    fit();
  }

  function wireMobileNav() {
    const toggle = document.querySelector('.nav-toggle');
    const drawer = document.querySelector('#mobile-nav');
    if (!toggle || !drawer) return;

    const isMobile = () => window.innerWidth < MOBILE_BREAKPOINT;
    const sync = () => {
      // Visibility is fully controlled by CSS media query; we only ensure
      // the drawer auto-closes when the viewport grows past the breakpoint.
      if (!isMobile() && drawer.classList.contains('is-open')) {
        close();
      }
    };

    function open() {
      drawer.classList.add('is-open');
      document.body.classList.add('no-scroll');
      toggle.setAttribute('aria-expanded', 'true');
      const firstFocusable = drawer.querySelector('a, button');
      if (firstFocusable) firstFocusable.focus();
    }
    function close() {
      drawer.classList.remove('is-open');
      document.body.classList.remove('no-scroll');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
    toggle.addEventListener('click', () => {
      drawer.classList.contains('is-open') ? close() : open();
    });
    drawer.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-close]')) {
        close();
        return;
      }
      const expander = target.closest('[data-expand]');
      if (expander) {
        const sub = expander.parentElement.querySelector('.sub');
        const open = expander.getAttribute('aria-expanded') === 'true';
        expander.setAttribute('aria-expanded', String(!open));
        if (sub) sub.classList.toggle('is-open', !open);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) close();
    });

    window.addEventListener('resize', sync);
    sync();
  }

  function addSkipLink() {
    if (document.querySelector('.skip-link')) return;
    const a = document.createElement('a');
    a.href = '#main';
    a.className = 'skip-link';
    a.textContent = 'Skip to content';
    document.body.insertBefore(a, document.body.firstChild);
  }

  function hydratePriceWidget() {
    // If the widget markup was rendered as a pending placeholder (because
    // price-widget.js loaded after chrome.js), swap it in now and mount.
    const pending = document.querySelector('.price-widget[data-pw-pending]');
    if (pending && window.NaftoonPriceWidget) {
      const pricingHref = pending.getAttribute('data-pricing-href') || '#';
      pending.outerHTML = window.NaftoonPriceWidget.markup({ pricingHref });
    }
    if (window.NaftoonPriceWidget && typeof window.NaftoonPriceWidget.mount === 'function') {
      window.NaftoonPriceWidget.mount();
    }
  }

  function tagMain() {
    // Find the first non-header section and give it id="main" for the skip link target.
    const main = document.querySelector('[data-main], main');
    if (main) {
      main.id = main.id || 'main';
      return;
    }
    const page = document.querySelector('.page, .inner-page');
    if (!page) return;
    const firstSection = page.querySelector('section, .content');
    if (firstSection && !document.querySelector('#main')) {
      firstSection.id = 'main';
      firstSection.setAttribute('tabindex', '-1');
    }
  }

  // ----------------------------------------------------------------
  // Site-settings application — fetches /settings/public and patches
  // the header logo, phone pill and footer social links in-place.
  // ----------------------------------------------------------------
  const SETTINGS_CACHE_KEY = 'naftoon_settings_cache_v1';
  const SETTINGS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  function readSettingsCache() {
    try {
      const raw = sessionStorage.getItem(SETTINGS_CACHE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return null;
      if (Date.now() - obj.t > SETTINGS_CACHE_TTL_MS) return null;
      return obj.v;
    } catch {
      return null;
    }
  }
  function writeSettingsCache(value) {
    try {
      sessionStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify({ t: Date.now(), v: value }));
    } catch {
      /* sessionStorage may be unavailable; safe to ignore */
    }
  }

  function applyHeaderLogo(settings) {
    const logoEl = document.querySelector('.logo-badge img');
    if (logoEl && settings.headerLogoUrl) {
      logoEl.src = settings.headerLogoUrl;
      logoEl.alt = settings.headerLogoAltText || settings.siteName || '';
    }
    const nameEl = document.querySelector('.logo-badge .name');
    if (nameEl && settings.siteName) nameEl.textContent = settings.siteName;

    const drawerImg = document.querySelector('.mobile-nav .brand img');
    if (drawerImg && settings.headerLogoUrl) drawerImg.src = settings.headerLogoUrl;
    const drawerName = document.querySelector('.mobile-nav .brand span');
    if (drawerName && settings.siteName) drawerName.textContent = settings.siteName;
  }

  function applyHeaderPhone(settings) {
    const primary = (settings.headerPhone || '').trim();
    const headerPill = document.querySelector('.header-pill');
    const headerPillNum = headerPill && headerPill.querySelector('.num');
    if (headerPill && primary) {
      headerPill.setAttribute('href', 'tel:' + primary.replace(/\s+/g, ''));
      if (headerPillNum) headerPillNum.textContent = primary;
    } else if (headerPill && !primary) {
      headerPill.style.display = 'none';
    }

    const drawerPhone = document.querySelector('.mobile-nav .nav-extras a[href^="tel:"]');
    if (drawerPhone) {
      if (primary) {
        drawerPhone.setAttribute('href', 'tel:' + primary.replace(/\s+/g, ''));
        // Preserve the leading SVG icon, replace the text after it.
        const textNode = Array.from(drawerPhone.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
        if (textNode) textNode.textContent = ' ' + primary;
      } else {
        drawerPhone.style.display = 'none';
      }
    }
  }

  function applySocialLinks(settings) {
    // Map aria-label → settings key. We can't rely on icon class, but every
    // footer social link already has an aria-label that we author.
    const map = {
      Twitter: settings.socialTwitter,
      Telegram: settings.socialTelegram,
      WhatsApp: settings.socialWhatsapp,
      Instagram: settings.socialInstagram,
      LinkedIn: settings.socialLinkedin,
      YouTube: settings.socialYoutube,
    };
    document.querySelectorAll('.site-footer .social a').forEach((a) => {
      const label = a.getAttribute('aria-label');
      if (!label) return;
      const url = (map[label] || '').trim();
      if (url) {
        a.setAttribute('href', url);
        a.style.display = '';
      } else {
        // Hide network if not configured — keeps the row clean.
        a.style.display = 'none';
      }
    });
  }

  function applyFavicon(settings) {
    const url = (settings.faviconUrl || '').trim();
    if (!url) return;
    // Replace (or create) the active favicon <link>. Browsers also cache aggressively,
    // so we append a cache-busting query string so an admin change takes effect on hard-refresh.
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    // Pick a sensible MIME from extension; browsers will accept omission too.
    const lower = url.toLowerCase().split('?')[0];
    if (lower.endsWith('.svg')) link.type = 'image/svg+xml';
    else if (lower.endsWith('.png')) link.type = 'image/png';
    else if (lower.endsWith('.ico')) link.type = 'image/x-icon';
    else link.removeAttribute('type');
    // Append a cache-buster so an admin change takes effect on hard-refresh.
    // Prefer faviconMediaId (stable per upload); fall back to a coarse timestamp.
    const bust = settings.faviconMediaId != null
      ? String(settings.faviconMediaId)
      : String(Math.floor(Date.now() / 60000));
    link.href = url + (url.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(bust);
    // Remove any stale shortcut icon to avoid double-favicon weirdness in older browsers
    document
      .querySelectorAll('link[rel="shortcut icon"], link[rel="apple-touch-icon"]')
      .forEach((n) => n.parentNode && n.parentNode.removeChild(n));
  }

  function applySettings(settings) {
    if (!settings || typeof settings !== 'object') return;
    try {
      applyFavicon(settings);
      applyHeaderLogo(settings);
      applyHeaderPhone(settings);
      applySocialLinks(settings);
    } catch (err) {
      // Settings application must never break the page; log and move on.
      // eslint-disable-next-line no-console
      console.warn('applySettings failed:', err);
    }
  }

  function loadAndApplySettings() {
    const cached = readSettingsCache();
    if (cached) applySettings(cached);

    if (typeof NaftoonAPI === 'undefined' || !NaftoonAPI.getSettings) return;
    NaftoonAPI.getSettings()
      .then((settings) => {
        writeSettingsCache(settings);
        applySettings(settings);
      })
      .catch(() => {
        /* leave the static defaults that the markup already has */
      });
  }

  window.NaftoonChrome = {
    mount({ active, onDark }) {
      const headerHost = document.querySelector('[data-naftoon-header]');
      const footerHost = document.querySelector('[data-naftoon-footer]');
      if (headerHost) {
        headerHost.outerHTML = header(active, !!onDark);
        // Insert the mobile drawer right after the header for tab order.
        const newHeader = document.querySelector('.site-header');
        if (newHeader) {
          newHeader.insertAdjacentHTML('afterend', mobileNav(active));
        }
      }
      if (footerHost) {
        const skip = active === 'pricing' || active === 'admin';
        const html = (skip ? '' : priceWidget()) + footer();
        footerHost.outerHTML = html;
      }
      addSkipLink();
      tagMain();
      scaleStage();
      wireMobileNav();
      hydratePriceWidget();
      loadAndApplySettings();
    },
  };
})();
