(() => {
  const dialog = document.querySelector('dialog');
  const detail = dialog.querySelector('.detail');
  const rotate = dialog.querySelector('.rotation');
  const video = dialog.querySelector('video');
  const watch = dialog.querySelector('.watch');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let unmount, origin, motion;

  function finishMotion(event) {
    if (event.target !== motion) return;
    motion.cancel();
    motion = undefined;
    dialog.classList.remove('zooming');
    settle(dialog.classList.contains('closing'));
  }

  function settle(closing) {
    if (closing) {
      origin.classList.remove('enlarged');
      dialog.close();
    } else {
      dialog.classList.add('ready');
    }
  }

  function zoom(closing) {
    if (reduced.matches || !detail.animate || !detail.naturalWidth || detail.hidden) {
      return settle(closing);
    }
    const card = origin.getBoundingClientRect();
    const full = detail.getBoundingClientRect();
    if (!full.width || !full.height) return settle(closing);

    // Match the thumbnail's cover crop while scaling both axes equally.
    const scale = Math.max(card.width / full.width, card.height / full.height);
    const x = card.left - full.left + (card.width - full.width) / 2;
    const y = card.top - full.top + (card.height - full.height) / 2;
    const insetX = Math.max(0, (full.width - card.width / scale) / 2);
    const insetY = Math.max(0, (full.height - card.height / scale) / 2);
    const thumb = {
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      clipPath: `inset(${insetY}px ${insetX}px)`
    };
    const expanded = { transform: 'translate(0, 0) scale(1)', clipPath: 'inset(0px 0px)' };
    origin.classList.add('enlarged');
    dialog.classList.add('zooming');
    motion = detail.animate(closing ? [expanded, thumb] : [thumb, expanded], {
      duration: closing ? 270 : 360,
      easing: 'cubic-bezier(.24,.72,.25,1)',
      fill: 'both'
    });
    motion.onfinish = finishMotion;
  }

  function closeArtwork() {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    dialog.classList.add('closing');
    detail.onload = detail.onerror = null;
    if (motion) motion.reverse();
    else zoom(true);
  }

  function openArtwork(item, card) {
    if (dialog.open) return;
    resetViewer();
    origin = card;
    dialog.querySelector('h3').textContent = item.title;
    detail.src = item.image;
    detail.alt = item.title;
    if (item.frames) unmount = mountTurntable(detail, rotate, item.frames);
    if (item.video) {
      video.src = item.video;
      watch.hidden = false;
    }
    dialog.showModal();
    if (detail.complete) zoom(false);
    else detail.onload = detail.onerror = () => {
      detail.onload = detail.onerror = null;
      zoom(false);
    };
  }

  watch.addEventListener('click', () => {
    if (motion) return;
    const playing = video.hidden;
    detail.hidden = rotate.hidden = playing;
    video.hidden = !playing;
    watch.textContent = playing ? 'back to image' : 'watch video';
    if (playing) video.play().catch(() => video.focus());
    else video.pause();
  });

  dialog.querySelector('header button').addEventListener('click', closeArtwork);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeArtwork();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeArtwork();
  });
  function resetViewer() {
    if (dialog.open || !origin) return;
    detail.onload = detail.onerror = null;
    motion?.cancel();
    motion = undefined;
    dialog.classList.remove('zooming', 'closing', 'ready');
    origin.classList.remove('enlarged');
    origin = undefined;
    unmount?.();
    unmount = undefined;
    if (video.hasAttribute('src')) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    video.hidden = watch.hidden = true;
    watch.textContent = 'watch video';
    detail.hidden = rotate.hidden = false;
  }
  dialog.addEventListener('close', resetViewer);

  function cardFor(item) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.setAttribute('aria-label', 'open ' + item.title);
    const image = new Image();
    image.loading = 'lazy';
    image.src = item.image;
    image.alt = '';
    image.draggable = false;
    button.append(image);
    if (item.featured) {
      const star = '<svg viewBox="-14 -14 28 28" aria-hidden="true"><use href="#star"/></svg>';
      button.insertAdjacentHTML('beforeend', star.repeat(4));
    }
    button.addEventListener('click', () => openArtwork(item, button));
    return button;
  }

  function setupGallery(section) {
    const name = section.querySelector('h3').id;
    const items = artwork[name];
    const count = items.length;
    const cards = items.map(cardFor);
    const template = document.querySelector('#wheel');
    section.append(template.content.cloneNode(true));
    const carousel = section.querySelector('.carousel');
    carousel.classList.toggle('pair', count === 2);
    carousel.append(...cards);
    const title = section.querySelector('h4');
    const counter = section.querySelector('.counter');
    const prev = section.querySelector('.prev');
    const next = section.querySelector('.next');
    prev.setAttribute('aria-label', 'previous ' + name + ' project');
    next.setAttribute('aria-label', 'next ' + name + ' project');
    let current = Math.floor(count / 2);
    if (count === 2) current = 0;

    function advance(step) {
      current = (current + step + count) % count;
      cards.forEach((card, index) => {
        // Use the shortest path around the wheel. The outer seats fade out.
        let seat = index - current;
        if (seat > count / 2) seat -= count;
        if (seat < -count / 2) seat += count;
        card.dataset.seat = Math.max(-3, Math.min(3, seat));
        card.inert = Math.abs(seat) > 2;
        card.tabIndex = seat === 0 ? 0 : -1;
      });
      title.textContent = items[current].title;
      counter.textContent = (current + 1) + ' / ' + count;
    }

    advance(0);
    prev.addEventListener('click', () => advance(-1));
    next.addEventListener('click', () => advance(1));
    section.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      advance(event.key === 'ArrowRight' ? 1 : -1);
      if (carousel.contains(event.target)) cards[current].focus({ preventScroll: true });
    });
  }
  document.querySelectorAll('.gallery').forEach(setupGallery);
})();
