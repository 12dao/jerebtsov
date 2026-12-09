#!/usr/bin/env python3
"""Страница стилей JEREBTSOV_styles.html — технический гайд сайта.

Все образцы на ней собраны из тех же классов assets/site.css и тех же блоков
tools/parts.py, что и остальные страницы. Поэтому правка в site.css (переменные
--jx-fs-*, --jx-t*, кнопки, цвета) сразу видна и здесь, и на всём сайте.
Собирается из inject.py (до общих правок), отдельно запускать не нужно.
"""
import html
from parts import entry_html, phones_html, CONTACTS

PAGE = 'JEREBTSOV_styles.html'

ARR = ('<svg class="jx-arr__i" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">'
       '<path d="M0 5h20.5M16.5 1l4 4-4 4"/></svg>')
L = '<svg viewBox="0 0 22 70" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M21 1 2 35l19 34"/></svg>'
R = '<svg viewBox="0 0 22 70" fill="none" stroke="currentColor" stroke-width="1.1"><path d="m1 1 19 34L1 69"/></svg>'
PL = '<svg class="info-pager__arr" viewBox="0 0 22 70" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="M21 1 2 35l19 34"/></svg>'
PR = '<svg class="info-pager__arr" viewBox="0 0 22 70" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="m1 1 19 34L1 69"/></svg>'

def row(name, var, sample):
    return ('<div class="sg-row"><div class="sg-meta"><span class="jx-cap">%s</span><code data-css="%s"></code></div>'
            '<div class="sg-sample">%s</div></div>') % (name, var, sample)

def sec(n, title, body, note=''):
    return ('<section class="sg-sec" id="s%d"><div class="sg-head"><span class="jx-cap">%02d</span><h2 class="jx-t2">%s</h2></div>%s%s</section>'
            % (n, n, title, ('<p class="jx-text sg-note">%s</p>' % note) if note else '', body))

