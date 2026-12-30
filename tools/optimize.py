#!/usr/bin/env python3
"""Ускорение загрузки главных страниц (index.html, index-v1.html).

Запускать последним, после inject.py:  python3 tools/optimize.py

Что делает (повторный запуск ничего не ломает):
1. Картинки: для каждой локальной <img> делает уменьшенные копии в WebP
   (assets/img/<имя>-<ширина>.webp) и добавляет srcset + sizes. Атрибут src
   не трогаем — его читают лайтбоксы в site.js, а браузер берёт файл из srcset
   по реальному размеру на экране. Аватары отзывов (14 px) получают крошечную копию.
2. Первый кадр слайдера: fetchpriority="high" и <link rel="preload"> в <head>;
   остальные кадры ждут в data-src/data-srcset, site.js ставит их после загрузки страницы.
3. Шрифт Jost — с нашего сайта (assets/fonts/), а не с Google:
   минус два соединения с чужими серверами до первого текста.
4. Скрипты внизу страницы — defer.
"""
import os
import re
import sys
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['index.html', 'index-v1.html']
IMG_DIR = 'assets/img'
FONT_DIR = 'assets/fonts'
WIDTHS = [360, 540, 720, 1080, 1440]
QUALITY = 78
UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/131.0 Safari/537.36')

# ширина картинки на экране по классу ближайшего родителя (для атрибута sizes)
SIZES = [
    ('hero-split__img', '(max-width: 900px) max(100vh, 100vw), (max-width: 1152px) 100vw, 1120px'),
    ('v2-slide', '(max-width: 600px) max(100vh, 100vw), (max-width: 960px) and (max-height: 480px) and (orientation: landscape) 100vw, (max-width: 900px) min(calc(100vw - 144px), max(320px, calc(100svh - 144px))), min(calc(100vw - 176px), 976px, max(320px, calc(100svh - 144px)))'),
    ('v2-review__av', '14px'),
    ('v2-colcard', '(max-width: 700px) 50vw, 360px'),
    ('v2-entry__media', '(max-width: 760px) 50vw, 560px'),
    ('v2-pubs__item', '(max-width: 700px) 50vw, 370px'),
    ('v2-story__media', '(max-width: 700px) 100vw, 660px'),
    ('jx-hero', '100vw'),
]
DEFAULT_SIZES = '(max-width: 1152px) 100vw, 1120px'
SKIP_CLASSES = (
    'v2-pubs__main',  # site.js меняет у неё src — srcset помешал бы
    'v2-banner__in',  # Надпись и логотипы теряют резкость при повторном сжатии.
)


def variants(src_rel, tiny=False):
    """Делает WebP-копии и возвращает [(путь, ширина), ...]."""
    path = os.path.join(ROOT, src_rel)
    base = os.path.splitext(os.path.basename(src_rel))[0]
    with Image.open(path) as im:
        w0, h0 = im.size
        widths = [48] if tiny else [w for w in WIDTHS if w < w0 * 0.95] + [min(w0, WIDTHS[-1])]
        out = []
        for w in sorted(set(widths)):
            rel = f'{IMG_DIR}/{base}-{w}.webp'
            dst = os.path.join(ROOT, rel)
            if not os.path.exists(dst):
                h = round(h0 * w / w0)
                img = im.convert('RGB') if im.mode not in ('RGB', 'RGBA') else im
                img.resize((w, h), Image.LANCZOS).save(dst, 'WEBP', quality=QUALITY, method=6)
            out.append((rel, w))
        return out


def class_before(s, pos):
    m = list(re.finditer(r'class="([^"]*)"', s[max(0, pos - 400):pos]))
    return m[-1].group(1) if m else ''


