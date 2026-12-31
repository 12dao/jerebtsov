#!/usr/bin/env python3
"""Общие правки во все страницы тестового сайта: красный фавикон,
assets/site.css + site.js + словарь EN, ссылки каталога, видео с рабочего сайта."""
import glob, html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from faq import put_faq, CHEV, build_page, FAQ_PAGE
from pack import put_pack
from walls import put_walls
from styles import build as build_styles, PAGE as STYLES_PAGE
from parts import TAGLINE, catalog_nav, footer_html, entry_html, foot_pattern, contact_links, info_links, CONTACT_EMAIL, TECH_PARTS

PAGES = (['index-v1.html'] + sorted(glob.glob('JEREBTSOV_*.html')))
SKIP = {'JEREBTSOV_info_partners.html', 'JEREBTSOV_tz_radiola.html', 'JEREBTSOV_tz_spacesound.html', 'JEREBTSOV_varianty.html',
        'JEREBTSOV_projects_variants.html'}
PAGES = [p for p in PAGES if p not in SKIP and '.backup.' not in p]

# Роботы мессенджеров читают исходный HTML, не запуская скрипты сайта.
SITE_URL = 'https://12dao.github.io/jerebtsov/'
DEFAULT_DESCRIPTION = 'Стеновые панели и коллекционная мебель из ценных пород древесины.'
SHARE_RX = re.compile(r'\n<!-- jx-share -->.*?<!-- /jx-share -->', re.S)
OLD_FAVICON_RX = re.compile(r'^[ \t]*<link\b[^>]*href="\./assets/favicon-red\.svg"[^>]*>[ \t]*\n', re.I | re.M)

def share_cover(name, section):
    if name.startswith('index'):
        return 'assets/horses/share-horses.jpg', 'Кони с золотой инкрустацией на дубовых панелях HORSES мастерской JEREBTSOV'
    key = name.removeprefix('JEREBTSOV_').removesuffix('.html')
    if key == 'materials-leaves':
        return 'assets/share/col_leaves.jpg', 'LEAVES · JEREBTSOV'
    if key.startswith(('col_', 'product_', 'project_')) or key == 'starsky':
        return f'assets/share/{key}.jpg', f'{section} · JEREBTSOV'
    if key.startswith('projects'):
        return 'assets/share/projects.jpg', 'Тумба Крылья в студии JEREBTSOV'
    if key == 'catalog':
        return 'assets/share/catalog.jpg', 'Стеновые панели Крылья мастерской JEREBTSOV'
    return 'assets/share/workshop.jpg', 'Команда мастерской JEREBTSOV'

def put_share(name, markup):
    head, end, body = markup.partition('</head>')
    head = OLD_FAVICON_RX.sub('', SHARE_RX.sub('', head))
    charset = re.search(r'<meta\b[^>]*charset\s*=[^>]*>', head, re.I)
    title = re.search(r'<title>(.*?)</title>', head, re.I | re.S)
    if not end or not charset or not title:
        raise ValueError(f'Некорректный заголовок страницы {name}')
    # В заголовке карточки оставляем название раздела и марки, слоган идёт ниже.
    section = html.unescape(title[1]).split('|', 1)[0].strip()
    label = 'JEREBTSOV' if name.startswith('index') else html.escape(section + ' | JEREBTSOV')
    photo, alt = share_cover(name, section)
    if not os.path.isfile(photo):
        raise FileNotFoundError(f'{name}: нет обложки {photo}. Запустите node tools/share.cjs')
    image = SITE_URL + photo
    desc = re.search(r'<meta\s+name="description"\s+content="([^"]+)"', head, re.I)
    description = html.escape(html.unescape(desc[1]) if desc else DEFAULT_DESCRIPTION)
    url = SITE_URL if name in ('index.html', 'index-v2.html') else SITE_URL + name
    block = f'''
<!-- jx-share -->
<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="JEREBTSOV">
<link rel="icon" type="image/png" sizes="32x32" href="./assets/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="./assets/favicon-192.png">
<link rel="icon" type="image/svg+xml" sizes="any" href="./assets/favicon-red.svg">
<meta property="og:type" content="website">
<meta property="og:site_name" content="JEREBTSOV">
<meta property="og:locale" content="ru_RU">
<meta property="og:title" content="{label}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{html.escape(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{label}">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{image}">
<meta name="twitter:image:alt" content="{html.escape(alt)}">
<!-- /jx-share -->'''
    return head[:charset.end()] + block + head[charset.end():] + end + body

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
NAV = [('./JEREBTSOV_catalog.html', 'Каталог'),
       ('./JEREBTSOV_info.html', 'Информация'),
       ('./JEREBTSOV_contact.html', 'Контакты')]

def section(name):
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
            '                <img src="./assets/logo.svg" alt="Логотип" width="160">\n'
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

