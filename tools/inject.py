#!/usr/bin/env python3
"""Общие правки во все страницы тестового сайта: красный фавикон,
assets/site.css + site.js + словарь EN, ссылки каталога, видео с рабочего сайта."""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from faq import put_faq, CHEV, put_side_item, build_page, FAQ_PAGE
from pack import put_pack
from walls import put_walls
from styles import build as build_styles, PAGE as STYLES_PAGE
from parts import footer_html, entry_html, contact_btn, foot_pattern, phones_html

PAGES = (['index-v1.html'] + sorted(glob.glob('JEREBTSOV_*.html')))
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

def section(name):
    if name.startswith('JEREBTSOV_projects'): return './JEREBTSOV_projects.html'
    if name.startswith('JEREBTSOV_info'): return './JEREBTSOV_info.html'
    if name.startswith('JEREBTSOV_contact'): return './JEREBTSOV_contact.html'
    if name in ('index-v1.html', 'index.html'): return None
    if name == 'JEREBTSOV_styles.html': return './mockups.html'
    return './JEREBTSOV_catalog.html'

def v1_header(name):
    """Шапка главной V1 (сплит-герой): логотип слева, меню справа, бургер."""
    items = ''.join('                <li><a href="%s" class="header__nav-link">%s</a></li>\n' % (h, t) for h, t in NAV)
    return ('<header class="header header--glass header-contacts jx-header header--on-dark">\n'
            '    <div class="container">\n'
            '        <div class="header__inner">\n'
            '            <a class="header__logo" href="./index-v1.html">\n'
            '                <img src="./assets/logo-brown-light.svg" alt="Логотип" width="160">\n'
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
            '</header>') % items

# Страницы, где шапка стоит в потоке (над тёмным сплит-героем или на главной V2);
# на остальных она лежит поверх верха страницы, как раньше, — их вёрстка рассчитана на это.
FLOW = {'index.html', 'JEREBTSOV_product_crilo.html', 'JEREBTSOV_product_radiola.html', 'JEREBTSOV_col_leaves.html'}

def header_html(name):
    """Базовая шапка: логотип по центру, справа RU/EN,
    ниже меню. Одна разметка на все страницы; вид — в assets/site.css («Базовая шапка»)."""
    if name == 'index-v1.html':
        return v1_header(name)
    logo = 'logo-brown.svg' if name == 'index.html' else 'logo.svg'
    act = section(name)
    items = ''.join('        <li><a href="%s"%s>%s</a></li>\n'
                    % (h, ' class="active" aria-current="page"' if h == act else '', t) for h, t in NAV)
    return ('<header class="jx-top%s">\n'
            '  <div class="jx-top__in">\n'
            '    <a class="jx-top__logo" href="./index.html"><img src="./assets/%s" alt="Логотип" width="124" height="30"></a>\n'
            '    <div class="jx-top__sw"><div data-jx-lang></div></div>\n'
            '    <nav class="jx-top__nav" aria-label="Главное меню">\n'
            '      <ul>\n%s'
            '      </ul>\n'
            '    </nav>\n'
            '  </div>\n'
            '</header>') % (('' if name in FLOW else ' jx-top--over') + (' jx-top--photo' if name in PHOTO_TOP else ''), logo, items)

# страницы, где шапка лежит прямо на фотографии (логотип делаем чёрным)
PHOTO_TOP = {'JEREBTSOV_contact.html'}

# Общий прелоадер после <body>, включая замену прежнего логотипа.
PRELOADER = ('<div class="jx-pre" aria-hidden="true"><picture>'
             '<source media="(prefers-reduced-motion: reduce)" srcset="./assets/favicon-red.svg">'
             '<img class="jx-pre__knight" src="./assets/knight.webp" alt="" width="100" height="120" fetchpriority="high">'
             '</picture></div>')
PRELOADER_RX = re.compile(r'<div class="jx-pre"[^>]*>.*?</div>', re.S)
def put_preloader(s):
    if PRELOADER_RX.search(s):
        return PRELOADER_RX.sub(lambda m: PRELOADER, s, count=1)
    return re.sub(r'(<body[^>]*>)', lambda m: m.group(1) + '\n' + PRELOADER, s, count=1)

HEADER_RX = re.compile(r'<header class="(?:header header--glass[^"]*|jx-top[^"]*|v2-head)">.*?</header>', re.S)

def put_header(name, s):
    return HEADER_RX.sub(lambda m: header_html(name), s, count=1)

