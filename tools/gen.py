#!/usr/bin/env python3
"""Генерация новых страниц тестового сайта JEREBTSOV (каталог, коллекции, проекты).
Запуск из корня репозитория. Повторный запуск перезаписывает только сгенерированные страницы."""
import html, json, os, re, sys

ROOT = os.getcwd()
MAIN = './JEREBTSOV_main_files/'
PRJ = './JEREBTSOV_projects_files/'
MEDIA = PRJ + 'media/'
POST = './assets/posters/'
REMOTE = 'https://jerebtsov.ru'

def esc(s):
    return html.escape(s, quote=True)

def read(p):
    return open(os.path.join(ROOT, p), encoding='utf-8').read()

def write(p, s):
    open(os.path.join(ROOT, p), 'w', encoding='utf-8').write(s)

# ---------------- данные ----------------
def img(src, alt=''):
    return {'type': 'img', 'src': src, 'alt': alt}

def vid(src, poster=None, thumb=None):
    if src.startswith('/upload/'):
        src = REMOTE + src
    d = {'type': 'video', 'src': src}
    if poster:
        d['poster'] = poster
    if thumb:
        d['thumb'] = thumb
    return d

PANEL = 'Стеновые панели'
FURN = 'Мебель'

PROJECTS = [
    dict(slug='hall', title='Холл с подсветкой',
         desc='Вертикальные полосы света обрамляют дверные проёмы и отражаются в зеркале и полированном камне пола. Панели переходят из холла на лестницу. В нишу под зеркалом встроена подвесная консоль.',
         frames=[img('./assets/projects/hall-1.webp', 'Холл с зеркальной стеной и вертикальной подсветкой'),
                 img('./assets/projects/hall-5.webp', 'Торцевая стена с подсветкой'),
                 img('./assets/projects/stairs-2.webp', 'Подсветка лестничного марша'),
                 img('./assets/projects/hall-console.jpg', 'Подвесная консоль в нише у зеркала')]),
    dict(slug='cinema', title='Панели «Крылья»', link='./JEREBTSOV_product_crilo.html',
         desc='Гнутые панели с плавными изгибами своими очертаниями напоминают лёгкие воздушные крылья. Скошенный торец придаёт панели лёгкость и воздушность.',
         frames=[img('./JEREBTSOV_product_crilo_files/3jwcord16w5hox36ykzfvvq1z3y2nk6w.webp', 'Панели «Крылья»'),
                 img('./assets/projects/krylya-01.webp', 'Ритм вертикальных вставок'),
                 img('./assets/projects/krylya-02.webp', 'Стык панелей за спинкой дивана'),
                 img('./assets/projects/krylya-03.webp', 'Мягкий свет на рельефных вставках')]),
    dict(slug='dining', title='Столовая', desc='Рисунок шпона переходит с одной панели на другую. Подвесной светильник освещает обеденный стол и верхний ряд панелей.',
         frames=[img('./assets/projects/dining-1.webp', 'Рисунок шпона за обеденным столом')]),
    dict(slug='lounge', title='Зона отдыха', desc='За креслом соседствуют три фактуры — рельеф тёмных панелей, гладкое дерево и камень с контрастными прожилками.',
         frames=[img('./assets/projects/lounge-1.webp', 'Красное кресло у стены с деревянными панелями')]),
    dict(slug='tumba-dune', title='Тумба Dune', link='./JEREBTSOV_product_dune.html',
         desc='Шпон американского ореха, фасады в технике маркетри.',
         frames=[img('./assets/projects/studio-2.webp', 'Общий вид тумбы Dune'),
                 img(PRJ + 'lx0ml4tqhpjue4d3tlaep98r41lpqrsp.webp', 'Тумба Dune в интерьере · кадр с объекта'),
                 img(PRJ + 'by5gxrg4c0xevcvv0c4tc9kqkgsom6fq.webp', 'Тумба Dune · деталь фасада'),
                 vid('/upload/iblock/1d5/tew04td4hv8fww2c3d4ff2qg19rplmsi.mp4', thumb=PRJ + 'by5gxrg4c0xevcvv0c4tc9kqkgsom6fq.webp'),
                 vid(MEDIA + 'dune-detail.mp4', POST + 'dune-detail.jpg')]),
    dict(slug='horses-oak', title='Horses', link='./JEREBTSOV_col_horses.html',
         cover=PRJ + 'gi35hnvcbwj8dczrkyv5szboxyged2nn.webp',
         desc='Панели из дуба с золотой инкрустацией в изголовье кровати.',
         frames=[img(PRJ + 'n6ujgi0nnpe5w0uqdhe5lyiclm9mnc5x.webp', 'Панели Horses в интерьере · кадр с объекта'),
                 img(PRJ + 'q6t2c1xoedubusrlm4t2m5sq2lclrrr4.webp', 'Панели Horses · деталь инкрустации'),
                 img(PRJ + 'gi35hnvcbwj8dczrkyv5szboxyged2nn.webp', 'Панели Horses · общий план')]),
    dict(slug='forest', title='Forest', link='./JEREBTSOV_col_forest.html',
         desc='Дуб, инкрустация золотыми вставками.',
         frames=[vid('/upload/iblock/d6a/tdcsin0pussrhilxvv11hj3w0c7o4ed9.mp4', thumb=MAIN + '49sn8jtv2pdk3ql7a3t9uan71aohoc8f.webp')]),
    dict(slug='leaves', title='Leaves', link='./JEREBTSOV_col_leaves.html',
         desc='Орех, инкрустация золотыми вставками.',
         frames=[img(PRJ + 'e18r4oz2kjyxnxeulpvwehvehi2qrstl.webp', 'Панели Leaves в интерьере · кадр с объекта'),
                 vid('/upload/iblock/e63/d8zrhj1qt0kaehjac8qa5pu9d387m0qc.mp4', thumb=PRJ + 'e18r4oz2kjyxnxeulpvwehvehi2qrstl.webp'),
                 img(PRJ + 'yv7ax030m5yk1u9f9qdp95ox8rg0pj34.webp', 'Панели Leaves · общий план')]),
    dict(slug='dune', title='Dune', link='./JEREBTSOV_col_dune.html',
         desc='Контрольный монтаж в мастерской. Перед отгрузкой проверяем стыки панелей и совмещение линий инкрустации.',
         frames=[img(PRJ + 'gq0ryf5l7o91h1vusqqgoj06oewglxlp.webp', 'Панели Dune в интерьере · кадр с объекта'),
                 vid('/upload/iblock/918/71c3q7jalff29px76r5kjy2eg28z4oa1.mp4', thumb=PRJ + 'gq0ryf5l7o91h1vusqqgoj06oewglxlp.webp'),
                 vid('/upload/iblock/f50/a2yr591u795df5eyg5nn7t0orry29w5l.mp4', thumb=PRJ + '1rfmcqtt20w9atofzj6seo1sj84o3pfw.webp'),
                 img(PRJ + '1rfmcqtt20w9atofzj6seo1sj84o3pfw.webp', 'Панели Dune · деталь инкрустации')]),
    dict(slug='horses-ash', title='Horses', link='./JEREBTSOV_col_horses.html',
         desc='Панели из ясеня с золотой инкрустацией в рабочей зоне.',
         frames=[img(PRJ + 'rze3e928gvzlv8mk0b606zxdgm0zeio0.webp', 'Панели Horses из ясеня · кадр с объекта'),
                 img(PRJ + '58gfeqy7m3xyv3syurc8v1rcjyo8qxcj.webp', 'Панели Horses из ясеня · деталь')]),
    dict(slug='stars', title='Stars', link='./JEREBTSOV_col_stars.html', cover='./assets/banner-stars.webp',
         desc='Дуб, инкрустация золотыми вставками',
         frames=[vid('/upload/iblock/177/61k3rvf14no33m998ngqaav7nkgku1bg.mp4')]),
    dict(slug='sun', title='Sun', link='./JEREBTSOV_col_sun.html',
         desc='Рисунок панелей продолжается на полотне скрытой двери.',
         frames=[img(PRJ + '5xkdyerohsgtwq9t49fz4fzu6rh2ovmj.webp', 'Панели Sun в интерьере · кадр с объекта'),
                 img(PRJ + '7hqvy00di2py28vtadcexs3pyj4w7zfu.webp', 'Панели Sun · деталь'),
                 img(PRJ + 'itb1jhs5aprdwt3skvy0t76x4csfqm7i.webp', 'Панели Sun · общий план')]),
    dict(slug='tumba-krylya', title='Тумба Крылья', link='./JEREBTSOV_col_tumba-krylya.html',
         desc='Гнутые вертикальные фасады из натурального шпона.',
         frames=[img('./assets/projects/studio-3.webp', 'Тумба Крылья с рельефными фасадами'),
                 img('./assets/projects/studio-4.webp', 'Изгибы фасада крупным планом'),
                 vid(MEDIA + 'krylya-studio.mp4', POST + 'krylya-studio.jpg')]),
    dict(slug='komod', title='Комод Крылья', link='./JEREBTSOV_col_tumba-krylya.html',
         desc='Изгибы фасадов образуют глубокие вертикальные ниши.',
         frames=[img('./assets/projects/studio-5.webp', 'Комод Крылья среди камней'),
                 img('./assets/projects/komod.webp', 'Комод Крылья в студии'),
                 vid(MEDIA + 'krylya-open.mp4', POST + 'krylya-open.jpg')]),
    dict(slug='koren-oreha', title='Корень ореха', link='./JEREBTSOV_col_koren-oreha.html',
         desc='Шкаф из корня ореха, зеркальный подбор шпона',
         frames=[img('./assets/projects/studio-1.webp', 'Шкаф из корня ореха в открытом виде'),
                 img(MAIN + 'hero-05.jpg', 'Шкаф из корня ореха'),
                 vid(MEDIA + 'burl-studio.mp4', POST + 'burl-studio.jpg'),
                 vid(MEDIA + 'burl-macro-1.mp4', POST + 'burl-macro-1.jpg'),
                 vid(MEDIA + 'burl-macro-2.mp4', POST + 'burl-macro-2.jpg')]),
]

