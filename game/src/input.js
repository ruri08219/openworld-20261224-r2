// input.js — keyboard and mouse. WASD/arrows move, E uses a vehicle,
// M opens the big map, wheel zooms, clicking sets a waypoint route.

export const keys = new Set();
export const mouse = { x: 640, y: 360, down: false, clicked: null, wheel: 0 };

export function attachInput(canvas, onKey) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) onKey(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    mouse.x = p.x; mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    mouse.down = true;
    mouse.clicked = p;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel += Math.sign(e.deltaY);
  }, { passive: false });
}

export function moveAxis() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  return { x, y };
}

export function takeClick() {
  const c = mouse.clicked;
  mouse.clicked = null;
  return c;
}

export function takeWheel() {
  const w = mouse.wheel;
  mouse.wheel = 0;
  return w;
}
