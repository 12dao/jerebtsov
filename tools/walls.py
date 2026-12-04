#!/usr/bin/env python3
"""«Подготовка стены»: схема двух вариантов монтажа слоями (разрез стены).

Шпатлёвка: стена → крепление 10 → запас 1 → панель 16 = 27 мм.
Штукатурка: стена → выравнивание 5 (на кривой стене больше) → обрешётка 16 → крепление 10 → панель 16 = от 47 мм.
Цифры со слов DJ (04.12). Схема идёт в ответ «Как подготовить стены?» (tools/faq.py)
и в блок на «Технической информации» между метками <!-- jx-walls --> и <!-- /jx-walls -->.
"""
import math

K = 4.0                      # px на мм
XF = 40                      # плоскость стены
T, B = 26, 176               # верх и низ разреза
VW = int(XF + 47 * K + 14)   # одна ширина на оба варианта, чтобы масштаб совпадал

VARIANTS = {
    'putty': {
        'layers': [('крепление', 10, 'fix'), ('', 1, 'gap'), ('панель', 16, 'panel')],
        'total': '27 мм',
        'aria': 'Монтаж на шпатлёвку: крепление 10 мм, запас 1 мм, панель 16 мм, всего 27 мм',
        'cap': 'Шпатлёвка: панели прямо на стену',
    },
    'plaster': {
        'layers': [('выравнивание', 5, 'gap'), ('обрешётка', 16, 'batten'), ('крепление', 10, 'fix'), ('панель', 16, 'panel')],
        'total': 'от 47 мм',
        'aria': 'Монтаж на штукатурку: выравнивание 5 мм, обрешётка 16 мм, крепление 10 мм, панель 16 мм, всего от 47 мм',
        'cap': 'Штукатурка: панели на обрешётку',
    },
}

LINE = 'stroke="#1a1a1a" stroke-width=".8"'


