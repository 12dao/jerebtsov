(() => {
  const gallery = document.querySelector('[data-project-gallery]');
  if (!gallery) return;

  const cards = [...gallery.querySelectorAll('.jx-pr-card')];
  const buttons = [...gallery.querySelectorAll('[data-project-view]')];
  const arrows = [...gallery.querySelectorAll('[data-project-step]')];
  const track = gallery.querySelector('.jx-pr-gallery__cards');
  const count = gallery.querySelector('[data-project-count]');
  let current = 0;
  let view = new URLSearchParams(location.search).get('view') === 'full' ? 'full' : 'strip';
  let touchStart;
  let touchStartedAt;

  function render() {
    const focusedCard = document.activeElement?.closest('.jx-pr-card');
    const next = (current + 1) % cards.length;
    gallery.dataset.view = view;
    cards.forEach((card, i) => {
      card.hidden = i !== current && (view === 'full' || i !== next);
      if (card.hidden) delete card.dataset.slot;
      else card.dataset.slot = i === current ? 'lead' : 'next';
    });
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.projectView === view)));
    count.textContent = `${current + 1} / ${cards.length}`;
    if (focusedCard?.hidden) cards[current].focus({ preventScroll: true });
  }

  function step(direction) {
    current = (current + direction + cards.length) % cards.length;
    render();
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      view = button.dataset.projectView;
      const url = new URL(location.href);
      if (view === 'full') url.searchParams.set('view', 'full');
      else url.searchParams.delete('view');
      history.replaceState(history.state, '', url);
      render();
    });
  });
  arrows.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => step(Number(button.dataset.projectStep)));
  });
  gallery.querySelector('.jx-pr-gallery__bar').hidden = false;

  gallery.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });

  track.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
    touchStartedAt = event.timeStamp;
  }, { passive: true });
  track.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = [...event.changedTouches].find(item => item.identifier === touchStart.identifier);
    if (!touch) return;
    const dx = touch.clientX - touchStart.clientX;
    const dy = touch.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) >= 44 && Math.abs(dx) >= 1.4 * Math.abs(dy)) {
      if (event.cancelable) event.preventDefault();
      step(dx < 0 ? 1 : -1);
    } else if (event.cancelable && Math.hypot(dx, dy) < 10 && event.timeStamp - touchStartedAt < 450) {
      // После свайпа браузер может пропустить синтетический click следующего касания.
      const card = event.target.closest('.jx-pr-card');
      if (!card || card.hidden) return;
      event.preventDefault();
      card.click();
    }
  });
  track.addEventListener('touchcancel', () => { touchStart = null; });

  render();
})();