PANEL_SPECS = [
    ('Стандартный размер', 'Ш 900 × В 1370 мм, другие размеры по спецзаказу'),
    ('Толщина', 'Панель 17 мм, с креплением 27 мм'),
    ('Материал', 'Натуральный шпон ценных пород дерева, основа МДФ'),
    ('Минимальный заказ', '7\u00a0м²'),
    ('Срок изготовления', 'От 40 до 110\u00a0рабочих дней'),
    ('По спецзаказу', 'Изменение композиции, тонировка, индивидуальный раскрой'),
    ('Пожарная безопасность', 'Возможно огнеупорное исполнение с сертификатом КМ1'),
    ('Уход', 'Протирать неабразивной бытовой ветошью'),
]

def P(slug):
    return next(p for p in PROJECTS if p['slug'] == slug)

# ---------------- каталог с рабочего сайта ----------------
# tools/live_catalog.json — выгрузка jerebtsov.ru/catalog/ (через Chrome пользователя, 03.12.2026).
# T — общие тексты (описания, списки), items — позиции в порядке сайта:
# [путь, карточка, название, цена, №списка, слайды, [[заголовок, №текста]], варианты рисунка, кнопки]
LIVE = json.load(open(os.path.join(ROOT, 'tools/live_catalog.json'), encoding='utf-8'))
LIVE_IMG = '/upload/dev2fun.imagecompress/webp/iblock/'

