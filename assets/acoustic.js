/* The catalogue viewer controls the main image and thumbnails.
   Open the same photos at their original proportions on demand. */
document.addEventListener('DOMContentLoaded', () => {
  const stage = document.querySelector('.acoustic .jx-stage__media');
  const dialog = document.querySelector('.st-zoom');
  if (!stage || !dialog) return;

  const frames = JSON.parse(document.getElementById('jx-gallery').textContent);
  const photo = dialog.querySelector('img');
  const caption = dialog.querySelector('.jx-lb__name');
  let current = 0;
  function show(index) {
    current = (index + frames.length) % frames.length;
    const frame = frames[current];
    photo.src = frame.src;
    photo.alt = window.jxT(frame.alt);
    caption.textContent = photo.alt;
  }
  function open(index) {
    show(index);
    dialog.showModal();
  }
  const enlarge = () => open(Number(document.querySelector('.acoustic .jx-thumb.is-on').dataset.k));
  stage.setAttribute('role', 'button');
  stage.setAttribute('aria-haspopup', 'dialog');
  stage.setAttribute('aria-label', window.jxT('Увеличить фото'));
  stage.tabIndex = 0;
  stage.addEventListener('click', enlarge);
  stage.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      enlarge();
    }
  });
  document.querySelectorAll('.acoustic [data-frame]').forEach(button => {
    button.addEventListener('click', () => open(Number(button.dataset.frame)));
  });
  dialog.querySelector('.jx-lb__close').onclick = () => dialog.close();
  dialog.querySelector('.jx-lb__arrow--prev').onclick = () => show(current - 1);
  dialog.querySelector('.jx-lb__arrow--next').onclick = () => show(current + 1);
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.stopPropagation();
      show(current + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  let start;
  dialog.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive: true});
  dialog.addEventListener('touchend', e => {
    if (!start) return;
    const x = e.changedTouches[0].clientX - start.clientX;
    const y = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(x) > Math.max(40, Math.abs(y))) show(current + (x < 0 ? 1 : -1));
    start = null;
  }, {passive: true});
});
