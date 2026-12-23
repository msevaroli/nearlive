// Starts a throwaway Firefox and drives it over the remote debugging protocol. Used by test/run-ff.js.
// Never touches your own Firefox profile: everything lives in a temp folder, and only processes started with that
// folder are killed.
'use strict';
const fs = require('fs');
const net = require('net');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

// ---------------------------------------------------------------- remote debugging protocol
function freePort() {
  return new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
}
class RDP {
  static async connect(port, ms = 30000) {
    const end = Date.now() + ms;
    for (;;) {
      try { return await new RDP().open(port); } catch (err) { if (Date.now() > end) throw err; await new Promise((r) => setTimeout(r, 500)); }
    }
  }
  open(port) {
    return new Promise((resolve, reject) => {
      this.sock = net.connect(port, '127.0.0.1');
      this.buf = Buffer.alloc(0);
      this.waiting = [];
      this.evals = new Map(); // resultID -> resolve, or the result if it came first
      this.sock.once('error', reject);
      this.sock.on('data', (d) => this.onData(d));
      this.waiting.push({ from: 'root', resolve: () => resolve(this), reject });
    });
  }
  onData(d) {
    this.buf = Buffer.concat([this.buf, d]);
    for (;;) {
      const i = this.buf.indexOf(':');
      if (i < 0) return;
      const len = Number(this.buf.slice(0, i).toString());
      if (this.buf.length < i + 1 + len) return;
      const msg = JSON.parse(this.buf.slice(i + 1, i + 1 + len).toString());
      this.buf = this.buf.slice(i + 1 + len);
      if (msg.type === 'evaluationResult') {
        const f = this.evals.get(msg.resultID);
        if (typeof f === 'function') { this.evals.delete(msg.resultID); f(msg); } else this.evals.set(msg.resultID, msg);
        continue;
      }
      // Replies have no "type"; packets with one are events (except the greeting and errors).
      if (msg.type && !msg.error && !msg.applicationType) continue;
      const w = this.waiting.findIndex((x) => x.from === msg.from);
      if (w < 0) continue;
      const [x] = this.waiting.splice(w, 1);
      if (msg.error) x.reject(new Error(`${msg.from}: ${msg.error} ${msg.message || ''}`)); else x.resolve(msg);
    }
  }
  request(to, type, extra = {}) {
    return new Promise((resolve, reject) => {
      this.waiting.push({ from: to, resolve, reject });
      const s = Buffer.from(JSON.stringify({ to, type, ...extra }));
      this.sock.write(s.length + ':');
      this.sock.write(s);
    });
  }
  async installAddon(dir) {
    const root = await this.request('root', 'getRoot');
    return (await this.request(root.addonsActor, 'installTemporaryAddon', { addonPath: dir })).addon;
  }
  // Navigates the tab whose URL matches `which` (default: the selected one).
  async navigate(url, which = null) {
    const { tabs } = await this.request('root', 'listTabs');
    const tab = (which && tabs.find((t) => which.test(t.url || ''))) || tabs.find((t) => t.selected) || tabs[tabs.length - 1];
    const { frame } = await this.request(tab.actor, 'getTarget');
    await this.request(frame.actor, 'navigateTo', { url });
  }
  // Runs JS in the browser itself, with chrome privileges (what the Browser Toolbox does): focus, tabs.
  async chrome(text) {
    if (!this.console) {
      const { processDescriptor } = await this.request('root', 'getProcess', { id: 0 });
      const { process } = await this.request(processDescriptor.actor, 'getTarget');
      this.console = process.consoleActor;
    }
    const { resultID } = await this.request(this.console, 'evaluateJSAsync', { text });
    const msg = this.evals.get(resultID) || await new Promise((resolve) => this.evals.set(resultID, resolve));
    this.evals.delete(resultID);
    if (msg.exceptionMessage) throw new Error(msg.exceptionMessage);
    return msg.result;
  }
  // Runs JS in a page (the tab whose URL matches) and resolves with what its promise resolves to (a string).
  async inPage(which, text) {
    const { tabs } = await this.request('root', 'listTabs');
    const tab = tabs.find((t) => which.test(t.url || ''));
    if (!tab) throw new Error(`no tab at ${which}`);
    const { frame } = await this.request(tab.actor, 'getTarget');
    const run = async (js) => {
      const { resultID } = await this.request(frame.consoleActor, 'evaluateJSAsync', { text: js });
      const msg = this.evals.get(resultID) || await new Promise((resolve) => this.evals.set(resultID, resolve));
      this.evals.delete(resultID);
      if (msg.exceptionMessage) throw new Error(msg.exceptionMessage);
      return msg.result;
    };
    // (evaluateJSAsync doesn't wait for promises: leave the outcome on the window and look for it.)
    await run(`window.__out = null; (${text}).then((v) => { window.__out = 'ok:' + v; }, (e) => { window.__out = 'no:' + e; }); 0`);
    for (let i = 0; i < 50; i++) {
      const out = await run('window.__out');
      if (typeof out === 'string') { if (out.startsWith('no:')) throw new Error(out.slice(3)); return out.slice(3); }
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('no answer from the page');
  }
  // The tab's memory in MB, as about:memory splits it (DOM, style, JS objects and strings, other).
  async memory(which) {
    const { tabs } = await this.request('root', 'listTabs');
    const tab = tabs.find((t) => which.test(t.url || ''));
    if (!tab) return null;
    const { frame } = await this.request(tab.actor, 'getTarget');
    if (!frame.memoryActor) return null;
    try { await this.request(frame.memoryActor, 'forceGarbageCollection'); } catch {} // (what's kept, not what's left lying around)
    const m = await this.request(frame.memoryActor, 'measure');
    const mb = (x) => +((x || 0) / 1048576).toFixed(1);
    return { total: mb(m.total), dom: mb(m.domSize), style: mb(m.styleSize), js: mb((m.jsObjectsSize || 0) + (m.jsStringsSize || 0) + (m.jsOtherSize || 0)), other: mb(m.otherSize) };
  }
}

// ---------------------------------------------------------------- firefox
const PREFS = [
  ['devtools.debugger.remote-enabled', true], ['devtools.chrome.enabled', true], ['devtools.debugger.prompt-connection', false],
  ['browser.shell.checkDefaultBrowser', false], ['browser.aboutwelcome.enabled', false], ['datareporting.policy.dataSubmissionEnabled', false],
  ['toolkit.telemetry.reportingpolicy.firstRun', false], ['browser.startup.homepage_override.mstone', 'ignore'],
  ['startup.homepage_welcome_url', 'about:blank'], ['browser.startup.page', 0], ['app.update.disabledForTesting', true],
  ['extensions.autoDisableScopes', 0], ['xpinstall.signatures.required', false],
  ['browser.tabs.warnOnClose', false], ['browser.sessionstore.resume_from_crash', false],
  // Let the page take focus without the window being the OS's foreground window (Windows won't hand
  // a test window focus while you use something else).
  ['focusmanager.testmode', true], ['dom.disable_window_flip', false],
  ['media.volume_scale', '0.0'], ['media.autoplay.default', 0], ['media.autoplay.blocking_policy', 0], // videos play, silently
  // A window covered by other windows would count as hidden (no frames, throttled timers): the run must
  // not depend on what else is on screen.
  ['widget.windows.window_occlusion_tracking.enabled', false],
];

const DEFAULT_FIREFOX = process.platform === 'win32' ? 'C:\\Program Files\\Mozilla Firefox\\firefox.exe'
  : process.platform === 'darwin' ? '/Applications/Firefox.app/Contents/MacOS/firefox' : 'firefox';

class Firefox {
  // tmp: a temp folder of ours; the profile goes in it.
  constructor({ tmp, binary = process.env.FIREFOX || DEFAULT_FIREFOX, headed = false }) {
    Object.assign(this, { binary, headed, profile: path.join(tmp, 'ffprofile'), proc: null });
  }
  async start() {
    fs.mkdirSync(this.profile);
    fs.writeFileSync(path.join(this.profile, 'user.js'), PREFS.map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));
    const port = await freePort();
    // Headless by default: its window always counts as focused and visible, whatever else is on screen.
    const view = this.headed ? [] : ['-headless', '--window-size=1600,1000'];
    this.proc = spawn(this.binary, ['-no-remote', '-new-instance', '-wait-for-browser', ...view, '-profile', this.profile, '-start-debugger-server', String(port)], { stdio: 'ignore' });
    const failed = new Promise((_, reject) => this.proc.once('error', (e) => reject(new Error(`could not start Firefox (${this.binary}): ${e.message}`))));
    return Promise.race([RDP.connect(port), failed]);
  }
  kill() {
    if (this.proc && this.proc.exitCode == null) { try { this.proc.kill(); } catch {} }
    if (process.platform !== 'win32') return;
    // Only processes started with our throwaway profile.
    try {
      execFileSync('powershell.exe', ['-NoProfile', '-Command',
        `Get-CimInstance Win32_Process -Filter "Name='firefox.exe'" | Where-Object { $_.CommandLine -like '*${this.profile.replace(/'/g, "''")}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' });
    } catch {}
  }
}

module.exports = { Firefox, RDP };