import glob as _glob
LOCAL = {}
for _f in sorted(_glob.glob(os.path.join(ROOT, 'JEREBTSOV_*_files/*.webp'))):
    LOCAL.setdefault(os.path.basename(_f)[:-5], './' + os.path.relpath(_f, ROOT))

def live_url(s):
    """'~60f/hash' → картинка на jerebtsov.ru (или её локальная копия, если она уже лежит в репозитории)."""
    if s.startswith('~'):
        h = s.split('/')[-1]
        return LOCAL.get(h) or REMOTE + LIVE_IMG + s[1:] + '.webp'
    if s.startswith('/upload/'):
        return REMOTE + s
    return s

def nice_name(t):
    """HORSES FLOW → Horses Flow, Тумба КОРЕНЬ ОРЕХА → Тумба Корень ореха."""
    out, first_caps = [], True
    for w in t.split(' '):
        if len(w) > 1 and w == w.upper() and re.search(r'[A-Za-zА-Яа-яЁё]', w):
            if re.match(r'[A-Za-z]', w):
                w = w.capitalize()
            else:
                w = w.capitalize() if first_caps else w.lower()
                first_caps = False
        out.append(w)
    return ' '.join(out)

def nice_price(p, group):
    """Формат цены: панели «от 82 200 р / м²», мебель «от 270 000 р / шт».
    «р» есть всегда; если цены на сайте нет (например «ххх р.») — «Цена по запросу»."""
    m = re.match(r'^(\d+)(\+?)\s*р\.$', p.strip())
    if not m:
        return 'Цена по запросу'
    n = '{:,}'.format(int(m.group(1))).replace(',', '\u00a0')
    if group == 'panels':
        return 'от %s р / м²' % n
    return ('от %s р / шт' if m.group(2) else '%s р / шт') % n

# готовые страницы, которые уже есть на тестовом сайте
PAGE_FOR = {
    'stenovye-paneli/krylya': './JEREBTSOV_product_crilo.html',
    'mebel/tumba-dune': './JEREBTSOV_product_dune.html',
}
# имя файла страницы коллекции (сохраняем старые адреса)
SLUG_FOR = {'stenovye-paneli/horses0': 'horses', 'mebel/tumba-koren-orekha': 'koren-oreha'}
# кадры из проектов, которые добавляются в галерею коллекции после фото с сайта
PROJECTS_FOR = {
    'horses': ['horses-oak', 'horses-ash'], 'dune': ['dune'], 'forest': ['forest'], 'leaves': ['leaves'],
    'koren-oreha': ['koren-oreha'],
}

def live_items():
    out = []
    for u, card_src, title, price, pi, slides, faq, tex, btn in LIVE['items']:
        group = 'panels' if u.startswith('stenovye-paneli/') else 'furniture'
        slug = SLUG_FOR.get(u, u.split('/')[-1])
        name = nice_name(title)
        frames = []
        for sl in slides:
            if sl[0] == 'v':
                f = vid(sl[1], live_url(sl[2]) if len(sl) > 2 else None)
            else:
                f = img(live_url(sl[1]), name)
            if f not in frames:
                frames.append(f)
        out.append(dict(
            slug=slug, live=u, name=name, group=group, img=live_url(card_src),
            page=PAGE_FOR.get(u), price=nice_price(price, group), params=LIVE['T'][pi],
            faq=[(h, LIVE['T'][ti]) for h, ti in faq], frames=frames,
            tex=[(live_url(t[0]), t[1]) for t in tex], projects=PROJECTS_FOR.get(slug, [])))
    return out

ITEMS = live_items()
# Самостоятельные обложки каталога и первые кадры галерей.
next(it for it in ITEMS if it['slug'] == 'krylya').update(price='Цена по запросу',
    img='./JEREBTSOV_catalog_files/p1zz33z19j1izfwufyyjm9j70ehnj54y.webp')
for item in ITEMS:
    if item['slug'] == 'tumba-krylya':
        selected = item['frames'][5]
        selected['src'] = './assets/img/' + os.path.basename(selected['src'])
        item['img'] = selected['src']
    if item['slug'] in ('koren-oreha', 'konsol-krylya'):
        gallery = item['frames']
        first = 1 if item['slug'] == 'koren-oreha' else 3
        gallery.insert(0, gallery.pop(first))
        gallery[0]['src'] = './assets/img/' + os.path.basename(gallery[0]['src'])
        item['img'] = gallery[0]['src']
    if item['slug'] == 'konsol-krylya':
        # Общий план между скалами сразу после обложки, затем деталь фасада.
        item['frames'] = [item['frames'][i] for i in (0, 4, 2)]
    if item['slug'] == 'tumba-dune':
        item['name'] = 'Тумба DUNE'
        item['frames'] = [item['frames'][i] for i in (3, 4, 6)]
    if item['slug'] == 'garderobnaya':
        item['img'] = item['frames'][0]['src'] = './assets/img/garderobnaya.webp'