def do_images(s):
    first_slide = None

    def repl(m):
        nonlocal first_slide
        tag = m.group(0)
        src = re.search(r'\ssrc="\./([^"?]+\.(?:jpe?g|png|webp))"', tag)
        if not src or not os.path.exists(os.path.join(ROOT, src.group(1))):
            return tag
        own = re.search(r'class="([^"]*)"', tag)
        cls = (own.group(1) + ' ' if own else '') + class_before(s, m.start())
        if any(k in cls for k in SKIP_CLASSES):
            return tag
        sizes = next((v for k, v in SIZES if k in cls), DEFAULT_SIZES)
        vs = variants(src.group(1), tiny=(sizes == '14px'))
        srcset = ', '.join(f'./{p} {w}w' for p, w in vs)
        tag = re.sub(r'\s(srcset|sizes|fetchpriority|decoding)="[^"]*"', '', tag)
        extra = f' srcset="{srcset}" sizes="{sizes}" decoding="async"'
        if 'v2-slide' in cls:
            if first_slide is None:
                first_slide = (srcset, sizes)
                extra += ' fetchpriority="high"'
            else:
                # остальные кадры site.js подставит после загрузки страницы
                tag = tag.replace(' src="', ' data-src="', 1)
                extra = extra.replace(' srcset="', ' data-srcset="', 1)
        return tag[:-1].rstrip('/').rstrip() + extra + '>'

    s = re.sub(r'<img\s[^>]*>', repl, s)
    s = re.sub(r'<link rel="preload" as="image"[^>]*>\n?', '', s)
    if first_slide:
        link = (f'<link rel="preload" as="image" imagesrcset="{first_slide[0]}" '
                f'imagesizes="{first_slide[1]}" fetchpriority="high">\n')
        s = s.replace('<link rel="stylesheet" href="./assets/site.css', link + '<link rel="stylesheet" href="./assets/site.css', 1)
    return s


# ---------- шрифты ----------
FONT_SOURCES = [
    'https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&display=swap',
]
# Manrope (JEREBTSOV_main_files/css2) сюда не берём: файл без расширения GitHub Pages
# отдаёт не как CSS, браузер его не применяет, и подвал всегда шёл запасным шрифтом.
# Подключить Manrope — заметно поменяет подвал, это отдельное решение.


def build_fonts():
    css_path = os.path.join(ROOT, FONT_DIR, 'fonts.css')
    if os.path.exists(css_path):
        return
    os.makedirs(os.path.join(ROOT, FONT_DIR), exist_ok=True)
    out = []
    for srcname in FONT_SOURCES:
        if srcname.startswith('http'):
            req = urllib.request.Request(srcname, headers={'User-Agent': UA})
            css = urllib.request.urlopen(req).read().decode()
        else:
            css = open(os.path.join(ROOT, srcname), encoding='utf-8').read()

        def fetch(m):
            url = m.group(1)
            name = url.split('/s/', 1)[1].replace('/', '-')
            dst = os.path.join(ROOT, FONT_DIR, name)
            if not os.path.exists(dst):
                req = urllib.request.Request(url, headers={'User-Agent': UA})
                open(dst, 'wb').write(urllib.request.urlopen(req).read())
            return f'url({name})'
        out.append(re.sub(r'url\((https://fonts\.gstatic\.com/[^)]+)\)', fetch, css))
    open(css_path, 'w', encoding='utf-8').write('\n'.join(out))


def jost_cyr():
    css = open(os.path.join(ROOT, FONT_DIR, 'fonts.css'), encoding='utf-8').read()
    m = re.search(r"/\* cyrillic \*/\s*@font-face\s*\{[^}]*font-family: 'Jost'[^}]*url\(([^)]+)\)", css)
    return m.group(1) if m else None


def do_fonts(s):
    s = re.sub(r'<link rel="preconnect" href="https://fonts\.(?:googleapis|gstatic)\.com"[^>]*>\n?', '', s)
    s = re.sub(r'<link href="https://fonts\.googleapis\.com/css2\?family=Jost[^"]*" rel="stylesheet">\n?', '', s)
    s = re.sub(r'<link href="\./JEREBTSOV_main_files/css2" rel="stylesheet">\n?', '', s)
    s = re.sub(r'<link rel="preload" href="\./assets/fonts/[^>]*>\n?', '', s)
    s = re.sub(r'<link rel="stylesheet" href="\./assets/fonts/fonts\.css">\n?', '', s)
    f = jost_cyr()
    head = (f'<link rel="preload" href="./{FONT_DIR}/{f}" as="font" type="font/woff2" crossorigin>\n' if f else '')
    head += f'<link rel="stylesheet" href="./{FONT_DIR}/fonts.css">\n'
    return s.replace('<link rel="stylesheet" href="./assets/site.css', head + '<link rel="stylesheet" href="./assets/site.css', 1)


def do_scripts(s):
    return re.sub(r'<script src="(\./assets/(?:i18n-en|site)\.js[^"]*)"></script>',
                  r'<script src="\1" defer></script>', s)


def main():
    os.makedirs(os.path.join(ROOT, IMG_DIR), exist_ok=True)
    build_fonts()
    for page in sys.argv[1:] or PAGES:
        p = os.path.join(ROOT, page)
        s = open(p, encoding='utf-8').read()
        n = do_scripts(do_fonts(do_images(s)))
        if n != s:
            open(p, 'w', encoding='utf-8').write(n)
            print('optimized', page)


if __name__ == '__main__':
    main()
