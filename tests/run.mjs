import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SHOT_DIR = process.argv[2] || null;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function startServer() {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
    const filePath = path.join(ROOT, rel);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

function runStaticChecks() {
  const files = ['index.html', 'version.json', 'css/style.css', 'js/version-history.js', 'js/icons.js', 'js/data.js', 'js/app.js'];
  for (const f of files) {
    const content = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const matches = content.match(/\p{Extended_Pictographic}/gu);
    assert.equal(matches, null, `Emoji found in ${f}: ${matches}`);
  }
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const appJs = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = appJs.match(/APP_VERSION = '([^']+)'/);
  assert.ok(m, 'APP_VERSION not found');
  assert.equal(m[1], vj.version, 'APP_VERSION mismatch with version.json');
  const queries = [...html.matchAll(/\?v=([0-9.]+)/g)].map((x) => x[1]);
  assert.ok(queries.length >= 4, 'Missing ?v= queries in index.html');
  queries.forEach((q) => assert.equal(q, vj.version, `Query ?v=${q} mismatch with ${vj.version}`));

  console.log('[PASS] Static checks (no emojis, version sync v' + vj.version + ')');
}

async function launchChrome() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome DevTools timeout')), 10000);
    const onData = (chunk) => {
      const text = chunk.toString();
      const match = text.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early with ${code}`));
    });
  });

  // Get first page target
  const httpBase = wsUrl.replace('ws://', 'http://').split('/devtools/')[0];
  const targets = await (await fetch(`${httpBase}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  return { proc, pageWsUrl: pageTarget.webSocketDebuggerUrl };
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pending = new Map();
    this.events = [];
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve) => this.ws.addEventListener('open', resolve, { once: true }));
  }
  send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expr} })()`,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error('JS Error: ' + JSON.stringify(res.exceptionDetails));
    }
    return res.result ? res.result.value : undefined;
  }
  close() {
    this.ws.close();
  }
}

async function runE2E() {
  const { server, url } = await startServer();
  const { proc, pageWsUrl } = await launchChrome();
  const cdp = new CDPClient(pageWsUrl);

  try {
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 2, mobile: true
    });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });

    await cdp.send('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, 700));

    // Check errors
    const runtimeErrors = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    assert.equal(runtimeErrors.length, 0, 'Runtime exceptions occurred: ' + JSON.stringify(runtimeErrors));

    // 1. Initial UI checks
    const initCheck = await cdp.eval(`
      return {
        title: document.title,
        h1: document.querySelector('header h1').textContent,
        ver: document.getElementById('btn-version').textContent,
        gold: document.getElementById('ui-gold').textContent,
        area: document.getElementById('ui-area-name').textContent,
        partyCount: document.querySelectorAll('#explore-party .member-card:not(.empty)').length,
        overflow: document.documentElement.scrollWidth > window.innerWidth
      };
    `);
    assert.equal(initCheck.title, 'BreakforgeRPG');
    assert.equal(initCheck.h1, 'BreakforgeRPG');
    assert.equal(initCheck.ver, 'v0.1');
    assert.equal(initCheck.gold, '50');
    assert.equal(initCheck.area, 'はじまりの村 エルダ');
    assert.equal(initCheck.partyCount, 1);
    assert.equal(initCheck.overflow, false, 'Horizontal overflow on 390x844');
    console.log('[PASS] Initial load & 390x844 layout check');

    if (SHOT_DIR) {
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      const shot1 = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SHOT_DIR, 'shot_mobile_explore.png'), Buffer.from(shot1.data, 'base64'));
    }

    // 2. Version history dialog check
    const vhOk = await cdp.eval(`
      document.getElementById('btn-version').click();
      await new Promise(r => setTimeout(r, 200));
      const dlg = document.querySelector('.vh-dialog');
      const txt = dlg ? dlg.textContent : '';
      const open = !!(dlg && dlg.open);
      if (dlg) dlg.querySelector('.vh-close').click();
      return { open, hasVer: txt.includes('v0.1') };
    `);
    assert.equal(vhOk.open, true);
    assert.equal(vhOk.hasVer, true);
    console.log('[PASS] VersionHistory modal works');

    // 3. Recruit Gard by walking from (6,5) -> (4,7)
    const recruitRes = await cdp.eval(`
      const step = (dir) => document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click();
      step('-1,0'); step('-1,0'); step('0,1'); step('0,1');
      await new Promise(r => setTimeout(r, 100));
      const title = document.getElementById('modal-title').textContent;
      document.getElementById('m-recruit-yes').click();
      await new Promise(r => setTimeout(r, 100));
      return {
        title,
        partyCount: document.querySelectorAll('#explore-party .member-card:not(.empty)').length
      };
    `);
    assert.equal(recruitRes.title, '重戦士ガルド');
    assert.equal(recruitRes.partyCount, 2);
    console.log('[PASS] Map movement & companion recruitment');

    // 4. Move to Meadow (portal at 12,4) from (4,6) -> up to y=4, right to x=12
    const meadowRes = await cdp.eval(`
      const step = (dir) => document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click();
      step('0,-1'); step('0,-1');
      for (let i = 0; i < 8; i++) step('1,0');
      await new Promise(r => setTimeout(r, 100));
      return { area: document.getElementById('ui-area-name').textContent };
    `);
    assert.equal(meadowRes.area, 'エルダ草原');
    console.log('[PASS] Portal transition to Meadow');

    // 5. Test Battle, Bag weapon switch (no turn consumed), and Breakforge Shatter!
    const modifiedSave = await cdp.eval(`
      const raw = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const uid = raw.bag.nextUid++;
      raw.bag.weapons.push({ uid, defId: 'guardian_blade', dur: 1 });
      raw.pos = { mapId: 'meadow', x: 3, y: 5 };
      raw.stepCount = 0;
      return JSON.stringify(raw);
    `);
    const { identifier } = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('breakforge_rpg_save', ${JSON.stringify(modifiedSave)});`
    });
    await cdp.send('Page.reload');
    await new Promise((r) => setTimeout(r, 500));
    await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });

    const battleTest = await cdp.eval(`
      // Move east to (4,5) where m_e1 (Blue Slime) starts
      document.querySelector('.dpad-btn[data-dir="1,0"]').click();
      await new Promise(r => setTimeout(r, 400));
      const inBattle = !document.getElementById('battle-view').hidden;

      // Wait until an ally turn is active
      for (let i = 0; i < 10 && document.getElementById('cmd-attack').disabled; i++) {
        await new Promise(r => setTimeout(r, 150));
      }
      const beforeActor = document.getElementById('battle-turn-banner').textContent.split('｜')[0].trim();

      // Open Bag and equip dur=1 guardian_blade (should NOT consume turn)
      document.getElementById('cmd-bag').click();
      await new Promise(r => setTimeout(r, 50));
      const dur1Btn = [...document.querySelectorAll('#battle-sub-panel [data-equip-uid]')].find(b => b.textContent.includes('守人の盾剣'));
      if (dur1Btn) dur1Btn.click();
      await new Promise(r => setTimeout(r, 50));
      const afterSwitchActor = document.getElementById('battle-turn-banner').textContent.split('｜')[0].trim();
      const stillMainCmds = !document.getElementById('battle-main-cmds').hidden;

      const atkLabel = document.getElementById('cmd-attack').textContent.trim();
      document.getElementById('cmd-attack').click();
      await new Promise(r => setTimeout(r, 500));
      const logs = document.getElementById('battle-log').textContent;
      return {
        inBattle,
        sameActor: beforeActor === afterSwitchActor,
        stillMainCmds,
        atkLabel,
        hasShatter: logs.includes('砕撃'),
        hasBreak: logs.includes('砕け散った'),
        hasLearnedGuard: logs.includes('身構える')
      };
    `);
    assert.equal(battleTest.inBattle, true, 'Battle did not start');
    assert.equal(battleTest.sameActor, true, 'Turn should stay on same actor after weapon switch');
    assert.equal(battleTest.stillMainCmds, true, 'Weapon switch should return to main commands');
    assert.equal(battleTest.atkLabel, '砕撃！', 'Attack button should indicate Shatter at dur=1');
    assert.equal(battleTest.hasShatter, true, 'Shatter did not trigger');
    assert.equal(battleTest.hasBreak, true, 'Weapon break log missing');
    assert.equal(battleTest.hasLearnedGuard, true, 'Guard skill learning missing');
    console.log('[PASS] Battle, free weapon switch, Shatter, Breakforge permanent growth & skill learn');

    if (SHOT_DIR) {
      const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SHOT_DIR, 'shot_mobile_battle.png'), Buffer.from(shot2.data, 'base64'));
    }

    // 6. Responsive viewports check (360x640, 844x390, 1366x768)
    for (const [w, h, mobile, name] of [
      [360, 640, true, '360x640'],
      [844, 390, true, '844x390'],
      [1366, 768, false, '1366x768']
    ]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: w, height: h, deviceScaleFactor: 1, mobile
      });
      await new Promise((r) => setTimeout(r, 150));
      const layout = await cdp.eval(`
        const cmd = document.getElementById('cmd-flee');
        const rect = cmd ? cmd.getBoundingClientRect() : null;
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          cmdFits: rect ? rect.bottom <= window.innerHeight + 1 : true
        };
      `);
      assert.equal(layout.overflow, false, `Horizontal overflow on ${name}`);
      assert.equal(layout.cmdFits, true, `Command buttons clipped vertically on ${name}`);
      if (SHOT_DIR) {
        const s = await cdp.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(SHOT_DIR, `shot_${name}.png`), Buffer.from(s.data, 'base64'));
      }
    }
    console.log('[PASS] Responsive checks (360x640, 844x390, 1366x768)');
  } finally {
    cdp.close();
    proc.kill();
    server.close();
  }
}

runStaticChecks();
await runE2E();
console.log('ALL TESTS PASSED');