next(it for it in ITEMS if it['slug'] == 'materials-colours')['name'] = 'Материалы и цвета'
# Отдельные страницы «Звёздного неба», STEREO и радиолы сохранены в архиве.
VIDEO_POSTERS = json.loads(read('tools/video_posters.json'))

GROUP_NAME = {'panels': PANEL, 'furniture': FURN}
GROUP_ONE = {'panels': 'Панели', 'furniture': 'Мебель'}

def item_href(it):
    return it.get('page') or './JEREBTSOV_col_%s.html' % it['slug']

# ---------------- оболочка страниц ----------------
import subprocess, sys
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from parts import catalog_nav, entry_html
SHELL = subprocess.run(['git', 'show', 'dd3fcf6:JEREBTSOV_catalog.html'], capture_output=True, encoding='utf-8', check=True).stdout
HEAD = SHELL[:SHELL.index('</head>')]
BODY_OPEN = SHELL[SHELL.index('<body'):SHELL.index('</header>') + len('</header>')]
TAIL = SHELL[SHELL.index('<footer'):]

def page(title, active, content, extra_head=''):
    head = HEAD.replace('<title>JEREBTSOV</title>', '<title>%s</title>' % esc(title))
    body = BODY_OPEN
    body = body.replace('header__nav-link active', 'header__nav-link')
    if active:
        body = body.replace('href="%s" class="header__nav-link"' % active, 'href="%s" class="header__nav-link active"' % active)
    return head + extra_head + '</head>\n\n' + body + '\n\n' + content + '\n\n' + TAIL

def card(it, show_type=True):
    if it['slug'] == 'materials-colours':
        layers = ''.join(
            f'<span class="jx-veneer jx-veneer--leaves" data-angle="150" data-strength=".75" data-phase="{phase}" id="n{n}" data-wood="{n}"'
            + (' data-dark' if n != 27 else '') + '>'
            + f'<img src="./assets/leaves/cover-{n}.webp" width="768" height="270" decoding="async" alt="">'
            + '<img data-map="./assets/leaves/angle.png" alt="" hidden>'
            + '<img data-map="./assets/leaves/roughness.webp" alt="" hidden></span>'
            for n, phase in [(27, 0), (86, 110), (60, 230)])
        return (f'<a class="jx-card" href="{item_href(it)}">'
                f'<figure class="jx-card__img jx-finishes-cover" data-veneer-series aria-hidden="true">{layers}</figure>'
                f'<span class="jx-card__row"><span class="jx-card__name">{esc(it["name"])}</span></a>')
    price = ('<span class="jx-card__price">%s</span>' % esc(it['price'])) if it.get('price') else ''
    return ('<a class="jx-card" href="%s"><figure class="jx-card__img"><img src="%s" alt="%s" loading="lazy"></figure>'
            '<span class="jx-card__row"><span class="jx-card__name">%s</span>%s</span>%s</a>') % (
        item_href(it), it['img'], esc(it['name']), esc(it['name']),
        ('<span class="jx-card__type">%s</span>' % GROUP_ONE[it['group']]) if show_type else '', price)

def jsonblock(id_, data):
    s = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    return '<script type="application/json" id="%s">%s</script>' % (id_, s)

# ---------------- каталог ----------------
# подпись-ссылка с маленькой стрелкой справа (как подпись слайдера на главной)
ARR = ('<svg class="jx-arr__i" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">'
       '<path d="M0 5h20.5M16.5 1l4 4-4 4"/></svg>')
def arr_link(href, text, cls=''):
    return '<a class="jx-arr%s" href="%s"><span>%s</span>%s</a>' % ((' ' + cls) if cls else '', href, esc(text), ARR)

def build_catalog():
    """На входе три баннера, по #panels / #furniture открывается раздел."""
    groups = ''
    for g in ('panels', 'furniture'):
        its = [it for it in ITEMS if it['group'] == g]
        its.sort(key=lambda it: it['slug'] != 'materials-colours')
        groups += ('<section class="jx-cat__group" data-g="%s" id="g-%s" hidden><h2 class="jx-sr">%s</h2>'
                   '<div class="jx-grid">%s</div></section>') % (g, g, GROUP_NAME[g], ''.join(card(it, False) for it in its))
    home = entry_html(False)   # тот же блок, что на главной (tools/parts.py)
    content = '''<main class="jx-page jx-cat">
<div class="container">
<h1 class="jx-sr">Каталог</h1>
%s
<div class="jx-cat__home" data-g="all">%s</div>
%s
</div>
</main>''' % (catalog_nav(), home, groups)
    write('JEREBTSOV_catalog.html', page('Каталог | JEREBTSOV', './JEREBTSOV_catalog.html', content,
                                         VENEER_HEAD + "<script>if (location.hash === '#panels' || location.hash === '#furniture') document.documentElement.dataset.jxStart = location.hash.slice(1)</script>\n"))

# ---------------- страницы коллекций ----------------
SKIP_LINES = {'Ваш браузер не поддерживает видео.'}
HEAD_LINES = {'Седельная кожа', 'Созвездие вашего малыша', 'Парящие колесики', 'Габариты и вес изделия'}

