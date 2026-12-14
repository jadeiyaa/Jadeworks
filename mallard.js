// Nine camera angles, from the side to facing the viewer.
function createMallard(button, surface) {
  const angles = [
    'assets/duck/turn0.webp', 'assets/duck/turn1.webp', 'assets/duck/turn2.webp',
    'assets/duck/turn3.webp', 'assets/duck/turn4.webp', 'assets/duck/turn5.webp',
    'assets/duck/turn6.webp', 'assets/duck/turn7.webp', 'assets/duck/turn8.webp'
  ];
  const sprites = angles.map(url => {
    const image = new Image();
    image.src = url;
    return image;
  });
  const sprite = button.querySelector('picture');
  const body = button.querySelector('img');
  const floor = button.parentElement;
  let x, limit, width, stride;
  let direction = 1;
  let time = 0;
  let turn = null;
  let hop = null;
  let crossing = false;
  const turnDuration = .88;
  const waitForHop = () => 1.45 + Math.random() * 3.35;
  let nextHop = waitForHop();
  let last, animation, angle = 1;

  function measure() {
    // Preserve the visible fraction of the duck if the screen resizes mid-entry.
    const entering = x === undefined || x < 0;
    const position = x === undefined ? -1 : x / (entering ? width : limit);
    width = button.offsetWidth;
    limit = Math.max(1, floor.clientWidth - width);
    x = position * (entering ? width : limit);
    stride = Math.min(width * .83, limit / 4.7);
  }

  function jump(overArrow = false) {
    if (hop !== null || turn !== null) return;
    hop = time;
    crossing = overArrow;
  }

  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    // Keep the first step offscreen until the sprite is ready.
    if (x < 0 && !body.naturalWidth) {
      animation = requestAnimationFrame(tick);
      return;
    }
    time += dt;
    // Save the long hop for the arrow at the center of the page.
    const toArrow = (limit / 2 - x) * direction;
    if (toArrow > 0 && toArrow <= width * .88) jump(true);
    const remaining = direction === 1 ? limit - x : x;
    const turnRadius = stride * turnDuration / Math.PI;
    if (time >= nextHop && (toArrow < 0 || toArrow > width * 1.98) &&
        remaining > stride * 1.3 + turnRadius) jump();
    if (turn === null && hop === null && remaining <= turnRadius) turn = time;

    let facing = direction;
    let yaw = Math.round(1 + Math.sin(time * 12));
    let step = Math.sin(time * 12);
    let tilt = step * 4.5;
    let lift = width * .045 * step ** 2;
    let squash = .034 * Math.cos(time * 24);
    let speed = stride * (1 + .19 * Math.sin(time * 24));

    if (turn !== null) {
      // Travel a half-circle, with the same horizontal speed at entry and exit.
      const t = Math.min(1, (time - turn) / turnDuration);
      const arc = t * Math.PI;
      const edge = direction === 1 ? limit : 0;
      x = edge - direction * turnRadius * (1 - Math.sin(arc));
      yaw = Math.round(8 * (1 - Math.abs(2 * t - 1)));
      facing = t < .5 ? direction : -direction;
      tilt *= Math.cos(arc);
      lift *= .65;
      speed = 0;
      if (t === 1) {
        direction *= -1;
        turn = null;
      }
    } else if (hop !== null) {
      const t = time - hop;
      yaw = 1;
      lift = 0;
      if (t < .135) {
        const crouch = (t / .135) ** 2;
        squash = .25 * crouch;
        tilt = 7 * crouch;
        speed *= 1 - crouch;
      } else if (t < .665) {
        const air = (t - .135) / .53;
        lift = width * (crossing ? 1.04 : .85) * 4 * air * (1 - air);
        tilt = -14 + 23 * air;
        squash = -.14 * Math.exp(-air * 8);
        speed = crossing ? width * 3.03 : stride * 1.52;
      } else {
        const land = Math.min(1, (t - .665) / .28);
        squash = .32 * Math.sin(land * Math.PI * 2) * Math.exp(-3 * land);
        tilt = 8 * (1 - land);
        if (land === 1) {
          hop = null;
          nextHop = time + waitForHop();
        }
      }
    }

    if (x < 0) {
      x += speed * dt;
    } else if (turn === null) {
      x = Math.max(0, Math.min(limit, x + direction * speed * dt));
    }
    if (angle !== yaw && sprites[yaw].naturalWidth) {
      body.src = sprites[yaw].src;
      angle = yaw;
    }
    button.style.transform = 'translateX(' + x + 'px)';
    button.style.setProperty('--shadow', 1 - lift / width * .53);
    sprite.style.transform = 'translateY(' + (-lift) + 'px) scaleX(' + facing + ') rotate(' +
      tilt + 'deg) scale(' + (1 + squash * .72) + ',' + (1 - squash) + ')';
    animation = requestAnimationFrame(tick);
  }

  function show() {
    if (!button.hidden) return;
    button.hidden = false;
    measure();
    if (x < 1) direction = 1;
    if (x > limit - 1) direction = -1;
    last = performance.now();
    tick(last);
  }

  function hide(burst) {
    if (button.hidden) return;
    cancelAnimationFrame(animation);
    if (burst && x > -width) scatterFeathers(body.getBoundingClientRect(), surface, width);
    button.hidden = true;
    hop = turn = null;
    nextHop = time + waitForHop();
  }

  button.addEventListener('click', () => jump());
  new ResizeObserver(() => { if (!button.hidden) measure(); }).observe(floor);
  return { show, hide };
}

