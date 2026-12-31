#!/usr/bin/env python3
"""«Упаковка и отгрузка» на странице «Техническая информация».

Данные для расчёта доставки транспортной компанией. Значения правятся здесь, в PACK;
None — значение ещё не прислали, на странице стоит пометка «уточняется».
tools/inject.py вставляет блок между метками <!-- jx-pack --> и <!-- /jx-pack -->.
"""
import html

PACK = [
    ('Упаковка', 'Стрейч-плёнка, уголки, жёсткая многослойная тара'),
    ('Панелей в одном месте', None),
    ('Габариты места (Д × Ш × В)', None),
    ('Объём места', None),
    ('Вес одной панели', None),
    ('Вес места брутто', None),
]
TBD = '<span class="jx-tbd">уточняется</span>'


def pack_iso():
    """Изометрия одного грузового места: плоская пачка панелей, обмотанная плёнкой, с уголками."""
    s = 0.15
    L, W, H = 1450 * s, 980 * s, 260 * s
    c, k = 0.866, 0.5
    def P(x, y, z):
        return (c * x - c * y, k * x + k * y - z)
    els = []
    def poly(pts, fill, stroke='#1a1a1a', sw=1.0):
        els.append(('poly', [P(*q) for q in pts], (fill, stroke, sw)))
    def line(a, b):
        els.append(('line', [P(*a), P(*b)], None))
    def text(pt, t, dx, dy, anchor):
        x, y = P(*pt); els.append(('text', [(x + dx, y + dy)], (t, anchor)))
    # корпус места
    top = [(0, 0, H), (L, 0, H), (L, W, H), (0, W, H)]
    front = [(0, W, 0), (L, W, 0), (L, W, H), (0, W, H)]
    side = [(L, 0, 0), (L, W, 0), (L, W, H), (L, 0, H)]
    poly(top, '#eee6da'); poly(front, '#ddd0bf'); poly(side, '#cfc0ac')
    # плёнка: полосы идут поперёк пачки — по верху и вниз по передней грани, внахлёст
    bw, sk = 120 * s, 70 * s
    x = 20 * s
    while x + bw + sk < L - 10 * s:
        poly([(x, 0, H), (x + bw, 0, H), (x + bw + sk, W, H), (x + sk, W, H)], 'rgba(255,255,255,.38)', 'rgba(90,110,120,.55)', .6)
        poly([(x + sk, W, H), (x + bw + sk, W, H), (x + bw + sk + 12 * s, W, 0), (x + sk + 12 * s, W, 0)], 'rgba(255,255,255,.30)', 'rgba(90,110,120,.55)', .6)
        x += bw * 0.72
    # плёнка на торце — крест-накрест
    poly([(L, 0, H * .15), (L, W, H * .75), (L, W, H), (L, 0, H * .4)], 'rgba(255,255,255,.30)', 'rgba(90,110,120,.55)', .6)
    poly([(L, 0, H * .85), (L, W, H * .2), (L, W, H * .45), (L, 0, H)], 'rgba(255,255,255,.30)', 'rgba(90,110,120,.55)', .6)
    # уголки на вертикальных рёбрах
    u = 45 * s
    poly([(0, W, 0), (u, W, 0), (u, W, H), (0, W, H)], '#8a7161', '#1a1a1a', .6)
    poly([(L - u, W, 0), (L, W, 0), (L, W, H), (L - u, W, H)], '#8a7161', '#1a1a1a', .6)
    poly([(L, W - u, 0), (L, W, 0), (L, W, H), (L, W - u, H)], '#7a6353', '#1a1a1a', .6)
    poly([(L, 0, 0), (L, u, 0), (L, u, H), (L, 0, H)], '#7a6353', '#1a1a1a', .6)
    # контур поверх плёнки
    for f in (top, front, side):
        poly(f, 'none')
    # размеры: длина — вдоль передней нижней кромки, ширина — вдоль правой нижней, высота — у дальнего угла
    d = 20
    line((0, W, 0), (0, W + d + 5, 0)); line((L, W, 0), (L, W + d + 5, 0)); line((0, W + d, 0), (L, W + d, 0))
    text((L / 2, W + d, 0), 'длина', -10, 18, 'middle')
    line((L, W, 0), (L + d + 5, W, 0)); line((L, 0, 0), (L + d + 5, 0, 0)); line((L + d, 0, 0), (L + d, W, 0))
    text((L + d, W / 2, 0), 'ширина', 14, 18, 'middle')
    line((L, 0, H), (L + d + 5, 0, H)); line((L + d, 0, 0), (L + d, 0, H))
    text((L + d, 0, H / 2), 'высота', 8, 4, 'start')
    xs = [q[0] for e in els for q in e[1]]; ys = [q[1] for e in els for q in e[1]]
    for kind, pts, extra in els:   # подписи тоже в рамку: ~7 px на букву при 13 px
        if kind == 'text':
            (tx, ty), (t, anchor) = pts[0], extra
            tw = 7.2 * len(t)
            xs += [tx + tw] if anchor == 'start' else [tx - tw / 2, tx + tw / 2]
    x0, y0 = min(xs) - 12, min(ys) - 12
    w, h = max(xs) + 12 - x0, max(ys) + 24 - y0
    out = []
    for kind, pts, extra in els:
        pts = [(a - x0, b - y0) for a, b in pts]
        if kind == 'poly':
            fill, stroke, sw = extra
            out.append('<polygon points="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>'
                       % (' '.join('%.1f,%.1f' % q for q in pts), fill, stroke, sw))
        elif kind == 'line':
            (a1, b1), (a2, b2) = pts
            out.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#1a1a1a" stroke-width=".8"/>' % (a1, b1, a2, b2))
        else:
            (tx, ty), (t, anchor) = pts[0], extra
            out.append('<text x="%.1f" y="%.1f" text-anchor="%s">%s</text>' % (tx, ty, anchor, t))
    return ('<svg viewBox="0 0 %.0f %.0f" role="img" aria-label="Грузовое место: панели в стрейч-плёнке, с уголками" '
            'font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="13" fill="#1a1a1a">%s</svg>') % (w, h, ''.join(out))