def parse_body(body):
    """Текст вкладки с сайта → абзацы (html) и строки про доставку."""
    lines = [l.strip() for l in body.split('\n')]
    lines = [l for l in lines if l and l not in SKIP_LINES]
    # у кроватки блок габаритов повторён дважды и есть пустые «габариты упаковки»
    if lines.count('Габариты и вес изделия') > 1:
        k = [i for i, l in enumerate(lines) if l == 'Габариты и вес изделия'][1]
        lines = lines[:k]
    if 'Габариты упаковки' in lines:
        k = lines.index('Габариты упаковки')
        lines = lines[:k] + [l for l in lines[k + 1:] if l not in ('1 коробка', 'Длина', 'Ширина', 'Высота', 'Вес')]
    paras, deliv, i = [], [], 0
    while i < len(lines):
        l = lines[i]
        if l.startswith('- ') and (l.endswith(' -') or l.startswith('- Про ')):
            i += 1; continue                      # ссылки на документы, которых здесь нет
        if l.startswith('- '):
            deliv.append(l[2:].strip()); i += 1; continue
        if l in HEAD_LINES:
            paras.append(('h', l)); i += 1; continue
        if l.endswith(':') and i + 1 < len(lines) and not lines[i + 1].endswith(':') and not lines[i + 1].startswith('- '):
            paras.append(('kv', l, lines[i + 1])); i += 2; continue
        paras.append(('p', l)); i += 1
    return paras, deliv

def para_html(p):
    if p[0] == 'h':
        return '<h3>%s</h3>' % esc(p[1])
    if p[0] == 'kv':
        return '<p><strong>%s</strong> %s</p>' % (esc(p[1]), esc(p[2]))
    return '<p>%s</p>' % esc(p[1])

# Небольшой кадр в HTML виден, пока браузер скачивает и декодирует карты шпона.
VENEER_PREVIEWS = json.loads(read('tools/veneer_previews.json'))
VENEER_HEAD = '''<link rel="stylesheet" href="./assets/leaves/veneer.css">
<script defer src="./assets/leaves/veneer.js"></script>
'''
VENEER_HERO = '''<div class="jx-veneer jx-veneer--{slug}{placement}" id="veneer" data-strength="0.75" data-angle="{angle}">
  <img src="./assets/{slug}/{wood}.webp" width="3072" height="{height}" alt="{name}" fetchpriority="{priority}" decoding="async" draggable="false" style="background-image:url(data:image/jpeg;base64,{preview})">
  <img src="./assets/{slug}/angle.png" alt="" hidden>
  <img src="./assets/{slug}/roughness.webp" alt="" hidden>
{panels}</div>
'''

# Номера из палитры 2026 года. Все образцы используют одну карту направления волокон.
SAMPLES = [60, 86, 14, 1, 28, 177, 3, 26, 27, 55]
NATURAL = {3: 'Европейский дуб', 1: 'Американский орех'}
LACQUER = [('champagne', 'R.2', 'Шампань'), ('gold', 'R.3', 'Золото'), ('copper', 'R.5', 'Медь')]

def materials_banner(it):
    samples = []
    for i, number in enumerate(SAMPLES):
        title = NATURAL.get(number, 'Тонированный дуб')
        dark = ' data-dark' if number in (86, 60, 14, 1) else ''
        star = '<sup>★</sup>' if number in NATURAL else ''
        note = ('<small class="jx-sample-note">Премиальный шпон с дополнительной наценкой. '
                'Возможна неоднородная текстура.</small>') if star else ''
        samples.append(f"""  <div class="jx-veneer jx-veneer--leaves" id="n{number}" data-wood="{number}" data-strength="0.75" data-angle="150" data-phase="{(i-1)*36}"{dark}>
    <img src="./assets/leaves/wood-{86 if number == 14 else number}.webp" width="3072" height="1080" alt="LEAVES № {number}" loading="{'lazy' if i > 1 else 'eager'}" decoding="async">
    <img src="./assets/leaves/angle.png" alt="" hidden>
    <img src="./assets/leaves/roughness.webp" alt="" hidden>
    <div class="jx-sample-label"><span>№ {number}{star}</span><span>{title}</span>{note}</div>
  </div>""")
    metals = []
    for name, grade in [('Серебро', '925'), ('Золото', '585'), ('Бронза', ''), ('Нейзильбер', '')]:
        stamp = f' <span class="jx-fineness">{grade}‰</span>' if grade else ''
        metals.append(f'<li><i aria-hidden="true"></i><span>{name}{stamp}</span></li>')
    lacquer = ''.join(f'<li data-metal="{value}"><i aria-hidden="true"></i><span>{code} <span>{name}</span></span></li>'
                      for value, code, name in LACQUER)
    return f"""<header class="jx-samples-head"><h1 class="jx-col__title">{esc(it['name'])}</h1>
<p>{esc(item_lead(it))}</p>
<p class="jx-samples-note">Цвет материала вживую может отличаться от цвета на экране.</p></header>
<div class="jx-samples" data-veneer-series>
{''.join(samples)}
<div class="jx-materials">
<section class="jx-metal-samples" id="lacquer"><h2 class="jx-t2">Металлизированный лак</h2><ul>{lacquer}</ul></section>
<section class="jx-metal-samples" id="metals"><h2 class="jx-t2">Настоящие драгметаллы</h2><ul>{''.join(metals)}</ul></section>
</div>
</div>"""

def finish_picker():
    woods = []
    for number in SAMPLES:
        woods.append(f'<button type="button" data-wood="{number}" data-sheet="./assets/leaves/sheet-{number}.webp" '
                     f'data-chip="./assets/leaves/chip-{number}.webp" '
                     f'aria-pressed="{str(number == 86).lower()}"><span></span>{number}</button>')
    metals = ''.join(
        f'<button type="button" data-metal="{value}" aria-pressed="{str(value == "gold").lower()}" '
        f'title="{name}" aria-label="{name}"><span></span>{code}</button>'
        for value, code, name in LACQUER + [('none', '–', 'Без металла')])
    return (f'<div class="jx-finishes" hidden><h2>Цветовые сочетания</h2>'
            f'<fieldset><legend>Фоновый цвет шпона</legend><div>{"".join(woods)}</div></fieldset>'
            '<span class="jx-finishes__plus" aria-hidden="true">+</span>'
            f'<fieldset><legend>Цвет металлизированного лака</legend><div>{metals}</div></fieldset></div>')