# Шапка в потоке на главной V2, в каталоге и на страницах товаров;
# на остальных она лежит поверх верха страницы, как раньше, — их вёрстка рассчитана на это.
FLOW = {'JEREBTSOV_styles.html', 'JEREBTSOV_projects.v1.html', 'index.html', 'JEREBTSOV_catalog.html', 'JEREBTSOV_projects.html', 'JEREBTSOV_starsky.html'}

def header_html(name):
    """Базовая шапка: логотип по центру, справа RU/EN,
    ниже меню. Одна разметка на все страницы; вид — в assets/site.css («Базовая шапка»)."""
    if name == 'index-v1.html':
        return v1_header(name)
    logo = 'logo.svg'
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
            '</header>') % (('' if name in FLOW or name.startswith(('JEREBTSOV_col_', 'JEREBTSOV_product_', 'JEREBTSOV_project_', 'JEREBTSOV_info')) else ' jx-top--over') + (' jx-top--photo' if name in PHOTO_TOP else '') + (' jx-top--dark-wood' if name in DARK_WOOD else ''), logo, items)

# На тёмном дереве меню и логотип белые, без градиента.
DARK_WOOD = set()
PHOTO_TOP = DARK_WOOD | {'JEREBTSOV_contact.html', 'JEREBTSOV_product_acoustic.html', 'JEREBTSOV_product_acoustic2.html'}

# Два квадрата без логотипа. При переходах внутри вкладки экран не перекрываем.
PRELOADER = '<div class="jx-pre" aria-hidden="true"><span class="jx-pre__mark"><i></i><i></i></span></div>'
def put_preloader(s):
    if 'class="jx-pre"' in s:
        return re.sub(r'<div class="jx-pre"[^>]*>.*?</div>', PRELOADER, s, count=1, flags=re.S)
    return re.sub(r'(<body[^>]*>)', lambda m: m[1] + '\n' + PRELOADER, s, count=1)

HEADER_RX = re.compile(r'<header class="(?:header header--glass[^"]*|jx-top[^"]*|v2-head)">.*?</header>', re.S)

def put_header(name, s):
    header = header_html(name)
    return HEADER_RX.sub(lambda m: header, s, count=1)

# «Вопросы и ответы»: без номеров, фирменная стрелка вместо круглой галочки (на всех страницах)
FAQ_NUM_RX = re.compile(r'\s*<span class="faq-v2__question-num">\d+</span>')
FAQ_ICON_OLD = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
def put_faq_look(s):
    s = FAQ_NUM_RX.sub('', s)
    return s.replace(FAQ_ICON_OLD, CHEV)

# баннер «Обсудим ваш проект» на тёмном фоне внизу «Информации» убран (просьба 03.12)
FINAL_RX = re.compile(r'\n?[ \t]*<div class="info-wrap">\s*<section class="info-final">.*?</section>\s*</div>', re.S)

# ---------- Подвал: одна разметка на все страницы (tools/parts.py) ----------
FOOTER_RX = re.compile(r'<footer[^>]*>.*?</footer>', re.S)
def put_footer(s):
    return FOOTER_RX.sub(lambda m: footer_html(), s, count=1)

def put_tagline(s):
    """Сохраняем название страницы перед общим слоганом во вкладке браузера."""
    text = ' '.join(TAGLINE)
    s = re.sub(r'(<title>[^<]*?JEREBTSOV)(?: [–\u2014] [^<]*)?</title>',
               lambda m: m[1] + ' – ' + text + '</title>', s, count=1)
    return re.sub(r'(<(?:p|h1) class="(v7-tagline|v2-tagline|showcase__subtitle)"(?: id="concept-title")?>).*?(</(?:p|h1)>)',
                  lambda m: m[1] + ('<br> '.join(TAGLINE) if m[2] == 'v7-tagline' else text) + m[3], s, flags=re.S)

# Боковое меню «Информации» содержит только разделы.
SIDE_LABEL_RX = re.compile(r'\n?[ \t]*<span class="info-side__label">[^<]*</span>')
SIDE_CONTACT_RX = re.compile(r'\n?[ \t]*<div class="info-side__contact">.*?</div>', re.S)
def put_side(s):
    s = SIDE_LABEL_RX.sub('', s, count=1)
    return SIDE_CONTACT_RX.sub('', s, count=1)

# ---------- Фоновая подгрузка: соседние страницы браузер берёт заранее ----------
SPEC = ('<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"eager"}],'
        '"prerender":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>')
# прелоадер — только на первой странице за визит: дальше страницы открываются сразу
SEEN = "<script>try{if(sessionStorage.getItem('jx-seen'))document.documentElement.classList.add('jx-seen');sessionStorage.setItem('jx-seen','1')}catch(e){}</script>"
def put_spec(s):
    if 'type="speculationrules"' in s:
        return s
    return s.replace('</head>', SEEN + '\n' + SPEC + '\n</head>', 1)

