(() => {
  const menu = document.getElementById('main-sidebar');
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('toggle-menu');
  const theme = document.getElementById('theme-toggle');
  const dropdowns = Array.from(document.querySelectorAll('.nav-dropdown'));
  const desktopQuery = () => window.innerWidth > 1180;

  function closeDropdowns(except = null) {
    dropdowns.forEach(dd => {
      if (dd === except) return;
      dd.classList.remove('open');
      dd.querySelector('.nav-dropdown-btn')?.setAttribute('aria-expanded', 'false');
    });
  }

  function closeMobileMenu() {
    menu?.classList.remove('open');
    nav?.classList.remove('visible');
    toggle?.setAttribute('aria-expanded', 'false');
  }

  function syncActive() {
    const page = (location.hash.slice(1) || 'inicio').split('?')[0];
    document.querySelectorAll('[data-nav]').forEach(n => {
      n.classList.toggle('active', n.dataset.nav === page);
    });
    dropdowns.forEach(dd => {
      dd.classList.toggle('has-active', Boolean(dd.querySelector('a.active')));
    });
  }

  toggle?.addEventListener('click', () => {
    const isOpen = menu.classList.contains('open');
    toggle.setAttribute('aria-expanded', String(!isOpen));
    menu.classList.toggle('open');
  });

  dropdowns.forEach(dd => {
    const btn = dd.querySelector('.nav-dropdown-btn');
    let hoverTimer = null;

    btn?.addEventListener('click', e => {
      e.stopPropagation();
      const willOpen = !dd.classList.contains('open');
      closeDropdowns(willOpen ? dd : null);
      dd.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });

    dd.addEventListener('mouseenter', () => {
      if (!desktopQuery()) return;
      clearTimeout(hoverTimer);
      closeDropdowns(dd);
      dd.classList.add('open');
      btn?.setAttribute('aria-expanded', 'true');
    });

    dd.addEventListener('mouseleave', () => {
      if (!desktopQuery()) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        dd.classList.remove('open');
        btn?.setAttribute('aria-expanded', 'false');
      }, 140);
    });
  });

  document.querySelectorAll('.sidebar-nav a').forEach(a => {
    a.addEventListener('click', () => {
      closeDropdowns();
      closeMobileMenu();
      setTimeout(syncActive, 0);
    });
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.nav-dropdown')) {
      closeDropdowns();
    }
    if (!desktopQuery() && menu?.classList.contains('open') && !e.target.closest('#main-sidebar')) {
      closeMobileMenu();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeDropdowns();
      closeMobileMenu();
    }
  });

  window.addEventListener('resize', () => {
    if (desktopQuery()) {
      closeMobileMenu();
    }
  });

  window.addEventListener('hashchange', syncActive);

  theme?.addEventListener('click', () => {
    const light = document.body.classList.toggle('light-theme');
    theme.textContent = light ? '☀️' : '🌙';
  });

  syncActive();
})();