def pack_block():
    rows = ''.join('\n                    <div class="info-specs__row"><span class="info-specs__name">%s</span>'
                   '<span class="info-specs__value">%s</span></div>' % (html.escape(n, quote=False), html.escape(v, quote=False) if v else TBD)
                   for n, v in PACK)
    return '''
            <section class="jx-pack" id="upakovka" aria-labelledby="jx-pack-h">
                <h2 class="jx-pack__title" id="jx-pack-h">Упаковка и&nbsp;отгрузка</h2>
                <p class="jx-pack__lead">Данные для расчёта доставки транспортной компанией. Панели оборачиваем стрейч-плёнкой, ставим уголки на&nbsp;рёбра и&nbsp;укладываем в&nbsp;жёсткую тару.</p>
                <div class="jx-pack__photos">
                    <button type="button" aria-haspopup="dialog">
                        <img src="./assets/img/panel-packaging.webp?v=0d555c47" alt="Стеновые панели в упаковке перед отгрузкой" width="1086" height="1448" loading="lazy" decoding="async">
                    </button>
                    <button type="button" aria-haspopup="dialog">
                        <img src="./assets/img/panel-packaging-detail.webp?v=0225729a" alt="Защитные уголки, стрейч-плёнка и обвязка панелей" width="1086" height="1448" loading="lazy" decoding="async">
                    </button>
                </div>
                <div class="jx-pack__body">
                    <figure class="jx-pack__fig">%s<figcaption>Одно грузовое место: панели в&nbsp;стрейч-плёнке, уголки на&nbsp;рёбрах.</figcaption></figure>
                    <div class="info-specs jx-pack__specs">%s
                    </div>
                </div>
            </section>
''' % (pack_iso(), rows)


def put_pack(s):
    a, b = '<!-- jx-pack -->', '<!-- /jx-pack -->'
    i, j = s.find(a), s.find(b)
    if i < 0 or j < 0:
        return s
    return s[:i + len(a)] + pack_block() + '            ' + s[j:]
