/*
 * main.js - shared script for every page of the site
 * Author: Minmuthu Wickramarathne
 *
 * Handles:
 *   1. Header background and reading-progress bar on scroll
 *   2. Mobile (hamburger) menu
 *   3. Count-up animation for the numbers on the home page
 *   4. Revealing sections as they scroll into view
 *   5. Category filters on the projects page
 *   6. Light / dark theme toggle
 *   7. Cursor spotlight on cards
 *   8. Copy-email button with a small toast message
 *
 * Plain JavaScript, no libraries. Everything is wrapped in a block { ... }
 * so these variables don't leak into the global scope.
 */
{
  // Respect the user's OS setting for reduced motion (accessibility).
  // If it's on, we skip the animations and just show the final state.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Header background + scroll progress bar ---------- */
  const head = document.getElementById('head');
  const bar = document.getElementById('progress');
  const onScroll = () => {
    const y = scrollY;
    // Give the header a solid background once the page has scrolled a little,
    // so the white nav text stays readable over light sections.
    head.classList.toggle('scrolled', y > 24);
    // Progress = how far down the page we are, from 0 to 1.
    // scaleX is used instead of width because transforms are cheaper to animate.
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
  };
  // passive: true tells the browser we won't block scrolling, which keeps it smooth.
  addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // run once on load in case the page opens part-way down

  /* ---------- 2. Mobile menu ---------- */
  const btn = document.getElementById('menuBtn');
  const nav = document.getElementById('siteNav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    // Keep the ARIA attributes in sync so screen readers know the menu state.
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    // While the menu is open the header needs its solid background.
    if (open) head.classList.add('scrolled'); else onScroll();
  };
  btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  // Close the menu after a link is chosen (important for #contact on the same page).
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  // Escape key also closes it.
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- 3. Count-up numbers ---------- */
  // Any element with data-to="N" counts from 0 up to N when it comes into view.
  const counters = [...document.querySelectorAll('[data-to]')];
  const count = el => {
    const to = +el.dataset.to, suf = el.dataset.suf || '', t0 = performance.now(), dur = 1400;
    const step = now => {
      // k goes from 0 to 1 over the duration; e is an "ease-out cubic" curve,
      // so the number moves quickly at first and slows down near the end.
      const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
      el.textContent = Math.round(to * e).toLocaleString('en-GB') + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // The real numbers are in the HTML (so they show without JS); reset them to 0
  // here so the count-up can start from zero.
  if (!reduce) counters.forEach(el => { el.textContent = '0' + (el.dataset.suf || ''); });

  /* ---------- 4. Reveal on scroll ---------- */
  // Elements with class "rv" (and the research steps) fade/slide in when visible.
  const items = [...document.querySelectorAll('.rv, .steps li')];
  if (reduce || !('IntersectionObserver' in window)) {
    // Fallback: reduced motion or an old browser, so show everything straight away.
    items.forEach(el => el.classList.add('in'));
    counters.forEach(el => { el.textContent = (+el.dataset.to).toLocaleString('en-GB') + (el.dataset.suf || ''); });
  } else {
    // IntersectionObserver is much more efficient than checking positions on every scroll event.
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');                          // triggers the CSS transition
        en.target.querySelectorAll('[data-to]').forEach(count); // start any counters inside it
        io.unobserve(en.target);                                // only animate once
      });
    }, {
      threshold: 0.12,                   // about 12% of the element must be visible
      rootMargin: '0px 0px -40px 0px'    // and slightly above the bottom edge
    });
    items.forEach(el => io.observe(el));
  }

  /* ---------- 5. Project filters (projects.html only) ---------- */
  // On other pages there are no .filters buttons, so this simply does nothing.
  const chips = [...document.querySelectorAll('.filters button')];
  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.f;
    // Mark only the clicked button as pressed.
    chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    document.querySelectorAll('#projGrid .card').forEach(card => {
      // A card can belong to several categories, e.g. data-cat="cloud ai".
      // The wide featured card is always shown.
      const show = f === 'all' || (card.dataset.cat || '').split(' ').includes(f) || card.classList.contains('wide');
      card.classList.toggle('hide', !show);
      // Replay the small "pop" animation: remove the class, force a reflow
      // (reading offsetWidth), then add it back.
      card.classList.remove('pop');
      if (show && !reduce) { void card.offsetWidth; card.classList.add('pop'); }
    });
  }));

  /* ---------- 6. Light / dark theme toggle ---------- */
  // The saved choice is applied by a tiny script in each page's <head> before
  // anything is drawn, so this part only handles clicks on the button.
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeBtn');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const currentTheme = () => root.dataset.theme || (systemDark.matches ? 'dark' : 'light');
  const labelTheme = () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    themeBtn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
    themeBtn.title = 'Switch to ' + next + ' theme';
  };
  if (themeBtn) {
    labelTheme();
    systemDark.addEventListener('change', labelTheme); // the OS setting changed while the page was open
    themeBtn.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      const apply = () => {
        root.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch (e) { /* private mode: just don't save it */ }
        labelTheme();
      };
      // Without View Transitions support (or with reduced motion) just switch instantly.
      if (!document.startViewTransition || reduce) return apply();
      // Otherwise reveal the new theme in a circle growing out of the button.
      const r = themeBtn.getBoundingClientRect();
      root.style.setProperty('--vx', r.left + r.width / 2 + 'px');
      root.style.setProperty('--vy', r.top + r.height / 2 + 'px');
      root.classList.add('theming');
      document.startViewTransition(apply).finished.finally(() => root.classList.remove('theming'));
    });
  }

  /* ---------- 7. Card spotlight ---------- */
  // Tracks the pointer position inside each card as CSS variables (--mx, --my);
  // the glow itself is a radial gradient in style.css. Only for mouse/trackpad.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    document.querySelectorAll('.card, .feature').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', e.clientX - r.left + 'px');
        el.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    });
  }

  /* ---------- 8. Copy email button + toast ---------- */
  const toast = document.getElementById('toast');
  let toastTimer;
  const showToast = msg => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      showToast('Email address copied');
    } catch (e) {
      // Clipboard can be blocked (e.g. some in-app browsers), so fall back to opening the mail app.
      location.href = 'mailto:' + b.dataset.copy;
    }
  }));
}
