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
    dict(slug='tumba-dune', title='Тумба Dune', link='./JEREBTSOV_product_dune.html',
         desc='Шпон американского ореха, фасады в технике маркетри',
         frames=[img(PRJ + 'lx0ml4tqhpjue4d3tlaep98r41lpqrsp.webp', 'Тумба Dune в интерьере — кадр с объекта'),
                 img(PRJ + 'by5gxrg4c0xevcvv0c4tc9kqkgsom6fq.webp', 'Тумба Dune — деталь фасада'),
                 vid('/upload/iblock/1d5/tew04td4hv8fww2c3d4ff2qg19rplmsi.mp4', thumb=PRJ + 'by5gxrg4c0xevcvv0c4tc9kqkgsom6fq.webp'),
                 vid(MEDIA + 'dune-detail.mp4', POST + 'dune-detail.jpg')]),
    dict(slug='krylya', title='Крылья', link='./JEREBTSOV_product_crilo.html',
         desc='Дуб и орех, шпон в разном направлении волокна',
         frames=[img(PRJ + 'evflvk3phgdfrf22yyg78e2y3u8fshwx.webp', 'Панели Крылья в интерьере — кадр с объекта'),
                 img(PRJ + 'rf2e8fzkw43x6uyi5v5dmrxe7cnhq27j.webp', 'Панели Крылья — деталь рельефа'),
                 img(PRJ + 'qfao5qxaxadhibzv5ophb3ogr8nramld.webp', 'Панели Крылья — общий план')]),
    dict(slug='horses-oak', title='Horses', link='./JEREBTSOV_col_horses.html',
         desc='Дуб, инкрустация золотыми вставками',
         frames=[img(PRJ + 'n6ujgi0nnpe5w0uqdhe5lyiclm9mnc5x.webp', 'Панели Horses в интерьере — кадр с объекта'),
                 img(PRJ + 'q6t2c1xoedubusrlm4t2m5sq2lclrrr4.webp', 'Панели Horses — деталь инкрустации'),
                 img(PRJ + 'gi35hnvcbwj8dczrkyv5szboxyged2nn.webp', 'Панели Horses — общий план')]),
    dict(slug='forest', title='Forest', link='./JEREBTSOV_col_forest.html',
         desc='Дуб, инкрустация золотыми вставками',
         frames=[vid('/upload/iblock/d6a/tdcsin0pussrhilxvv11hj3w0c7o4ed9.mp4', thumb=MAIN + '49sn8jtv2pdk3ql7a3t9uan71aohoc8f.webp')]),
    dict(slug='leaves', title='Leaves', link='./JEREBTSOV_col_leaves.html',
         desc='Орех, инкрустация золотыми вставками',
         frames=[img(PRJ + 'e18r4oz2kjyxnxeulpvwehvehi2qrstl.webp', 'Панели Leaves в интерьере — кадр с объекта'),
                 vid('/upload/iblock/e63/d8zrhj1qt0kaehjac8qa5pu9d387m0qc.mp4', thumb=PRJ + 'e18r4oz2kjyxnxeulpvwehvehi2qrstl.webp'),
                 img(PRJ + 'yv7ax030m5yk1u9f9qdp95ox8rg0pj34.webp', 'Панели Leaves — общий план')]),
    dict(slug='dune', title='Dune', link='./JEREBTSOV_col_dune.html',
         desc='Орех, инкрустация золотыми вставками',
         frames=[img(PRJ + 'gq0ryf5l7o91h1vusqqgoj06oewglxlp.webp', 'Панели Dune в интерьере — кадр с объекта'),
                 vid('/upload/iblock/918/71c3q7jalff29px76r5kjy2eg28z4oa1.mp4', thumb=PRJ + 'gq0ryf5l7o91h1vusqqgoj06oewglxlp.webp'),
                 vid('/upload/iblock/f50/a2yr591u795df5eyg5nn7t0orry29w5l.mp4', thumb=PRJ + '1rfmcqtt20w9atofzj6seo1sj84o3pfw.webp'),
                 img(PRJ + '1rfmcqtt20w9atofzj6seo1sj84o3pfw.webp', 'Панели Dune — деталь инкрустации')]),
    dict(slug='horses-ash', title='Horses', link='./JEREBTSOV_col_horses.html',
         desc='Ясень, инкрустация золотыми вставками',
         frames=[img(PRJ + 'rze3e928gvzlv8mk0b606zxdgm0zeio0.webp', 'Панели Horses из ясеня — кадр с объекта'),
                 img(PRJ + '58gfeqy7m3xyv3syurc8v1rcjyo8qxcj.webp', 'Панели Horses из ясеня — деталь')]),
    dict(slug='stars', title='Stars', link=None,
         desc='Дуб, инкрустация золотыми вставками',
         frames=[vid('/upload/iblock/177/61k3rvf14no33m998ngqaav7nkgku1bg.mp4')]),
    dict(slug='sun', title='Sun', link=None,
         desc='Натуральный шпон ценных пород дерева',
         frames=[img(PRJ + '5xkdyerohsgtwq9t49fz4fzu6rh2ovmj.webp', 'Панели Sun в интерьере — кадр с объекта'),
                 img(PRJ + '7hqvy00di2py28vtadcexs3pyj4w7zfu.webp', 'Панели Sun — деталь'),
                 img(PRJ + 'itb1jhs5aprdwt3skvy0t76x4csfqm7i.webp', 'Панели Sun — общий план')]),
    dict(slug='tumba-krylya', title='Тумба Крылья', link='./JEREBTSOV_col_tumba-krylya.html',
         desc='Гнутые вертикальные фасады, натуральный шпон',
         frames=[img(MEDIA + 'krylya-studio-02.jpg', 'Тумба Крылья в студии — автор рядом с предметом'),
                 vid(MEDIA + 'krylya-studio.mp4', POST + 'krylya-studio.jpg'),
                 vid(MEDIA + 'krylya-open.mp4', POST + 'krylya-open.jpg'),
                 img(MEDIA + 'krylya-studio-04.jpg', 'Тумба Крылья — общий план в студии'),
                 img(MEDIA + 'krylya-studio-01.jpg', 'Тумба Крылья — свет и фактура фасадов')]),
    dict(slug='koren-oreha', title='Корень ореха', link='./JEREBTSOV_col_koren-oreha.html',
         desc='Шкаф из корня ореха, зеркальный подбор шпона',
         frames=[img(MAIN + 'hero-05.jpg', 'Шкаф из корня ореха'),
                 vid(MEDIA + 'burl-studio.mp4', POST + 'burl-studio.jpg'),
                 vid(MEDIA + 'burl-macro-1.mp4', POST + 'burl-macro-1.jpg'),
                 vid(MEDIA + 'burl-macro-2.mp4', POST + 'burl-macro-2.jpg')]),
]

