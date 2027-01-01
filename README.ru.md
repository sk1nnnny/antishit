<p align="center">
  <img src="assets/icons/128.png" width="80" height="80" alt="AntiShit" />
</p>

<h1 align="center">AntiShit</h1>

<p align="center">
  Расширение для фильтрации контента на YouTube. Форк <a href="https://github.com/amitbl/blocktube">BlockTube</a>.
</p>

<p align="center">
  <a href="README.md">English version</a>
</p>

<p align="center">
  <img src="docs/screenshots/card-1-settings.png" alt="Blocking and AI filters" width="100%" />
</p>
<p align="center">
  <img src="docs/screenshots/card-2-filters.png" alt="Rule groups and regex filters" width="100%" />
</p>
<p align="center">
  <img src="docs/screenshots/card-3-history.png" alt="Trigger history" width="100%" />
</p>
<p align="center">
  <img src="docs/screenshots/card-4-youtube.png" alt="Clean YouTube UI" width="100%" />
</p>

## Установка

1. Скачайте или склонируйте репозиторий.
2. Откройте `chrome://extensions/` в Chromium-браузере.
3. Включите **Режим разработчика**.
4. Нажмите **Загрузить распакованное расширение** и выберите корневую папку проекта.

## Синтаксис правил

- Одно правило на строку. Строки с `//` в начале считаются комментариями.
- Обычный текст ищется без учёта регистра. Для явных флагов используйте `/шаблон/флаги`.
- Каналы и ролики можно блокировать прямо из контекстного меню на YouTube.

## Лицензия

GPL-3.0. Основано на [amitbl/blocktube](https://github.com/amitbl/blocktube). Подробнее в [LICENSE](LICENSE).
