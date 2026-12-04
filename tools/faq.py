#!/usr/bin/env python3
"""«Вопросы и ответы» на главных (index.html и index-v1.html).

Ответы короткие: одна-две строки и ссылка на раздел «Информации», где подробно.
Список правится здесь, в FAQ; tools/inject.py вставляет его между метками
<!-- jx-faq --> и <!-- /jx-faq --> на обеих главных.
Новый русский текст — добавить строку перевода в tools/en_*.tsv.
"""
import html

INFO = {
    'tech': ('./JEREBTSOV_info_tech.html', 'Техническая информация'),
    'walls': ('./JEREBTSOV_info_tech.html#podgotovka-sten', 'Техническая информация'),
    'pay': ('./JEREBTSOV_info_payment.html', 'Оплата и доставка'),
    'service': ('./JEREBTSOV_info_service.html', 'Сервис'),
    'return': ('./JEREBTSOV_info_return.html', 'Возврат'),
    'partners': ('./JEREBTSOV_info_partners.html', 'Сотрудничество'),
    'certs': ('./JEREBTSOV_info_certificates.html', 'Сертификаты'),
    'catalog': ('./JEREBTSOV_catalog.html', 'Каталог'),
}

# (вопрос, ответ, раздел для ссылки «подробнее»)
FAQ = [
    ('Сколько стоят панели?',
     'Цена зависит от коллекции и указана в карточке каждой работы. Точный расчёт под ваш проект сделает менеджер.',
     'catalog'),
    ('Как заказать?',
     'Пришлите размеры помещения, фотографии, если есть, город и дизайн, который вы хотите. По ним сделаем предварительный расчёт.',
     'service'),
    ('Какой минимальный заказ и срок?',
     'От 6 панелей. Изготовление — от 30 рабочих дней.',
     'tech'),
    ('Какие размеры панелей?',
     'Стандарт — 900 × 1370 мм, толщина 17 мм, с креплением 27 мм. Под ваш проект раскроим по чертежам, с нишами и проёмами.',
     'tech'),
    ('Можно изменить рисунок или тон?',
     'Да: изменим композицию и тонируем по спецзаказу. Перед запуском согласуем макет.',
     'service'),
    ('Как монтируются панели?',
     'На скрытые крепления, без видимого крепежа. К заказу прикладываем инструкцию, можем установить своими силами.',
     'service'),
    ('Как подготовить стены?',
     'Лучше всего — стена под обои: зашпатлёванная, сухая, прогрунтованная. Панели крепим прямо на неё, система занимает 27\u00a0мм. На штукатурку сначала ставим обрешётку, тогда система — от\u00a047\u00a0мм.',
     'walls'),
    ('Можно посмотреть образцы?',
     'Да, образцы шпона и визуализацию в вашем интерьере делаем бесплатно.',
     'service'),
    ('Как оплатить заказ?',
     '70% после подписания договора, 30% перед отгрузкой. Безналичный перевод для компаний и частных лиц.',
     'pay'),
    ('Доставляете в другие города и страны?',
     'Да, по всей России и за рубеж, в жёсткой многослойной таре. Москва — 1–2 дня, регионы — 3–14 дней.',
     'pay'),
    ('Как ухаживать за панелями?',
     'Протирать мягкой тканью без абразива, без избытка влаги. Подойдёт «Mr Muscle» для дерева.',
     'service'),
    ('Подходят ли панели для общественных объектов?',
     'Требования к отделке у каждого объекта свои. Обсудим их до начала работы и подберём исполнение.',
     'partners'),
    ('Работаете с дизайнерами и архитекторами?',
     'Да: партнёрские цены, приоритетные сроки, бесплатные образцы и 3D-текстуры панелей.',
     'partners'),
]


