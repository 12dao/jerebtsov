#!/usr/bin/env python3
"""Общие блоки сайта, которые стоят на нескольких страницах сразу.

Правится здесь — расходится везде после `python3 tools/inject.py`:
- CONTACTS     — телефоны и подписи (подвал, «Контакты», страница стилей);
- footer_html  — подвал всех страниц;
- entry_html   — вход в каталог «Стеновые панели / Мебель» (главная и «Каталог»):
                 два вида — V1 книги, V2 круги; выбор помнится и одинаков на обеих страницах;
- foot_pattern — «хаотичная» сетка квадратов подвала (assets/foot-grid.svg).
Вид всех блоков — в assets/site.css, образцы — на странице стилей (JEREBTSOV_styles.html).
"""
import html, random

# ---------- Контакты: один источник на весь сайт ----------
# Личную почту на сайте не показываем (просьба 09.12): связь — телефон и кнопка «Связаться с нами».
CONTACTS = [
    ('+7 916 230 02 11', '+79162300211'),
    ('+7 963 720 53 09', '+79637205309'),
]
CONTACT_PAGE = './JEREBTSOV_contact.html'

def phones_html(cls='jx-phone'):
    return ''.join('<a class="%s" href="tel:%s">%s</a>' % (cls, tel, html.escape(t)) for t, tel in CONTACTS)

def contact_btn(cls=''):
    return '<a class="jx-btn%s" href="%s">Связаться с нами</a>' % ((' ' + cls) if cls else '', CONTACT_PAGE)

# ---------- Подвал ----------
FOOT_NAV = [('./index.html', 'Главная'), ('./JEREBTSOV_catalog.html', 'Каталог'),
            ('./JEREBTSOV_projects.html', 'Проекты'), ('./JEREBTSOV_contact.html', 'Контакты'),
            ('./mockups.html', 'Макеты')]
FOOT_INFO = [('./JEREBTSOV_info_faq.html', 'Вопросы и ответы'), ('./JEREBTSOV_info.html', 'О нас'),
             ('./JEREBTSOV_info_partners.html', 'Сотрудничество'), ('./JEREBTSOV_info_tech.html', 'Техническая информация'),
             ('./JEREBTSOV_info_payment.html', 'Оплата и доставка'), ('./JEREBTSOV_info_service.html', 'Сервис'),
             ('./JEREBTSOV_info_return.html', 'Возврат'), ('./JEREBTSOV_info_certificates.html', 'Сертификаты')]

def _links(items):
    return ''.join('<li><a href="%s">%s</a></li>' % (h, html.escape(t)) for h, t in items)

def footer_html():
    return ('<footer class="jx-foot">\n'
            '  <div class="jx-foot__in">\n'
            '    <div class="jx-foot__brand"><a class="jx-foot__logo" href="./index.html"><img src="./assets/logo-white.svg" alt="JEREBTSOV" width="124" height="30"></a>'
            '<p class="jx-foot__tag">Панели из натурального шпона ценных пород дерева</p><span class="jx-foot__mark" aria-hidden="true"><i></i><i></i></span></div>\n'
            '    <nav class="jx-foot__col" aria-label="Навигация"><span class="jx-foot__h">Навигация</span><ul>%s</ul></nav>\n'
            '    <nav class="jx-foot__col" aria-label="Информация"><span class="jx-foot__h">Информация</span><ul>%s</ul></nav>\n'
            '    <div class="jx-foot__col jx-foot__contacts"><span class="jx-foot__h">Контакты</span>%s%s</div>\n'
            '  </div>\n'
            '  <div class="jx-foot__bottom"><span>© 2027 Jerebtsov. Все права защищены.</span>'
            '<a href="https://jerebtsov.ru/privacy-policy.html">Политика конфиденциальности</a></div>\n'
            '</footer>') % (_links(FOOT_NAV), _links(FOOT_INFO), phones_html('jx-foot__phone'), contact_btn('jx-btn--light'))

# ---------- Вход в каталог: книги (V1) и круги (V2) ----------
ARR = ('<svg class="jx-arr__i" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">'
       '<path d="M0 5h20.5M16.5 1l4 4-4 4"/></svg>')
ENTRY = [
    ('panels', 'Стеновые панели', './JEREBTSOV_main_files/7g53owkyf1cg1v1x3pv982i7gm54lzrz.webp', 'Стеновые панели Horses с инкрустацией',
     './assets/img/7g53owkyf1cg1v1x3pv982i7gm54lzrz-360.webp 360w, ./assets/img/7g53owkyf1cg1v1x3pv982i7gm54lzrz-540.webp 540w'),
    ('furniture', 'Мебель', './JEREBTSOV_main_files/hero-05.jpg', 'Шкаф Корень ореха',
     './assets/img/hero-05-360.webp 360w, ./assets/img/hero-05-540.webp 540w'),
]

def entry_html(heading=True):
    """heading=True — с заголовком «Каталог» (главная); на странице каталога заголовка нет."""
    sw = ('<div class="jx-vsw" data-jx-entry-sw role="group" aria-label="Вид входа в каталог">'
          '<button type="button" data-look="books">V1</button><button type="button" data-look="circles">V2</button></div>')
    head = ('<div class="jx-entry__head">%s%s</div>' % ('<h2 class="jx-t1" id="jx-entry-h">Каталог</h2>' if heading else '', sw))
    items = ''.join(
        ('<a class="jx-entry__item" href="./JEREBTSOV_catalog.html#%s">'
         '<span class="jx-entry__media"><img src="%s" alt="%s" loading="lazy" decoding="async" srcset="%s" sizes="260px"></span>'
         '<span class="jx-arr"><span>%s</span>%s</span></a>') % (g, src, html.escape(alt), srcset, html.escape(name), ARR)
        for g, name, src, alt, srcset in ENTRY)
    return ('<section class="jx-entry jx-entry--books%s" data-jx-entry%s>%s<div class="jx-entry__list">%s</div></section>'
            % ('' if heading else ' jx-entry--bare', ' aria-labelledby="jx-entry-h"' if heading else ' aria-label="Разделы каталога"', head, items))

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