def build():
    secs = []
    secs.append(sec(1, 'Размеры шрифта',
        ''.join('<div class="sg-size"><span class="sg-size__n" style="font-size:var(%s)">Аа</span><span class="jx-cap">%s</span><code data-css="%s"></code><span class="jx-text">%s</span></div>'
                % (v, n, v, d) for v, n, d in [
                    ('--jx-fs-1', 'Размер 1', 'заголовки разделов, название работы'),
                    ('--jx-fs-2', 'Размер 2', 'подзаголовки, вопросы, цитаты, телефоны'),
                    ('--jx-fs-3', 'Размер 3', 'основной текст, боковое меню, подвал'),
                    ('--jx-fs-4', 'Размер 4', 'меню, подписи, крошки, кнопки, ссылки')]),
        'Четыре размера на весь сайт. Меняются только здесь, в переменных assets/site.css.'))
    secs.append(sec(2, 'Начертания',
        row('Заголовок раздела · jx-t1', '--jx-t1', '<h3 class="jx-t1">Концепция</h3>') +
        row('Заголовок блока · jx-t2', '--jx-t2', '<h3 class="jx-t2">Варианты рисунка</h3>') +
        row('Подзаголовок, вопрос · jx-t3', '--jx-t3', '<p class="jx-t3">Сколько стоят панели?</p>') +
        row('Текст · jx-text', '--jx-text', '<p class="jx-text">Натуральный шпон ценных пород дерева, рельеф и металлические вставки. Каждая панель — в единственном экземпляре.</p>') +
        row('Подпись капсом · jx-cap', '--jx-cap', '<span class="jx-cap">Шпон американского ореха</span>'),
        'В одном блоке — не больше трёх начертаний: заголовок, подпись капсом, текст.'))
    secs.append(sec(3, 'Цвета',
        '<div class="sg-colors">%s</div>' % ''.join(
            '<div class="sg-color"><span class="sg-color__sw" style="background:var(%s)"></span><span class="jx-cap">%s</span><code data-css="%s"></code></div>' % (v, n, v)
            for v, n in [('--jx-ink', 'Текст'), ('--jx-mute', 'Второстепенный'), ('--jx-faint', 'Бледный'), ('--jx-line', 'Линии'),
                         ('--jx-bg', 'Фон страниц'), ('--jx-card', 'Фон картинок'), ('--jx-pale', 'Светлый'), ('--jx-bronze', 'Бронза')])))
    secs.append(sec(4, 'Меню и переключатели',
        row('Пункт меню · обычный / текущий', '', '<nav class="jx-top__nav sg-nav"><ul><li><a href="#s4">Каталог</a></li><li><a class="active" href="#s4">Проекты</a></li><li><a href="#s4">Информация</a></li></ul></nav>') +
        row('Язык · RU / EN', '', '<div class="jx-top__sw"><div class="jx-sw jx-lang"><a class="is-on" href="#s4">RU</a><a href="#s4">EN</a></div></div>') +
        row('Варианты вёрстки (служебный)', '', '<div class="jx-vsw"><button type="button" class="is-on">V1</button><button type="button">V2</button><button type="button">V3</button></div>') +
        row('Хлебные крошки', '', '<nav class="jx-crumbs sg-crumbs"><a href="#s4">Главная</a><span>/</span><a href="#s4">Каталог</a><span>/</span><span>Horses</span></nav>') +
        row('Боковое меню', '', '<nav class="info-side__nav sg-side"><a class="info-side__item info-side__item--active" href="#s4"><span class="info-side__text">О нас</span></a><a class="info-side__item" href="#s4"><span class="info-side__text">Сотрудничество</span></a><a class="info-side__item" href="#s4"><span class="info-side__text">Сервис</span></a></nav>'),
        'Меню — одно на все страницы (tools/inject.py → header_html). Подчёркивание расходится из центра.'))
    secs.append(sec(5, 'Кнопки и ссылки',
        row('Кнопка · обычная', '--jx-btn-h', '<a class="jx-btn" href="#s5">Связаться с нами</a>') +
        row('Кнопка · наведение', '', '<a class="jx-btn sg-hover" href="#s5">Связаться с нами</a>') +
        row('Кнопка на тёмном · обычная / наведение', '', '<div class="sg-dark"><a class="jx-btn jx-btn--light" href="#s5">Связаться с нами</a><a class="jx-btn jx-btn--light sg-hover" href="#s5">Связаться с нами</a></div>') +
        row('Ссылка со стрелкой · обычная / наведение', '', '<a class="jx-arr" href="#s5"><span>Смотреть в каталоге</span>%s</a><a class="jx-arr sg-hover" href="#s5"><span>Смотреть в каталоге</span>%s</a>' % (ARR, ARR)) +
        row('Стрелки слайдера · обычная / наведение', '', '<div class="sg-arrows"><button type="button" class="v2-arrow sg-arrow">%s</button><button type="button" class="v2-arrow sg-arrow sg-hover">%s</button></div>' % (L, R)) +
        row('Соседние разделы, «назад»', '', '<nav class="info-pager sg-pager"><a class="info-pager__link info-pager__link--prev" href="#s5">%s<span class="info-pager__txt"><span class="info-pager__dir">Предыдущий раздел</span><span class="info-pager__name">Сервис</span></span></a>'
            '<a class="info-pager__link info-pager__link--next" href="#s5"><span class="info-pager__txt"><span class="info-pager__dir">Следующий раздел</span><span class="info-pager__name">Возврат</span></span>%s</a></nav>' % (PL, PR)),
        'Кнопка-«таблетка» — только для действий (связаться, заказать, обсудить). Переходы — ссылка со стрелкой.'))
    secs.append(sec(6, 'Контакты',
        row('Телефоны и кнопка', '', '<div class="sg-contacts">%s<a class="jx-btn" href="./JEREBTSOV_contact.html">Связаться с нами</a></div>' % phones_html('jx-phone')),
        'Один список для подвала, страницы «Контакты» и этого гайда — tools/parts.py (CONTACTS). Личную почту на сайте не показываем.'))
    secs.append(sec(7, 'Вход в каталог', entry_html(False),
        'Тот же блок, что на главной и в «Каталоге». V1 — книги, V2 — круги; выбор запоминается и действует на обеих страницах.'))
    secs.append(sec(8, 'Узоры и рамки',
        '<div class="sg-patterns">'
        '<figure><span class="sg-pat sg-pat--foot"></span><figcaption class="jx-cap">Подвал: шахматка, клетка 72 px</figcaption></figure>'
        '<figure><span class="sg-pat sg-pat--mark"><span class="jx-foot__mark"><i></i><i></i></span></span><figcaption class="jx-cap">Фирменные квадратики</figcaption></figure>'
        '<figure><span class="sg-pat sg-pat--frame"><img src="./JEREBTSOV_main_files/hero-05.jpg" alt="" loading="lazy"></span><figcaption class="jx-cap">Рамка картинки 1 px</figcaption></figure>'
        '</div>'))
    secs.append(sec(9, 'Вопрос и ответ',
        '<div class="jx-faq sg-faq"><div class="faq-v2__item faq-v2__item--open"><button type="button" class="faq-v2__question"><span class="faq-v2__question-text">Как заказать?</span></button>'
        '<div class="faq-v2__answer" style="max-height:none"><div class="faq-v2__answer-inner"><p>Пришлите размеры помещения, город и дизайн, который вы хотите.</p></div></div></div></div>',
        'Вопрос — подзаголовок (размер 2), ответ — текст (размер 3). Заголовок раздела всегда крупнее вопроса.'))

    toc = ''.join('<a href="#s%d">%s</a>' % (k + 1, t) for k, t in enumerate(
        ['Размеры', 'Начертания', 'Цвета', 'Меню', 'Кнопки', 'Контакты', 'Каталог', 'Узоры', 'FAQ']))
    return '''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>Стили — JEREBTSOV</title>
<link rel="icon" type="image/svg+xml" href="./assets/favicon-red.svg">
<style>
* { box-sizing: border-box; }
html, body { margin: 0; }
body { color: var(--jx-ink); font: var(--jx-text); -webkit-font-smoothing: antialiased; }
.sg { max-width: 1152px; margin: 0 auto; padding: 0 16px 96px; }
.sg-intro { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px; align-items: end; padding: 24px 0 40px; border-bottom: 1px solid var(--jx-line); }
.sg-intro .jx-text { max-width: 40em; margin-top: 14px; }
.sg-toc { display: flex; flex-wrap: wrap; gap: 8px 20px; }
.sg-toc a { font: var(--jx-cap); letter-spacing: var(--jx-cap-ls); text-transform: uppercase; color: var(--jx-mute); text-decoration: none; }
.sg-toc a:hover { color: var(--jx-ink); }
.sg-sec { padding: 56px 0; border-bottom: 1px solid var(--jx-line); scroll-margin-top: 16px; }
.sg-head { display: flex; align-items: baseline; gap: 16px; margin-bottom: 18px; }
.sg-note { max-width: 44em; margin: 0 0 28px; color: var(--jx-mute); }
.sg-row { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 24px; align-items: center; padding: 18px 0; border-top: 1px solid var(--jx-line); }
.sg-meta { display: flex; flex-direction: column; gap: 4px; }
.sg-sample { display: flex; flex-wrap: wrap; align-items: center; gap: 24px; min-width: 0; }
code { font: 400 10px/1.4 ui-monospace, Menlo, Consolas, monospace; color: var(--jx-faint); }
code:empty { display: none; }
.sg-size { display: grid; grid-template-columns: 120px 120px 160px minmax(0, 1fr); gap: 16px; align-items: baseline; padding: 16px 0; border-top: 1px solid var(--jx-line); }
.sg-size__n { font-family: var(--jx-sans); font-weight: 300; line-height: 1; }
.sg-colors { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px 16px; }
.sg-color { display: flex; flex-direction: column; gap: 6px; }
.sg-color__sw { display: block; height: 72px; border: 1px solid var(--jx-line); }
.sg-nav { border: 0; padding: 0; }
.sg-nav ul { justify-content: flex-start; }
.sg-crumbs { padding: 0 !important; margin: 0 !important; }
.sg-side { display: flex; flex-direction: column; }
.sg-dark { display: flex; flex-wrap: wrap; gap: 16px; padding: 24px; background: #141414; }
.sg-arrows { display: flex; gap: 24px; }
.sg-arrow { position: relative !important; top: auto !important; transform: none !important; left: auto !important; right: auto !important; height: 80px !important; color: #8f8a83; }
.sg-arrow svg { width: 22px; height: 70px; }
.sg-pager { width: 100%; margin: 0 !important; padding: 0 !important; border: 0 !important; }
.sg-contacts { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.sg-contacts .jx-btn { margin-top: 14px; }
.sg-patterns { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
.sg-patterns figure { margin: 0; display: flex; flex-direction: column; gap: 10px; }
.sg-pat { position: relative; display: block; height: 220px; }
.sg-pat--foot { background-color: #141414; background-image: linear-gradient(45deg, rgba(85,69,58,.09) 25%, transparent 25%, transparent 75%, rgba(85,69,58,.09) 75%), linear-gradient(45deg, rgba(85,69,58,.09) 25%, transparent 25%, transparent 75%, rgba(85,69,58,.09) 75%); background-size: 144px 144px; background-position: 0 0, 72px 72px; }
.sg-pat--mark { display: flex; align-items: center; justify-content: center; background: #141414; }
.sg-pat--mark .jx-foot__mark { position: relative; }
.sg-pat--frame { padding: 12px; border: 1px solid var(--jx-line); }
.sg-pat--frame img { display: block; width: 100%; height: 100%; object-fit: cover; }
.sg-faq .faq-v2__question { cursor: default; }
/* принудительное «наведение» для образцов — те же значения, что у :hover в site.css */
.jx-btn.sg-hover { background: transparent; color: #1a1a1a !important; }
.jx-btn--light.sg-hover { background: #e9e4dd !important; border-color: #e9e4dd !important; }
.jx-arr.sg-hover { color: var(--jx-ink); }
.jx-arr.sg-hover .jx-arr__i { transform: translateX(4px); }
.sg-arrow.sg-hover { color: var(--jx-ink); transform: translateX(4px) !important; }
@media (max-width: 760px) {
  .sg-intro, .sg-row { grid-template-columns: 1fr; }
  .sg-size { grid-template-columns: 70px 1fr; }
  .sg-size code, .sg-size .jx-text { grid-column: 2; }
  .sg-colors { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sg-patterns { grid-template-columns: 1fr; }
}
</style>
</head>
<body>
<header class="jx-top"></header>
<main class="sg">
<nav class="jx-crumbs" aria-label="Хлебные крошки"><a href="./index.html">Главная</a><span aria-hidden="true">/</span><a href="./mockups.html">Макеты</a><span aria-hidden="true">/</span><span>Стили</span></nav>
<div class="sg-intro"><div><h1 class="jx-t1">Стили сайта</h1><p class="jx-text">Исходная страница, от которой верстаются все элементы сайта. Образцы ниже собраны из тех же стилей, что и страницы, поэтому любая правка в assets/site.css видна здесь и сразу на всём сайте.</p></div>
<nav class="sg-toc" aria-label="Разделы гайда">@@TOC@@</nav></div>
@@SECS@@
</main>
<footer></footer>
<script>
/* подписи переменных: показываем их текущее значение прямо из site.css */
document.querySelectorAll('code[data-css]').forEach(function (c) {
  var v = c.getAttribute('data-css'); if (!v) return;
  var val = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  c.textContent = v + (val ? ': ' + val.replace(/\\s+/g, ' ') : '');
});
</script>
</body>
</html>
'''.replace('@@TOC@@', toc).replace('@@SECS@@', '\n'.join(secs))

if __name__ == '__main__':
    open(PAGE, 'w', encoding='utf-8').write(build())