# «Контакты» и подвал используют общие телефоны и почту.
CONTACTS_RX = re.compile(r'(<div class="contacts__inner">).*?(</div>)', re.S)
def put_contacts(s):
    return CONTACTS_RX.sub(lambda m: m.group(1) + '\n ' + contact_links() +
                           f' <a href="mailto:{CONTACT_EMAIL}" class="jx-btn">Связаться</a>\n\t' + m.group(2), s, count=1)

# Включая карточки с собственной вёрсткой, которые не собирает gen.py.
CATALOG_NAV_RX = re.compile(r'<nav class="jx-catalog-nav" data-section="(\w+)".*?</nav>', re.S)
def put_catalog_nav(s):
    s, count = CATALOG_NAV_RX.subn(lambda m: catalog_nav(m[1]), s, count=1)
    if not count or './assets/catalog-wide.css' in s:
        return s
    return s.replace('</head>', '<link rel="stylesheet" href="./assets/catalog-wide.css">\n</head>', 1)

# Яркость под левой и правой стрелками, включая кадры с внешнего домена.
# Измерения привязаны к файлам, чтобы сохраняться при перестановке слайдов.
with open(os.path.join(os.path.dirname(__file__), 'gallery_arrows.json'), encoding='utf-8') as f:
    GALLERY_ARROWS = json.load(f)

GALLERY_RX = re.compile(r'(<script type="application/json" id="jx-gallery">)(.*?)(</script>)', re.S)

# В выгрузке каталога у разных видео бывает общая обложка коллекции.
# Привязываем кадры к файлам роликов независимо от порядка слайдов.
VIDEO_POSTERS = {
    'jww7hjuuuyd80pwotrk61ibwwq27anr5.mp4': 'dune-sample.webp',
    '71c3q7jalff29px76r5kjy2eg28z4oa1.mp4': 'dune-side.webp',
    'a2yr591u795df5eyg5nn7t0orry29w5l.mp4': 'dune-front.webp',
    'afqz1rj834419jx0hmqfeodwlqq82fbp.mp4': 'dune-cabinet.webp',
}

def gallery_media(match):
    frames = []
    seen = set()
    for frame in json.loads(match[2]):
        if frame['type'] == 'video':
            poster = VIDEO_POSTERS.get(os.path.basename(frame['src']))
            if poster:
                # Один ролик может прийти и из каталога, и из проектов.
                if frame['src'] in seen:
                    continue
                seen.add(frame['src'])
                frame['poster'] = './assets/posters/' + poster
                frame.pop('thumb', None)
        ref = frame.get('poster') or frame.get('thumb') if frame['type'] == 'video' else frame['src']
        edges = GALLERY_ARROWS.get(os.path.basename(ref or ''))
        frame.pop('arrows', None)
        if edges:
            frame['arrows'] = 'white' if sum(edges) < 2 * 125 else 'black'
        frames.append(frame)
    multiline = '\n' in match[2]
    content = json.dumps(frames, ensure_ascii=False, indent=2 if multiline else None).replace('</', '<\\/')
    return match[1] + ('\n' + content + '\n' if multiline else content) + match[3]

def tech_sections(s):
    """Один документ с якорями. Исходные страницы доступны и по старым адресам."""
    start, end = '<!-- jx-tech-parts -->', '<!-- /jx-tech-parts -->'
    parts = []
    for source, anchor, _ in TECH_PARTS:
        with open(source, encoding='utf-8') as file:
            body = file.read()
        i = body.index('<section class="info-section" id="' + anchor + '">')
        close = '</div></section>'
        section = body[i:body.index(close, i) + len(close)]
        parts.append(section.replace('<h1 ', '<h2 ').replace('</h1>', '</h2>'))
    return s[:s.index(start)] + start + '\n' + '\n'.join(parts) + '\n' + s[s.index(end):]