PANEL_SPECS = [
    ('Стандартный размер', 'Ш 900 × В 1370 мм, другие размеры по спецзаказу'),
    ('Толщина', '17 мм, с креплением — 27 мм'),
    ('Материал', 'Натуральный шпон ценных пород дерева, основа МДФ'),
    ('Минимальный заказ', '6 панелей'),
    ('Срок изготовления', 'от 30 рабочих дней'),
    ('По спецзаказу', 'изменение композиции, тонировка, индивидуальный раскрой'),
    ('Уход', 'протирать неабразивной бытовой ветошью'),
]

def P(slug):
    return next(p for p in PROJECTS if p['slug'] == slug)

# Позиции каталога. page — готовая страница; иначе генерируем страницу коллекции.
ITEMS = [
    dict(slug='krylya', name='Крылья', group='panels', img=MAIN + 'hero-02.jpg', page='./JEREBTSOV_product_crilo.html'),
    dict(slug='starsky', name='Звёздное небо', group='panels', img='./assets/starsky-card.jpg', page='./JEREBTSOV_starsky.html'),
    dict(slug='horses', name='Horses', group='panels', img=MAIN + '7g53owkyf1cg1v1x3pv982i7gm54lzrz.webp',
         material='Дуб или ясень, инкрустация золотыми вставками',
         text='Панели из натурального шпона с инкрустацией золотыми вставками. В проектах коллекция выполнена в дубе и в ясене.',
         projects=['horses-oak', 'horses-ash']),
    dict(slug='flow', name='Flow', group='panels', img=MAIN + '0nw3o8aa3j3j2yy47vdgx9za7q03xckx.webp'),
    dict(slug='dune', name='Dune', group='panels', img=MAIN + 'u0lnve1i8aczr4yzp0gdsyle68fcvazw.webp',
         material='Орех, инкрустация золотыми вставками',
         text='Панели из шпона ореха с золотыми вставками. Тот же рисунок есть в мебели — тумба Dune.',
         projects=['dune']),
    dict(slug='suprematism', name='Suprematism', group='panels', img=MAIN + '4g2nf1cm45kvbpmxgbbs1a1mo8gp9d0c.webp'),
    dict(slug='forest', name='Forest', group='panels', img=MAIN + '49sn8jtv2pdk3ql7a3t9uan71aohoc8f.webp',
         material='Дуб, инкрустация золотыми вставками', projects=['forest']),
    dict(slug='pinball', name='Pinball', group='panels', img=MAIN + 'mesbo0vng5l8t7i5yg0r0f2x1q3103nw.webp'),
    dict(slug='rain', name='Rain', group='panels', img=MAIN + 'wvaxxkkmi0r6nz6brjv62wttzepna7fv.webp'),
    dict(slug='cats', name='Cats', group='panels', img=MAIN + 'c3fpc90zmzi2egj2lkwube8yff8es365.webp'),
    dict(slug='leaves', name='Leaves', group='panels', img=MAIN + 'vvj1dw2jvlvex8z58j793ntohv0wpps7.webp',
         material='Орех, инкрустация золотыми вставками', projects=['leaves']),
    dict(slug='radiola', name='Радиола Космос-001', group='furniture', img='./JEREBTSOV_product_radiola_files/hero-01.jpg', page='./JEREBTSOV_product_radiola.html'),
    dict(slug='tumba-dune', name='Тумба Dune', group='furniture', img=MAIN + 'hero-03.jpg', page='./JEREBTSOV_product_dune.html'),
    dict(slug='koren-oreha', name='Корень ореха', group='furniture', img=MAIN + 'hero-05.jpg',
         material='Корень ореха, зеркальный подбор шпона',
         text='Шкаф из корня ореха. Шпон подобран зеркально, поэтому рисунок корня раскрывается на фасадах как разворот книги.',
         projects=['koren-oreha']),
    dict(slug='tumba-krylya', name='Тумба Крылья', group='furniture', img=MAIN + 'hero-04.jpg',
         material='Гнутые вертикальные фасады, натуральный шпон',
         text='Тумба с фасадами изогнутой формы из той же линии, что и стеновые панели Крылья.',
         projects=['tumba-krylya']),
]
GROUP_NAME = {'panels': PANEL, 'furniture': FURN}
GROUP_ONE = {'panels': 'Панели', 'furniture': 'Мебель'}