// A fast upward impulse, then a much slower flutter back down.
function scatterFeathers(origin, surface, size) {
  const cloud = document.createElement('div');
  cloud.className = 'feathers';
  cloud.setAttribute('aria-hidden', 'true');
  surface.append(cloud);
  const bounds = cloud.getBoundingClientRect();
  const cx = origin.left + origin.width / 2 - bounds.left;
  const cy = origin.top + origin.height * .6 - bounds.top;
  const colors = ['#8adfba', '#e4dec7', '#986d4a', '#3ab68c', '#c39f79', '#dcefe0'];
  const feather = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  feather.setAttribute('viewBox', '0 0 14 32');
  feather.innerHTML = '<path fill="currentColor" d="M6 26Q-2 20 2 11L5 13 3 9Q5 4 12 1Q16 11 11 16L8 17 11 18Q9 24 6 26"/><path d="M5 31Q5 16 11 5" stroke="#f5ecd4" stroke-width=".9" opacity=".75" fill="none"/>';
  const animations = Array.from({ length: 17 }, (_, i) => {
    const node = feather.cloneNode(true);
    cloud.append(node);
    node.style.width = (size * (.08 + Math.random() * .105)) + 'px';
    node.style.color = colors[i % colors.length];
    const dx = (i / 8 - 1) * size * (1.2 + Math.random());
    const height = Math.min(bounds.height * .55, size * (.7 + Math.random() * 2));
    const phase = Math.random() * Math.PI * 2;
    const frames = [];
    for (let j = 0; j <= 48; j++) {
      const t = j / 48;
      const rise = 1 - Math.max(0, 1 - t / .21) ** 3;
      const fall = Math.max(0, (t - .21) / .79);
      const wave = Math.sin(t * 15 + phase);
      const x = cx + dx * (1 - (1 - t) ** 5) + wave * size * .27 * rise;
      const y = cy - height * rise + fall * (height + size * .6) + 7 * Math.sin(t * 18) * fall;
      const tilt = 120 * wave + phase * 70;
      const flip = .35 + .65 * Math.abs(Math.cos(t * 11 + phase));
      frames.push({
        transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + tilt + 'deg) scaleX(' + flip + ')',
        opacity: Math.min(1, (1 - t) * 2.6)
      });
    }
    return node.animate(frames, { duration: 1550 + Math.random() * 1250, fill: 'forwards' }).finished;
  });
  Promise.allSettled(animations).then(() => cloud.remove());
}

// The footer uses the original 60 angles, one full turn every 1.75 seconds.
(() => {
  const button = document.querySelector('.footer-duck');
  const image = button.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let animation, frame;
  let boostStart = null;

  function spin(now) {
    let turns = now / 1750;
    if (boostStart !== null) {
      // Add one turn with zero extra speed at both ends. The idle loop never restarts.
      const t = Math.max(0, Math.min(1, (now - boostStart) / 720));
      turns += t * t * (3 - 2 * t);
      if (t === 1) boostStart = null;
    }

    const next = Math.floor(turns * 60) % 60;
    if (frame !== next) {
      frame = next;
      const column = frame % 10;
      const row = Math.floor(frame / 10);
      image.style.transform = `translate(${-column * 10}%, ${-row * 100 / 6}%)`;
    }
    animation = requestAnimationFrame(spin);
  }

  function update() {
    cancelAnimationFrame(animation);
    button.disabled = reduced.matches;
    if (visible && !reduced.matches) {
      animation = requestAnimationFrame(spin);
    } else {
      boostStart = frame = null;
      image.style.transform = '';
    }
  }

  button.addEventListener('click', () => { boostStart ??= performance.now(); });
  reduced.addEventListener('change', update);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(button);
})();