def wall_svg(key):
    v = VARIANTS[key]
    o = []
    pid = 'jxw-h-' + key
    o.append('<defs><pattern id="%s" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
             '<line x1="0" y1="0" x2="0" y2="7" stroke="#9a948c" stroke-width=".8"/></pattern></defs>' % pid)
    # стена: кладка штриховкой, сверху слой отделки
    o.append('<rect x="0" y="%d" width="36" height="%d" fill="#e9e6e1"/>' % (T, B - T))
    o.append('<rect x="0" y="%d" width="36" height="%d" fill="url(#%s)"/>' % (T, B - T, pid))
    if key == 'putty':
        o.append('<rect x="36" y="%d" width="4" height="%d" fill="#f6f3ee"/>' % (T, B - T))
        o.append('<line x1="%d" y1="%d" x2="%d" y2="%d" %s/>' % (XF, T, XF, B, LINE))
    else:
        # штукатурка с неровной поверхностью: её и съедает зазор выравнивания
        pts = []
        y = T
        while y <= B:
            pts.append((44 + 3.5 * math.sin((y - T) / 21.0) + 1.8 * math.sin((y - T) / 8.0), y))
            y += 5
        if pts[-1][1] != B:
            pts.append((44 + 3.5 * math.sin((B - T) / 21.0) + 1.8 * math.sin((B - T) / 8.0), B))
        face = ' '.join('%.1f,%.1f' % p for p in pts)
        o.append('<polygon points="36,%d %s 36,%d" fill="#f1ebe3"/>' % (T, face, B))
        o.append('<polyline points="%s" fill="none" %s/>' % (face, LINE))
    o.append('<text x="18" y="%d" text-anchor="middle" fill="#6b6259">стена</text>' % (T - 9))
    # слои
    x = XF
    for name, mm, kind in v['layers']:
        w = mm * K
        cx = x + w / 2
        if kind == 'fix':
            o.append('<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="#e4d8ca" %s/>' % (x, T, w, B - T, LINE))
            for by in (T + 12, B - 20):
                o.append('<rect x="%.1f" y="%d" width="%.1f" height="7" fill="#55453a"/>' % (x + 1, by, w - 2))
        elif kind == 'batten':
            o.append('<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="#e8d6b6" %s/>' % (x, T, w, B - T, LINE))
            for gx in (x + w * .3, x + w * .62):
                o.append('<path d="M%.1f %d C %.1f %d, %.1f %d, %.1f %d" fill="none" stroke="rgba(138,113,97,.45)" stroke-width=".7"/>'
                         % (gx, T + 4, gx + 5, T + 55, gx - 5, T + 100, gx + 1, B - 4))
        elif kind == 'panel':
            o.append('<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="#efe8de" %s/>' % (x, T, w, B - T, LINE))
            o.append('<rect x="%.1f" y="%d" width="4" height="%d" fill="#a8865f"/>' % (x + w - 4, T, B - T))
            o.append('<line x1="%.1f" y1="%d" x2="%.1f" y2="%d" %s/>' % (x + w, T, x + w, B, LINE))
        else:   # зазор
            o.append('<line x1="%.1f" y1="%d" x2="%.1f" y2="%d" stroke="#1a1a1a" stroke-width=".6" stroke-dasharray="2 2"/>' % (x, T, x + w, T))
            o.append('<line x1="%.1f" y1="%d" x2="%.1f" y2="%d" stroke="#1a1a1a" stroke-width=".6" stroke-dasharray="2 2"/>' % (x, B, x + w, B))
        o.append('<text x="%.1f" y="%d" text-anchor="middle">%d</text>' % (cx, T - 9, mm))
        if name:
            tx = cx + 3.5 if kind != 'gap' else x + w - 4.5
            o.append('<text x="%.1f" y="%d" text-anchor="middle" font-size="10.5" transform="rotate(-90 %.1f %d)">%s</text>'
                     % (tx, (T + B) // 2, tx, (T + B) // 2, name))
        x += w
    # общий размер
    yd = B + 16
    o.append('<line x1="%d" y1="%d" x2="%d" y2="%d" %s/>' % (XF, B + 4, XF, yd + 5, LINE))
    o.append('<line x1="%.1f" y1="%d" x2="%.1f" y2="%d" %s/>' % (x, B + 4, x, yd + 5, LINE))
    o.append('<line x1="%d" y1="%d" x2="%.1f" y2="%d" %s/>' % (XF, yd, x, yd, LINE))
    for tx in (XF, x):
        o.append('<line x1="%.1f" y1="%d" x2="%.1f" y2="%d" stroke="#1a1a1a" stroke-width="1.1"/>' % (tx - 3, yd + 3, tx + 3, yd - 3))
    o.append('<text x="%.1f" y="%d" text-anchor="middle">%s</text>' % ((XF + x) / 2, yd + 17, v['total']))
    return ('<svg viewBox="0 0 %d %d" role="img" aria-label="%s" '
            'font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="12" fill="#1a1a1a">%s</svg>'
            % (VW, B + 40, v['aria'], ''.join(o)))


def walls_fig(cls='jx-walls'):
    """Обе схемы рядом с короткими подписями (ответ в «Вопросах и ответах»)."""
    cells = ''.join('<div class="jx-walls__v">%s<span class="jx-walls__cap">%s</span></div>' % (wall_svg(k), VARIANTS[k]['cap'])
                    for k in ('putty', 'plaster'))
    return '<figure class="%s"><div class="jx-walls__row">%s</div><figcaption>Разрез стены, размеры в&nbsp;мм.</figcaption></figure>' % (cls, cells)


def walls_block():
    return '''
            <section class="jx-pack jx-walls-sec" id="podgotovka-sten" aria-labelledby="jx-walls-h">
                <h2 class="jx-pack__title" id="jx-walls-h">Подготовка стены</h2>
                <p class="jx-pack__lead">Панели монтируем на&nbsp;ровную стену под обои или поверх штукатурки на&nbsp;обрешётку. Размеры в&nbsp;мм.</p>
                <div class="info-grid info-grid--2 jx-walls__grid">
                    <div class="jx-walls__cell">
                        %s
                        <h3 class="info-cell__title">Шпатлёвка под обои</h3>
                        <p class="info-cell__text">Стена ровная, чистая, сухая и&nbsp;прогрунтованная. Панели крепим прямо на&nbsp;неё. Вся система — 27&nbsp;мм: крепление 10&nbsp;мм, панель 16&nbsp;мм и&nbsp;1&nbsp;мм запаса. Так панели съедают меньше площади, поэтому чаще всего монтируем именно так.</p>
                    </div>
                    <div class="jx-walls__cell">
                        %s
                        <h3 class="info-cell__title">Штукатурка</h3>
                        <p class="info-cell__text">Сначала ставим обрешётку 16&nbsp;мм и&nbsp;выравниваем её по&nbsp;стене: обычно это 5&nbsp;мм, на&nbsp;кривой стене больше. Дальше крепление 10&nbsp;мм и&nbsp;панель 16&nbsp;мм. Вся система — от&nbsp;47&nbsp;мм. Подходит для больших помещений.</p>
                    </div>
                </div>
            </section>
''' % (wall_svg('putty'), wall_svg('plaster'))


def put_walls(s):
    a, b = '<!-- jx-walls -->', '<!-- /jx-walls -->'
    i, j = s.find(a), s.find(b)
    if i < 0 or j < 0:
        return s
    return s[:i + len(a)] + walls_block() + '            ' + s[j:]
