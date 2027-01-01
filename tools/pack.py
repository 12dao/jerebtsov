"""Упаковка и масса панели с учётом тары."""
GROSS_PER_M2 = 6

def pack_block():
    return f"""
<section class="info-section" id="shipping">
    <div class="info-wrap">
        <h2 class="jx-pack__title">Габариты и вес грузового места</h2>
        <p class="jx-pack__weight">На 1&nbsp;м² приходится около {GROSS_PER_M2}&nbsp;кг с&nbsp;учётом тары.</p>
    </div>
</section>
<section class="info-section" id="upakovka" aria-labelledby="jx-pack-h">
    <div class="info-wrap">
        <h2 class="jx-pack__title" id="jx-pack-h">Упаковка и&nbsp;отгрузка</h2>
        <p class="jx-pack__lead">Доставляем заказы в любую точку мира транспортными компаниями.<br>
        Панели упакованы в стрейч-плёнку с защитными уголками.<br>
        Дополнительно возможна упаковка в жёсткую тару.</p>
                <div class="jx-pack__photos">
                    <button type="button" aria-haspopup="dialog">
                        <img src="./assets/img/packed-panels.webp?v=4a7ce0ab" alt="Большая панель, добор и малая панель в упаковке" width="1254" height="1254" loading="lazy" decoding="async">
                        <span class="jx-pack-sizes">
                            <span>2730 × 930 × 50</span>
                            <span>2730 × 230 × 50</span>
                            <span>1400 × 930 × 50</span>
                        </span>
                    </button>
                    <button type="button" aria-haspopup="dialog">
                        <img src="./assets/img/panel-packaging-detail.webp?v=0225729a" alt="Защитные уголки, стрейч-плёнка и обвязка панелей" width="1086" height="1448" loading="lazy" decoding="async">
                    </button>
                </div>
        <p class="jx-pack-caption">Ориентировочные размеры упаковки в мм (высота × ширина × толщина). Точные габариты зависят от комплектации заказа.</p>
    </div>
</section>
"""

def put_pack(s):
    a, b = '<!-- jx-pack -->', '<!-- /jx-pack -->'
    i, j = s.find(a), s.find(b)
    if i < 0 or j < 0:
        return s
    return s[:i + len(a)] + pack_block() + '            ' + s[j:]
