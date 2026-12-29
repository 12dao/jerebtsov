// Основная главная — V7 на всех экранах. Прежние макеты доступны по прямым ссылкам.
(function () {
  var root = document.documentElement;
  var hero = new URLSearchParams(location.search).get('hero');
  var isV1 = root.dataset.jxMain === 'v1';
  function go(page) {
    location.replace(page + location.search + location.hash);
  }

  if (isV1 && hero === '7') return go('./index.html');
  if (hero !== '6') {
    if (!isV1 && /^[2345]$/.test(hero)) {
      root.classList.remove('jx-adaptive');
      root.dataset.jxMain = 'v2';
      if (hero === '2') delete root.dataset.jxHero;
      else root.dataset.jxHero = hero;
    }
    return;
  }

  // Только архивный V6 переключается между двумя страницами.
  var mobile = window.matchMedia('(max-width: 900px)');
  function selectLayout() {
    if (mobile.matches !== isV1) go(mobile.matches ? './index-v1.html' : './index.html');
  }
  root.dataset.jxMain = 'v6';
  root.classList.add('jx-adaptive');
  if (!isV1) root.dataset.jxHero = '5';
  selectLayout();
  if (mobile.addEventListener) mobile.addEventListener('change', selectLayout);
  else mobile.addListener(selectLayout);
  window.addEventListener('pageshow', selectLayout);
})();
