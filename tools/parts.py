#!/usr/bin/env python3
"""Общие блоки сайта, которые стоят на нескольких страницах сразу.

Правится здесь — расходится везде после `python3 tools/inject.py`:
- CONTACTS     — телефоны и подписи (подвал, «Контакты», страница стилей);
- footer_html  — подвал всех страниц;
- entry_html   — вход в каталог «Стеновые панели / Мебель / Проекты» (главная и «Каталог»);

Вид всех блоков — в assets/site.css, образцы — на странице стилей (JEREBTSOV_styles.html).
"""
import html, random

# На главной V7 и в подвале вторая часть начинается с новой строки.
TAGLINE = ('Стеновые панели и коллекционная мебель', 'из ценных пород древесины')

# ---------- Контакты: один источник на весь сайт ----------
CONTACT_EMAIL = 'denis.jerebtsov@gmail.com'
CONTACTS = [
    ('+7 916 230 02 11', '+79162300211'),
    ('+7 963 720 53 09', '+79637205309'),
]
CONTACT_PAGE = './JEREBTSOV_contact.html'

def phones_html(cls='jx-phone'):
    return ''.join('<a class="%s" href="tel:%s">%s</a>' % (cls, tel, html.escape(t)) for t, tel in CONTACTS)

def contact_links(cls='jx-phone'):
    return phones_html(cls) + f'<a class="{cls} jx-email" href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>'

def contact_btn(cls=''):
    return '<a class="jx-btn%s" href="%s">Связаться</a>' % ((' ' + cls) if cls else '', CONTACT_PAGE)

# ---------- Подвал ----------
FOOT_NAV = [('./index.html', 'Главная'), ('./JEREBTSOV_catalog.html', 'Каталог'),
            ('./JEREBTSOV_projects.html', 'Проекты'), ('./JEREBTSOV_contact.html', 'Контакты'),
            ('./mockups.html', 'Макеты')]
INFO = [('./JEREBTSOV_info.html', 'О нас'), ('./JEREBTSOV_info_faq.html', 'Вопросы и ответы'),
        ('./JEREBTSOV_info_tech.html', 'Техническая информация')]
TECH_PARTS = [
    ('JEREBTSOV_info_payment.html', 'oplata-i-dostavka', 'Оплата и доставка'),
    ('JEREBTSOV_info_service.html', 'servis', 'Сервис'),
    ('JEREBTSOV_info_return.html', 'vozvrat', 'Возврат'),
    ('JEREBTSOV_info_certificates.html', 'sertifikaty', 'Сертификаты'),
]

def info_links(page=None):
    """В подвале все строки видны, сбоку текущая группа открыта сразу."""
    tech = INFO[2][0]
    on_tech = page == tech[2:]
    expanded = on_tech or any(page == source for source, _, _ in TECH_PARTS)
    def link(href, title, source=None):
        if not page:
            return f'<a href="{href}">{title}</a>'
        active = (source or href[2:]) == page
        if on_tech and href.startswith(tech):
            href = href[len(tech):] or '#tekhnicheskaya-informatsiya'
        cls = 'info-side__item' + (' info-side__item--active' if active else '')
        current = ' aria-current="page"' if active else ''
        return f'<a class="{cls}" href="{href}"{current}><span class="info-side__text">{title}</span></a>'
    items = ''.join(f'<li>{link(*item)}</li>' for item in INFO[:2])
    parts = ''.join(f'<li>{link(tech + "#" + anchor, title, source)}</li>'
                    for source, anchor, title in TECH_PARTS)
    if not page:
        return f'<ul class="jx-info-links">{items}<li>{link(*INFO[2])}</li>{parts}</ul>'
    hidden = '' if expanded else ' hidden'
    return (f'<ul class="jx-info-links">{items}<li class="jx-tech"><div class="jx-tech__row">{link(*INFO[2])}'
            f'<button type="button" aria-label="Подразделы технической информации" aria-expanded="{str(expanded).lower()}"></button>'
            f'</div><ul{hidden}>{parts}</ul></li></ul>')

def _links(items):
    return ''.join('<li><a href="%s">%s</a></li>' % (h, html.escape(t)) for h, t in items)

def footer_html():
    # Узкая колонка подвала. Союз остаётся рядом со словом «коллекционная».
    panels, furniture = TAGLINE[0].split(' и ', 1)
    footer_tagline = '<br> '.join((panels, 'и ' + furniture, TAGLINE[1]))
    return ('<footer class="jx-foot" id="footer">\n'
            '  <div class="jx-foot__in">\n'
            '    <div class="jx-foot__brand"><a class="jx-foot__logo" href="./index.html"><img src="./assets/logo-white.svg" alt="JEREBTSOV" width="124" height="30"></a>'
            '<p class="jx-foot__tag">%s</p></div>\n'
            '    <nav class="jx-foot__col" aria-label="Навигация"><ul>%s</ul></nav>\n'
            '    <nav class="jx-foot__col" aria-label="Информация">%s</nav>\n'
            '    <div class="jx-foot__col jx-foot__contacts">%s%s</div>\n'
            '  </div>\n'
            '  <div class="jx-foot__bottom"><span>© 2027 Jerebtsov. Все права защищены.</span>'
            '<a href="https://jerebtsov.ru/privacy-policy.html">Политика конфиденциальности</a></div>\n'
            '</footer>') % (footer_tagline, _links(FOOT_NAV), info_links(), contact_links('jx-foot__phone'), contact_btn('jx-btn--light'))

