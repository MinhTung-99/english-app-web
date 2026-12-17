(() => {
  const appleTouch = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let inInkViewport;
  globalThis.setNotesInkTouchGuard = callback => {
    inInkViewport = callback;
  };
  if (!appleTouch) return;

  // Register before Flutter creates its view. On iPadOS a non-passive
  // touchmove handler can keep Scribble from taking over rapid pen contacts.
  document.addEventListener('touchmove', event => {
    if (!inInkViewport || !event.cancelable) return;
    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches.item(i);
      if (touch.touchType === 'stylus' && inInkViewport(touch.clientX, touch.clientY)) {
        event.preventDefault();
        return;
      }
    }
  }, { capture: true, passive: false });
})();
