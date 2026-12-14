const activeTurntables = new WeakMap();

function mountTurntable(image, controls, frames) {
  activeTurntables.get(image)?.();
  if (frames.length < 2) return () => {};

  const events = new AbortController();
  const options = { signal: events.signal };
  const label = document.createElement('label');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(frames.length - 1);
  slider.step = '1';
  label.append('rotate', slider);
  controls.replaceChildren(label);

  let frame = -1;
  let drag = null;

  function show(index) {
    const next = (index % frames.length + frames.length) % frames.length;
    if (next === frame) return;
    frame = next;
    slider.value = String(frame);
    slider.setAttribute('aria-valuetext', Math.round(frame * 360 / frames.length) + ' degrees');
    image.src = frames[frame];
  }

  function start(event) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    image.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      x: event.clientX,
      frame,
      width: Math.max(160, image.getBoundingClientRect().width)
    };
  }

  function move(event) {
    if (event.pointerId !== drag?.id) return;
    const turns = (event.clientX - drag.x) / drag.width;
    show(drag.frame + Math.round(turns * frames.length));
  }

  function end(event) {
    if (event.pointerId === drag?.id) drag = null;
  }

  function cleanup() {
    if (events.signal.aborted) return;
    events.abort();
    if (drag && image.hasPointerCapture(drag.id)) image.releasePointerCapture(drag.id);
    drag = null;
    image.classList.remove('turntable');
    label.remove();
    activeTurntables.delete(image);
  }

  image.classList.add('turntable');
  image.addEventListener('dragstart', event => event.preventDefault(), options);
  image.addEventListener('pointerdown', start, options);
  image.addEventListener('pointermove', move, options);
  image.addEventListener('pointerup', end, options);
  image.addEventListener('pointercancel', end, options);
  image.addEventListener('lostpointercapture', end, options);
  slider.addEventListener('input', () => show(slider.valueAsNumber), options);
  slider.addEventListener('keydown', event => {
    if (event.key.startsWith('Arrow')) event.stopPropagation();
  }, options);

  activeTurntables.set(image, cleanup);
  show(0);
  return cleanup;
}