def item_href(it):
    return it.get('page') or './JEREBTSOV_col_%s.html' % it['slug']

# ---------------- оболочка страниц ----------------
import subprocess
SHELL = subprocess.run(['git', 'show', 'dd3fcf6:JEREBTSOV_catalog.html'], capture_output=True, text=True, check=True).stdout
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

def crumbs(parts):
    out = []
    for name, href in parts:
        if href:
            out.append('<a href="%s">%s</a><span aria-hidden="true">/</span>' % (href, esc(name)))
        else:
            out.append('<span>%s</span>' % esc(name))
    return '<nav class="jx-crumbs" aria-label="Хлебные крошки">%s</nav>' % ''.join(out)

def card(it, show_type=True):
    return ('<a class="jx-card" href="%s"><figure class="jx-card__img"><img src="%s" alt="%s" loading="lazy"></figure>'
            '<span class="jx-card__row"><span class="jx-card__name">%s</span>%s</span></a>') % (
        item_href(it), it['img'], esc(it['name']), esc(it['name']),
        ('<span class="jx-card__type">%s</span>' % GROUP_ONE[it['group']]) if show_type else '')

def jsonblock(id_, data):
    s = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    return '<script type="application/json" id="%s">%s</script>' % (id_, s)

# ---------------- каталог ----------------
def build_catalog():
    groups = ''
    for g in ('panels', 'furniture'):
        its = [it for it in ITEMS if it['group'] == g]
        groups += ('<section class="jx-cat__group" data-g="%s" id="g-%s"><div class="jx-cat__gh"><h2>%s</h2><span>%d</span></div>'
                   '<div class="jx-grid">%s</div></section>') % (g, g, GROUP_NAME[g], len(its), ''.join(card(it, False) for it in its))
    n_p = sum(1 for it in ITEMS if it['group'] == 'panels')
    n_f = sum(1 for it in ITEMS if it['group'] == 'furniture')
    content = '''<main class="jx-page jx-cat">
<div class="container">
%s
<h1 class="jx-h1">Каталог</h1>
<p class="jx-lead">Стеновые панели и мебель из натурального шпона ценных пород дерева. Нажмите на коллекцию, чтобы открыть её страницу.</p>
<div class="jx-cat__layout">
<nav class="jx-cat__nav" data-jx-catnav aria-label="Разделы каталога">
<a href="#all" data-f="all">Все<small>%d</small></a>
<a href="#panels" data-f="panels">Стеновые панели<small>%d</small></a>
<a href="#furniture" data-f="furniture">Мебель<small>%d</small></a>
</nav>
<div>%s</div>
</div>
</div>
</main>''' % (crumbs([('Главная', './index.html'), ('Каталог', None)]), len(ITEMS), n_p, n_f, groups)
    write('JEREBTSOV_catalog.html', page('Каталог — JEREBTSOV', './JEREBTSOV_catalog.html', content))

