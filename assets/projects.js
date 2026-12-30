/* До нажатия Play браузер показывает обложку. Без JS остаётся штатный плеер. */
(() => {
  const videos = document.querySelectorAll('.jx-film video');
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && !entry.target.paused) entry.target.pause();
    }
  });
  for (const video of videos) {
    const play = video.parentElement.querySelector('.jx-film__play');
    const fallback = video.parentElement.querySelector('.jx-film__fallback');
    const showPoster = () => {
      video.controls = false;
      play.hidden = false;
    };
    const showError = () => {
      play.hidden = true;
      video.controls = false;
      fallback.hidden = false;
    };
    video.addEventListener('error', showError);
    video.addEventListener('ended', showPoster);
    video.addEventListener('play', () => {
      for (const other of videos) if (other !== video && !other.paused) other.pause();
      if (observer) observer.observe(video);
    });
    play.addEventListener('click', () => {
      play.hidden = true;
      video.controls = true;
      video.focus({preventScroll: true});
      video.play().catch(() => video.error ? showError() : showPoster());
    });
    if (video.error) showError();
    else showPoster();
  }
})();

// Подсветка текущей работы и прокрутка только меню, без смещения самой страницы.
(() => {
  const nav = document.querySelector('[data-project-nav]');
  if (!nav || document.documentElement.classList.contains('jx-wide')) return;
  const links = Array.from(nav.querySelectorAll('a'));
  const sections = links.map(a => document.getElementById(a.hash.slice(1)));
  const side = nav.parentElement;
  let active, pending = false;
  function update() {
    pending = false;
    let index = 0;
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top > Math.max(100, innerHeight * 0.28)) break;
      index = i;
    }
    const next = links[index];
    if (active === next) return;
    if (active) {
      active.classList.remove('info-side__item--active');
      active.removeAttribute('aria-current');
    }
    active = next;
    active.classList.add('info-side__item--active');
    active.setAttribute('aria-current', 'location');
    const box = active.getBoundingClientRect();
    const row = nav.getBoundingClientRect(), column = side.getBoundingClientRect();
    if (box.left < row.left || box.right > row.right) nav.scrollLeft += box.left - row.left - (row.width - box.width) / 2;
    if (box.top < column.top) side.scrollTop += box.top - column.top;
    if (box.bottom > column.bottom) side.scrollTop += box.bottom - column.bottom;
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  update();
})();