# ---------- Вход в каталог: изображения на прозрачном фоне ----------
ENTRY = [
    ('panels', 'Стеновые панели', './JEREBTSOV_catalog_files/p1zz33z19j1izfwufyyjm9j70ehnj54y.webp'),
    ('furniture', 'Мебель', './JEREBTSOV_catalog_files/lj4uezo51n1xixk7axbrikzw06pt5zas.webp'),
]
PROJECT_ENTRY = ('./JEREBTSOV_projects.html', 'Проекты',
                 './JEREBTSOV_projects_files/gi35hnvcbwj8dczrkyv5szboxyged2nn.webp')

def catalog_nav(section='catalog'):
    """Единое меню каталога и проектов. На входе ни один пункт не выделен."""
    catalog = section == 'catalog'
    prefix = '' if catalog else './JEREBTSOV_catalog.html'
    items = [(key, prefix + '#' + key, name) for key, name, _ in ENTRY]
    items.append(('projects', *PROJECT_ENTRY[:2]))
    links = []
    for key, href, name in items:
        active = ' class="active" aria-current="page"' if key == section else ''
        links.append(f'<li><a href="{href}" data-f="{key}"{active}>{html.escape(name)}</a></li>')
    filters = ' data-jx-catnav' if catalog else ''
    return (f'<nav class="jx-catalog-nav" data-section="{section}"{filters} '
            f'aria-label="Разделы каталога"><ul>{"".join(links)}</ul></nav>')

def entry_html(heading=True):
    """heading=True — с заголовком «Каталог» (главная); на странице каталога заголовка нет."""
    head = '<h2 class="jx-t1 jx-entry__head" id="jx-entry-h">Каталог</h2>' if heading else ''
    arrow = '<svg class="v2-cap__arr" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M0 5h20.5M16.5 1l4 4-4 4"/></svg>'
    entries = [('./JEREBTSOV_catalog.html#' + group, name, src, '', ' width="823" height="721"')
               for group, name, src in ENTRY]
    entries.append((*PROJECT_ENTRY, ' jx-entry__item--project', ''))
    items = ''.join(
        ('<a class="jx-entry__item%s" href="%s">'
         '<span class="jx-entry__media"><img src="%s" alt=""%s loading="lazy" decoding="async"></span>'
         '<span class="jx-entry__name">%s%s</span></a>') % (cls, href, src, dimensions, html.escape(name), arrow)
        for href, name, src, cls, dimensions in entries)
    return ('<section class="jx-entry%s"%s>%s<div class="jx-entry__list%s">%s</div></section>'
            % (' jx-entry--home' if heading else ' jx-entry--bare', ' aria-labelledby="jx-entry-h"' if heading else ' aria-label="Разделы каталога"', head, '' if heading else ' jx-grid', items))

# ---------- Подвал: «хаотичные» квадраты на общей сетке ----------
def foot_pattern(path='assets/foot-grid.svg', cell=72, cols=12, rows=8, seed=9):
    """Сетка 72 px, но клетки сливаются в блоки 1×1, 2×1, 1×2, 2×2, 2×4, 4×2.
    Три тона; соседние блоки стараются не совпадать. Плитка повторяется."""
    rnd = random.Random(seed)
    taken = [[None] * cols for _ in range(rows)]
    sizes = [(1, 1)] * 5 + [(2, 1), (1, 2)] * 3 + [(2, 2)] * 2 + [(2, 4), (4, 2)]
    blocks = []
    for r in range(rows):
        for c in range(cols):
            if taken[r][c] is not None:
                continue
            for w, h in rnd.sample(sizes, len(sizes)) + [(1, 1)]:
                if c + w <= cols and r + h <= rows and all(taken[r + y][c + x] is None for y in range(h) for x in range(w)):
                    break
            k = len(blocks)
            for y in range(h):
                for x in range(w):
                    taken[r + y][c + x] = k
            blocks.append([c, r, w, h, None])
    tones = [0, 1, 2]
    for k, b in enumerate(blocks):
        c, r, w, h, _ = b
        near = set()
        for y in range(r - 1, r + h + 1):
            for x in range(c - 1, c + w + 1):
                if 0 <= y < rows and 0 <= x < cols and taken[y][x] != k and blocks[taken[y][x]][4] is not None:
                    near.add(blocks[taken[y][x]][4])
        free = [t for t in tones if t not in near] or tones
        b[4] = rnd.choice(free)
    alpha = {0: 0, 1: .09, 2: .17}
    rects = ''.join('<rect x="%d" y="%d" width="%d" height="%d" fill-opacity="%s"/>' % (c * cell, r * cell, w * cell, h * cell, alpha[t])
                    for c, r, w, h, t in blocks if alpha[t])
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d"><g fill="#55453a">%s</g></svg>\n'
           % (cols * cell, rows * cell, cols * cell, rows * cell, rects))
    open(path, 'w', encoding='utf-8').write(svg)

if __name__ == '__main__':
    foot_pattern()
