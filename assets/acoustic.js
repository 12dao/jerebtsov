/* STEREO. The shared site script handles the language and header. */
(() => {
  const page = document.querySelector('.acoustic');
  if (!page) return;

  const scroll = page.querySelector('[data-scroll]');
  scroll.addEventListener('click', () => {
    const target = document.getElementById(scroll.dataset.scroll);
    target.focus({preventScroll: true});
    target.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });

  function swipe(area, onStep) {
    let start;
    area.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive: true});
    area.addEventListener('touchend', event => {
      if (!start) return;
      const end = event.changedTouches[0];
      const x = end.clientX - start.clientX;
      const y = end.clientY - start.clientY;
      start = null;
      if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.4) onStep(x < 0 ? 1 : -1);
    }, {passive: true});
  }

  page.querySelectorAll('[data-switch]').forEach(section => {
    const buttons = Array.from(section.querySelectorAll('.st-options button'));
    let active = 0;
    function select(index, focus) {
      active = (index + buttons.length) % buttons.length;
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === active));
        document.getElementById(button.getAttribute('aria-controls')).hidden = i !== active;
      });
      if (focus) buttons[active].focus();
    }
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => select(index));
      button.addEventListener('keydown', event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          select(index + (event.key === 'ArrowRight' ? 1 : -1), true);
        }
      });
    });
    swipe(section.querySelector('.st-panels'), step => select(active + step));
  });

  const dialog = page.querySelector('.st-lightbox');
  const viewer = dialog.querySelector('img');
  const count = dialog.querySelector('span');
  const triggers = Array.from(page.querySelectorAll('[data-photo]'));
  const photos = triggers.map(button => button.querySelector('img') || page.querySelector('.st-hero > img'));
  const pad = n => String(n).padStart(2, '0');
  let current = 0;
  function show(index) {
    current = (index + photos.length) % photos.length;
    viewer.src = photos[current].src;
    viewer.alt = photos[current].alt;
    count.textContent = pad(current + 1) + ' / ' + pad(photos.length);
  }
  triggers.forEach((button, index) => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', button.getAttribute('aria-label') ? button.getAttribute('aria-label') + ' · ' + photos[index].alt : button.textContent.trim());
    button.addEventListener('click', () => {
      show(index);
      dialog.showModal();
    });
  });
  dialog.querySelector('.st-close').addEventListener('click', () => dialog.close());
  dialog.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => show(current + Number(button.dataset.step)));
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  swipe(viewer, step => show(current + step));
})();
