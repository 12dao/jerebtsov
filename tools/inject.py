#!/usr/bin/env python3
"""Общие правки во все страницы тестового сайта: красный фавикон,
assets/site.css + site.js + словарь EN, ссылки каталога, видео с рабочего сайта."""
import glob, os, re

PAGES = (['index.html'] + sorted(glob.glob('JEREBTSOV_*.html')))
SKIP = {'JEREBTSOV_tz_radiola.html', 'JEREBTSOV_tz_spacesound.html', 'JEREBTSOV_varianty.html',
        'JEREBTSOV_projects_variants.html'}
PAGES = [p for p in PAGES if p not in SKIP and '.backup.' not in p]

PENDING_OLD = "<script>try{if(/[?&]lang=en\\b/.test(location.search)||(localStorage.getItem('jx-lang')==='en'&&!/[?&]lang=ru\\b/.test(location.search))){document.documentElement.className+=' jx-pending';setTimeout(function(){document.documentElement.classList.remove('jx-pending')},2500)}}catch(e){}</script>"
# английский прячет страницу до перевода; язык помнится только в пределах вкладки, по умолчанию русский
PENDING = "<script>try{if(/[?&]lang=en\\b/.test(location.search)||(sessionStorage.getItem('jx-lang')==='en'&&!/[?&]lang=ru\\b/.test(location.search))){document.documentElement.className+=' jx-pending';setTimeout(function(){document.documentElement.classList.remove('jx-pending')},2500)}}catch(e){}</script>"
HEAD_SNIP = '<link rel="stylesheet" href="./assets/site.css">\n' + PENDING + '\n'
BODY_SNIP = '<script src="./assets/i18n-en.js"></script>\n<script src="./assets/site.js"></script>\n'

COL = {
    'Horses': 'horses', 'Flow': 'flow', 'Dune': 'dune', 'Suprematism': 'suprematism', 'Forest': 'forest',
    'Pinball': 'pinball', 'Rain': 'rain', 'Cats': 'cats', 'Leaves': 'leaves',
    'Корень ореха': 'koren-oreha', 'Тумба Крылья': 'tumba-krylya',
}
LIVE = {
    'https://jerebtsov.ru/catalog/mebel/tumba-dune/': './JEREBTSOV_product_dune.html',
    'https://jerebtsov.ru/catalog/stenovye-paneli/krylya/': './JEREBTSOV_product_crilo.html',
    'https://jerebtsov.ru/catalog/mebel/': './JEREBTSOV_catalog.html#furniture',
    'https://jerebtsov.ru/catalog/stenovye-paneli/': './JEREBTSOV_catalog.html#panels',
    'https://jerebtsov.ru/catalog/': './JEREBTSOV_catalog.html',
}

# ---------- Общая шапка ----------
# Одна разметка шапки для всех страниц; вид — в assets/site.css (блок «Общая шапка»).
# Поменять пункты меню или логотип — здесь, затем запустить inject.py.
NAV = [('./JEREBTSOV_catalog.html', 'Каталог'), ('./JEREBTSOV_projects.html', 'Проекты'),
       ('./JEREBTSOV_info.html', 'Информация'), ('./JEREBTSOV_contact.html', 'Контакты'),
       ('./mockups.html', 'Макеты')]
# страницы, где логотип лежит на тёмном кадре
DARK = {'index.html', 'JEREBTSOV_product_crilo.html', 'JEREBTSOV_product_radiola.html'}

def section(name):
    if name.startswith('JEREBTSOV_projects'): return './JEREBTSOV_projects.html'
    if name.startswith('JEREBTSOV_info'): return './JEREBTSOV_info.html'
    if name.startswith('JEREBTSOV_contact'): return './JEREBTSOV_contact.html'
    if name == 'index.html': return None
    return './JEREBTSOV_catalog.html'

def header_html(name):
    dark = name in DARK
    act = section(name)
    items = ''.join('                <li><a href="%s" class="header__nav-link%s">%s</a></li>\n'
                    % (h, ' active' if h == act else '', t) for h, t in NAV)
    return ('<header class="header header--glass header-contacts jx-header%s">\n'
            '    <div class="container">\n'
            '        <div class="header__inner">\n'
            '            <a class="header__logo" href="./index.html">\n'
            '                <img src="./assets/%s" alt="Логотип" width="160">\n'
            '            </a>\n'
            '            <nav>\n'
            '                <ul class="header__nav">\n%s'
            '                </ul>\n'
            '            </nav>\n'
            '            <div class="burger">\n'
            '                <span></span>\n'
            '            </div>\n'
            '        </div>\n'
            '    </div>\n'
            '</header>') % (' header--on-dark' if dark else '', 'logo-white.svg' if dark else 'logo.svg', items)

def put_header(name, s):
    return re.sub(r'<header class="header header--glass[^"]*">.*?</header>', lambda m: header_html(name), s, count=1, flags=re.S)

