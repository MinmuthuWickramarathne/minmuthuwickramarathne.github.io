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
 *   9. Research pipeline tabs
 *  10. Command palette (⌘K / Ctrl K)
 *  11. Offline support (registers sw.js)
 *  12. A short message in the developer console
 *  13. Data-leakage demo (research.html)
 *  14. "Last updated" commit info in the footer, from the GitHub API
 *  15. Message composer (every "Write me a message" / "Ask about this project" link)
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
  // Newer browsers drive the bar with a CSS scroll-driven animation (see
  // "Scroll-driven progress" in style.css), so JS only needs to do it elsewhere.
  const cssProgress = !reduce && window.CSS && CSS.supports('animation-timeline: scroll()');
  const onScroll = () => {
    const y = scrollY;
    // Give the header a solid background once the page has scrolled a little,
    // so the white nav text stays readable over light sections.
    head.classList.toggle('scrolled', y > 24);
    // Progress = how far down the page we are, from 0 to 1.
    // scaleX is used instead of width because transforms are cheaper to animate.
    if (cssProgress) return;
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

  /* ---------- 9. Research pipeline tabs (research.html only) ---------- */
  // Follows the WAI-ARIA "tabs" pattern: only the selected tab is in the Tab
  // order, and Left/Right/Home/End move between stages.
  const stages = [...document.querySelectorAll('.pipe-node')];
  const selectStage = (i, focus) => {
    stages.forEach((t, j) => {
      const on = j === i;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) stages[i].focus();
  };
  stages.forEach((t, i) => {
    t.addEventListener('click', () => selectStage(i));
    t.addEventListener('keydown', e => {
      const last = stages.length - 1;
      const to = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      selectStage(to, true);
    });
  });

  /* ---------- 10. Command palette (⌘K / Ctrl K, or "/") ---------- */
  // A searchable list of pages, projects and actions. The <dialog> is created
  // here so the HTML of each page stays clean. Paths start with "/" so they
  // also work from the 404 page.
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const keyLabel = document.getElementById('cmdkKey');
  if (keyLabel) keyLabel.textContent = isMac ? '⌘K' : 'Ctrl K';

  const ICONS = {
    page: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    project: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5h8v2"/>',
    action: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    link: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>'
  };
  // The email address is read from the page's own contact section, so it is
  // written in one place only (the HTML). Pages without one skip the email items.
  const copyBtn = document.querySelector('[data-copy]');
  const email = copyBtn ? copyBtn.dataset.copy : '';
  const contactHref = document.getElementById('contact') ? '#contact' : '/index.html#contact';
  const ITEMS = [
    { g: 'Pages', i: 'page', t: 'Home', k: 'start index main', href: '/' },
    { g: 'Pages', i: 'page', t: 'Research', k: 'final year project bone scan nuclear medicine pipeline', href: '/research.html' },
    { g: 'Pages', i: 'page', t: 'Projects', k: 'portfolio work code', href: '/projects.html' },
    { g: 'Pages', i: 'page', t: 'About', k: 'bio education skills interests photo', href: '/about.html' },
    { g: 'Pages', i: 'page', t: 'CV', k: 'resume curriculum vitae print', href: '/cv.html' },
    { g: 'Pages', i: 'page', t: 'CV (PDF)', k: 'resume curriculum vitae download', href: '/assets/Minmuthu-Wickramarathne-CV.pdf' },
    { g: 'Pages', i: 'page', t: 'Academic results', h: 'About', k: 'grades modules first class transcript year 1 year 2', href: '/about.html#results' },
    { g: 'Pages', i: 'page', t: 'Contact', k: 'email get in touch phd', href: contactHref },
    { g: 'Projects', i: 'project', t: 'Bone scan analysis', h: 'Final-year project', k: 'nuclear medicine pytorch multimodal research', href: '/projects.html#bone-scan' },
    { g: 'Projects', i: 'project', t: 'Vision AI Engine', h: 'YOLO, tracking', k: 'traffic detection counting fastapi computer vision', href: '/projects.html#vision-ai' },
    { g: 'Projects', i: 'project', t: 'Distributed cloud storage', h: 'Java, Docker', k: 'aes encryption load balancer javafx systems software', href: '/projects.html#distributed-storage' },
    { g: 'Projects', i: 'project', t: 'Warehouse inventory system', h: 'C++17', k: 'cmake tests github actions orders', href: '/projects.html#warehouse' },
    { g: 'Projects', i: 'project', t: 'AI chatbot with CNN', h: 'Python, NLP', k: 'image classification tf-idf musical instruments', href: '/projects.html#chatbot' },
    { g: 'Projects', i: 'project', t: 'Cloud-native vision monitoring', h: 'Spring Boot, Azure', k: 'microservices cosmos db cctv jmeter', href: '/projects.html#cloud-vision' },
    { g: 'Projects', i: 'project', t: 'UK Election 2024 analysis', h: 'Python, Rich', k: 'matplotlib data charts parliament', href: '/projects.html#election' },
    { g: 'Projects', i: 'project', t: 'Big data with Hadoop', h: 'MapReduce', k: 'hdfs java distributed', href: '/projects.html#hadoop' },
    { g: 'Projects', i: 'project', t: 'Battleship', h: 'C++11', k: 'game terminal', href: '/projects.html#battleship' },
    { g: 'Projects', i: 'project', t: 'Robot navigation with ROS2', h: 'Gazebo, SLAM', k: 'robotics mapping', href: '/projects.html#ros2' },
    email && { g: 'Actions', i: 'action', t: 'Write me a message', k: 'email contact form hire phd collaborate', run: () => openComposer() },
    email && { g: 'Actions', i: 'action', t: 'Copy email address', h: email, k: 'mail contact', run: () => copyBtn.click() },
    { g: 'Actions', i: 'action', t: 'Switch light / dark theme', k: 'dark mode light mode appearance colour', run: () => themeBtn && themeBtn.click() },
    { g: 'Links', i: 'link', t: 'GitHub', h: 'MinmuthuWickramarathne', k: 'code repositories', href: 'https://github.com/MinmuthuWickramarathne', ext: true },
    { g: 'Links', i: 'link', t: 'LinkedIn', k: 'profile network', href: 'https://www.linkedin.com/in/minmuthu-wickramarathne-88a8512bb/', ext: true },
    email && { g: 'Links', i: 'link', t: 'Email me', h: 'Opens your mail app', k: 'mailto contact', href: 'mailto:' + email, ext: true }
  ].filter(Boolean);

  const dlg = document.createElement('dialog');
  dlg.className = 'cmdk';
  dlg.setAttribute('aria-label', 'Search the site');
  dlg.innerHTML =
    '<div class="cmdk-in"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>' +
    '<input type="text" placeholder="Search pages, projects and actions…" role="combobox" aria-expanded="true" aria-controls="cmdkList" aria-autocomplete="list" autocomplete="off" spellcheck="false"></div>' +
    '<div class="cmdk-list" id="cmdkList" role="listbox"></div>' +
    '<div class="cmdk-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>to move</span><span><kbd>↵</kbd>to open</span><span><kbd>esc</kbd>to close</span></div>';
  document.body.appendChild(dlg);
  const input = dlg.querySelector('input');
  const list = dlg.querySelector('.cmdk-list');
  let shown = [], active = 0;

  // Every word typed must appear in the item's title, hint or keywords.
  // Matches at the start of the title rank first, then anywhere in the title.
  const search = q => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return ITEMS;
    return ITEMS
      .map(it => {
        const title = it.t.toLowerCase(), all = (it.t + ' ' + (it.h || '') + ' ' + it.k).toLowerCase();
        if (!words.every(w => all.includes(w))) return null;
        return { it, score: title.startsWith(words[0]) ? 0 : title.includes(words[0]) ? 1 : 2 };
      })
      .filter(Boolean)
      .sort((a, b) => a.score - b.score)
      .map(x => x.it);
  };

  // Escape the search text before showing it, so typed "<" etc. can't inject HTML.
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const render = () => {
    shown = search(input.value);
    active = Math.min(active, Math.max(shown.length - 1, 0));
    if (!shown.length) {
      list.innerHTML = '<p class="cmdk-empty">No results for “' + esc(input.value) + '”</p>';
      input.removeAttribute('aria-activedescendant');
      return;
    }
    let html = '', group = '';
    shown.forEach((it, n) => {
      if (it.g !== group) { group = it.g; html += '<div class="cmdk-group" role="presentation">' + group + '</div>'; }
      html += '<div class="cmdk-item" role="option" id="cmdk-' + n + '" data-n="' + n + '" aria-selected="' + (n === active) + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[it.i] + '</svg>' +
        '<span class="lbl2">' + it.t + '</span>' + (it.h ? '<span class="hint">' + esc(it.h) + '</span>' : '') + '</div>';
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', 'cmdk-' + active);
  };
  const setActive = n => {
    if (!shown.length) return;
    active = (n + shown.length) % shown.length; // wrap around at both ends
    list.querySelectorAll('.cmdk-item').forEach(el => el.setAttribute('aria-selected', +el.dataset.n === active));
    input.setAttribute('aria-activedescendant', 'cmdk-' + active);
    list.querySelector('#cmdk-' + active).scrollIntoView({ block: 'nearest' });
  };
  const runItem = it => {
    dlg.close();
    if (it.run) return it.run();
    if (it.ext && !it.href.startsWith('mailto:')) return window.open(it.href, '_blank', 'noopener');
    location.href = it.href;
  };
  const openPalette = () => {
    if (dlg.open) return;
    input.value = ''; active = 0; render();
    dlg.showModal();
    input.focus();
  };

  input.addEventListener('input', () => { active = 0; render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter' && shown[active]) { e.preventDefault(); runItem(shown[active]); }
  });
  list.addEventListener('mousemove', e => { const el = e.target.closest('.cmdk-item'); if (el && +el.dataset.n !== active) setActive(+el.dataset.n); });
  list.addEventListener('click', e => { const el = e.target.closest('.cmdk-item'); if (el) runItem(shown[+el.dataset.n]); });
  // Clicking the dimmed backdrop (outside the box) closes it.
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.getElementById('cmdkBtn')?.addEventListener('click', openPalette);
  addEventListener('keydown', e => {
    const el = document.activeElement;
    const typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (dlg.open) dlg.close(); else if (!document.querySelector('dialog[open]')) openPalette(); }
    else if (e.key === '/' && !typing && !document.querySelector('dialog[open]')) { e.preventDefault(); openPalette(); }
  });

  /* ---------- 11. Offline support ---------- */
  // Registers sw.js, which keeps a copy of the site so it still opens with no
  // connection. Service workers only run on https (or localhost while testing).
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { /* the site works fine without it */ }));
  }

  /* ---------- 12. A hello for anyone who opens the developer console ---------- */
  console.log(
    '%cHi there 👋%c\nThanks for looking under the hood. This site is hand-written HTML, CSS and JavaScript, no frameworks.\n' +
    'Source: https://github.com/MinmuthuWickramarathne/minmuthuwickramarathne.github.io\n' +
    'Tip: press ' + (isMac ? '⌘K' : 'Ctrl K') + ' to search the site.',
    'font:600 16px Georgia,serif;color:#ff5a4e', 'font:13px/1.6 system-ui,sans-serif'
  );

  /* ---------- 13. Data-leakage demo (research.html only) ---------- */
  // Simulates splitting 50 patients x 2 views = 100 images into 80% training
  // and 20% test, either image by image or patient by patient, and counts how
  // many test patients also have an image in training ("leaked").
  const leakGrid = document.getElementById('leakGrid');
  if (leakGrid) {
    const N = 50, TEST = 0.2, RUNS = 1000;
    let mode = 'image';
    // Fisher-Yates shuffle: every order is equally likely.
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const range = n => [...Array(n).keys()];
    // Returns, for each patient, [anterior in test?, posterior in test?]
    const split = m => {
      const out = range(N).map(() => [false, false]);
      if (m === 'patient') shuffle(range(N)).slice(0, N * TEST).forEach(i => { out[i] = [true, true]; });
      else shuffle(range(N * 2)).slice(0, N * 2 * TEST).forEach(k => { out[k >> 1][k & 1] = true; });
      return out;
    };
    // A test patient is "leaked" when exactly one of their two views is in test.
    const measure = s => s.reduce((acc, [a, b]) => {
      if (a || b) { acc.test++; if (a !== b) acc.leak++; }
      return acc;
    }, { test: 0, leak: 0 });

    const tiles = range(N).map(i => {
      const t = document.createElement('div');
      t.className = 'lk';
      t.style.setProperty('--i', i);
      t.innerHTML = '<span></span><span></span>';
      leakGrid.appendChild(t);
      return t;
    });
    const $ = id => document.getElementById(id);
    const render = () => {
      const s = split(mode), { test, leak } = measure(s);
      tiles.forEach((t, i) => {
        const [a, b] = s[i];
        t.children[0].className = a ? 'te' : '';
        t.children[1].className = b ? 'te' : '';
        t.classList.toggle('leaked', a !== b);
      });
      // Average over many random splits, so one lucky shuffle can't mislead.
      let sum = 0;
      for (let r = 0; r < RUNS; r++) { const x = measure(split(mode)); sum += x.leak / x.test; }
      $('lkNow').textContent = leak;
      $('lkNowOf').textContent = ' of ' + test;
      $('lkAvg').textContent = Math.round(sum / RUNS * 100) + '%';
      $('lkNote').textContent = mode === 'image'
        ? leak + ' of the ' + test + ' patients in the test set also have an image in training. The test score would partly measure memory, not generalisation.'
        : 'No patient appears in both sets, so the test score reflects genuinely unseen patients. This is how my project splits the data.';
      leakGrid.dataset.mode = mode;
    };
    document.querySelectorAll('.seg [data-mode]').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      document.querySelectorAll('.seg [data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
      render();
    }));
    $('leakShuffle').addEventListener('click', render);
    render();
  }

  /* ---------- 14. "Last updated" in the footer ---------- */
  // Reads the latest commit of this site's repository from the public GitHub API
  // and shows when the site was last updated. Cached for 10 minutes per tab, so
  // moving between pages doesn't use up GitHub's rate limit. If anything fails,
  // the footer simply stays as it is.
  const footWrap = document.querySelector('.site-foot .wrap');
  if (footWrap && window.fetch) {
    const KEY = 'lastCommit';
    const API = 'https://api.github.com/repos/MinmuthuWickramarathne/minmuthuwickramarathne.github.io/commits?per_page=1';
    const ago = iso => {
      const sec = (new Date(iso) - Date.now()) / 1000;
      const rtf = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });
      for (const [unit, size] of [['year', 31536e3], ['month', 2592e3], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
        if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit);
      }
      return 'just now';
    };
    const show = c => {
      const a = document.createElement('a');
      a.className = 'build';
      a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      a.title = 'Latest change: ' + c.msg; // set as a property, so the text can't inject HTML
      a.innerHTML = '<i aria-hidden="true"></i>';
      a.append('Updated ' + ago(c.date) + ' · ');
      const code = document.createElement('code'); code.textContent = c.sha; a.append(code);
      footWrap.firstElementChild.after(a);
    };
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
    if (cached && Date.now() - cached.at < 6e5) show(cached);
    else fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(([c]) => {
        const info = { sha: c.sha.slice(0, 7), date: c.commit.committer.date, msg: c.commit.message.split('\n')[0], url: c.html_url, at: Date.now() };
        try { sessionStorage.setItem(KEY, JSON.stringify(info)); } catch (e) {}
        show(info);
      })
      .catch(() => { /* offline or rate-limited: leave the footer as it is */ });
  }

  /* ---------- 15. Message composer ---------- */
  // GitHub Pages can't receive form posts, and I didn't want visitors' messages
  // going through a third-party form service. So this form only prepares the
  // email: the visitor sends it from their own account (mail app, Gmail or
  // Outlook), or copies it. Nothing typed here is stored or sent by this site.
  // Links with data-compose open it; the attribute's value, if any, is a project name.
  let openComposer = () => {};
  if (email) {
    const cp = document.createElement('dialog');
    cp.className = 'compose';
    cp.setAttribute('aria-labelledby', 'cpTitle');
    cp.innerHTML =
      '<form novalidate>' +
        '<div class="cp-head"><h2 id="cpTitle">Write me a message</h2>' +
        '<button class="cp-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
        '<p class="cp-lead">This prepares an email to me. You send it from your own account.</p>' +
        '<label for="cpAbout">What is it about?</label>' +
        '<select id="cpAbout">' +
          '<option>PhD or research opportunity</option>' +
          '<option>Research collaboration</option>' +
          '<option>Job or internship</option>' +
          '<option value="project">Question about a project</option>' +
          '<option value="Hello from your website">Something else</option>' +
        '</select>' +
        '<label for="cpName">Your name <span>(optional)</span></label>' +
        '<input id="cpName" type="text" autocomplete="name" maxlength="80">' +
        '<label for="cpMsg">Message</label>' +
        '<textarea id="cpMsg" rows="6" maxlength="1500" aria-describedby="cpStatus"></textarea>' +
        '<p class="cp-status" id="cpStatus" role="status"></p>' +
        '<div class="cp-send">' +
          '<button class="btn solid" type="submit">Open in email app</button>' +
          '<button class="btn" type="button" data-via="gmail">Gmail</button>' +
          '<button class="btn" type="button" data-via="outlook">Outlook</button>' +
          '<button class="btn" type="button" data-via="copy">Copy</button>' +
        '</div>' +
      '</form>';
    document.body.appendChild(cp);
    const $c = sel => cp.querySelector(sel);
    const about = $c('#cpAbout'), who = $c('#cpName'), msg = $c('#cpMsg'), status = $c('#cpStatus');
    const projectOption = $c('option[value=project]');

    openComposer = project => {
      projectOption.textContent = 'Question about ' + (project || 'a project');
      if (project) about.value = 'project';
      status.textContent = '';
      msg.removeAttribute('aria-invalid');
      cp.showModal();
      about.focus();
    };

    const send = async via => {
      const text = msg.value.trim(), name = who.value.trim();
      if (!text) {
        status.textContent = 'Please add a message first.';
        msg.setAttribute('aria-invalid', 'true');
        return msg.focus();
      }
      const topic = about.value === 'project' ? projectOption.textContent : about.value;
      const subject = topic + (name ? ' (from ' + name + ')' : '');
      const body = text + (name ? '\n\n' + name : '');
      const S = encodeURIComponent(subject), B = encodeURIComponent(body.replace(/\r?\n/g, '\r\n')); // email line breaks are CRLF
      if (via === 'copy') {
        try {
          await navigator.clipboard.writeText('To: ' + email + '\nSubject: ' + subject + '\n\n' + body);
          status.textContent = 'Copied, including the address and subject.';
        } catch (e) {
          msg.select();
          status.textContent = "Copying is blocked here. The message is selected, so you can copy it yourself and send it to " + email + '.';
        }
      } else if (via === 'gmail') {
        window.open('https://mail.google.com/mail/?view=cm&fs=1&to=' + email + '&su=' + S + '&body=' + B, '_blank', 'noopener');
      } else if (via === 'outlook') {
        window.open('https://outlook.office.com/mail/deeplink/compose?to=' + email + '&subject=' + S + '&body=' + B, '_blank', 'noopener');
      } else {
        location.href = 'mailto:' + email + '?subject=' + S + '&body=' + B;
        // A page can't tell whether a mail app opened, so always point to the other ways.
        status.textContent = "If your email app didn't open, use Gmail, Outlook or Copy.";
      }
    };

    $c('form').addEventListener('submit', e => { e.preventDefault(); send('app'); });
    cp.querySelectorAll('[data-via]').forEach(b => b.addEventListener('click', () => send(b.dataset.via)));
    msg.addEventListener('input', () => { msg.removeAttribute('aria-invalid'); status.textContent = ''; });
    $c('.cp-x').addEventListener('click', () => cp.close());
    document.querySelectorAll('a[data-compose]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      openComposer(a.dataset.compose);
    }));
  }
}