# ---------------- страницы коллекций ----------------
def build_collections():
    made = []
    for it in ITEMS:
        if it.get('page'):
            continue
        g = it['group']
        frames = [img(it['img'], it['name'])]
        for ps in it.get('projects', []):
            for f in P(ps)['frames']:
                if f not in frames:
                    frames.append(f)
        bullets = []
        if it.get('material'):
            bullets.append(it['material'])
        if g == 'panels':
            bullets += ['Натуральный шпон ценных пород дерева, основа МДФ', 'Стандартная панель Ш 900 × В 1370 мм', 'Размеры, композиция и тонировка — по спецзаказу']
        else:
            bullets += ['Размеры и шпон — по индивидуальному заказу']
        text = it.get('text') or ('Коллекция стеновых панелей из натурального шпона ценных пород дерева.' if g == 'panels'
                                  else 'Мебель из натурального шпона ценных пород дерева.')
        proj_btn = ''
        if it.get('projects'):
            proj_btn = '<a class="jx-btn jx-btn--ghost" href="./JEREBTSOV_projects.html#%s">Смотреть в проектах</a>' % it['projects'][0]
        specs = ''
        if g == 'panels':
            specs = '<section class="jx-specs"><h2>Характеристики панелей</h2><dl>%s</dl></section>' % ''.join(
                '<dt>%s</dt><dd>%s</dd>' % (esc(a), esc(b)) for a, b in PANEL_SPECS)
        others = [o for o in ITEMS if o['group'] == g and o['slug'] != it['slug']][:5]
        more = '<section class="jx-more-cols"><h2>%s</h2><div class="jx-grid">%s</div></section>' % (
            'Другие коллекции панелей' if g == 'panels' else 'Другая мебель', ''.join(card(o, False) for o in others))
        content = '''<main class="jx-page jx-col">
<div class="container">
%s
<div class="jx-col__top">
<div class="jx-col__gallery" data-jx-gallery></div>
<div class="jx-col__info">
<h1 class="jx-col__title">%s</h1>
<span class="jx-col__type">%s</span>
<div class="jx-col__div"></div>
<p class="jx-col__text">%s</p>
<ul class="jx-col__list">%s</ul>
<div class="jx-col__actions"><button type="button" class="jx-btn order-button">Заказать</button>%s</div>
</div>
</div>
%s
%s
</div>
</main>
%s''' % (crumbs([('Главная', './index.html'), ('Каталог', './JEREBTSOV_catalog.html'),
                  (GROUP_NAME[g], './JEREBTSOV_catalog.html#' + g), (it['name'], None)]),
             esc(it['name']), GROUP_NAME[g], esc(text), ''.join('<li>%s</li>' % esc(b) for b in bullets),
             proj_btn, specs, more, jsonblock('jx-gallery', frames))
        fn = 'JEREBTSOV_col_%s.html' % it['slug']
        write(fn, page('%s — JEREBTSOV' % it['name'], './JEREBTSOV_catalog.html', content))
        made.append(fn)
    return made

