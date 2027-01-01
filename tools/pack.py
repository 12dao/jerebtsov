"""Ориентиры для предварительного расчёта доставки, парная упаковка.
По таблице отгрузок 50812 две пары весят 35 и 25 кг. Из габаритов
упаковки вычитаем припуск 30 мм по каждой оси. Это вес брутто.
"""

# Габариты в мм, по две панели. Доборы пакуются по раскрою конкретного заказа.
SIZES = [(900, 1370), (900, 2700)]
GROSS_PER_M2 = round((35 + 25) / (2 * 1.38 * (1.08 + .96)))

def pack_block():
    cards = []
    for w, h in SIZES:
        volume = (w + 30) * (h + 30) * 50 / 1e9
        weight = round(2 * w * h * GROSS_PER_M2 / 1e6)
        cards.append(f"""<div>
          <h3>{w} × {h}&nbsp;мм</h3>
          <p>Две панели</p>
          <p>{h+30} × {w+30} × 50&nbsp;мм</p>
          <p>{volume:.3f}&nbsp;м³ · ≈ {weight}&nbsp;кг</p>
        </div>""".replace(".", ","))
    return f"""
<section class="info-section" id="upakovka" aria-labelledby="jx-pack-h">
    <div class="info-wrap">
        <h2 class="jx-pack__title" id="jx-pack-h">Упаковка и&nbsp;отгрузка</h2>
        <p class="jx-pack__lead">Доставляем заказы в любую точку мира транспортными компаниями. Оборачиваем панели стрейч-плёнкой, защищаем рёбра уголками и укладываем панели в жёсткую тару.</p>
                <div class="jx-pack__photos">
                    <button type="button" aria-haspopup="dialog">
                        <img src="./assets/img/panel-packaging.webp?v=0d555c47" alt="Стеновые панели в упаковке перед отгрузкой" width="1086" height="1448" loading="lazy" decoding="async">
                    </button>
                    <button type="button" aria-haspopup="dialog">
                        <img src="./assets/img/panel-packaging-detail.webp?v=0225729a" alt="Защитные уголки, стрейч-плёнка и обвязка панелей" width="1086" height="1448" loading="lazy" decoding="async">
                    </button>
                </div>
        <h3 class="jx-pack__subtitle">Габариты и вес грузового места</h3>
        <p class="jx-pack__lead">При упаковке по две панели на 1 м² приходится около {GROSS_PER_M2} кг с учётом тары. Размеры и вес указаны для предварительного расчёта доставки.</p>
        <div class="jx-pack-sizes">
            {''.join(cards)}
            <div><h3>Доборы</h3><p>Упаковываем отдельно. Габариты и вес зависят от длины и количества деталей.</p></div>
        </div>
    </div>
</section>
"""

def put_pack(s):
    a, b = '<!-- jx-pack -->', '<!-- /jx-pack -->'
    i, j = s.find(a), s.find(b)
    if i < 0 or j < 0:
        return s
    return s[:i + len(a)] + pack_block() + '            ' + s[j:]