def build_collections():
    made = []
    for idx, it in enumerate(ITEMS):
        if it.get('page') and it['slug'] != 'tumba-dune':
            continue
        g = it['group']
        fn = (it.get('page') or 'JEREBTSOV_col_%s.html' % it['slug']).removeprefix('./')
        if it['slug'] == 'materials-colours':
            content = ('<main class="jx-page jx-col"><div class="container">' +
                       catalog_nav(g) + materials_banner(it) + '</div></main>')
            html = page('%s | JEREBTSOV' % it['name'], './JEREBTSOV_catalog.html', content, VENEER_HEAD)
            write(fn, html)
            write('JEREBTSOV_materials-leaves.html', re.sub(r' +$', '', html, flags=re.M))
            made.append(fn)
            continue
        frames = list(it['frames'])
        for ps in it.get('projects', []):
            for f in P(ps)['frames']:
                if f not in frames:
                    frames.append(f)
        # описание: первый абзац — рядом с фото, остальное — ниже
        sections, facts = [], {}
        for h, body in it['faq']:
            if h == 'Доставка и оплата':
                continue
            paras, _ = parse_body(body)
            for p in paras[:]:
                if p[0] == 'kv':
                    facts[p[1].rstrip(':')] = p[2]
                    paras.remove(p)
            if paras:
                sections.append((h, paras))
        lead = None
        order = sorted(range(len(sections)), key=lambda k: sections[k][0] != 'Информация')
        for k in order:
            ps = sections[k][1]
            if ps and ps[0][0] == 'p':
                lead = ps[0][1]; sections[k] = (sections[k][0], ps[1:]); break
        if g == 'panels' and it['slug'] != 'wood':
            # Пояснение об отделках теперь находится под образцами DUNE и HORSES.
            # Сохраняем индивидуальные сведения о гравировке, подсветке и латуни.
            details = []
            for h, ps in sections:
                ps = [q for q in ps if not q[1].startswith((
                    'На изображениях показаны стеновые панели DUNE.',
                    'Композицию можно выполнить в однотонном исполнении',
                    'Особенность этой коллекции заключается в разном направлении шпона.'
                ))]
                if ps:
                    details.append((h, ps))
            technique = ('Мастер укладывает фрагменты шпона в разных направлениях. '
                         'Каждый из них по-своему отражает свет, и рисунок кажется объёмным. '
                         'На одну панель уходит до 50 часов работы и несколько квадратных метров шпона.')
            if details:
                details[-1][1].append(('p', technique))
            else:
                details.append(('Информация', [('p', technique)]))
            sections = details
        # Как у «Крыльев», рядом с кадром — только вводный абзац и заказ.
        params = [b for b in (it.get('params') or [])
                  if 'сертификат' not in b.lower() and b.rstrip('.') != 'Шпонированные стеновые панели']
        body_html = ''
        if g == 'furniture' and 'МДФ, фурнитура BLUM' in params:
            facts['Фурнитура'] = 'BLUM'
            if 'МДФ' not in facts.get('Материалы', ''):
                facts['Материалы'] = facts.get('Материалы', '').rstrip('.') + ', МДФ'
            facts['Размеры'] = 'По индивидуальным размерам'
            if '3D-модель по запросу' in params:
                facts['3D-модель'] = 'По запросу'
            params = []
            sections = [(h, [x for x in ps if x[1] != 'Возможно изготовление по индивидуальным размерам.'])
                        for h, ps in sections]
        if it['slug'] == 'komod-stars':
            for line in params[:]:
                if line.startswith('Размер: '):
                    facts['Размеры'] = line.split(': ', 1)[1]
                    params.remove(line)
        if it['slug'] == 'garderobnaya':
            facts = {'Материалы': 'Шпон ценных пород дерева, золотой лак, МДФ',
                     'Фурнитура': 'BLUM', 'Размеры': 'По индивидуальным размерам'}
            params = []
            sections = [('Информация', [('p', 'В отделке гардеробной сочетаются натуральный шпон и ремни из седельной кожи. В полки и столешницы встроена звёздная LED-подсветка.')])]
        if it['slug'] == 'tumba-dune':
            facts = {'Материалы': 'Шпон американского ореха, золотой лак, МДФ',
                     'Фурнитура': 'BLUM', 'Размеры': 'По индивидуальным размерам',
                     '3D-модель': 'По запросу'}
            lead = ('Тумба с фасадами в технике маркетри. Шпон американского ореха, золотой лак, '
                    'МДФ и фурнитура BLUM. Возможны разные размеры и цвета. 3D-модель по запросу.')
            sections = []
        # Короткое описание мебели читается целиком перед заказом.
        if g == 'furniture' and not params and len(sections) == 1:
            paragraphs = sections[0][1]
            if len(paragraphs) == 1 and paragraphs[0][0] == 'p':
                lead = ' '.join(filter(None, (lead, paragraphs[0][1])))
                sections = []
        if params:
            body_html += '<ul>%s</ul>' % ''.join('<li>%s</li>' % esc(b) for b in params)
        for h, ps in sections:
            if not ps:
                continue
            if len(sections) > 1:
                body_html += '<h3 class="jx-desc__h">%s</h3>' % esc(h)
            body_html += ''.join(para_html(p) for p in ps)
        # Под галереей остаются характеристики и развёрнутые сведения.
        if g == 'panels':
            material = facts.get('Материалы', '').rstrip('.')
            specs = dict(PANEL_SPECS)
            if material:
                # Сохраняем вид шпона и отделку конкретной коллекции.
                veneer, _, finish = material.partition(', ')
                specs['Материал'] = 'Натуральный ' + veneer.lower() + ', основа МДФ'
                if finish:
                    specs['Материал'] += ', ' + finish
        else:
            specs = facts
        if specs:
            specs_dl = '<dl class="jx-dl">%s</dl>' % ''.join(
                '<dt>%s</dt><dd>%s</dd>' % (esc(a), esc(b)) for a, b in specs.items())
            layout = 'jx-desc--split' if body_html else 'jx-desc--facts'
            detail = f'<div class="jx-desc__body">{body_html}</div>' if body_html else ''
            about = f'<div class="jx-specs jx-desc {layout}" id="description">{specs_dl}{detail}</div>'
        else:
            about = ('<section class="jx-specs jx-desc jx-desc--split" id="description"><h2 class="jx-t2">Описание</h2><div class="jx-desc__body">%s</div></section>'
                     % body_html) if body_html else ''
        vars_html = ''
        if it.get('tex'):
            vars_html = ('<section class="jx-vars" id="textures"><div class="jx-vars__head"><h2 class="jx-t1">Текстуры для вашего проекта</h2>'
                         '<a class="jx-btn jx-btn--ghost jx-vars__download" href="./assets/textures/%s.zip" download="JEREBTSOV-%s.zip">Скачать все текстуры'
                         '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4">'
                         '<path d="M10 2v11m-5-5 5 5 5-5M2 13v4h16v-4"/></svg></a></div>'
                         '<div class="jx-vars__grid" data-jx-vars>%s</div></section>%s') % (
                it['slug'], it['slug'].upper(),
                ''.join('<button type="button" class="jx-var" data-k="%d"><span class="jx-var__img"><img src="%s" alt="%s" loading="lazy"></span>'
                        '<span class="jx-var__name">%s</span></button>' % (k, src, esc(nm), esc(nm)) for k, (src, nm) in enumerate(it['tex'])),
                jsonblock('jx-variants', [dict(src=src, name=nm) for src, nm in it['tex']]))
        veneer = it['slug'] in ('leaves', 'horses', 'dune')
        hero = VENEER_HERO.format(slug=it['slug'], name=esc(it['name']),
                                wood='wood-27' if it['slug'] == 'leaves' else 'wood',
                                placement=' jx-veneer--after-gallery',
                                priority='auto',
                                preview=VENEER_PREVIEWS[it['slug']],
                                height={'leaves': 1080, 'dune': 758, 'horses': 1536}[it['slug']],
                                angle=150 if it['slug'] == 'leaves' else 115,
                                panels=read('tools/' + it['slug'] + '.html')
                                if it['slug'] in ('horses', 'dune') else '') if veneer else ''
        before = catalog_nav(g)
        if it['slug'] in ('horses', 'dune'):
            # Весь шпон, в том числе вставки, берём из одного переключаемого листа.
            horses = it['slug'] == 'horses'
            slug = it['slug']
            sheet = 'hrs' if horses else 'dune'
            patterns = {'vertical': 0, 'horizontal': 90, 'diagonal': -45} if horses else {'diagonal': 45}
            grain = ''.join(
                f'<pattern id="grain-{key}" patternUnits="userSpaceOnUse" width="512" height="768" '
                f'patternTransform="rotate({turn})"><use href="#{sheet}-sheet" '
                f'transform="scale(.25) translate(0 {(-1024 if horses else 0)})"/></pattern>'
                for key, turn in patterns.items())
            hero = hero.replace('</defs>', grain + '</defs>', 1)
            shape = 'horses' if horses else 'veins'
            outlines = read(f'assets/{slug}/inlay.svg').strip().replace(
                '<svg ', f'<svg class="jx-veneer__joints jx-veneer__{shape}" aria-hidden="true" focusable="false" fill="none" ', 1)
            turns = iter(['vertical', 'horizontal', 'horizontal', 'diagonal', 'vertical',
                          'horizontal', 'horizontal'])
            def insert_grain(match):
                direction = next(turns) if horses else 'diagonal'
                return f'<path data-grain="{direction}" vector-effect="non-scaling-stroke" '
            outlines = re.sub('<path ', insert_grain, outlines)
            hero = hero.replace('</div>', outlines + '\n</div>')
            hero += finish_picker()

        title = '<h1 class="jx-col__title">%s</h1>' % esc(it['name'])
        content = """<main class="jx-page jx-col">
<div class="container">
%s
<div class="jx-col__top">
<div class="jx-col__gallery" data-jx-gallery><img src="%s" alt="%s" width="1000" height="1000" fetchpriority="high"></div>
<div class="jx-col__info">
%s
%s<div class="jx-col__div"></div>
%s<div class="jx-col__actions"><button type="button" class="jx-btn order-button">Заказать</button></div>
</div>
</div>
%s
%s
</div>
</main>
%s""" % (before,
             esc(frames[0]['src']), esc(frames[0].get('alt', '')),
             title,
             ('<p class="jx-col__price">%s</p>\n' % esc(it['price'])) if it.get('price') else '',
             ('<p class="jx-col__text">%s</p>\n' % esc(lead)) if lead else '',
             hero + about,
             vars_html, jsonblock('jx-gallery', frames))
        html = page('%s | JEREBTSOV' % it['name'], './JEREBTSOV_catalog.html', content,
                    VENEER_HEAD if veneer else '')
        write(fn, html)
        made.append(fn)
    return made

