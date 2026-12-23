<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.svg">
  <img alt="Nearlive: YouTube live streams, close to real time. On a real stream the delay went from 19.2 to 9.1 seconds in 76 seconds." src="assets/hero-light.svg" width="100%">
</picture>

<br>

[![Latest release](https://img.shields.io/github/v/release/msevaroli/nearlive?style=flat-square&color=ff4d5e)](https://github.com/msevaroli/nearlive/releases/latest)
[![License: MIT or Apache-2.0](https://img.shields.io/badge/license-MIT%20or%20Apache--2.0-4a5596?style=flat-square)](#credits-and-license)
[![Firefox 140+](https://img.shields.io/badge/Firefox-140%2B-FF7139?style=flat-square&logo=firefoxbrowser&logoColor=white)](https://www.mozilla.org/firefox/)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4a5596?style=flat-square)](extension/manifest.json)
[![Data collected: none](https://img.shields.io/badge/data%20collected-none-2ea44f?style=flat-square)](PRIVACY.md)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f?style=flat-square)](#how-it-works)

**A Firefox extension that keeps YouTube live streams as close to real time as your connection allows.**

It shows your delay next to the LIVE badge, and trims it by playing slightly faster while there's buffer to spare.

<a href="#install"><img src="assets/btn-install.svg" alt="Install" height="40"></a>&nbsp;
<a href="#tutorial"><img src="assets/btn-tutorial.svg" alt="Tutorial" height="40"></a>&nbsp;
<a href="#settings"><img src="assets/btn-settings.svg" alt="Settings" height="40"></a>&nbsp;
<a href="#how-it-works"><img src="assets/btn-how.svg" alt="How it works" height="40"></a>&nbsp;
<a href="#troubleshooting"><img src="assets/btn-troubleshooting.svg" alt="Troubleshooting" height="40"></a>

</div>

<p align="center"><img src="assets/demo.gif" alt="A live stream opens 19 seconds behind; Nearlive plays slightly faster until the delay is about 11 seconds, waits when the viewer rewinds, and opens its settings on the player" width="90%"></p>
<p align="center"><sub>The real extension on a mock player with a drawn picture, sped up. The chart in the banner is from a real stream.</sub></p>

## Why

YouTube usually plays a live stream 15 to 20 seconds behind real time. Your friends shout about the goal before you see it, and by the time your chat message arrives the streamer has moved on.

Most of that delay is buffer: video that's already on your computer, waiting. You can watch faster to use it up, but if you use up too much, the stream stalls. Nearlive finds the point in between:

- **It learns your connection.** It times how late each piece of video arrives and keeps just enough buffer for that. If playback stalls, it backs off and remembers.
- **It's gentle.** Near live it plays at 1.05x to 1.2x. Higher speeds are only for when you're far behind.
- **It shows your delay.** A small status next to LIVE says how far behind real time you are and what it's doing.
- **It respects what you do.** Rewind, open a link to a moment, or pick your own speed in YouTube's menu, and it leaves you there.

Without it, the delay stays wherever it was when the stream loaded, and grows each time you pause or your connection hiccups.

## Install

You need **Firefox 140 or later** on a computer.

1. Open the [latest release](https://github.com/msevaroli/nearlive/releases/latest) and click the file that ends in **`.xpi`**.
2. If Firefox asks whether to add Nearlive, click **Continue to Installation** and then **Add**. If it downloads the file instead, drag it from your downloads into a Firefox window and click **Add**.
3. Reload any YouTube tabs you already had open.

The file is signed by Mozilla, so it stays installed after a restart. It isn't on addons.mozilla.org yet, so it doesn't update itself: to hear about new versions, click **Watch → Custom → Releases** at the top of this page. Installing a newer file over the old one keeps your settings.

> [!NOTE]
> Don't run it together with the [original extension](#credits-and-license): both would set the video's speed. If the old *Live Catch-Up* userscript is running on a page, Nearlive steps aside there.

To run it from source, or to try it in Chrome, see [Development](#development).

## Tutorial

**1. Open a live stream.** Any will do, for example [NASA](https://www.youtube.com/@NASA/live). Move the mouse over the player and look next to **LIVE**: that number is how many seconds you are behind real time.

<p align="center"><img src="store/screenshots/1-catching-up.png" alt="The status next to LIVE reads 1.40x, 14.2 s: Nearlive is catching up" width="80%"></p>

**2. Give it a minute.** The status shows the current speed while it catches up, and the delay goes down. When the dot turns green, you're as close as your connection allows. It keeps learning while you watch, so the delay can still shrink a little.

**3. Rewind whenever you want.** Nearlive notices, goes back to normal speed and waits. Press **Catch up** when you're ready, or YouTube's own LIVE badge to go straight back.

<p align="center"><img src="store/screenshots/4-rewound.png" alt="After a rewind the status reads 1:28 behind, with a Catch up button next to it" width="80%"></p>

**4. Open the settings if you want to change something.** Click the status, the speedometer button next to YouTube's ⚙, or the extension's toolbar button. The settings open on the player, in full screen too.

<p align="center"><img src="store/screenshots/3-settings.png" alt="The settings panel on the player: current delay, mode, fastest catch-up speed and jump to live" width="80%"></p>

### What the status says

| Status | Meaning |
| --- | --- |
| <img src="assets/chip-good.png" alt="Green dot, 7.3s" height="36"> | You're 7.3 s behind real time, as close as your connection allows. |
| <img src="assets/chip-busy.png" alt="Orange dot, 1.40x, 14.2s" height="36"> | Playing a bit faster to trim the delay. |
| <img src="assets/chip-dvr.png" alt="Orange dot, 1.50x, 28s back" height="36"> | You're 28 s behind the live edge and catching up. Hover to see when you'll be live. |
| <img src="assets/chip-hold.png" alt="Blue dot, 1:28 back, Catch up button" height="36"> | You rewound, so it's waiting for you to press **Catch up**. |
| <img src="assets/chip-stall.png" alt="Red dot, 7.3s" height="36"> | Your connection just stalled. It keeps a bigger buffer from now on. |
| <img src="assets/chip-off.png" alt="Grey dot, 7.3s" height="36"> | Catch-up is off, or you picked your own speed in YouTube's menu. |

Hover it for the details: buffer, speed and stalls.

### Recipes

| You want | Do this |
| --- | --- |
| The smallest delay, for chat or sports | Leave the mode on **Auto**, or pick **Lowest delay**. |
| No speed changes near live, on a shaky connection | Pick **Balanced**. |
| Only the delay readout | Pick **Off**. The status stays. |
| Music to sound normal | Pick **Balanced** or **Off**. The pitch is kept while speeding up, but the tempo isn't. |
| To never be moved to live | Turn off **Jump to live if you fall far behind**. |
| A link to this exact moment | Turn on **Elapsed time**, then click it on the player to copy the link. |

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| **Mode: Auto** | ✓ | Uses Lowest delay. If your connection keeps stalling, it switches to Balanced for 30 minutes and tries again; each further switch lasts longer (60, then 90 minutes). A short message on the player tells you when it switches. |
| **Mode: Lowest delay** | | Trims the buffer down to what your connection can safely hold. |
| **Mode: Balanced** | | Speeds up only when you've fallen behind the live edge, and keeps YouTube's normal buffer. |
| **Mode: Off** | | Normal speed, never jumps. The readouts still work. |
| **Fastest catch-up speed** | 1.5x | 1.25x, 1.5x, 2x or 3x. Used only when you're far behind. |
| **Jump to live if you fall far behind** | On, after 60 s | Goes straight to live instead of catching up for minutes. Not after you rewind or open a link with a time in it. |
| **Show on the player** | Status | The status, the buffer, the time you'll reach live, and the elapsed time. |
| **Advanced** | | Set the safety buffer or a custom top speed by hand, see what it has learned, or make it forget. |

Changes apply at once in every YouTube tab, and in YouTube players embedded on other sites. The interface is in English, Japanese and Brazilian Portuguese, and follows YouTube's language.

## How close to real time can it get?

Your delay is YouTube's own processing (about 2 s) plus the buffer your player holds. The streamer picks a latency mode, and that decides how the video is cut up:

| Stream's latency mode | Video arrives in pieces of | Usual delay on YouTube | With Nearlive |
| --- | --- | --- | --- |
| Normal (most streams) | 5 s | 16–20 s | **about 6.5–9 s** |
| Low latency | 2 s | roughly 5–10 s | about 3 s |
| Ultra-low latency | 1 s | roughly 2–5 s | about 2 s |

The first row was measured on real streams; the other two come from the simulation below. No extension can bring a *normal* stream down to 2 s, because the next 5 seconds of video don't exist yet.

## How it works

Four times a second, Nearlive reads the numbers behind YouTube's own "Stats for nerds" and decides how fast to play.

```mermaid
flowchart LR
    subgraph YT["YouTube page"]
        P["YouTube's player<br/>delay, buffer, position"]
        V["the video's speed"]
    end
    subgraph NL["Nearlive"]
        B["page.js<br/>reads the player"]
        C["catchup.js<br/>4 times a second"]
        D["controller.js<br/>decides the speed"]
        L[("what it learned<br/>on this computer")]
        U["status and settings<br/>on the player"]
    end
    P --> B --> C
    C <--> D
    C <--> L
    C -- "1.05x to 1.5x" --> V
    C --> U
```

Near the live edge the buffer jumps up each time a piece of video arrives, then drains until the next one. Playback stalls if it reaches zero. So Nearlive watches the buffer's **low point**, just before the next piece lands, and speeds up only while that stays above a **safety margin**. The margin comes from two things:

- **Measured: how late the pieces arrive.** It times every arrival over the last 10 minutes or so, and never lets the margin drop below the worst lateness it saw plus 0.5 s. A shaky connection is noticed before it stalls. Until the first few pieces have been timed, it starts cautiously.
- **Learned: what actually happened.** While playback has never stalled, it tries 0.5 s less every smooth minute, down to 0.5 s. A stall adds 1 s back and makes it more cautious: smaller steps, further apart. This is remembered per kind of stream.

In the simulation (`node test/controller.test.js`: pieces with random network delay, 2 to 3 hours each), on a normal stream where YouTube's default sits about 18 s behind real time:

| Connection | Stalls | Behind real time |
| --- | --- | --- |
| Fast | 0 | 6.5 s |
| Jittery (pieces up to 3 s late) | 0 | 8.6 s |
| Very unstable (pieces up to 7 s late) | 0 | 12.3 s |
| Dropping out 10 s every 15 min, Lowest delay | 7 | 11.8 s |
| The same, Auto | 5 | 11.4 s |

<details>
<summary><b>The files in <code>extension/</code></b></summary>

<br>

| File | What it does |
| --- | --- |
| `page.js` | Runs in the page's own world, the only place where YouTube's player methods exist. Reads the player's numbers when asked and jumps to live. Nothing else. |
| `player.js` | Asks `page.js`, and checks what comes back. |
| `catchup.js` | The loop: picks the speed, jumps, learns, draws the status. |
| `controller.js` | The decisions: speed and safety margin. Pure functions, unit-tested. |
| `panel.js`, `content.css` | The player button and the settings panel. |
| `settings.js`, `platform.js` | Settings, their limits, and the browser's storage. |
| `ui.js`, `i18n.js` | DOM helpers and the interface text. |
| `main.js` | Start-up. |
| `background.js` | The toolbar button. |
| `options.html`, `.js`, `.css` | The same settings on a page of their own. |

It changes the `<video>` element's speed directly and leaves YouTube's own speed setting alone, which is how it tells your choice from its own. If YouTube changes those player methods, `page.js` is the file to fix.

</details>

## Privacy and permissions

Nothing is collected and nothing is sent to anyone. There's no server, no analytics and no account. See [PRIVACY.md](PRIVACY.md).

| Permission | Why |
| --- | --- |
| Access to `www.youtube.com` and `www.youtube-nocookie.com` | To read the player's numbers, set the video's speed, and add the status and settings. On other sites it only runs inside embedded YouTube players. |
| `storage` | Your settings and what it learned about your connection, on this computer. |

## Troubleshooting

| Problem | What to do |
| --- | --- |
| No status next to LIVE | Reload the tab. Check that the video is live right now: ended streams and premieres that finished are normal videos. The status hides together with the player's controls, so move the mouse over the video. If it's still missing, open the settings and check **Status next to LIVE**. |
| It shows `--` | The stream is still loading, or paused before it started. The number comes when playback does. |
| It never gets below 7 s | Normal for a stream in normal latency mode: see [How close to real time can it get?](#how-close-to-real-time-can-it-get) |
| The stream stalls more than before | Leave it a few minutes: each stall makes it keep more buffer. If it goes on, pick **Balanced**. |
| It learned from a bad day | **Advanced → Forget what it learned.** |
| The speed never changes | Look at the status. A grey dot means catch-up is off, or that you picked a speed in YouTube's menu: set that back to Normal. |
| It stopped working everywhere | YouTube may have changed its player. [Open an issue](https://github.com/msevaroli/nearlive/issues) with your Firefox version and a link to the stream. |

<details>
<summary><b>Questions</b></summary>

<br>

**Does it skip parts of the stream?** Not while it catches up: you see everything, slightly faster. It skips only when it jumps to live after falling more than 60 s behind, and you can turn that off.

**Does it work in private windows?** After you allow it: `about:addons` → Nearlive → **Run in Private Windows** → **Allow**.

**Does it work with embedded players?** Yes, including `youtube-nocookie.com`.

**Does it change normal videos?** No. It does nothing unless the video is live.

**Twitch, Kick, or the YouTube app?** No, only YouTube in the browser.

**How do I remove it?** `about:addons` → Nearlive → **Remove**. That deletes everything it saved too.

</details>

## Development

Plain JavaScript, no build step and no dependencies.

```sh
git clone https://github.com/msevaroli/nearlive.git
```

**Run it from source in Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick `extension/manifest.json`. Firefox removes it when it closes.

**Chrome and Edge** (121 or later): the code is written to work there too (`chrome://extensions` → Developer mode → **Load unpacked** → `extension/`), but it hasn't been tested yet. Reports are welcome.

**Tests** need Node 22 or later, and Firefox for the second one:

```sh
node test/controller.test.js   # the speed decisions, and hours of simulated streaming
node test/run-ff.js            # the extension in a headless Firefox, on a mock YouTube page
```

The Firefox test uses a throwaway profile, never yours. `--only speed`, `--only panel` or `--only pages` runs one part, and `--firefox <path>` points to a Firefox in an unusual place. To watch it on a real stream, muted and signed out:

```sh
node test/run-ff.js --live https://www.youtube.com/@NASA/live
```

<details>
<summary><b>Packaging, signing and pictures</b></summary>

<br>

Check the package the way Mozilla does, and build it into `dist/`:

```sh
npx web-ext@10.8.0 lint --source-dir extension
npx web-ext@10.8.0 build --source-dir extension --artifacts-dir dist --overwrite-dest
```

`scripts/sign.ps1` has Mozilla sign it as an unlisted version with your own API key. An add-on ID belongs to one account, so set your own `browser_specific_settings.gecko.id` in `extension/manifest.json` first.

The pictures on this page come from the real extension on a mock player (`store/shots/page.html`):

```sh
node store/shots/run.js stills
node store/shots/run.js demo      # then: python store/shots/gif.py <the folder it prints>
```

</details>

Bug reports and pull requests are welcome.

## Credits and license

Nearlive is based on [YouTube Live Stream Latency Mitigator](https://github.com/yudai-tiny-developer/live-catch-up) (live-catch-up) by **yudai-tiny-developer**. The catch-up idea and the way it reads YouTube's player come from there. The speed control that learns from your connection and the settings on the player are new; [NOTICE](NOTICE) has the details.

Like the original, it's available under the [MIT License](LICENSE-MIT) or the [Apache License 2.0](LICENSE-APACHE), whichever you prefer. The player button uses Google's Material "speed" icon (Apache-2.0).

Not affiliated with YouTube, Google or Mozilla. YouTube is a trademark of Google LLC; Firefox is a trademark of the Mozilla Foundation.
