// Выбираем главную до отрисовки. V6 использует обе существующие страницы.
(function () {
  var root = document.documentElement;
  var hero = new URLSearchParams(location.search).get('hero');
  var isV1 = root.dataset.jxMain === 'v1';
  if (hero !== '6') {
    if (!isV1 && /^[345]$/.test(hero)) root.dataset.jxHero = hero;
    return;
  }

  var mobile = window.matchMedia('(max-width: 900px)');
  function selectLayout() {
    if (mobile.matches === isV1) return;
    var page = mobile.matches ? './index-v1.html' : './index.html';
    location.replace(page + location.search + location.hash);
  }

  root.dataset.jxMain = 'v6';
  if (!isV1) root.dataset.jxHero = '5';
  selectLayout();
  if (mobile.addEventListener) mobile.addEventListener('change', selectLayout);
  else mobile.addListener(selectLayout);
  window.addEventListener('pageshow', selectLayout);
})();