# изометрический рисунок стандартной панели с габаритами (в ответ про размеры)
def panel_iso():
    s = 0.14                                   # масштаб, px на мм
    W, H, T = 900 * s, 1370 * s, 60 * s        # толщина нарисована толще, чтобы читалась
    c, k = 0.866, 0.5
    def P(x, y, z):
        return (c * x - c * y, k * x + k * y - z)
    d = 22                                     # вынос размерных линий
    els = []                                   # (вид, точки, доп.)
    def poly(pts, fill): els.append(('poly', [P(*q) for q in pts], fill))
    def line(a, b): els.append(('line', [P(*a), P(*b)], None))
    def text(pt, t, dx, dy, anchor): x, y = P(*pt); els.append(('text', [(x + dx, y + dy)], (t, anchor)))
    poly([(0, T, 0), (W, T, 0), (W, T, H), (0, T, H)], '#efe8de')
    poly([(W, 0, 0), (W, T, 0), (W, T, H), (W, 0, H)], '#d8ccbd')
    poly([(0, 0, H), (W, 0, H), (W, T, H), (0, T, H)], '#f7f2ea')
    # ширина — по нижней кромке, вынесена вперёд
    line((0, T, 0), (0, T + d + 5, 0)); line((W, T, 0), (W, T + d + 5, 0)); line((0, T + d, 0), (W, T + d, 0))
    text((W / 2, T + d, 0), '900', -12, 20, 'middle')
    # высота — по левой кромке
    line((0, T, H), (0, T + d + 5, H)); line((0, T + d, 0), (0, T + d, H))
    text((0, T + d, H / 2), '1370', -8, 4, 'end')
    # толщина — выноска от верхнего правого угла
    (x1, y1), (x2, y2) = P(W, T, H), P(W, 0, H)
    els.append(('line', [((x1 + x2) / 2, (y1 + y2) / 2), (x2 + 16, y2 - 8)], None))
    els.append(('text', [(x2 + 19, y2 - 4)], ('17', 'start')))
    # рамка рисунка по всем точкам, с запасом под подписи
    xs = [q[0] for e in els for q in e[1]]; ys = [q[1] for e in els for q in e[1]]
    x0, y0 = min(xs) - 44, min(ys) - 12
    w, h = max(xs) + 30 - x0, max(ys) + 26 - y0
    out = []
    for kind, pts, extra in els:
        pts = [(x - x0, y - y0) for x, y in pts]
        if kind == 'poly':
            out.append('<polygon points="%s" fill="%s" stroke="#1a1a1a" stroke-width="1" stroke-linejoin="round"/>'
                       % (' '.join('%.1f,%.1f' % q for q in pts), extra))
        elif kind == 'line':
            (a1, b1), (a2, b2) = pts
            out.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#1a1a1a" stroke-width=".8"/>' % (a1, b1, a2, b2))
        else:
            (tx, ty), (t, anchor) = pts[0], extra
            out.append('<text x="%.1f" y="%.1f" text-anchor="%s">%s</text>' % (tx, ty, anchor, t))
    return ('<figure class="faq-v2__fig"><svg viewBox="0 0 %.0f %.0f" role="img" aria-label="Панель 900 × 1370 × 17 мм" '
            'font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="13" fill="#1a1a1a">%s</svg>'
            '<figcaption>Стандартная панель, мм. С креплением толщина 27 мм.</figcaption></figure>') % (w, h, ''.join(out))

from walls import walls_fig
EXTRA = {'Какие размеры панелей?': panel_iso,
         'Как подготовить стены?': lambda: walls_fig('faq-v2__fig jx-walls')}

# фирменная стрелка — та же тонкая «галочка», что у слайдера, повёрнутая вниз
CHEV = ('<svg viewBox="0 0 60 20" fill="none" stroke="currentColor" stroke-width="1.1">'
        '<path d="M1 1l29 18L59 1" vector-effect="non-scaling-stroke"/></svg>')
ARR = ('<svg class="jx-arr__i" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">'
       '<path d="M0 5h20.5M16.5 1l4 4-4 4"/></svg>')

def esc(t):
    return html.escape(t, quote=False)

def faq_list():
    out = []
    for q, a, k in FAQ:
        href, title = INFO[k]
        out.append(
            '<div class="faq-v2__item">'
            '<button class="faq-v2__question" aria-expanded="false">'
            '<span class="faq-v2__question-text">%s</span>'
            '<span class="faq-v2__question-icon" aria-hidden="true">%s</span>'
            '</button>'
            '<div class="faq-v2__answer"><div class="faq-v2__answer-inner">'
            '<p>%s</p>%s'
            '<a class="jx-arr faq-v2__more" href="%s"><span>%s</span>%s</a>'
            '</div></div></div>' % (esc(q), CHEV, esc(a), EXTRA[q]() if q in EXTRA else '', href, esc(title), ARR))
    return '\n'.join(out)