# «Вопросы и ответы»: без номеров, фирменная стрелка вместо круглой галочки (на всех страницах)
FAQ_NUM_RX = re.compile(r'\s*<span class="faq-v2__question-num">\d+</span>')
FAQ_ICON_OLD = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
def put_faq_look(s):
    s = FAQ_NUM_RX.sub('', s)
    return s.replace(FAQ_ICON_OLD, CHEV)

# «Вопросы и ответы» в колонке «Информация» подвала — первым пунктом
FOOT_FAQ = '<li><a href="./JEREBTSOV_info_faq.html">Вопросы и ответы</a></li>'
def put_footer_faq(s):
    if FOOT_FAQ in s:
        return s
    return re.sub(r'(\s*)(<li><a href="\./JEREBTSOV_info\.html">О нас</a></li>)', lambda m: m.group(1) + FOOT_FAQ + m.group(1) + m.group(2), s, count=1)

# баннер «Обсудим ваш проект» на тёмном фоне внизу «Информации» убран (просьба 03.12)
FINAL_RX = re.compile(r'\n?[ \t]*<div class="info-wrap">\s*<section class="info-final">.*?</section>\s*</div>', re.S)

# ---------- Подвал: одна разметка на все страницы (tools/parts.py) ----------
FOOTER_RX = re.compile(r'<footer[^>]*>.*?</footer>', re.S)
def put_footer(s):
    return FOOTER_RX.sub(lambda m: footer_html(), s, count=1)

# ---------- «Информация»: без заголовка «Информация» над меню (он уже в крошках),
# вместо блока «Связаться» с телефоном и почтой — одна кнопка «Связаться с нами» ----------
SIDE_LABEL_RX = re.compile(r'\n?[ \t]*<span class="info-side__label">[^<]*</span>')
SIDE_CONTACT_RX = re.compile(r'<div class="info-side__contact">.*?</div>', re.S)
def put_side(s):
    s = SIDE_LABEL_RX.sub('', s, count=1)
    return SIDE_CONTACT_RX.sub(lambda m: '<div class="info-side__contact">%s</div>' % contact_btn(), s, count=1)

# соседние разделы: стрелки слева и справа, название — как пункт меню
PAGER_L = '<svg class="info-pager__arr" viewBox="0 0 22 70" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="M21 1 2 35l19 34"/></svg>'
PAGER_R = '<svg class="info-pager__arr" viewBox="0 0 22 70" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="m1 1 19 34L1 69"/></svg>'
PAGER_RX = re.compile(r'(<a class="info-pager__link info-pager__link--(prev|next)"[^>]*>)(.*?)(</a>)', re.S)
def put_pager(s):
    def one(m):
        name = re.search(r'info-pager__name">([^<]*)<', m.group(3)).group(1)
        prev = m.group(2) == 'prev'
        txt = ('<span class="info-pager__txt"><span class="info-pager__dir">%s</span>'
               '<span class="info-pager__name">%s</span></span>') % ('Предыдущий раздел' if prev else 'Следующий раздел', name)
        return m.group(1) + (PAGER_L + txt if prev else txt + PAGER_R) + m.group(4)
    return PAGER_RX.sub(one, s)

# ---------- Фоновая подгрузка: соседние страницы браузер берёт заранее ----------
SPEC = ('<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"eager"}],'
        '"prerender":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>')
# Показываем коня при первом входе и при явной перезагрузке.
SEEN = "<script>try{if(sessionStorage.getItem('jx-seen')==='knight'&&performance.getEntriesByType('navigation')[0]?.type!=='reload')document.documentElement.classList.add('jx-seen');sessionStorage.setItem('jx-seen','knight')}catch(e){}</script>"
def put_spec(s):
    s = re.sub(r"<script>try\{if\(sessionStorage.getItem\('jx-seen'\).*?</script>", lambda m: SEEN, s, count=1)
    if 'type="speculationrules"' in s:
        return s
    return s.replace('</head>', SEEN + '\n' + SPEC + '\n</head>', 1)

# «Контакты»: те же телефоны, что в подвале (tools/parts.py CONTACTS), без почты
CONTACTS_RX = re.compile(r'(<div class="contacts__inner">).*?(</div>)', re.S)
def put_contacts(s):
    return CONTACTS_RX.sub(lambda m: m.group(1) + '\n ' + phones_html('jx-phone') +
                           ' <a href="./JEREBTSOV_contact.html" class="jx-btn order-button">Связаться с нами</a>\n\t' + m.group(2), s, count=1)

