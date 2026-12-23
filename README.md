# Live Catch-Up (userscript)

Keeps YouTube live streams as close to real time as your internet connection allows. It learns how small a
buffer your connection can safely run on, plays a touch faster (1.05x–1.2x) until you're there, and shows
your delay behind real time right next to the LIVE badge. When you fall far behind it catches up faster or
jumps to live. When you rewind on purpose it leaves you alone.

This is a userscript port of **YouTube Live Stream Latency Mitigator** ("live-catch-up") by
**yudai-tiny-developer**: <https://github.com/yudai-tiny-developer/live-catch-up>. The catch-up idea and the
player integration come from that extension. This version runs in Violentmonkey (or Tampermonkey) instead
of being an add-on, so there's no add-on signing and no store updates to wait for.

## What you see on the player

Next to **LIVE** there's a small status chip:

| Chip | Meaning |
| --- | --- |
| 🟢 `7.3s` | You're this far behind real time, and as close as your connection allows. |
| 🟠 `⏩ 1.10x · 9.1s` | Playing slightly faster to trim the delay. |
| 🟠 `⏩ 1.50x · ⏪ 28s` | You're 28 s behind the live edge and catching up. Hover to see when you'll be live. |
| 🔵 `⏪ 1:28` **⏩ Catch up** | You rewound, so it's waiting. Press **Catch up** when you're ready (or YouTube's LIVE badge to jump). |
| 🔴 `7.3s` | Your connection just stalled; it now keeps a bigger safety buffer. |
| ⚪ `7.3s` | Catch-up is off (or you picked your own speed in YouTube's menu). |

Hover the chip for the details (buffer, its low point, safety margin, speed, stalls). Click it, or the speedometer button
next to YouTube's ⚙, for the panel.

## The panel

The everyday controls are at the top, so one click does it:

- **Status**: your delay in big numbers, what's happening in one sentence, and **Go live now** /
  **Catch up** buttons when they apply.
- **Mode** (Auto unless you pick another; your pick always wins):
  - **Auto** (default, recommended): runs Lowest delay, and if your connection keeps stalling anyway
    (sudden drop-outs it couldn't see coming) it switches to Balanced for 30 minutes, then tries Lowest
    delay again. Each further switch lasts longer (60, then 90 minutes). The panel shows which one it's
    using right now, and a short message on the player tells you when it switches.
  - **Lowest delay**: trims the buffer down to what your connection can safely hold, to get as close to
    real time as possible.
  - **Balanced**: only speeds up when you've fallen behind the live edge, and keeps YouTube's normal
    buffer. Fewer pauses on a shaky connection.
  - **Off**: normal speed, never jumps. The readouts still work.
- **Fastest catch-up speed**: 1.25x / **1.5x** (default) / 2x / 3x. Near live it always stays gentle
  (1.05x–1.2x). The top speed is only used when you're far behind.
- **Jump to live if you fall far behind** (on, after 60 s by default). It doesn't fire after you rewind on
  purpose or open a link to a specific time (`&t=`).
- **Show on the player**: the status chip (on), plus optional buffer, "live at" time and elapsed time
  (click the elapsed time to copy a link to that moment).
- **Advanced** (folded away): turn the learning off and set the safety buffer by hand, set a custom top
  speed, see what's been learned, or forget it.

Everything applies at once and in every YouTube tab. The Violentmonkey toolbar menu also has **Settings**
and **Turn catch-up on/off** on any YouTube page.

## How close to real time can it get?

Your delay behind real time is YouTube's own pipeline (encoding, upload, packaging: about 2 s) plus the
buffer your player holds. The streamer picks a latency mode, and that decides how the video is cut up:

| Stream's latency mode (set by the streamer) | Video arrives in chunks of | YouTube's own delay | With Live Catch-Up |
| --- | --- | --- | --- |
| Normal (most streams) | 5 s | 16–20 s | **about 6.5–7.5 s** |
| Low latency | 2 s | roughly 5–10 s | about 3 s |
| Ultra-low latency (the "2 s" streams) | 1 s | roughly 2–5 s | about 2 s |

Measured on a real normal-latency stream: it went from 16.5 s to 7.3–7.6 s behind real time within about a
minute, with no stalls, and kept lowering its safety margin from there. The low- and ultra-low-latency rows
come from the simulation below. Ultra-low-latency streams are already about as close as YouTube allows, so
there's little left to gain there. A *normal* stream can't be brought down to 2 s by any viewer-side tool:
the next 5 seconds of video simply don't exist yet. Only the streamer can switch the stream to low latency.

### How it fits your connection

Near the live edge the buffer climbs by a whole chunk each time one arrives, then drains until the next.
Playback stalls when it drains to zero, so the script watches the buffer's **low point** (just before the
next chunk lands) and only speeds up while that low point is above a **safety margin**. The margin comes
from two things:

- **Measured: how late chunks arrive on your connection.** At the live edge a chunk should land every 5 s
  (normal streams). The script times every arrival over the last ~10 minutes and never lets the margin
  drop below the worst lateness it saw plus 0.5 s. So a shaky connection is detected *before* it stalls.
  Until the first few chunks have been timed (about 15 s), it starts cautiously at 3 s.
- **Learned: what actually happened.** While it has never stalled, it tries 0.5 s less every smooth minute
  (a good connection reaches its best in a few minutes), down to 0.5 s. A stall adds 1 s back and makes it
  more cautious: from then on 0.1 s steps, and the wait between steps doubles (2, 4 … up to 32 minutes)
  until it has gone below the level that stalled without stalling again. This is remembered per kind of
  stream, across visits and tabs.

In the simulation (`node test/controller.test.js`: video delivered in chunks, random network delay, 3 hours
each), on a normal stream where YouTube's default sits about 18 s behind real time:

| Connection | Stalls | Behind real time |
| --- | --- | --- |
| Fast | 0 | 6.5 s |
| Jittery (chunks up to 3 s late) | 0 | 8.6 s |
| Very unstable (chunks up to 7 s late) | 0 | 12.3 s |
| Wi-Fi dropping out 10 s every 15 min: Lowest delay | 7 | 11.8 s |
| The same with Auto | 5 (none during its Balanced phases) | 11.4 s |

## Install (Violentmonkey on Firefox)

1. Install **Violentmonkey** from addons.mozilla.org (Tampermonkey works too).
2. In this folder, start a small local web server (Firefox doesn't let add-ons read local files):

   ```powershell
   python -m http.server 8765 --bind 127.0.0.1
   ```

3. Open <http://127.0.0.1:8765/live-catch-up.user.js>. Violentmonkey shows its install page: click
   **Confirm installation** (or **Reinstall** to update an older version). Check the version number on
   that page, and at the bottom right of the settings panel afterwards.
4. Reload any YouTube tab that was already open. You can stop the server afterwards (Ctrl+C).

Updating from 2.0 or 2.1: your settings go back to the new defaults once, because the old switches (on/off,
aggressive mode, threshold) and the old buffer setting don't carry over to how it works now. From 2.2,
only the mode moves from Lowest delay to Auto (a mode you picked yourself stays).

## What's better than the original extension

- **Auto mode** that picks between lowest delay and safety by itself, and says when it switches.
- **Adaptive lowest-latency mode** instead of a fixed speed and a fixed buffer threshold: gentle speed
  proportional to the spare buffer, steering by the buffer's low point (where stalls actually happen), a
  safety margin from measured chunk arrivals and learned from real stalls, and immediate slow-down when the connection stalls. On a normal
  stream that is about 7 s behind real time instead of 16–20 s. The original's aggressive mode ran at a fixed speed down to a fixed threshold, and
  never learned from stalls.
- **Never speeds up without buffer to spend**, even when behind live, so catching up doesn't cause stalls.
- **Faster when far behind, gentle when close**: top speed until the last 20 s, then easing off (10 s
  behind = 1.25x), and 1.05x–1.2x at the live edge, instead of one speed for everything.
- **Respects what you're doing**: rewinding on purpose or opening a link to a time pauses catch-up and
  jump-to-live until you press Catch up or reach live. Picking your own speed in YouTube's menu is left
  alone, and the chip says so.
- **One readable status chip** with colour and plain-language tooltips, instead of five raw numbers.
- **Controls on the player**: the chip and a player button open an in-player panel (works in full screen)
  with mode, speed, Go live and Catch up at the top. Plus toolbar menu commands.
- **Fixes**: the speed resets when you leave a live stream for a regular video; the controls re-attach if
  YouTube rebuilds its control bar; settings are range-checked; the "live at" estimate resets per video.
- **Lighter when idle**: on regular videos it checks for a live stream once a second instead of reading
  "Stats for nerds" four times a second.
- **Accessible**: labelled switches and radio buttons, visible keyboard focus, and typing in the panel never
  triggers YouTube's shortcuts.

## Development

Source lives in `src/`; `live-catch-up.user.js` is generated from it. Don't edit the generated file.

| File | What it does |
| --- | --- |
| `src/platform.js` | GM_* wrappers: storage and cross-tab sync, styles, clipboard, menu, the page's window |
| `src/i18n.js` | Interface text in English, Japanese and Brazilian Portuguese |
| `src/settings.js` | Settings, defaults, limits, migration, and the learned buffers |
| `src/controller.js` | The decisions: speed and safety-buffer learning (pure functions, unit-tested) |
| `src/ui.js` | DOM helpers, icons, toast, time formatting |
| `src/catchup.js` | The loop: reads the player, applies the speed, jumps, learns, draws the chip |
| `src/panel.js` | The player button and the settings panel |
| `src/main.js` | Start-up, menu commands, frame filtering, YouTube's in-page navigation |
| `src/style.css` | Styles, inlined into the userscript by the build |

```powershell
node build.js
```

```powershell
node build.js --watch
```

The first builds once, the second rebuilds on every change in `src/`. Bump `VERSION` in `build.js` when you
change something: managers only install an update with a higher `@version`.

```powershell
node test/controller.test.js
```

That checks the speed decisions and simulates the learning on fast and slow connections.

**Live editing with Violentmonkey:** run `node build.js --watch` and the `python -m http.server` from above,
open <http://127.0.0.1:8765/live-catch-up.user.js>, and tick **Track external edits** on the install page
before confirming. Keep that install tab open: Violentmonkey re-reads the file whenever the build rewrites
it, so a reload of the YouTube tab picks up your change.

**Self-updating installs:** build with an address the script can update from (for example a raw GitHub or
Gist link where you publish `live-catch-up.user.js`):

```powershell
node build.js --update-url https://example.com/live-catch-up.user.js
```

That adds `@updateURL`/`@downloadURL` to the header, and Violentmonkey checks it for newer versions.

**Testing without a manager:** `node test/make-bundle.js` writes `test/bundle.js`, the script wrapped with a
stand-in for the GM_* functions (`test/gm-shim.js`). Paste it into the DevTools console on a YouTube live
stream. `window.__lcuTest` then exposes the menu commands (`__lcuTest.menu`), the last clipboard write, and
`__lcuTest.remoteSet(key, value)` to fake a settings change from another tab.

### How it works, briefly

Four times a second (once a second when the video isn't live) it reads YouTube's own player numbers: "Stats
for nerds" (`getStatsForNerds`: live latency and buffer health) and `getProgressState` (where you are, where
the live edge is). These methods live on `#movie_player` in the page's JS world, which is why the header has
`@inject-into auto` / `@sandbox JavaScript`. If Violentmonkey falls back to its Firefox content sandbox, the
script reaches them through `unsafeWindow`. It changes the `<video>` element's `playbackRate` directly and
leaves YouTube's own speed setting alone, which is how it tells your speed choice apart from its own. Stalls
are the `<video>`'s `waiting` events during playback (not right after a seek).

The header has no `@noframes`, so like the original (`all_frames`) it also runs in YouTube players embedded
on other sites (`/embed/`, including youtube-nocookie.com). It skips the live chat and YouTube's other
helper frames.

## Credits and license

Original extension: **YouTube Live Stream Latency Mitigator** by yudai-tiny-developer,
<https://github.com/yudai-tiny-developer/live-catch-up>, dual-licensed under MIT and Apache-2.0.

This port is offered under the same terms: either the MIT License ([LICENSE-MIT](LICENSE-MIT)) or the Apache
License 2.0 ([LICENSE-APACHE](LICENSE-APACHE)), at your option. Changes from the original: rewritten as a
single userscript (GM_* storage instead of `chrome.storage`, an in-player settings panel and menu commands
instead of the popup and options page), with the adaptive catch-up and the other changes listed above. The
player button uses Google's Material "speed" icon (Apache-2.0).