# ---------------- проекты ----------------
def build_projects():
    tiles = ''
    for k, p in enumerate(PROJECTS):
        first = next((f for f in p['frames'] if f['type'] == 'img'), None)
        thumb = first['src'] if first else (p['frames'][0].get('thumb') or p['frames'][0].get('poster'))
        only_video = all(f['type'] == 'video' for f in p['frames'])
        style = ' style="background-image:url(\'%s\')"' % thumb if thumb else ''
        tiles += ('<button type="button" class="jx-tile" aria-pressed="false" data-slug="%s"><span class="jx-tile__img%s"%s></span>'
                  '<span class="jx-tile__name">%s</span><span class="jx-tile__desc">%s</span></button>') % (
            p['slug'], ' jx-tile__img--video' if only_video else '', style, esc(p['title']), esc(p['desc']))
    data = [dict(slug=p['slug'], title=p['title'], desc=p['desc'], link=p['link'], frames=p['frames']) for p in PROJECTS]
    content = '''<main class="jx-page jx-pr">
<div class="container">
%s
<div class="jx-pr__head">
<div><h1 class="jx-h1">Проекты</h1>
<p class="jx-lead">Панели и мебель мастерской в интерьерах и в студии. Выберите проект в плитках ниже — фото и видео откроются в большом окне.</p></div>
</div>
<section data-jx-projects aria-label="Просмотр проекта">
<div data-jx-viewer></div>
<div class="jx-pr__info">
<div>
<span class="jx-pr__num" data-jx-num></span>
<h2 class="jx-pr__title" data-jx-title></h2>
<p class="jx-pr__desc" data-jx-desc></p>
</div>
<div class="jx-pr__actions"><a class="jx-more" data-jx-link href="./JEREBTSOV_catalog.html">Смотреть в каталоге →</a></div>
</div>
</section>
<section class="jx-pr__all" aria-label="Все проекты">
<h2>Все проекты</h2>
<p>%d работ. Видео играют только в большом окне.</p>
<div class="jx-tiles">%s</div>
</section>
<section class="jx-cta">
<span class="jx-label">12 проект</span>
<h2>Следующий — ваш</h2>
<p>Авторская мастерская полного цикла: проектируем, производим и монтируем сами — от эскиза и подбора шпона до последней кромки. Работаем с архитекторами, дизайнерами и частными заказчиками.</p>
<button type="button" class="jx-btn order-button">Обсудить проект</button>
</section>
</div>
</main>
%s''' % (crumbs([('Главная', './index.html'), ('Проекты', None)]), len(PROJECTS), tiles, jsonblock('jx-projects', data))
    write('JEREBTSOV_projects.html', page('Проекты — JEREBTSOV', './JEREBTSOV_projects.html', content))

if __name__ == '__main__':
    build_catalog()
    made = build_collections()
    build_projects()
    print('collections:', made)
