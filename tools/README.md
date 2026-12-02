# Сборка тестового сайта

Запуск из корня репозитория:

1. `python3 tools/gen.py` — каталог, страницы коллекций (`JEREBTSOV_col_*.html`) и «Проекты» из данных в начале файла.
2. `python3 tools/inject.py` — красный логотип и фавикон, `assets/site.css`, `assets/site.js`, словарь EN, локальные ссылки, видео с jerebtsov.ru.
3. `python3 tools/build_i18n.py assets/i18n-en.js` — английские тексты из `tools/en_*.tsv` (строка: русский текст, табуляция, английский).

Переключатель RU/EN работает в браузере: `assets/site.js` заменяет русские строки по словарю, язык хранится в `?lang=en` и в localStorage.
