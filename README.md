# AntiShit

[Русская версия](README.ru.md)

Browser extension (Manifest V3) for filtering YouTube content. Based on [BlockTube](https://github.com/amitbl/blocktube) with reworked filtering logic and a Material Design 3 interface.

## What was changed compared to BlockTube

- **UI**: rebuilt options and popup pages with Material Design 3 (BeerCSS), dark/light themes, custom accent color, Russian and English localization.
- **Shorts filtering**: intercepts `reel_watch_sequence` and `reel_item_watch` responses to remove blocked Shorts before playback, auto-skips blocked active Shorts, and adds native context menu items (Block channel, Block video) in the Shorts player.
- **Subtitle filtering**: checks video and Shorts subtitles locally against regex rules (`Subtitle` tab, falls back to `Video title` rules if empty), shows matched timecodes with quotes in a banner, and can pause Shorts on match.
- **Comments blocking**: disables comments under regular videos and in Shorts panels with a per-video toggle to show/hide comments from the YouTube three-dot menu (watch page and Shorts) or the Shorts comments panel header.
- **AI content filters**: option to hide YouTube AI-generated video summaries and block videos/Shorts with YouTube's altered/synthetic content label.
- **Trigger history**: logs blocked videos and subtitle matches with filtering by rule/type and export (TXT, JSON, CSV).
- **Rule groups**: group and toggle sets of filter rules in the editor.
- **Debug mode**: fades matched cards and highlights matched words instead of hiding them, with console logging.
- **Cyrillic `\b` support**: regex word boundaries work with Cyrillic characters.
- **Manifest V3**: uses MV3 service worker and `world: "MAIN"` content scripts.

## Filter types

- Video title (regex)
- Channel name (regex)
- Video ID
- Channel ID / handle
- Comments (regex)
- Subtitles (regex)
- Video duration (min/max seconds, allow or block mode)
- Watched percentage threshold
- Custom JavaScript filter function
- Quick toggles: Shorts, Mixes, Trending, YouTube Movies, AI summaries, AI-labeled videos, comments

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions/` (or your Chromium-based browser's extensions page).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the project root directory.

## Filter syntax

- One rule per line.
- Lines starting with `//` are comments.
- Regular expressions are supported (case-insensitive by default; use `/pattern/flags` for explicit flags).
- Right-click or open the three-dot menu on any video, Short, or comment on YouTube to block a channel or video directly.

## License

GPL-3.0. See [LICENSE](LICENSE).
