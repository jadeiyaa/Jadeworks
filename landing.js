(() => {
  const intro = document.querySelector('.intro');
  const stage = intro.querySelector('.stage');
  const welcome = stage.querySelector('.welcome');
  const title = stage.querySelector('h1');
  const trails = stage.querySelectorAll('.trail');
  const about = stage.querySelector('.about');
  const copy = stage.querySelector('.copy');
  const portrait = stage.querySelector('.portrait');
  const cue = stage.querySelector('.down');
  const duck = createMallard(stage.querySelector('.duck'), document.body);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(value, 1));
  const smooth = t => t * t * (3 - 2 * t);
  let previous = null;
  let pending = false;
  let leftTitle = false;

  function paint() {
    pending = false;
    if (reduced.matches) {
      duck.hide(false);
      [title, ...trails, about, copy, portrait, cue].forEach(node => node.removeAttribute('style'));
      cue.href = '#about';
      cue.setAttribute('aria-label', 'meet john');
      previous = null;
      return;
    }

    const distance = -intro.getBoundingClientRect().top;
    const height = welcome.offsetHeight;
    const p = clamp(distance / height);
    if (p === previous) return;
    const tallProfile = stage.offsetHeight > height + 1;
    if (!leftTitle && p === 0) duck.show();
    if (!leftTitle && p > 0) {
      leftTitle = true;
      // A collapsing mobile toolbar can reset previous on the first scroll.
      // hide() already skips the burst if the duck hasn't appeared.
      duck.hide(true);
    }
    previous = p;
    const exit = clamp(p / .55);
    const enter = clamp((p - .14) / .76);
    const shift = 48 * (1 - smooth(enter));
    title.style.opacity = (1 - exit) ** 1.25;
    title.style.transform = 'scale(' + (1 + .24 * exit) + ')';
    trails.forEach(trail => {
      trail.style.opacity = (1 - exit) ** 1.5;
      trail.style.transform = 'translate(' + (-exit * 6) + '%, ' + (-exit * 7) + '%) rotate(' + (exit * 10) + 'deg)';
    });
    copy.style.transform = 'translateX(-' + shift + 'vw)';
    portrait.style.transform = 'translateX(' + shift + 'vw)';
    about.style.opacity = smooth(clamp(enter * 1.6));
    cue.href = p >= .5 ? '#work' : '#about';
    cue.setAttribute('aria-label', p >= .5 ? 'view my stuff' : 'meet john');
    cue.style.opacity = p > .5 && tallProfile ? 0 : Math.abs(p * 2 - 1);
    cue.style.pointerEvents = cue.style.opacity === '0' ? 'none' : '';
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(paint);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => { previous = null; schedule(); });
  reduced.addEventListener('change', schedule);
  paint();
})();
