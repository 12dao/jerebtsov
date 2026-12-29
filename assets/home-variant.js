// Выбираем главную до отрисовки. Варианты V6 и V7 используют общую мобильную страницу.
(function () {
  var root = document.documentElement;
  var hero = new URLSearchParams(location.search).get('hero');
  var isV1 = root.dataset.jxMain === 'v1';
  if (hero !== '6' && hero !== '7') {
    if (!isV1 && /^[345]$/.test(hero)) root.dataset.jxHero = hero;
    return;
  }

  var mobile = window.matchMedia('(max-width: 900px)');
  function selectLayout() {
    if (mobile.matches === isV1) return;
    var page = mobile.matches ? './index-v1.html' : './index.html';
    location.replace(page + location.search + location.hash);
  }

  root.dataset.jxMain = 'v' + hero;
  root.classList.add('jx-adaptive');
  if (!isV1) root.dataset.jxHero = hero === '6' ? '5' : '7';
  selectLayout();
  if (mobile.addEventListener) mobile.addEventListener('change', selectLayout);
  else mobile.addListener(selectLayout);
  window.addEventListener('pageshow', selectLayout);
})();