# ---------------- проекты ----------------
def item_lead(it):
    """Первый абзац описания коллекции (как на её странице, рядом с фото)."""
    for h, body in sorted(it.get('faq', []), key=lambda x: x[0] != 'Информация'):
        paras, _ = parse_body(body)
        if paras and paras[0][0] == 'p':
            return paras[0][1]
    return ''

# В каждой строке индексы расставлены в порядке чтения. Первый кадр — справа от заголовка.
PROJECT_ROWS = {
    'hall': [(0,), (1, 2, 3)],
    'cinema': [(0,), (1, 2), (3,)],
    'horses-oak': [(2,), (0, 1)],
    'tumba-krylya': [(0,), (1,), (2,)],
    'komod': [(0,), (2,)],
    'dining': [(0,)],
    'lounge': [(0,)],
    'tumba-dune': [(1,), (0,), (2,), (3,), (4,)],
    'forest': [(0,)],
    'leaves': [(0,), (2,), (1,)],
    'dune': [(0,), (3,), (1,), (2,)],
    'horses-ash': [(0,), (1,)],
    'sun': [(1,)],
    'koren-oreha': [(0,), (1,), (3,), (4,), (2,)],
    'stars': [(0,)],
}
PROJECT_ALIASES = {'stairs': 'hall', 'console': 'hall', 'krylya': 'cinema'}