def put_faq(s):
    a, b = '<!-- jx-faq -->', '<!-- /jx-faq -->'
    i, j = s.find(a), s.find(b)
    if i < 0 or j < 0:
        return s
    return s[:i + len(a)] + '\n' + faq_list() + '\n' + s[j:]


# ---------- Отдельная страница «Вопросы и ответы» в «Информации» ----------
# Строится из страницы «Сервис» (та же вёрстка раздела): первый пункт бокового меню,
# список вопросов тот же, что на главной (вставляет put_faq по меткам).
import re as _re

FAQ_PAGE = 'JEREBTSOV_info_faq.html'
FAQ_ITEM = ('<a class="info-side__item%s" href="./JEREBTSOV_info_faq.html"%s>\n'
            '                    <span class="info-side__num">00</span>\n'
            '                    <span class="info-side__text">Вопросы и ответы</span>\n'
            '                </a>\n                ')

def put_side_item(s, active=False):
    """Пункт «Вопросы и ответы» первым в боковом меню «Информации»."""
    i = s.find('<nav class="info-side__nav"')
    if i < 0:
        return s
    nav = s[i:s.index('</nav>', i)]
    if 'href="./JEREBTSOV_info_faq.html"' in nav:
        if active:   # страница самого раздела: пункт уже есть (скопирован с «Сервиса») — делаем его текущим
            s = s.replace('<a class="info-side__item" href="./JEREBTSOV_info_faq.html">',
                          '<a class="info-side__item info-side__item--active" href="./JEREBTSOV_info_faq.html" aria-current="page">', 1)
        return s
    item = FAQ_ITEM % ((' info-side__item--active', ' aria-current="page"') if active else ('', ''))
    return _re.sub(r'(<nav class="info-side__nav"[^>]*>\s*)', lambda m: m.group(1) + item, s, count=1)

def build_page():
    s = open('JEREBTSOV_info_service.html', encoding='utf-8').read()
    s = s.replace('<title>Сервис — JEREBTSOV</title>', '<title>Вопросы и ответы — JEREBTSOV</title>')
    s = s.replace('JEREBTSOV_info_service.html" rel="canonical', 'JEREBTSOV_info_faq.html" rel="canonical')
    s = s.replace('        <span>Сервис</span>\n    </div><div style="clear:both">',
                  '        <span>Вопросы и ответы</span>\n    </div><div style="clear:both">')
    s = s.replace(' info-side__item--active" href="./JEREBTSOV_info_service.html" aria-current="page">',
                  '" href="./JEREBTSOV_info_service.html">')
    s = put_side_item(s, active=True)
    a = s.index('<section class="info-section"')
    b = s.index('</nav>', s.index('<nav class="info-pager"')) + len('</nav>')
    body = '''<section class="info-section" id="faq">
        <div class="info-wrap">

            <header class="info-head">
                <span class="info-head__label">Коротко о главном</span>
                <h1 class="info-head__title info-head__title--h1">Вопросы и ответы</h1>
                <div class="info-head__divider" aria-hidden="true"><span class="info-head__sq info-head__sq--a"></span><span class="info-head__sq info-head__sq--b"></span></div>
                <p class="info-head__subtitle">Самые частые вопросы о&nbsp;панелях и&nbsp;мебели. Подробности — в&nbsp;разделах «Информации».</p>
            </header>

            <div class="faq-v2 jx-faq" data-jx-faq>
                <div class="faq-v2__list">
<!-- jx-faq -->
<!-- /jx-faq -->
                </div>
            </div>

        </div></section>
        <nav class="info-pager" aria-label="Соседние разделы">
            <a class="info-pager__link info-pager__link--next" href="./JEREBTSOV_info.html">
                <span class="info-pager__dir">Следующий раздел</span>
                <span class="info-pager__name">О нас</span>
            </a>
        </nav>'''
    s = s[:a] + body + s[b:]
    return put_faq(s)
