<p align="center">
<img src="assets/icons/128.png" width="80" height="80" alt="AntiShit" />
</p>

<h1 align="center">AntiShit</h1>

<p align="center">
YouTube content filter extension. Fork of <a href="https://github.com/amitbl/blocktube">BlockTube</a>.
</p>

<p align="center">
<a href="README.ru.md">Русская версия</a>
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

## Install

1. Download or clone this repository.

2. Open `chrome://extensions/` in a Chromium-based browser.

3. Enable **Developer mode**.

4. Click **Load unpacked** and select the project root folder.

## Filter syntax

* One rule per line. Lines starting with `//` are comments.

* Plain text matches case-insensitively. Use `/pattern/flags` for explicit regex flags.

* Block channels or videos directly from the YouTube context menu.

## License

GPL-3.0. Based on [amitbl/blocktube](https://github.com/amitbl/blocktube). See [LICENSE](LICENSE).