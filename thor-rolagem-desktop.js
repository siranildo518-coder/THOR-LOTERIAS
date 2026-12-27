(() => {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;

  const area = document.currentScript.dataset.scrollArea;
  const page = area ? document.getElementById(area) : document.scrollingElement;
  if (!page) return;

  let target = page.scrollTop;
  let lastPosition = target;
  let frame = 0;

  function animate() {
    const current = page.scrollTop;
    if (Math.abs(current - lastPosition) > 1) {
      frame = 0;
      return;
    }
    target = Math.min(target, page.scrollHeight - page.clientHeight);
    const remaining = target - current;
    if (Math.abs(remaining) <= 2) {
      page.scrollTop = target;
      frame = 0;
      return;
    }
    page.scrollTop = current + Math.sign(remaining) * Math.max(1, Math.abs(remaining) * .25);
    lastPosition = page.scrollTop;
    frame = requestAnimationFrame(animate);
  }

  window.addEventListener('wheel', event => {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        event.target.closest?.('textarea, select, [role="dialog"], dialog')) return;
    const max = page.scrollHeight - page.clientHeight;
    if (max <= 0) return;

    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page.clientHeight : 1;
    event.preventDefault();
    if (!frame || Math.abs(page.scrollTop - lastPosition) > 1) {
      target = lastPosition = page.scrollTop;
    }
    target = Math.max(0, Math.min(max, target + event.deltaY * unit));
    if (!frame) frame = requestAnimationFrame(animate);
  }, {passive:false});
})();