# карточки товаров (Крылья): вместо «Другие коллекции» — стрелка «Вернуться в каталог», как в «Информации»
OTHERS_RX = re.compile(r'<section class="dark-sec">\s*<div class="dark-sec__container">\s*<h2 class="dark-sec__title">Другие коллекции</h2>.*?</section>', re.S)
def back_html(href, name):
    return ('<div class="container"><nav class="info-pager jx-back" aria-label="Назад"><a class="info-pager__link info-pager__link--prev" href="%s">%s'
            '<span class="info-pager__txt"><span class="info-pager__dir">Вернуться в каталог</span><span class="info-pager__name">%s</span></span></a></nav></div>'
            % (href, PAGER_L, name))
def put_back(s):
    return OTHERS_RX.sub(lambda m: back_html('./JEREBTSOV_catalog.html#panels', 'Стеновые панели'), s, count=1)

def fix(name, s):
    s = put_header(name, s)
    s = put_back(s)
    if name == 'JEREBTSOV_contact.html':
        s = put_contacts(s)
    s = put_footer(s)
    s = put_spec(s)
    s = put_faq_look(put_faq(s))
    s = put_preloader(s)
    s = put_footer_faq(s)
    s = FINAL_RX.sub('', s)
    if name.startswith('JEREBTSOV_info'):
        s = put_side_item(s)
        s = put_side(s)
        s = put_pager(s)
        s = put_pack(s)   # «Упаковка и отгрузка» — только где стоят метки (техинформация)
        s = put_walls(s)  # «Подготовка стены» — там же
        if name == 'JEREBTSOV_info.html' and 'info-pager__link--prev' not in s:
            # «О нас» теперь второй раздел: слева ссылка на «Вопросы и ответы»
            s = s.replace('<nav class="info-pager" aria-label="Соседние разделы">\n',
                          '<nav class="info-pager" aria-label="Соседние разделы">\n'
                          '            <a class="info-pager__link info-pager__link--prev" href="./JEREBTSOV_info_faq.html">\n'
                          '                <span class="info-pager__dir">Предыдущий раздел</span>\n'
                          '                <span class="info-pager__name">Вопросы и ответы</span>\n'
                          '            </a>\n', 1)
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
    if name == 'index-v1.html':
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

# вход в каталог на главной (между метками; первый раз — вместо старого блока v2-entry)
ENTRY_RX = re.compile(r'<!-- jx-entry -->.*?<!-- /jx-entry -->|<section class="v2-entry[^"]*" data-jx-entry.*?</section>', re.S)

# метка версии в ссылках на общие файлы: браузер и GitHub Pages берут свежие стили и скрипты сразу
import hashlib
def asset_ver(path):
    return hashlib.md5(open(path, 'rb').read()).hexdigest()[:8]

ASSET_RX = re.compile(r'(\./assets/(?:site\.css|site\.js|knight\.webp|home-variant\.js|i18n-en\.js|logo(?:-white|-brown(?:-light)?)?\.svg|leaves/(?:veneer\.css|veneer\.js|wood\.webp|angle\.png|roughness\.webp)))(?:\?v=[0-9a-f]+)?')
def bust(s):
    s = s.replace('© 2026 Jerebtsov', '© 2027 Jerebtsov')   # год в подвале
    return ASSET_RX.sub(lambda m: '%s?v=%s' % (m.group(1), asset_ver(m.group(1)[2:])), s)

if __name__ == '__main__':
    # страница «Вопросы и ответы» собирается заново из «Сервиса» (до общих правок)
    open(FAQ_PAGE, 'w', encoding='utf-8').write(build_page())
    if FAQ_PAGE not in PAGES:
        PAGES.append(FAQ_PAGE)
    # страница стилей — тоже заново (tools/styles.py)
    open(STYLES_PAGE, 'w', encoding='utf-8').write(build_styles())
    if STYLES_PAGE not in PAGES:
        PAGES.append(STYLES_PAGE)
    # У основной главной своя раскладка.
    s0 = open('index.html', encoding='utf-8').read()
    n0 = put_footer(put_spec(put_preloader(put_faq_look(put_faq(put_header('index.html', s0))))))
    n0 = ENTRY_RX.sub(lambda m: '<!-- jx-entry -->\n  ' + entry_html(True) + '\n  <!-- /jx-entry -->', n0, count=1)
    n0 = bust(n0)
    if n0 != s0:
        open('index.html', 'w', encoding='utf-8').write(n0)
        print('updated index.html')
    for p in PAGES:
        s = open(p, encoding='utf-8').read()
        n = bust(fix(p, s))
        if n != s:
            open(p, 'w', encoding='utf-8').write(n)
            print('updated', p)