def fix(name, s):
    s = put_header(name, s)
    s = s.replace(PENDING_OLD, PENDING)
    # фавикон
    s = s.replace('https://jerebtsov.ru/local/templates/jerebtsov/img/favicon.svg', './assets/favicon-red.svg')
    # логотип на страницах оставляем обычным, красный только фавикон
    # видео и картинки, которые лежат только на рабочем сайте
    s = re.sub(r'(["\'(])/upload/', r'\1https://jerebtsov.ru/upload/', s)
    s = s.replace('class="product-gallery__thumb-video" src=', 'class="product-gallery__thumb-video" preload="none" src=')
    s = re.sub(r'(class="product-gallery__thumb-video" preload="none" src="[^"]*"[^>]*?) preload="metadata"', r'\1', s)
    # ссылки на рабочий сайт внутри данных слайдера → локальные страницы
    for k, v in LIVE.items():
        s = s.replace('"link":"%s"' % k, '"link":"%s"' % v)
    # хлебные крошки товаров: раздел каталога
    s = s.replace('<a href="./JEREBTSOV_catalog.html" class="detail-breadcrumbs__link">Мебель</a>',
                  '<a href="./JEREBTSOV_catalog.html#furniture" class="detail-breadcrumbs__link">Мебель</a>')
    s = s.replace('<a href="./JEREBTSOV_catalog.html" class="detail-breadcrumbs__link">Стеновые панели</a>',
                  '<a href="./JEREBTSOV_catalog.html#panels" class="detail-breadcrumbs__link">Стеновые панели</a>')
    # «Другие коллекции» на страницах товаров → страницы коллекций
    def colrow(m):
        name = m.group(2).lower()
        target = {'dune': 'dune', 'flow': 'flow', 'horses': 'horses', 'forest': 'forest', 'leaves': 'leaves',
                  'rain': 'rain', 'cats': 'cats', 'pinball': 'pinball', 'suprematism': 'suprematism'}.get(name)
        if name in ('крылья', 'krylya'):
            return '<a href="./JEREBTSOV_product_crilo.html" class="collections-row__card">' + m.group(1)
        return ('<a href="./JEREBTSOV_col_%s.html" class="collections-row__card">' % target + m.group(1)) if target else m.group(0)
    s = re.sub(r'<a href="\./JEREBTSOV_catalog\.html" class="collections-row__card">(\s*<span class="collections-row__img"><img [^>]*alt="Коллекция ([^"]+)")', colrow, s)
    s = s.replace('<a href="./JEREBTSOV_catalog.html" class="crumbs-bar__link">Стеновые панели</a>',
                  '<a href="./JEREBTSOV_catalog.html#panels" class="crumbs-bar__link">Стеновые панели</a>')
    s = s.replace('<a href="./JEREBTSOV_catalog.html" class="crumbs-bar__link">Мебель</a>',
                  '<a href="./JEREBTSOV_catalog.html#furniture" class="crumbs-bar__link">Мебель</a>')
    if name == 'index.html':
        s = s.replace('{"title":"Корень ореха","text":"Тумба из новой коллекции","link":"./JEREBTSOV_catalog.html#furniture"',
                      '{"title":"Корень ореха","text":"Тумба из новой коллекции","link":"./JEREBTSOV_col_koren-oreha.html"')
        s = s.replace('"text":"Тумба с фасадами изогнутой формы","link":"./JEREBTSOV_catalog.html#furniture"',
                      '"text":"Тумба с фасадами изогнутой формы","link":"./JEREBTSOV_col_tumba-krylya.html"')
        if 'data-jx-main' not in s:
            s = s.replace('<html ', '<html data-jx-main="v1" ', 1)
        def col(m):
            alt = m.group(2)
            if alt in COL:
                return '<a class="col-card" href="./JEREBTSOV_col_%s.html">%s' % (COL[alt], m.group(1))
            return m.group(0)
        s = re.sub(r'<a class="col-card" href="\./JEREBTSOV_catalog\.html">(\s*<figure class="col-card__img"><img src="[^"]+" alt="([^"]+)")', col, s)
        s = s.replace('<a class="col-group__link" href="./JEREBTSOV_catalog.html">Стеновые панели',
                      '<a class="col-group__link" href="./JEREBTSOV_catalog.html#panels">Стеновые панели')
        s = s.replace('<a class="col-group__link" href="./JEREBTSOV_catalog.html">Мебель',
                      '<a class="col-group__link" href="./JEREBTSOV_catalog.html#furniture">Мебель')
        s = s.replace('<a href="./JEREBTSOV_catalog.html" class="btn hero-split__btn">Подробнее</a>',
                      '<a href="./JEREBTSOV_col_koren-oreha.html" class="btn hero-split__btn">Подробнее</a>')
    # подключение общих файлов
    if './assets/site.css' not in s:
        s = s.replace('</head>', HEAD_SNIP + '</head>', 1)
    if './assets/site.js' not in s:
        i = s.rfind('</body>')
        s = s[:i] + BODY_SNIP + s[i:]
    return s

if __name__ == '__main__':
    for p in PAGES:
        s = open(p, encoding='utf-8').read()
        n = fix(p, s)
        if n != s:
            open(p, 'w', encoding='utf-8').write(n)
            print('updated', p)