def fix(name, s):
    s = put_header(name, s)
    s = put_footer(s)
    if name == 'JEREBTSOV_contact.html':
        # В статической версии кнопка открывает письмо вместо перехода на ту же страницу.
        s = put_contacts(s).replace('href="./JEREBTSOV_contact.html">Связаться</a>',
                                    f'href="mailto:{CONTACT_EMAIL}">Связаться</a>')
    s = put_spec(s)
    s = put_faq_look(put_faq(s))
    s = put_preloader(s)
    # Убираем разметку навигационной цепочки вместе с её отступами.
    s = re.sub(r'<div class="bx-breadcrumb breadcrumbs container"[^>]*>.*?<div style="clear:both"></div></div>\s*', '', s, flags=re.S)
    s = re.sub(r'<div class="breadcrumbs-contacts breadcrumbs">.*?</div>\s*', '', s, flags=re.S)
    s = FINAL_RX.sub('', s)
    if name.startswith('JEREBTSOV_info'):
        # Вторая компоновка по умолчанию. Старая доступна для сравнения по ?info=1.
        layout = '<script>if(new URLSearchParams(location.search).get("info")==="1")document.documentElement.classList.add("jx-info-side")</script>'
        if layout not in s:
            s = s.replace('</head>', layout + '\n</head>', 1)
        s = re.sub(r'(<nav class="info-side__nav"[^>]*>).*?</nav>',
                   lambda m: m[1] + info_links(name) + '</nav>', s, count=1, flags=re.S)
        s = put_side(s)
        if name == 'JEREBTSOV_info_tech.html':
            s = tech_sections(s)
        s = put_pack(s)   # «Упаковка и отгрузка» — только где стоят метки (техинформация)
        s = put_walls(s)  # «Подготовка стены» — там же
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
    # «Другие коллекции» на страницах товаров → страницы коллекций
    def colrow(m):
        name = m.group(2).lower()
        target = {'dune': 'dune', 'flow': 'flow', 'horses': 'horses', 'forest': 'forest', 'leaves': 'leaves',
                  'rain': 'rain', 'cats': 'cats', 'pinball': 'pinball', 'suprematism': 'suprematism'}.get(name)
        if name in ('крылья', 'krylya'):
            return '<a href="./JEREBTSOV_product_crilo.html" class="collections-row__card">' + m.group(1)
        return ('<a href="./JEREBTSOV_col_%s.html" class="collections-row__card">' % target + m.group(1)) if target else m.group(0)
    s = re.sub(r'<a href="\./JEREBTSOV_catalog\.html" class="collections-row__card">(\s*<span class="collections-row__img"><img [^>]*alt="Коллекция ([^"]+)")', colrow, s)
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
    if name.startswith(('JEREBTSOV_col_', 'JEREBTSOV_product_')) or name == 'JEREBTSOV_starsky.html':
        s = GALLERY_RX.sub(gallery_media, s)
        s = re.sub(r'data-jx-gallery(?: data-arrows="(?:white|black)")?', 'data-jx-gallery', s)
        if not CATALOG_NAV_RX.search(s):
            group = 'panels' if name in ('JEREBTSOV_starsky.html', 'JEREBTSOV_product_crilo.html') else 'furniture'
            s = s.replace('<div class="jx-col__top">', catalog_nav(group) + '\n<div class="jx-col__top">', 1)
    s = put_catalog_nav(s)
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

ASSET_RX = re.compile(r'(\./assets/(?:site\.css|workshop\.css|catalog-wide\.css|(?:projects|acoustic)\.(?:css|js)|content\.js|site\.js|home-variant\.js|i18n-en\.js|logo(?:-white|-sand|-brown(?:-light)?)?\.svg|leaves/(?:veneer\.(?:css|js)|wood-(?:60|86)\.webp)|horses/espresso\.webp|(?:leaves|horses|dune)/(?:wood\.webp|angle\.png|roughness\.webp)))(?:\?v=[0-9a-f]+)?')
def bust(s):
    s = s.replace('© 2026 Jerebtsov', '© 2027 Jerebtsov')   # год в подвале
    if './assets/content.js' not in s:
        def with_content(match):
            tag = match.group()
            attr = ' defer' if ' defer' in tag else ''
            return ('<script src="./assets/edits.js"%s></script>\n'
                    '<script src="./assets/content.js"%s></script>\n' % (attr, attr)) + tag
        s = re.sub(r'<script [^<>]*src="\./assets/site\.js(?:\?v=[0-9a-f]+)?"[^<>]*></script>', with_content, s)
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
    # Тот же первый кадр, что у коллекции Leaves, до загрузки карт фона.
    with open('tools/veneer_previews.json', encoding='utf-8') as file:
        leaves = json.load(file)['leaves']
    n0 = re.sub(r'(<div class="v2-concept__veneer"[^>]*?)(?: style="[^"]*")?>',
                lambda m: m[1] + ' style="background-image:url(data:image/jpeg;base64,' + leaves + ')">',
                n0, count=1)
    n0 = put_share('index.html', bust(put_tagline(n0)))
    if n0 != s0:
        open('index.html', 'w', encoding='utf-8').write(n0)
        print('updated index.html')
    for p in PAGES + ['index-v2.html']:
        s = open(p, encoding='utf-8').read()
        # index-v2 — короткий переход на главную без шапки и подвала.
        n = put_share(p, s if p == 'index-v2.html' else bust(put_tagline(fix(p, s))))
        if n != s:
            open(p, 'w', encoding='utf-8').write(n)
            print('updated', p)
