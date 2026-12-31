#!/usr/bin/env python3
"""«Вопросы и ответы» на главных и в разделе «Информация».

Короткие ответы со ссылками на подробности.
Список правится здесь, в FAQ; tools/inject.py вставляет его между метками
<!-- jx-faq --> и <!-- /jx-faq --> на обеих главных.
Новый русский текст — добавить строку перевода в tools/en_*.tsv.
"""
import html

TECH = './JEREBTSOV_info_tech.html'
INFO = {
    'contact': ('./JEREBTSOV_contact.html', 'Контакты'),
    'sizes': (TECH, 'Техническая информация'),
    'tech': (TECH, 'Техническая информация'),
    'pay': (TECH + '#oplata-i-dostavka', 'Оплата и доставка'),
    'service': (TECH + '#servis', 'Сервис'),
    'walls': (TECH + '#podgotovka-sten', 'Подготовка стены'),
    'pack': (TECH + '#upakovka', 'Упаковка и отгрузка'),
}

# Вопрос, абзацы ответа и раздел с подробностями
FAQ = [
    ('Как оформить заказ и сколько стоят панели?', (
        'Для расчёта пришлите нам размеры стен и фотографии интерьера. В смету включим проектирование для вашего объекта, боковые доборы и запас материала на подрезку.',
        'При расчёте бюджета ориентируйтесь на стоимость от 87\u00a0000\u00a0₽ за м². Минимальный заказ составляет 7\u00a0м². Доставка и монтаж в стоимость не входят.',
    ), 'contact'),
    ('Из чего сделаны панели и какие у них размеры?', (
        'Стандартная панель имеет размер 900\u00a0×\u00a01370\u00a0мм. По вашим размерам изготовим панели до 900\u00a0×\u00a02700\u00a0мм.',
        'Толщина самой панели составляет 17\u00a0мм. При монтаже прямо на стену панель вместе с креплениями выступает на 27\u00a0мм.',
        'Мы раскраиваем панели под каждый проект. Они приезжают готовыми к монтажу, поэтому на месте ничего резать не нужно.',
        'На основу из МДФ наносим натуральный шпон. Для инкрустации используем металлизированный лак.',
    ), 'sizes'),
    ('Можно ли изменить рисунок и цвет?', (
        'Для каждого проекта мы разрабатываем индивидуальный рисунок с учётом особенностей помещения.',
        'Мы проверили все оттенки нашей палитры в работе и знаем, как они выглядят на шпоне. Если подходящего оттенка нет, разработаем цвет на заказ.',
    ), 'service'),
    ('Делаете ли вы накладки для скрытых дверей и мебельные фасады?', (
        'Да. Для скрытых дверей мы изготавливаем накладки толщиной 4\u00a0мм. Можем приклеить накладку к дверному полотну в нашей мастерской или отправить её вашему производителю дверей.',
        'Мы также изготавливаем мебельные фасады. Для высоких фасадов рекомендуем использовать натяжители.',
    ), 'contact'),
    ('Где можно посмотреть панели вживую?', (
        'Посмотреть образцы можно в нашем шоуруме рядом с метро «Щукинская».',
        'Москва, ул.\u00a0Авиационная,\u00a057, 3-й\u00a0этаж.',
        'Вы также можете заказать доставку образца в любой город.',
    ), 'contact'),
    ('Сколько времени занимает изготовление?', (
        'Изготовление занимает от 40 до 110\u00a0рабочих дней. Срок отсчитываем после оплаты и согласования чертежей и образцов.',
    ), 'pay'),
    ('Как подготовить стены к монтажу?', (
        'Для монтажа без обрешётки стены нужно выровнять, зашпаклевать и загрунтовать. Панели повторяют плоскость стены, поэтому важно устранить все неровности.',
        'В крупных комплексных проектах мы крепим панели к несущей обрешётке. В этом случае достаточно оштукатурить и загрунтовать стены.',
    ), 'walls'),
    ('Как проходит монтаж?', (
        'Панели устанавливают после укладки пола и отделки потолка. Крепления фиксируют на стене саморезами. Весь необходимый крепёж входит в комплект. Подрезать панели на месте не нужно.',
        'Вы можете установить панели самостоятельно по видеоинструкции. В Москве и Московской области монтаж можно поручить нашим мастерам.',
    ), 'service'),
    ('Как вы доставляете панели?', (
        'Отправляем панели по всему миру по тарифам транспортной компании. Перед отправкой оборачиваем панели стрейч-плёнкой и защищаем кромки уголками.',
    ), 'pack'),
    ('Как ведут себя панели со временем?', (
        'Шпон делают из натурального дерева, поэтому текстура и рисунок могут отличаться от партии к партии. Между фрагментами мозаики допустимы зазоры до 2\u00a0мм.',
        'Под действием солнечного света шпон может изменить цвет. Во время акклиматизации в помещении или при резких перепадах температуры на шпоне могут появиться трещины. Такие участки легко восстановить.',
    ), 'tech'),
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
EXTRA = {'sizes': panel_iso, 'walls': lambda: walls_fig('faq-v2__fig jx-walls')}

# фирменная стрелка — та же тонкая «галочка», что у слайдера, повёрнутая вниз
CHEV = ('<svg viewBox="0 0 60 20" fill="none" stroke="currentColor" stroke-width="1.1">'
        '<path d="M1 1l29 18L59 1" vector-effect="non-scaling-stroke"/></svg>')
ARR = '<span aria-hidden="true">↗</span>'

def esc(t):
    return html.escape(t, quote=False)

def faq_list():
    out = []
    for q, paragraphs, k in FAQ:
        href, title = INFO[k]
        answer = ''.join('<p>%s</p>' % esc(p) for p in paragraphs)
        out.append(
            '<div class="faq-v2__item">'
            '<button class="faq-v2__question" aria-expanded="false">'
            '<span class="faq-v2__question-text">%s</span>'
            '<span class="faq-v2__question-icon" aria-hidden="true">%s</span>'
            '</button>'
            '<div class="faq-v2__answer"><div class="faq-v2__answer-inner">'
            '%s%s'
            '<a class="jx-arr faq-v2__more" href="%s"><span>%s</span>%s</a>'
            '</div></div></div>' % (esc(q), CHEV, answer, EXTRA[k]() if k in EXTRA else '', href, esc(title), ARR))
    return '\n'.join(out)

def put_faq(s):
    a, b = '<!-- jx-faq -->', '<!-- /jx-faq -->'
    i, j = s.find(a), s.find(b)
    if i < 0 or j < 0:
        return s
    return s[:i + len(a)] + '\n' + faq_list() + '\n' + s[j:]


# ---------- Отдельная страница «Вопросы и ответы» в «Информации» ----------
# Шаблон сервиса, общее боковое меню устанавливает inject.py.
FAQ_PAGE = 'JEREBTSOV_info_faq.html'

def build_page():
    s = open('JEREBTSOV_info_service.html', encoding='utf-8').read()
    s = s.replace('<title>Сервис | JEREBTSOV', '<title>Вопросы и ответы | JEREBTSOV', 1)
    s = s.replace('JEREBTSOV_info_service.html" rel="canonical', 'JEREBTSOV_info_faq.html" rel="canonical')
    a = s.index('<section class="info-section"')
    b = s.index('</section>', a) + len('</section>')
    body = '''<section class="info-section" id="faq">
        <div class="info-wrap">

            <header class="info-head">
                <h1 class="info-head__title info-head__title--h1">Вопросы и ответы</h1>
                <div class="info-head__divider" aria-hidden="true"><span class="info-head__sq info-head__sq--a"></span><span class="info-head__sq info-head__sq--b"></span></div>
                <p class="info-head__subtitle">Стоимость, материалы, сроки изготовления и монтаж стеновых панелей.</p>
            </header>

            <div class="faq-v2 jx-faq" data-jx-faq>
                <div class="faq-v2__list">
<!-- jx-faq -->
<!-- /jx-faq -->
                </div>
            </div>

        </div></section>'''
    s = s[:a] + body + s[b:]
    return put_faq(s)
