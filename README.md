# Live Catch-Up

A browser extension that keeps YouTube live streams as close to real time as your internet connection allows. It learns how small a buffer your connection can safely run on, plays a touch faster (1.05x to 1.2x) until you're there, and shows your delay behind real time right next to the LIVE badge. When you fall far behind it catches up faster or jumps to live. When you rewind on purpose it leaves you alone.

Firefox 140 or later. Manifest V3, plain JavaScript, no build step, no dependencies. Interface in English, Japanese and Brazilian Portuguese. Not affiliated with YouTube or Google.

It is based on [YouTube Live Stream Latency Mitigator](https://github.com/yudai-tiny-developer/live-catch-up) by **yudai-tiny-developer**: the catch-up idea and the way it reads YouTube's player come from there. See [Credits and license](#credits-and-license).

> Not in a store yet.

## On the player

Next to **LIVE** there's a small status chip:

| Chip | Meaning |
| --- | --- |
| 🟢 `7.3s` | You're this far behind real time, and as close as your connection allows. |
| 🟠 `⏩ 1.10x · 9.1s` | Playing slightly faster to trim the delay. |
| 🟠 `⏩ 1.50x · ⏪ 28s` | You're 28 s behind the live edge and catching up. Hover to see when you'll be live. |
| 🔵 `⏪ 1:28` **⏩ Catch up** | You rewound, so it's waiting. Press **Catch up** when you're ready, or YouTube's LIVE badge to jump. |
| 🔴 `7.3s` | Your connection just stalled; it now keeps a bigger safety buffer. |
| ⚪ `7.3s` | Catch-up is off, or you picked your own speed in YouTube's menu. |

Hover the chip for the details. Click it, or the speedometer button next to YouTube's ⚙, for the settings. The extension's toolbar button opens them too.

## Settings

- **Mode**
  - **Auto** (default): uses Lowest delay, and if your connection keeps stalling it switches to Balanced for 30 minutes, then tries again. Each further switch lasts longer (60, then 90 minutes). A short message on the player says when it switches.
  - **Lowest delay**: trims the buffer down to what your connection can safely hold.
  - **Balanced**: only speeds up when you've fallen behind the live edge, and keeps YouTube's normal buffer. Fewer pauses on a shaky connection.
  - **Off**: normal speed, never jumps. The readouts still work.
- **Fastest catch-up speed**: 1.25x, **1.5x** (default), 2x or 3x. Only used when you're far behind; near live it stays gentle.
- **Jump to live if you fall far behind** (on, after 60 s). Not after you rewind on purpose or open a link to a specific time (`&t=`).
- **Show on the player**: the status chip, the buffer, the time you'll be live, and the elapsed time (click it to copy a link to that moment).
- **Advanced**: set the safety buffer by hand, set a custom top speed, see what's been learned, or forget it.

Changes apply at once in every YouTube tab, and in YouTube players embedded on other sites.

## How close to real time can it get?

Your delay is YouTube's own pipeline (encoding, upload, packaging: about 2 s) plus the buffer your player holds. The streamer picks a latency mode, which decides how the video is cut up:

| Stream's latency mode | Video arrives in chunks of | YouTube's own delay | With this extension |
| --- | --- | --- | --- |
| Normal (most streams) | 5 s | 16–20 s | **about 6.5–7.5 s** |
| Low latency | 2 s | roughly 5–10 s | about 3 s |
| Ultra-low latency | 1 s | roughly 2–5 s | about 2 s |

The first row was measured on real streams; the other two come from the simulation below. No viewer-side tool can bring a *normal* stream down to 2 s, because the next 5 seconds of video don't exist yet.

### How it fits your connection

Near the live edge the buffer climbs by a whole chunk each time one arrives, then drains until the next. Playback stalls when it drains to zero, so the extension watches the buffer's **low point**, just before the next chunk lands, and only speeds up while that is above a **safety margin**. The margin comes from two things:

- **Measured: how late chunks arrive.** It times every arrival over the last 10 minutes or so and never lets the margin drop below the worst lateness it saw plus 0.5 s. A shaky connection is noticed before it stalls. Until the first few chunks have been timed, it starts cautiously.
- **Learned: what actually happened.** While playback has never stalled, it tries 0.5 s less every smooth minute, down to 0.5 s. A stall adds 1 s back and makes it more cautious: smaller steps, further apart. This is remembered per kind of stream.

In the simulation (`node test/controller.test.js`: chunks with random network delay, 2 to 3 hours each), on a normal stream where YouTube's default sits about 18 s behind real time:

| Connection | Stalls | Behind real time |
| --- | --- | --- |
| Fast | 0 | 6.5 s |
| Jittery (chunks up to 3 s late) | 0 | 8.6 s |
| Very unstable (chunks up to 7 s late) | 0 | 12.3 s |
| Dropping out 10 s every 15 min, Lowest delay | 7 | 11.8 s |
| The same, Auto | 5 | 11.4 s |

## Install from source

1. Download or clone this repository.
2. In Firefox, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick `extension/manifest.json`.

Firefox removes temporary add-ons when it closes. A permanent install needs a build signed by Mozilla.

**Chrome and Edge** (121 or later): the manifest and code are written to work there too (`chrome://extensions` → Developer mode → **Load unpacked** → `extension/`), but nobody has tested it yet.

Don't run it together with the original extension: both would set the speed.

## Permissions

| Permission | Why |
| --- | --- |
| Your data on `www.youtube.com` and `www.youtube-nocookie.com` | To read the player's live numbers, set the video's speed, and add the chip and the settings. It runs on no other site. |
| `storage` | Your settings and the learned safety margins. |

Nothing is collected and nothing is sent to anyone: see [PRIVACY.md](PRIVACY.md).

## How it works

| File in `extension/` | What it does |
| --- | --- |
| `page.js` | Runs in the page's own world, the only place where YouTube's player methods exist. Reads the player's numbers when asked and jumps to live. Nothing else. |
| `player.js` | Asks `page.js`, and checks what comes back. |
| `catchup.js` | The loop, four times a second on a live stream and once a second otherwise: picks the speed, jumps, learns, draws the chip. |
| `controller.js` | The decisions: speed and safety margin. Pure functions, unit-tested. |
| `panel.js`, `content.css` | The player button and the settings panel. |
| `settings.js`, `platform.js` | Settings, their limits, and the browser's storage. |
| `ui.js`, `i18n.js` | DOM helpers and the interface text. |
| `main.js` | Start-up. |
| `background.js` | The toolbar button. |
| `options.html`, `.js`, `.css` | The same settings on a page of their own. |

The numbers come from the player's "Stats for nerds" and its progress state. The extension changes the `<video>` element's speed directly and leaves YouTube's own speed setting alone, which is how it tells your choice from its own. If YouTube changes those player methods, `page.js` is the file to fix.

## Tests

```sh
node test/controller.test.js
node test/run-ff.js
```

The first checks the speed decisions and simulates hours of streaming. The second needs Node 22 or later and Firefox (`--firefox <path>` if it isn't in the usual place): it installs a copy of the extension in a headless Firefox with a throwaway profile, never yours, opens a mock YouTube page and checks what the extension does. `--only speed`, `--only panel` and `--only pages` run one part.

To try the extension on a real stream, muted and signed out, and watch the delay go down:

```sh
node test/run-ff.js --live https://www.youtube.com/@NASA/live
```

To check the package as Mozilla does, and to build it into `dist/`:

```sh
npx web-ext@10.8.0 lint --source-dir extension
npx web-ext@10.8.0 build --source-dir extension --artifacts-dir dist --overwrite-dest
```

## Credits and license

Based on **YouTube Live Stream Latency Mitigator** (live-catch-up) by yudai-tiny-developer, <https://github.com/yudai-tiny-developer/live-catch-up>, dual-licensed under MIT and Apache-2.0.

This version is offered under the same terms: the MIT License ([LICENSE-MIT](LICENSE-MIT)) or the Apache License 2.0 ([LICENSE-APACHE](LICENSE-APACHE)), at your option. What was changed is in [NOTICE](NOTICE). The player button uses Google's Material "speed" icon (Apache-2.0).
