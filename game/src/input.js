// Keyboard + mouse for Emberfall. The game reads a plain input object each
// frame; clicks are queued so a fast click is never lost between frames.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    mx: 0,
    my: 0,
    click: false,
    clickX: 0,
    clickY: 0,
    build: null,
    eat: false,
    pause: false,
    restart: false,
    start: false,
  };
  const codeOf = (e) => e.code;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(codeOf(e));
    if (e.code === 'KeyE') input.eat = true;
    if (e.code === 'Digit1') input.build = 'campfire';
    if (e.code === 'Digit2') input.build = 'shelter';
    if (e.code === 'Digit3') input.build = 'trap';
    if (e.code === 'KeyP') input.pause = true;
    if (e.code === 'KeyR') input.restart = true;
    if (e.code === 'Enter' || e.code === 'Space') input.start = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(codeOf(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = true;
    input.clickX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.start = true;
  });
  // A right-click mid-fight must never open the browser menu.
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    input,
    poll() {
      let mx = 0;
      let my = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
      input.mx = mx;
      input.my = my;
      return input;
    },
    // One-shot actions are consumed after the frame reads them.
    consume() {
      input.click = false;
      input.build = null;
      input.eat = false;
      input.pause = false;
      input.restart = false;
      input.start = false;
    },
  };
}
