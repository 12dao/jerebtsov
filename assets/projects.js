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

// Скопированный из адресной строки URL открывает работу, видимую в ленте.
(() => {
  const links = [...document.querySelectorAll('.jx-proj[data-permalink]')];
  if (!links.length || window !== window.top || location.protocol === 'file:') return;
  const feed = location.pathname;
  const items = links.map(article => ({article, path: new URL(article.dataset.permalink, location.href).pathname}));
  function updateAddress() {
    let path = feed;
    if (window.scrollY > 0) {
      const middle = window.innerHeight / 2;
      // В промежутке между работами уже виден заголовок следующего проекта.
      const active = items.find(({article}) => article.getBoundingClientRect().bottom > middle);
      if (active) path = active.path;
    }
    if (path !== location.pathname) history.replaceState(history.state, '', path + location.search);
  }
  window.addEventListener('scroll', updateAddress, {passive: true});
  window.addEventListener('resize', updateAddress);
  window.addEventListener('pageshow', updateAddress);
})();
