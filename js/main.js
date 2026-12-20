{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header background + scroll progress bar
  const head = document.getElementById('head');
  const bar = document.getElementById('progress');
  const onScroll = () => {
    const y = scrollY;
    head.classList.toggle('scrolled', y > 24);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  const btn = document.getElementById('menuBtn');
  const nav = document.getElementById('siteNav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) head.classList.add('scrolled'); else onScroll();
  };
  btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // Count-up numbers
  const counters = [...document.querySelectorAll('[data-to]')];
  const count = el => {
    const to = +el.dataset.to, suf = el.dataset.suf || '', t0 = performance.now(), dur = 1400;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
      el.textContent = Math.round(to * e).toLocaleString('en-GB') + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!reduce) counters.forEach(el => { el.textContent = '0' + (el.dataset.suf || ''); });

  // Reveal on scroll
  const items = [...document.querySelectorAll('.rv, .steps li')];
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
    counters.forEach(el => { el.textContent = (+el.dataset.to).toLocaleString('en-GB') + (el.dataset.suf || ''); });
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        en.target.querySelectorAll('[data-to]').forEach(count);
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => io.observe(el));
  }

  // Project filters
  const chips = [...document.querySelectorAll('.filters button')];
  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.f;
    chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    document.querySelectorAll('#projGrid .card').forEach(card => {
      const show = f === 'all' || (card.dataset.cat || '').split(' ').includes(f) || card.classList.contains('wide');
      card.classList.toggle('hide', !show);
      card.classList.remove('pop');
      if (show && !reduce) { void card.offsetWidth; card.classList.add('pop'); }
    });
  }));
}