def project_media(project):
    slug, title = project['slug'], project['title']
    frames = project['frames']
    def picture(frame, eager=False):
        loading = 'fetchpriority="high"' if eager else 'loading="lazy" decoding="async"'
        return f'<img src="{esc(frame["src"])}" alt="{esc(frame["alt"])}" {loading}>'

    def media(f):
        if f['type'] == 'img':
            return f'<div class="jx-shot">{picture(f, slug == "hall" and f is frames[0])}</div>'
        number = project['frames'].index(f) + 1
        poster = POST + VIDEO_POSTERS[os.path.basename(f['src'])]
        src = esc(f['src'])
        return f'''<div class="jx-film">
  <video src="{src}" poster="{esc(poster)}" preload="none" playsinline controls aria-label="{esc(title)} · {number}"></video>
  <button type="button" class="jx-film__play" aria-label="Воспроизвести видео" aria-describedby="{slug}-title" hidden>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5 21 12 6 20.5Z" fill="currentColor"/></svg>
  </button>
  <a class="jx-film__fallback" href="{src}" hidden>Открыть видео</a>
</div>'''

    rows = []
    for i, indices in enumerate(PROJECT_ROWS[slug]):
        group = [frames[k] for k in indices]
        if any(f['type'] == 'video' for f in group):
            if len(group) != 1:
                raise ValueError(f'{slug}: для каждого ролика нужна отдельная строка')
            kind = 'films'
        elif i == 0:
            kind = 'lead'
        else:
            kind = 'wide' if len(group) == 1 else 'group'
        rows.append(f'<div class="jx-row jx-row--{kind}">{"".join(map(media, group))}</div>')
    return '\n'.join(rows)


def project_article(p, permalink=None):
    slug, title = p['slug'], esc(p['title'])
    path = f' data-permalink="./{permalink}"' if permalink else ''
    action = arr_link(p['link'], 'Смотреть в каталоге') if p.get('link') else ''
    return f"""<article class="jx-proj" id="{slug}" aria-labelledby="{slug}-title"{path}>
<header class="jx-proj__head">
  <h2 class="jx-t1" id="{slug}-title">{title}</h2>
  <p class="jx-proj__desc">{esc(p['desc'])}</p>
  {action}
</header>
{project_media(p)}
</article>"""


def project_page(articles, title='Проекты', description=''):
    content = '''<main class="jx-page jx-cat jx-pr">
<div class="container">
<h1 class="jx-sr">%s</h1>
%s
<div class="jx-pr__works">
%s
</div>
</div>
</main>''' % (esc(title), catalog_nav('projects'), '\n'.join(articles))
    assets = ('<link rel="stylesheet" href="./assets/projects.css">\n'
              '<script src="./assets/projects.js" defer></script>\n')
    if description:
        assets += f'<meta name="description" content="{esc(description)}">\n'
    return page(title + ' | JEREBTSOV', None, content, assets)


def build_projects():
    projects = [P(slug) for slug in PROJECT_ROWS]
    articles = []
    for p in projects:
        # У фрагментов #id одна общая карточка ссылки. Каждой работе нужен свой HTML.
        name = f"JEREBTSOV_project_{p['slug']}.html"
        material = {'horses-oak': ' · дуб', 'horses-ash': ' · ясень'}.get(p['slug'], '')
        title = p['title'] if p['slug'] == 'cinema' else 'Проект «' + p['title'] + '»' + material
        detail = project_page([project_article(p)], title, p['desc'])
        write(name, re.sub(r'(?m)[ \t]+$', '', detail))
        articles.append(project_article(p, name))
    # Ссылки на части интерьеров, которыми уже поделились, открывают полную работу.
    for old, slug in PROJECT_ALIASES.items():
        write(f'JEREBTSOV_project_{old}.html', read(f'JEREBTSOV_project_{slug}.html'))
    write('JEREBTSOV_projects.html', re.sub(r'(?m)[ \t]+$', '', project_page(articles)))


if __name__ == '__main__':
    build_catalog()
    made = build_collections()
    build_projects()
    print('collections:', made)
