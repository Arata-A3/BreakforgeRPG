import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SHOT_DIR = process.argv[2] || null;
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version;

// ゲームのデータ（地図の座標をテストで使う）
const GD = (() => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8'), ctx);
  return ctx.window.GameData;
})();
const WORLD = GD.MAPS.world;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const worldEnt = (id) => [...WORLD.enemies, ...WORLD.npcs, ...WORLD.chests, ...WORLD.camps].find((e) => e.id === id)
  || WORLD.portals.find((p) => p.toMap === id);
const occupied = (x, y) => [...WORLD.enemies, ...WORLD.npcs, ...WORLD.chests, ...WORLD.camps, ...WORLD.portals].some((e) => e.x === x && e.y === y);
// 地上の地図のその印の隣で、歩けて何も無いマスと、そこから印へ向かう向き
function besideWorld(id) {
  const e = worldEnt(id);
  for (const [dx, dy] of DIRS) {
    const x = e.x + dx, y = e.y + dy;
    if ('.=:'.includes(WORLD.rows[y][x]) && !occupied(x, y)) return { pos: { mapId: 'world', x, y }, dir: `${-dx},${-dy}` };
  }
  throw new Error('no free tile beside ' + id);
}
const VILLAGE_EXIT = (() => { const p = GD.MAPS.village.portals.find((pp) => pp.toMap === 'world'); return { mapId: 'world', x: p.toX, y: p.toY }; })();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json'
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
  const files = ['index.html', 'version.json', 'css/style.css', 'js/version-history.js', 'js/sprites.js', 'js/icons.js', 'js/data.js', 'js/deep.js', 'js/save-store.js', 'js/codex.js', 'js/app.js'];
  for (const f of files) {
    const content = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const matches = content.match(/\p{Extended_Pictographic}/gu);
    assert.equal(matches, null, `Emoji found in ${f}: ${matches}`);
  }
  // 画面に出る文に、説明のための括弧を使わない（コメントは除く）
  for (const f of ['index.html', 'js/data.js', 'js/deep.js', 'js/codex.js', 'js/app.js']) {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split(/\r?\n/).forEach((ln, i) => {
      const code = ln.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/\s.*$/, '');
      assert.ok(!/[（［]/.test(code), `Bracket in screen text ${f}:${i + 1}: ${ln.trim()}`);
    });
  }
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const appJs = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = appJs.match(/APP_VERSION = '([^']+)'/);
  assert.ok(m, 'APP_VERSION not found');
  assert.equal(m[1], vj.version, 'APP_VERSION mismatch with version.json');
  // 上位の記憶に使う武器は、店・宝箱・魔物の落とし物のどこかで手に入る
  const obtainable = new Set(Object.values(GD.ENEMIES).map((e) => e.dropWeapon).filter(Boolean));
  for (const mp of Object.values(GD.MAPS)) {
    (mp.npcs || []).forEach((n) => (n.stockWeapons || []).forEach((id) => obtainable.add(id)));
    (mp.chests || []).forEach((c) => { if (c.rewardType === 'weapon') obtainable.add(c.rewardId); });
  }
  for (const c of GD.COMBOS) {
    for (const w of c.weapons) {
      assert.ok(GD.WEAPONS[w], `Combo ${c.id} uses unknown weapon ${w}`);
      assert.ok(obtainable.has(w), `Combo ${c.id} weapon ${w} cannot be obtained`);
    }
    if (c.skill) assert.ok(GD.SKILLS[c.skill], `Combo ${c.id} uses unknown skill ${c.skill}`);
  }
  for (const w of Object.values(GD.WEAPONS)) {
    if (w.learnSkill) assert.ok(GD.SKILLS[w.learnSkill], `Weapon ${w.id} teaches unknown skill ${w.learnSkill}`);
  }
  const queries = [...html.matchAll(/\?v=([0-9.]+)/g)].map((x) => x[1]);
  assert.ok(queries.length >= 4, 'Missing ?v= queries in index.html');
  queries.forEach((q) => assert.equal(q, vj.version, `Query ?v=${q} mismatch with ${vj.version}`));

  // 公開に要るもの: head の項目、manifest、サービスワーカー
  for (const re of [/<title>Breakforge<\/title>/, /name="description"/, /rel="icon"/, /rel="apple-touch-icon"/, /rel="manifest"/, /og:image/]) {
    assert.ok(re.test(html), `index.html is missing ${re}`);
  }
  const desc = html.match(/name="description" content="([^"]+)"/)[1];
  const ogDesc = html.match(/property="og:description" content="([^"]+)"/)[1];
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(ogDesc, desc, 'og:description should match description');
  assert.equal(manifest.description, desc, 'manifest description should match description');
  for (const icon of manifest.icons) {
    const [file, v] = icon.src.split('?v=');
    assert.ok(fs.existsSync(path.join(ROOT, file)), `Manifest icon missing: ${file}`);
    assert.equal(v, vj.version, `Manifest icon ?v= mismatch: ${icon.src}`);
  }
  ['apple-touch-icon.png', 'og-image.png'].forEach((f) => assert.ok(fs.existsSync(path.join(ROOT, f)), `${f} missing`));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.equal(sw.match(/const CACHE = '([^']+)'/)[1], 'breakforgerpg-v' + vj.version, 'sw.js cache name should follow the version');
  assert.ok(/k\.startsWith\('breakforgerpg-'\)/.test(sw), 'sw.js must delete only its own caches');
  const swFiles = [...sw.matchAll(/^\s+'([^']+)',?$/gm)].map((x) => x[1]).filter((f) => f !== './');
  swFiles.forEach((f) => assert.ok(fs.existsSync(path.join(ROOT, f)), `sw.js lists a missing file: ${f}`));
  const scripts = [...html.matchAll(/src="([^"?]+)\?v=/g)].map((x) => x[1]);
  scripts.forEach((f) => assert.ok(swFiles.includes(f), `sw.js does not cache ${f}`));

  console.log('[PASS] Static checks (no emojis, version sync v' + vj.version + ', publish head, manifest, service worker)');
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

// セーブを入れた状態で開き直す（ページのスクリプトより先に入れる）
async function loadSave(cdp, save, extraSource = '') {
  // 版の書いていないセーブは前の版として移し替えられるので、ふだんは今の版にしておく
  if (!('saveVersion' in save)) save = { saveVersion: 4, ...save };
  await cdp.send('Page.navigate', { url: 'about:blank' });
  await new Promise((r) => setTimeout(r, 150));
  const { identifier } = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('breakforge_rpg_save', ${JSON.stringify(JSON.stringify(save))});${extraSource}`
  });
  await cdp.send('Page.navigate', { url: cdp.baseUrl });
  await new Promise((r) => setTimeout(r, 600));
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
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

    cdp.baseUrl = url;
    // テストでは、ダイアログを開いた直後のタップ止めを 0 にする（働きは専用のテストで確かめる）
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__bfModalGuardMs = 0;' });
    await cdp.send('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, 700));

    // Check errors
    const runtimeErrors = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    assert.equal(runtimeErrors.length, 0, 'Runtime exceptions occurred: ' + JSON.stringify(runtimeErrors));

    // 1. はじめて開くと主人公を選ぶ画面が出る。コパミを選ぶと北東の雪の村から始まる
    const pickRes = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const dlg = q('#pick-dialog');
      const open = dlg.open;
      const cards = [...document.querySelectorAll('#pick-body [data-pick]')].map((b) => b.dataset.pick);
      // Esc で閉じない
      dlg.dispatchEvent(new Event('cancel', { cancelable: true }));
      const stillOpen = dlg.open;
      q('[data-pick="serena"]').click();
      await new Promise(r => setTimeout(r, 30));
      const startLabel = q('#btn-pick-start').textContent;
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      q('#btn-pick-start').click();
      await new Promise(r => setTimeout(r, 50));
      const openingTitle = q('#modal-title').textContent;
      const openingText = q('#modal-body').textContent;
      q('#btn-opening-ok').click();
      await new Promise(r => setTimeout(r, 50));
      const save = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return {
        open, cards, stillOpen, startLabel, overflow, openingTitle, openingText, pickClosed: !dlg.open,
        title: document.title,
        h1: document.querySelector('header h1').textContent,
        ver: document.getElementById('btn-version').textContent,
        gold: document.getElementById('ui-gold').textContent,
        area: document.getElementById('ui-area-name').textContent,
        partyCount: document.querySelectorAll('#explore-party .member-card:not(.empty)').length,
        leader: save.leaderId, skills: save.party[0].skills, weapon: save.bag.weapons[0].defId,
        heroChip: !!document.querySelector('.hero-ent .chip, .hero-ent [class*="chip"]') && document.querySelector('.hero-ent').innerHTML.includes('serena') || null,
        objective: document.getElementById('ui-objective').textContent
      };
    `);
    assert.equal(pickRes.open, true, 'Picker should open on a new game');
    assert.deepEqual(pickRes.cards, ['hero', 'luciel', 'rosetta', 'serena']);
    assert.equal(pickRes.stillOpen, true, 'Picker must not close before choosing');
    assert.equal(pickRes.startLabel, 'コパミ で旅を始める');
    assert.equal(pickRes.overflow, false, 'Picker overflows on 390x844');
    assert.equal(pickRes.pickClosed, true);
    assert.equal(pickRes.openingTitle, '旅のはじまり');
    assert.ok(pickRes.openingText.includes('コパミ'), 'Opening text should be the chosen one: ' + pickRes.openingText);
    assert.equal(pickRes.title, 'Breakforge');
    assert.equal(pickRes.h1, 'BreakforgeRPG');
    assert.equal(pickRes.ver, 'v' + VERSION);
    assert.equal(pickRes.gold, '50');
    assert.equal(pickRes.area, '雪の村 リーヴェ');
    assert.equal(pickRes.partyCount, 1);
    assert.equal(pickRes.leader, 'serena');
    assert.deepEqual(pickRes.skills, ['healing_light', 'blessing']);
    assert.equal(pickRes.weapon, 'oak_staff');
    assert.equal(pickRes.objective, 'ほかの隅の町を訪ねて、旅の仲間を探そう。あと3人');
    console.log('[PASS] New game: pick a protagonist, start in their home town');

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
      return { open, hasVer: txt.includes('v' + ${JSON.stringify(VERSION)}) };
    `);
    assert.equal(vhOk.open, true);
    assert.equal(vhOk.hasVer, true);
    console.log('[PASS] VersionHistory modal works');

    // 3. 雪の村の出口（下）から地上へ出ると、白霜の雪原
    const snowRes = await cdp.eval(`
      document.querySelector('.dpad-btn[data-dir="0,1"]').click();
      await new Promise(r => setTimeout(r, 100));
      return { area: document.getElementById('ui-area-name').textContent };
    `);
    assert.equal(snowRes.area, '白霜の雪原');
    console.log('[PASS] Portal transition to the snowfield');

    // 4. 港町のサイハに話しかけると、主人公ごとの言葉で仲間になる
    await loadSave(cdp, { leaderId: 'serena', pos: { mapId: 'harbor_town', x: 4, y: 6 },
      party: [{ id: 'serena', lv: 1, exp: 0, hp: 30, mp: 24, weaponUid: null }], flags: { chests: {}, recruited: { serena: true }, bosses: {} } });
    const recruitRes = await cdp.eval(`
      const step = (dir) => document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click();
      step('-1,0'); step('-1,0');
      await new Promise(r => setTimeout(r, 100));
      const title = document.getElementById('modal-title').textContent;
      const text = document.getElementById('modal-body').textContent;
      document.getElementById('m-recruit-yes').click();
      await new Promise(r => setTimeout(r, 100));
      return {
        title, text,
        partyCount: document.querySelectorAll('#explore-party .member-card:not(.empty)').length
      };
    `);
    assert.equal(recruitRes.title, '海賊サイハ');
    assert.equal(recruitRes.text.includes(GD.MAPS.harbor_town.npcs.find((n) => n.id === 'join_rosetta').textBy.serena.slice(0, 10)), true, 'Recruit text should depend on the leader');
    assert.equal(recruitRes.partyCount, 2);
    console.log('[PASS] Map movement & companion recruitment (leader-specific lines)');

    // 5. Test Battle, Bag weapon switch (no turn consumed), and Breakforge Shatter!
    const modifiedSave = await cdp.eval(`
      const raw = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const uid = raw.bag.nextUid++;
      raw.bag.weapons.push({ uid, defId: 'guardian_blade', dur: 1 });
      raw.pos = ${JSON.stringify(besideWorld('m_e1').pos)};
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
      // 隣に青スライム（m_e1）がいる
      document.querySelector('.dpad-btn[data-dir="${besideWorld('m_e1').dir}"]').click();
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

    // 6. 戦闘の続きから再開 / 強敵から逃げられない / 回復は倒れた仲間に効かない / 蘇り
    await loadSave(cdp, {
      pos: VILLAGE_EXIT,
      party: [
        { id: 'hero', lv: 1, exp: 0, hp: 0, mp: 0, weaponUid: null },
        { id: 'serena', lv: 3, exp: 0, hp: 30, mp: 30, weaponUid: null, skills: ['healing_light', 'revive_prayer'] }
      ],
      bag: { nextUid: 5, weapons: [], items: {} },
      battle: {
        sourceMapId: 'world', symbolId: 'm_e3', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'goblin', name: '野良ゴブリン', art: 'goblin', isBoss: false, hp: 30, maxHp: 32, atk: 1, def: 2, spd: 1, exp: 14, gold: 20, actions: 1 }],
        turnQueue: [{ side: 'ally', id: 'serena', spd: 99 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: [{ text: '前の戦い', cls: '' }]
      }
    });
    const resumeTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const inBattle = !q('#battle-view').hidden;
      const resumed = q('#battle-log').textContent.includes('続きから再開');
      const banner1 = q('#battle-turn-banner').textContent;
      q('#cmd-flee').click();
      await new Promise(r => setTimeout(r, 50));
      const fleeBlocked = q('#battle-log').textContent.includes('逃げられない') && !q('#battle-view').hidden;
      const banner2 = q('#battle-turn-banner').textContent;
      q('#cmd-skill').click();
      q('[data-use-skill="healing_light"]').click();
      const healDeadDisabled = q('[data-target-ally="hero"]').disabled;
      const healSelfEnabled = !q('[data-target-ally="serena"]').disabled;
      q('#sub-back').click();
      q('#cmd-skill').click();
      q('[data-use-skill="revive_prayer"]').click();
      const reviveSelfDisabled = q('[data-target-ally="serena"]').disabled;
      q('[data-target-ally="hero"]').click();
      await new Promise(r => setTimeout(r, 50));
      const heroHp = document.querySelector('#battle-party .member-card .stat-hp').textContent;
      return { inBattle, resumed, banner1, fleeBlocked, sameTurn: banner1 === banner2, healDeadDisabled, healSelfEnabled, reviveSelfDisabled, heroHp };
    `);
    assert.equal(resumeTest.inBattle, true, 'Saved battle was not resumed');
    assert.equal(resumeTest.resumed, true, 'Resume log missing');
    assert.ok(resumeTest.banner1.includes('コパミ'), 'Resumed turn should be Serena: ' + resumeTest.banner1);
    assert.equal(resumeTest.fleeBlocked, true, 'Flee from strong enemy should be blocked');
    assert.equal(resumeTest.sameTurn, true, 'Blocked flee should not consume the turn');
    assert.equal(resumeTest.healDeadDisabled, true, 'Heal should not target a fallen ally');
    assert.equal(resumeTest.healSelfEnabled, true, 'Heal should target a standing ally');
    assert.equal(resumeTest.reviveSelfDisabled, true, 'Revive should not target a standing ally');
    assert.ok(!resumeTest.heroHp.startsWith('0/'), 'Revive did not work: ' + resumeTest.heroHp);
    console.log('[PASS] Battle resume, strong-enemy flee block, heal/revive targeting');

    // 7. 連続攻撃の砕撃は最後の一撃だけ / 2本目を壊して上位技を閃く
    await loadSave(cdp, {
      pos: VILLAGE_EXIT,
      party: [{ id: 'luciel', lv: 3, exp: 0, hp: 40, mp: 20, weaponUid: 1, skills: ['twin_fang'], brokenCounts: { yew_bow: 1 } }],
      bag: { nextUid: 5, weapons: [{ uid: 1, defId: 'thief_dagger', dur: 1 }], items: {} },
      battle: {
        sourceMapId: 'world', symbolId: 'm_e1', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'slime', name: '青スライム', art: 'slime', isBoss: false, hp: 999, maxHp: 999, atk: 1, def: 0, spd: 1, exp: 1, gold: 1, actions: 1 }],
        turnQueue: [{ side: 'ally', id: 'luciel', spd: 99 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: []
      }
    });
    const comboTest = await cdp.eval(`
      document.getElementById('cmd-skill').click();
      document.querySelector('[data-use-skill="twin_fang"]').click();
      await new Promise(r => setTimeout(r, 50));
      const lines = [...document.querySelectorAll('#battle-log .log-line')].map(p => p.textContent);
      const save = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return {
        shatterHits: lines.filter(l => l.startsWith('砕撃！')).length,
        damageHits: lines.filter(l => l.includes('のダメージ') && l.includes('スライム')).length,
        broke: lines.some(l => l.includes('砕け散った')),
        combo: lines.some(l => l.includes('影縫いの雨')),
        skills: save.party[0].skills
      };
    `);
    assert.equal(comboTest.damageHits >= 2, true, 'Twin fang should hit twice');
    assert.equal(comboTest.shatterHits, 1, 'Only the last hit should be a Shatter');
    assert.equal(comboTest.broke, true, 'Weapon should break');
    assert.equal(comboTest.combo, true, 'Combo skill should be learned');
    assert.ok(comboTest.skills.includes('shadow_volley'), 'Combo skill not saved');
    console.log('[PASS] Multi-hit Shatter only on last hit & combo skill learning');

    // 8. 祝福: 味方全員の力と魔力が3ラウンドの間上がる（戦闘を保存して再開しても続く）
    await loadSave(cdp, {
      leaderId: 'serena', pos: VILLAGE_EXIT,
      party: [{ id: 'serena', lv: 3, exp: 0, hp: 40, mp: 30, weaponUid: null, skills: ['healing_light', 'blessing'] }],
      bag: { nextUid: 5, weapons: [], items: {} },
      battle: {
        sourceMapId: 'world', symbolId: 'm_e1', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'slime', name: '青スライム', art: 'slime', isBoss: false, hp: 999, maxHp: 999, atk: 1, def: 0, spd: 1, exp: 1, gold: 1, actions: 1 }],
        turnQueue: [{ side: 'ally', id: 'serena', spd: 99 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: []
      }
    });
    const blessTest = await cdp.eval(`
      document.getElementById('cmd-skill').click();
      document.querySelector('[data-use-skill="blessing"]').click();
      await new Promise(r => setTimeout(r, 50));
      const save = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { log: document.getElementById('battle-log').textContent, bless: save.battle && save.battle.bless, mp: save.party[0].mp };
    `);
    assert.ok(blessTest.log.includes('力と魔力が上がった'), 'Blessing log missing');
    assert.ok(blessTest.bless && blessTest.bless.mult === 1.25 && blessTest.bless.rounds >= 2, 'Blessing should be saved with the battle: ' + JSON.stringify(blessTest.bless));
    assert.equal(blessTest.mp, 24);
    console.log('[PASS] Blessing buffs the party and is kept in the saved battle');

    // 8a. 状態異常: 札が出て、保存から戻り、気付け草で治り、眠った魔物は動けない
    await loadSave(cdp, {
      leaderId: 'serena', pos: VILLAGE_EXIT,
      party: [{ id: 'serena', lv: 3, exp: 0, hp: 40, mp: 30, weaponUid: null, skills: ['healing_light'] }],
      bag: { nextUid: 5, weapons: [], items: { clear_herb: 2 } },
      battle: {
        sourceMapId: 'world', symbolId: 'm_e1', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'slime', name: '青スライム', art: 'slime', isBoss: false, hp: 999, maxHp: 999, atk: 1, def: 0, spd: 1, exp: 1, gold: 1, actions: 1, status: { sleep: 2 } }],
        turnQueue: [{ side: 'ally', id: 'serena', spd: 99 }, { side: 'foe', uid: 0, spd: 1 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: [],
        ailments: { serena: { poison: 2, atk_down: 2, bogus: 3 } }
      }
    });
    if (SHOT_DIR) {
      const shotA = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SHOT_DIR, 'shot_ailments.png'), Buffer.from(shotA.data, 'base64'));
    }
    const ailTest = await cdp.eval(`
      const tags = () => [...document.querySelectorAll('#battle-enemies .ail-badge .sr-only, #battle-party .ail-badge .sr-only')].map((t) => t.textContent);
      const before = tags();
      document.getElementById('cmd-bag').click();
      document.querySelector('[data-use-item="clear_herb"]').click();
      document.querySelector('[data-target-ally="serena"]').click();
      await new Promise(r => setTimeout(r, 1500));
      const save = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { before, after: tags(), log: document.getElementById('battle-log').textContent,
        herbs: save.bag.items.clear_herb, ail: save.battle && save.battle.ailments, foeStatus: save.battle && save.battle.foes[0].status };
    `);
    assert.deepEqual([...ailTest.before].sort(), ['毒', '攻撃下げ', '眠り'].sort(), 'Ailment tags: ' + JSON.stringify(ailTest.before));
    assert.ok(ailTest.log.includes('状態異常が治った'), 'Clear herb log missing');
    assert.ok(ailTest.log.includes('眠っている'), 'Sleeping foe should skip its turn: ' + ailTest.log);
    assert.equal(ailTest.herbs, 1);
    assert.deepEqual(Object.keys((ailTest.ail || {}).serena || {}), [], 'Serena should be cured');
    assert.ok(!ailTest.after.includes('毒'), 'Poison tag should be gone: ' + JSON.stringify(ailTest));
    const errsAil = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    assert.equal(errsAil.length, 0, 'Runtime exceptions occurred: ' + JSON.stringify(errsAil));
    console.log('[PASS] Status ailments show, save, cure with the herb, and block a sleeping foe');

    // 8a2. ボスの戦い方: ためた大技を出し、手下を呼び、ボスが倒れると手下は逃げる
    await loadSave(cdp, {
      pos: { mapId: 'ice_cave_2', x: 1, y: 1 },
      party: [{ id: 'hero', lv: 20, exp: 0, hp: 200, mp: 40, weaponUid: null }],
      bag: { nextUid: 5, weapons: [], items: {} },
      flags: { chests: {}, recruited: { hero: true }, bosses: {} },
      battle: {
        sourceMapId: 'ice_cave_2', symbolId: 'ic2_boss', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'boss_frosbel', name: '氷牙の竜', art: 'dragon', isBoss: true, hp: 5, maxHp: 999, atk: 1, def: 0, spd: 1, exp: 10, gold: 10, actions: 2, charging: 'ready' }],
        turnQueue: [{ side: 'foe', uid: 0, spd: 9 }, { side: 'foe', uid: 0, spd: 8 }, { side: 'ally', id: 'hero', spd: 1 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: []
      }
    }, 'Math.random = () => 0.01;');
    const tacticTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      for (let i = 0; i < 40 && q('#cmd-attack').disabled; i++) await new Promise(r => setTimeout(r, 50));
      const cards = document.querySelectorAll('#battle-enemies .enemy-card').length;
      const logBefore = document.getElementById('battle-log').textContent;
      const save = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      q('#cmd-attack').click();
      for (let i = 0; i < 40 && !q('#btn-result-ok'); i++) await new Promise(r => setTimeout(r, 50));
      return { cards, logBefore, savedFoes: save.battle.foes.length, logAfter: document.getElementById('battle-log').textContent, won: !!q('#btn-result-ok') };
    `);
    assert.ok(tacticTest.logBefore.includes('凍てつく大嵐！'), 'Charged move should fire: ' + tacticTest.logBefore);
    assert.ok(tacticTest.logBefore.includes('手下を呼んだ'), 'Boss should summon: ' + tacticTest.logBefore);
    assert.equal(tacticTest.cards, 3, 'Two summons should appear');
    assert.equal(tacticTest.savedFoes, 3, 'Summons should be saved with the battle');
    assert.ok(tacticTest.logAfter.includes('手下たちは逃げていった'), 'Summons should flee: ' + tacticTest.logAfter);
    assert.ok(tacticTest.won, 'Battle should be won when the boss falls');
    console.log('[PASS] Boss tactics: charged move, summons, summons flee when the boss falls');

    // 8b. 魔王城は、四方の主をすべて倒すまで黒い茨で閉ざされている。倒すと入れる
    {
      const near = besideWorld('castle_1');
      const three = { s_boss: true, b2_boss: true, sc2_boss: true };
      await loadSave(cdp, { pos: near.pos, flags: { chests: {}, recruited: { hero: true }, bosses: three } });
      const locked = await cdp.eval(`
        document.querySelector('.dpad-btn[data-dir="${near.dir}"]').click();
        await new Promise(r => setTimeout(r, 50));
        return { area: document.getElementById('ui-area-name').textContent, log: document.getElementById('explore-log').textContent };
      `);
      assert.equal(locked.area, '黄昏の荒野', 'Castle should be closed before the four bosses');
      assert.ok(locked.log.includes('茨'), 'Castle locked message missing');
      await loadSave(cdp, { pos: near.pos, flags: { chests: {}, recruited: { hero: true }, bosses: { ...three, ic2_boss: true } } });
      const opened = await cdp.eval(`
        document.querySelector('.dpad-btn[data-dir="${near.dir}"]').click();
        await new Promise(r => setTimeout(r, 50));
        return document.getElementById('ui-area-name').textContent;
      `);
      assert.equal(opened, '魔王城 城門', 'Castle should open after the four bosses');
      const errs = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
      assert.equal(errs.length, 0, 'Runtime exceptions occurred: ' + JSON.stringify(errs));
      console.log('[PASS] Demon castle opens only after the four bosses');
    }

    // 9. 図鑑: 出会った魔物は落とす物の確率まで見え、未発見は名前を伏せて出る場所だけ見える
    await loadSave(cdp, {
      pos: { mapId: 'village', x: 6, y: 5 },
      codex: { seenWeapons: ['rusty_sword'], seenItems: ['potion'], seenEnemies: ['slime'], brokenTotal: 0 }
    });
    const codexTest = await cdp.eval(`
      const body = () => document.getElementById('modal-body');
      const tab = async (id) => { body().querySelector('[data-cx-tab="' + id + '"]').click(); await new Promise(r => setTimeout(r, 30)); return body().innerText; };
      document.getElementById('btn-menu-codex').click();
      await new Promise(r => setTimeout(r, 50));
      const title = document.getElementById('modal-title').textContent;
      const tabs = [...body().querySelectorAll('[data-cx-tab]')].map(b => b.textContent);
      const weapons = body().innerText;
      const monsters = await tab('monsters');
      const items = await tab('items');
      const places = await tab('places');
      const party = await tab('party');
      const rules = await tab('rules');
      const skills = await tab('skills');
      const combos = await tab('combos');
      return { title, tabs, weapons, monsters, items, places, party, rules, skills, combos };
    `);
    assert.ok(codexTest.title.startsWith('図鑑'), 'Codex title: ' + codexTest.title);
    assert.deepEqual(codexTest.tabs, ['武器', '道具', '魔物', '技', '上位の記憶', '場所', '仲間', '仕組み']);
    assert.ok(codexTest.weapons.includes('錆びた旅剣') && codexTest.weapons.includes('青スライムが 28% で落とす'), 'Weapon sources missing');
    assert.ok(!codexTest.weapons.includes('玻璃の短剣'), 'Unseen weapon name should be hidden');
    assert.ok(codexTest.weapons.includes('霧の深森の宝箱'), 'Unseen weapon should still show where to get it');
    assert.ok(codexTest.monsters.includes('青スライム') && codexTest.monsters.includes('HP 53'), 'Seen monster details missing');
    // 青スライム: 錆びた旅剣 28%、薬草の水薬 (1-0.28)*0.28 = 20.2%
    assert.ok(codexTest.monsters.includes(' 20.2%'), 'Item drop rate missing');
    assert.ok(!codexTest.monsters.includes('黒鉄の大蛇'), 'Unseen boss name should be hidden');
    assert.ok(codexTest.monsters.includes('古坑道 最深部「???」'), 'Unseen boss should show only its place');
    assert.ok(codexTest.items.includes('薬草の水薬') && codexTest.items.includes('40 G'), 'Item shop price missing');
    assert.ok(codexTest.places.includes('鍛冶武器屋') && codexTest.places.includes('鉱夫の町 ガルナ'), 'Places tab missing info');
    assert.ok(codexTest.places.includes('をすべて倒すと開く'), 'Locked route hint missing');
    assert.ok(codexTest.party.includes('メグ') && codexTest.party.includes('港町 セイラで仲間になる'), 'Party tab missing info');
    assert.ok(codexTest.rules.includes('砕撃') && codexTest.rules.includes('65%'), 'Rules tab missing info');
    assert.ok(codexTest.skills.includes('疾風斬り') === false && codexTest.skills.includes('鉄の長剣') === false, 'Unknown skill / unseen weapon should be hidden');
    assert.ok(codexTest.combos.includes('進み具合'), 'Combo progress missing');
    console.log('[PASS] Codex tabs, hidden entries, drop rates & sources');

    // 10. 探索画面: 4人そろっても、移動ボタンとメニューが1画面に収まる
    for (const [w, h] of [[360, 640], [375, 667], [390, 844], [412, 915], [375, 812], [844, 390], [667, 375]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
      await loadSave(cdp, {
        pos: { mapId: 'village', x: 6, y: 5 },
        party: ['hero', 'rosetta', 'serena', 'luciel'].map((id) => ({ id, lv: 5, exp: 0, hp: 20, mp: 5, weaponUid: null })),
        flags: { chests: {}, recruited: { hero: true, rosetta: true, serena: true, luciel: true }, bosses: {} }
      });
      const fit = await cdp.eval(`
        const bottom = (s) => document.querySelector(s).getBoundingClientRect().bottom;
        return { dpad: bottom('.dpad'), menu: bottom('.menu-stack'), h: innerHeight, scrollH: document.documentElement.scrollHeight };
      `);
      assert.ok(fit.dpad <= fit.h + 1 && fit.menu <= fit.h + 1 && fit.scrollH <= fit.h + 1, `Explore controls overflow on ${w}x${h}: ${JSON.stringify(fit)}`);
    }
    console.log('[PASS] Explore view fits (360x640, 390x844, 844x390, 667x375)');

    // 11. 次の目的・全体地図・長押しで歩く（オン／オフ）
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await loadSave(cdp, { pos: { mapId: 'village', x: 6, y: 5 } });
    const uxTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      const objective1 = q('#ui-objective').textContent;
      q('#btn-map').click();
      await wait(50);
      const mapTitle = q('#modal-title').textContent;
      const mapTiles = document.querySelectorAll('#modal-body .full-map .tile').length;
      q('#modal-close').click();
      // 長押し（オン）: 西へ押し続けると、池の手前 (3,5) まで歩いて止まる
      const left = q('.dpad-btn[data-dir="-1,0"]');
      const save = () => JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      left.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, pointerType: 'touch' }));
      await wait(1600);
      window.dispatchEvent(new PointerEvent('pointerup', { button: 0, bubbles: true, pointerType: 'touch' }));
      left.click();  // 指を離した直後の click では進まない
      await wait(50);
      const xAfterHold = save().pos.x;
      // 押してすぐ離す（オン）: 1歩だけ
      const right = q('.dpad-btn[data-dir="1,0"]');
      right.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, pointerType: 'mouse' }));
      window.dispatchEvent(new PointerEvent('pointerup', { button: 0, bubbles: true, pointerType: 'mouse' }));
      right.click();
      await wait(50);
      const xAfterTap = save().pos.x;
      // 設定でオフにすると、押し続けても歩かず、click で1歩
      q('#btn-settings').click();
      await wait(50);
      q('[data-set-hold="off"]').click();
      q('#modal-close').click();
      await wait(450);
      right.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, pointerType: 'touch' }));
      await wait(800);
      window.dispatchEvent(new PointerEvent('pointerup', { button: 0, bubbles: true, pointerType: 'touch' }));
      const xHoldOff = save().pos.x;
      right.click();
      await wait(50);
      return { objective1, mapTitle, mapTiles, xAfterHold, xAfterTap, xHoldOff, xClickOff: save().pos.x, holdSetting: save().settings.holdWalk };
    `);
    assert.equal(uxTest.objective1, 'ほかの隅の町を訪ねて、旅の仲間を探そう。あと3人');
    assert.ok(uxTest.mapTitle.includes('地図'), 'Map modal title: ' + uxTest.mapTitle);
    assert.equal(uxTest.mapTiles, 12 * 9, 'Full map should draw every tile');
    assert.equal(uxTest.xAfterHold, 3, 'Hold should walk west until the pond');
    assert.equal(uxTest.xAfterTap, 4, 'A quick press should move exactly one step');
    assert.equal(uxTest.xHoldOff, 4, 'With hold-walk off, pressing should not move');
    assert.equal(uxTest.xClickOff, 5, 'With hold-walk off, a click should move one step');
    assert.equal(uxTest.holdSetting, false, 'Hold-walk setting should be saved');
    await loadSave(cdp, {
      pos: { mapId: 'village', x: 6, y: 5 },
      party: ['hero', 'rosetta', 'serena', 'luciel'].map((id) => ({ id, lv: 5, exp: 0, hp: 20, mp: 5, weaponUid: null })),
      flags: { chests: {}, recruited: { hero: true, rosetta: true, serena: true, luciel: true }, bosses: { b2_boss: true } }
    });
    const objective2 = await cdp.eval(`return document.getElementById('ui-objective').textContent;`);
    assert.equal(objective2, '四方の地に巣くう主を倒そう。順番は自由。あと3体');
    console.log('[PASS] Objective, full map, hold-to-walk on/off');

    // 12. PC: 2列（左にマップと移動ボタン、右に仲間・ログ・メニュー）で、移動ボタンが画面内・文字が大きい
    for (const [w, h] of [[1366, 650], [1280, 720], [1920, 960]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await loadSave(cdp, {
        pos: { mapId: 'village', x: 6, y: 5 },
        party: ['hero', 'rosetta', 'serena', 'luciel'].map((id) => ({ id, lv: 5, exp: 0, hp: 20, mp: 5, weaponUid: null })),
        flags: { chests: {}, recruited: { hero: true, rosetta: true, serena: true, luciel: true }, bosses: {} }
      });
      const pc = await cdp.eval(`
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        return {
          mapRight: r('.map-frame').right, partyLeft: r('#explore-party').left,
          dpadBottom: r('.dpad').bottom, dpadTop: r('.dpad').top, mapBottom: r('.map-frame').bottom,
          h: innerHeight, scrollH: document.documentElement.scrollHeight,
          logFont: parseFloat(getComputedStyle(document.getElementById('explore-log')).fontSize),
          tile: (() => { const b = document.querySelector('#map-grid .tile').getBoundingClientRect(); return { w: b.width, h: b.height }; })(),
          gridInFrame: r('#map-grid').bottom <= r('.map-frame').bottom + 0.5 && r('#map-grid').right <= r('.map-frame').right + 0.5
        };
      `);
      assert.ok(pc.mapRight <= pc.partyLeft, `Map should be left of the party on ${w}x${h}`);
      assert.ok(pc.dpadTop >= pc.mapBottom - 1, `D-pad should sit under the map on ${w}x${h}`);
      assert.ok(pc.dpadBottom <= pc.h + 1 && pc.scrollH <= pc.h + 1, `PC layout overflows on ${w}x${h}: ${JSON.stringify(pc)}`);
      assert.ok(pc.logFont >= 14, 'PC text should be larger');
      assert.ok(Math.abs(pc.tile.w - pc.tile.h) < 0.5, `Map tiles should be square on ${w}x${h}: ${JSON.stringify(pc.tile)}`);
      assert.ok(pc.tile.w >= 32, `Map tiles should be large on PC (${w}x${h}): ${pc.tile.w}`);
      assert.ok(pc.gridInFrame, `Map should fit inside its frame on ${w}x${h}`);
    }
    console.log('[PASS] PC two-column layout (1366x650, 1280x720, 1920x960)');

    // 13. バッグ: 得意な仲間と、壊すと上がる量（得意は2倍・切り上げ）／「仲間」の画面の目盛り
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 1, mobile: true });
    await loadSave(cdp, {
      pos: { mapId: 'village', x: 6, y: 5 },
      party: [
        { id: 'hero', lv: 3, exp: 0, hp: 40, mp: 10, weaponUid: 1, brokenCounts: { rusty_sword: 2 }, bonus: { atk: 4, maxHp: 4 } },
        { id: 'rosetta', lv: 3, exp: 0, hp: 50, mp: 5, weaponUid: null }
      ],
      bag: { nextUid: 3, weapons: [{ uid: 1, defId: 'rusty_sword', dur: 3 }, { uid: 2, defId: 'iron_sword', dur: 10 }], items: {} },
      flags: { chests: {}, recruited: { hero: true, rosetta: true }, bosses: {} }
    });
    const bagTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      q('#btn-menu-bag').click();
      await new Promise(r => setTimeout(r, 50));
      const card = [...document.querySelectorAll('#modal-body .wep-card')].find(c => c.textContent.includes('錆びた旅剣'));
      const row = (id) => card.querySelector('[data-eq-char="' + id + '"]').textContent.replace(/\\s+/g, ' ');
      const heroRow = row('hero'), gardRow = row('rosetta');
      // 鉄の長剣の行を押すと、サイハが装備する
      const iron = [...document.querySelectorAll('#modal-body .wep-card')].find(c => c.textContent.includes('鉄の長剣'));
      iron.querySelector('[data-eq-char="rosetta"]').click();
      await new Promise(r => setTimeout(r, 50));
      const gardWeapon = JSON.parse(localStorage.getItem('breakforge_rpg_save')).party[1].weaponUid;
      q('#modal-close').click();
      const menuLabel = q('#btn-menu-party').textContent.trim();
      q('#btn-menu-party').click();
      await new Promise(r => setTimeout(r, 50));
      const partyTitle = q('#modal-title').textContent;
      const statRows = document.querySelectorAll('#modal-body .stat-row').length;
      const memSeg = parseFloat(document.querySelector('#modal-body .stat-row .seg-mem').style.width);
      const brokenText = q('#modal-body').textContent;
      const firstStat = document.querySelector('#modal-body .stat-row .stat-name').textContent;
      const groupHeads = [...document.querySelectorAll('#modal-body .stat-group-head')].map(e => e.textContent);
      const hpAfterRight = getComputedStyle(document.querySelector('#modal-body .hp-bar'), '::after').right;
      return { heroRow, gardRow, gardWeapon, menuLabel, partyTitle, statRows, memSeg, brokenText, firstStat, groupHeads, hpAfterRight };
    `);
    assert.ok(bagTest.heroRow.includes('得意') && bagTest.heroRow.includes('力+4') && bagTest.heroRow.includes('最大HP+4'), 'Hero row: ' + bagTest.heroRow);
    assert.ok(!bagTest.gardRow.includes('得意') && bagTest.gardRow.includes('力+2') && bagTest.gardRow.includes('最大HP+2'), 'Gard row: ' + bagTest.gardRow);
    assert.equal(bagTest.gardWeapon, 2, 'Pressing a member row should equip the weapon');
    assert.equal(bagTest.menuLabel, '仲間');
    assert.equal(bagTest.partyTitle, '仲間');
    assert.equal(bagTest.statRows, 6, 'Party screen should show 6 stat bars');
    assert.ok(bagTest.memSeg > 0, 'Weapon-memory segment should be drawn');
    assert.ok(bagTest.brokenText.includes('錆びた旅剣') && bagTest.brokenText.includes('2回'), 'Broken weapon record missing');
    assert.equal(bagTest.firstStat, '最大HP', 'HP should be listed first');
    // 最大HP: サイハ 46+8x2=62 → 端 70。攻撃はどれも 30 以下 → 端 30
    assert.deepEqual(bagTest.groupHeads, ['HP・MP端 = 70', '攻撃・魔力・守り・素早さ端 = 30'], 'Group scales: ' + JSON.stringify(bagTest.groupHeads));
    assert.equal(bagTest.hpAfterRight, '-2px', 'Gauge separators should overflow to the right so no dark line is left at the end');
    // 戦闘中のバッグ: 手番の仲間の得意・上がる量が出て、一覧が画面内に収まる
    for (const [w, h, mobile] of [[360, 640, true], [844, 390, true], [1366, 650, false]]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await loadSave(cdp, {
      pos: VILLAGE_EXIT,
      party: [{ id: 'hero', lv: 3, exp: 0, hp: 40, mp: 10, weaponUid: null }],
      bag: { nextUid: 3, weapons: [{ uid: 1, defId: 'rusty_sword', dur: 3 }, { uid: 2, defId: 'oak_staff', dur: 7 }], items: { potion: 1 } },
      battle: {
        sourceMapId: 'world', symbolId: 'm_e1', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'slime', name: '青スライム', art: 'slime', isBoss: false, hp: 22, maxHp: 22, atk: 1, def: 1, spd: 1, exp: 1, gold: 1, actions: 1 }],
        turnQueue: [{ side: 'ally', id: 'hero', spd: 99 }], guardState: {}, partyGuardMult: 1, endured: [], logs: []
      }
    });
    const battleBag = await cdp.eval(`
      document.getElementById('cmd-bag').click();
      await new Promise(r => setTimeout(r, 50));
      const btns = [...document.querySelectorAll('#battle-sub-panel .wep-btn')].map(b => b.textContent.replace(/\\s+/g, ' '));
      const panel = document.getElementById('battle-sub-panel').getBoundingClientRect();
      return { btns, panelBottom: panel.bottom, panelH: panel.height, h: innerHeight };
    `);
    const sword = battleBag.btns.find((t) => t.includes('錆びた旅剣'));
    const staff = battleBag.btns.find((t) => t.includes('楢の旅杖'));
    assert.ok(sword.includes('得意') && sword.includes('力+4'), 'Battle bag sword: ' + sword);
    assert.ok(!staff.includes('得意') && staff.includes('魔力+2') && staff.includes('技「火の矢」を覚える'), 'Battle bag staff: ' + staff);
    assert.ok(battleBag.panelBottom <= battleBag.h + 1 && battleBag.panelH >= 150, `Battle bag should fit and be tall enough on ${w}x${h}: ${JSON.stringify(battleBag)}`);
    }
    console.log('[PASS] Bag shows favorites & break gains, party screen bars, battle bag fits');

    // 強さ: レベルに武器の記憶の分を足す。記憶が多いと推奨レベルの札が良くなる
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const powerOf = async (bonus) => {
      await loadSave(cdp, { pos: VILLAGE_EXIT, party: [{ id: 'hero', lv: 9, exp: 0, hp: 80, mp: 20, weaponUid: null, bonus }], bag: { nextUid: 1, weapons: [], items: {} } });
      return cdp.eval(`
        document.getElementById('btn-menu-party').click();
        await new Promise(r => setTimeout(r, 50));
        const pill = document.querySelector('#modal-body .power-pill').textContent;
        return { pill, title: document.getElementById('ui-area-rec').title };
      `);
    };
    const noMem = await powerOf({});
    const richMem = await powerOf({ maxHp: 12, atk: 6, def: 3 });
    if (SHOT_DIR) {
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SHOT_DIR, 'shot_power.png'), Buffer.from(shot.data, 'base64'));
    }
    assert.equal(noMem.pill, '強さ 8', 'No memory: ' + JSON.stringify(noMem));
    assert.equal(richMem.pill, '強さ 10', 'Rich memory: ' + JSON.stringify(richMem));
    assert.ok(richMem.title.includes('強さ Lv.10'), 'Rec badge title: ' + richMem.title);
    console.log('[PASS] Party strength adds weapon memories to the level');

    // 14. タブを切り替えても、ダイアログの位置と大きさが変わらない（図鑑・仲間・バッグ）
    for (const [w, h, mobile] of [[390, 844, true], [360, 640, true], [1366, 650, false]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
      await loadSave(cdp, {
        pos: { mapId: 'village', x: 6, y: 5 },
        party: ['hero', 'rosetta', 'serena'].map((id) => ({ id, lv: 3, exp: 0, hp: 30, mp: 5, weaponUid: null })),
        bag: { nextUid: 2, weapons: [{ uid: 1, defId: 'iron_sword', dur: 10 }], items: { potion: 1 } },
        flags: { chests: {}, recruited: { hero: true, rosetta: true, serena: true }, bosses: {} }
      });
      const jitter = await cdp.eval(`
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        const rect = () => { const r = document.getElementById('modal-dialog').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 10) / 10).join(','); };
        const close = () => document.getElementById('modal-close').click();
        const out = {};
        const run = async (name, open, sel) => {
          open(); await wait(40);
          const rects = new Set([rect()]);
          for (const b of [...document.querySelectorAll(sel)]) {
            const id = b.id || b.dataset.cxTab || b.dataset.ptab;
            const fresh = id ? (document.getElementById(id) || document.querySelector('[data-cx-tab="' + id + '"], [data-ptab="' + id + '"]')) : b;
            fresh.click(); await wait(30); rects.add(rect());
          }
          out[name] = [...rects];
          close(); await wait(30);
        };
        await run('codex', () => document.getElementById('btn-menu-codex').click(), '[data-cx-tab]');
        await run('party', () => document.getElementById('btn-menu-party').click(), '[data-ptab]');
        await run('bag', () => document.getElementById('btn-menu-bag').click(), '#btab-w, #btab-i');
        return out;
      `);
      for (const [name, rects] of Object.entries(jitter)) {
        assert.equal(rects.length, 1, `${name} dialog changed size/position when switching tabs on ${w}x${h}: ${rects.join(' | ')}`);
      }
    }
    console.log('[PASS] Tabbed dialogs keep their size when switching tabs');

    // 15. セーブを消えにくくする: 主の保存先が消えた・壊れたら副から戻す／版が上がる前の記録／書き出しと読み込み／やり直しで予備も消える
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await loadSave(cdp, { pos: { mapId: 'village', x: 6, y: 5 }, gold: 777, appVersion: '0.1' });
    const saveA = await cdp.eval(`
      const pre = localStorage.getItem('breakforge_rpg_save_preupdate');
      // 1歩動いて保存（主と副に書かれる）
      document.querySelector('.dpad-btn[data-dir="-1,0"]').click();
      await new Promise(r => setTimeout(r, 300));
      const main = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { preHasOld: !!pre && JSON.parse(pre).appVersion === '0.1', gold: main.gold, x: main.pos.x, ver: main.appVersion };
    `);
    assert.equal(saveA.preHasOld, true, 'Save before a version update should be kept');
    assert.equal(saveA.gold, 777);
    assert.equal(saveA.x, 5);
    // 主の保存先を消して開き直す → 副から戻る
    await cdp.eval(`localStorage.removeItem('breakforge_rpg_save'); window.onbeforeunload = null; return true;`);
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!sessionStorage.getItem('bf_once')) { sessionStorage.setItem('bf_once', '1'); localStorage.removeItem('breakforge_rpg_save'); } } catch (e) {}` }).then(async ({ identifier }) => {
      await cdp.send('Page.reload');
      await new Promise((r) => setTimeout(r, 900));
      await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    });
    const restored = await cdp.eval(`
      return { gold: document.getElementById('ui-gold').textContent, toast: document.getElementById('toast').textContent, main: !!localStorage.getItem('breakforge_rpg_save') };
    `);
    assert.equal(restored.gold, '777', 'Save should be restored from the second store');
    assert.ok(restored.toast.includes('予備から戻しました'), 'Restore toast: ' + restored.toast);
    assert.equal(restored.main, true, 'Restored save should be written back to the main store');
    // 主の保存先が壊れていても副から戻る
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!sessionStorage.getItem('bf_twice')) { sessionStorage.setItem('bf_twice', '1'); localStorage.setItem('breakforge_rpg_save', '{broken'); } } catch (e) {}` }).then(async ({ identifier }) => {
      await cdp.send('Page.reload');
      await new Promise((r) => setTimeout(r, 900));
      await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    });
    const fromBroken = await cdp.eval(`return { gold: document.getElementById('ui-gold').textContent, corrupt: localStorage.getItem('breakforge_rpg_save_corrupted') };`);
    assert.equal(fromBroken.gold, '777', 'Broken main save should fall back to the second store');
    assert.equal(fromBroken.corrupt, '{broken', 'Broken save should be kept aside');
    // 書き出したセーブコードを、別の状態で読み込む
    const code = await cdp.eval(`return window.SaveStore.toCode(localStorage.getItem('breakforge_rpg_save'));`);
    assert.ok(code.startsWith('BFRPG1:'), 'Save code prefix');
    await loadSave(cdp, { pos: { mapId: 'village', x: 6, y: 5 }, gold: 5 });
    const imported = await cdp.eval(`
      window.confirm = () => true;
      document.getElementById('btn-settings').click();
      await new Promise(r => setTimeout(r, 450));
      document.getElementById('m-import').click();
      await new Promise(r => setTimeout(r, 450));
      document.getElementById('m-import-text').value = ${JSON.stringify(code)};
      setTimeout(() => document.getElementById('m-import-go').click(), 0);
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1200));
    const importedGold = await cdp.eval(`return JSON.parse(localStorage.getItem('breakforge_rpg_save')).gold;`);
    assert.equal(importedGold, 777, 'Imported save should replace the current one');
    // 最初からやり直すと、主・副・予備がすべて消える
    const cleared = await cdp.eval(`
      window.confirm = () => true;
      const idbKeys = () => new Promise((res) => { const rq = indexedDB.open('breakforgerpg', 1); rq.onsuccess = () => { const k = rq.result.transaction('saves').objectStore('saves').getAllKeys(); k.onsuccess = () => { res(k.result); rq.result.close(); }; }; rq.onerror = () => res(['error']); });
      const before = await idbKeys();
      document.getElementById('btn-settings').click();
      await new Promise(r => setTimeout(r, 450));
      setTimeout(() => document.getElementById('m-reset-all').click(), 0);
      return { before: before.length };
    `);
    await new Promise((r) => setTimeout(r, 1500));
    const afterReset = await cdp.eval(`
      const vals = await new Promise((res) => { const rq = indexedDB.open('breakforgerpg', 1); rq.onsuccess = () => { const k = rq.result.transaction('saves').objectStore('saves').getAll(); k.onsuccess = () => { res(k.result); rq.result.close(); }; }; rq.onerror = () => res(['error']); });
      const lsBackups = Object.keys(localStorage).filter((k) => k.startsWith('breakforge_rpg_save_')).map((k) => localStorage.getItem(k));
      // やり直したあとは、新しい冒険（所持金 50）の記録だけが残る（前の冒険の 777 は消えている）
      const old = [...vals, ...lsBackups].filter((v) => typeof v === 'string' && v.includes('"gold":777'));
      return { gold: document.getElementById('ui-gold').textContent, oldLeft: old.length };
    `);
    assert.ok(cleared.before >= 1, 'Second store should have had saves before reset');
    assert.equal(afterReset.gold, '50', 'Reset should start a new game');
    assert.equal(afterReset.oldLeft, 0, 'Reset should clear the old adventure from every store and backup');
    console.log('[PASS] Save survives a missing/broken main store, keeps pre-update copy, export/import, reset clears all');

    // 16. 連続タップで話しかけても、開いた直後のタップでダイアログが閉じない
    {
      const { identifier } = await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__bfModalGuardMs = 400;' });
      await loadSave(cdp, { pos: { mapId: 'village', x: 9, y: 3 } });
      const guard = await cdp.eval(`
        const dlg = document.getElementById('modal-dialog');
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        // 北の村長に向かって歩くと会話が開く。続けて背景（ダイアログの外）と「閉じる」を素早くタップ
        document.querySelector('.dpad-btn[data-dir="0,-1"]').click();
        const opened = dlg.open;
        await wait(60);
        dlg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const okBtn = document.getElementById('m-close-ok');
        if (okBtn) okBtn.click();
        await wait(60);
        const stillOpen = dlg.open;
        await wait(450);
        dlg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await wait(30);
        return { opened, stillOpen, closedLater: !dlg.open };
      `);
      await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      assert.equal(guard.opened, true, 'Talking should open the dialog');
      assert.equal(guard.stillOpen, true, 'Taps right after opening must not close the dialog');
      assert.equal(guard.closedLater, true, 'Tapping outside later should close the dialog');
      console.log('[PASS] Dialog ignores taps right after opening (rapid tapping while walking)');
    }

    // 17. 画面下の通知: 明るい文字で読める／ダイアログが開いていても手前に見える
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await loadSave(cdp, { pos: { mapId: 'village', x: 6, y: 5 } });
    const toastTest = await cdp.eval(`
      const lum = (c) => { const [r, g, b] = c.match(/\\d+(\\.\\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      document.getElementById('btn-settings').click();
      await new Promise(r => setTimeout(r, 60));
      document.getElementById('m-save-now').click();
      await new Promise(r => setTimeout(r, 60));
      const el = document.getElementById('toast');
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      return {
        text: el.textContent, visible: !el.hidden && r.width > 0,
        // ダイアログより後からポップオーバー（いちばん手前の層）として開いていれば、ダイアログの上に出る
        onTop: el.matches(':popover-open') && el.parentElement === document.body,
        textLum: lum(st.color), bgLum: lum(getComputedStyle(document.documentElement).getPropertyValue('--panel').trim().replace(/^#(..)(..)(..)$/, (m, a, b, c) => 'rgb(' + [a, b, c].map(h => parseInt(h, 16)).join(',') + ')'))
      };
    `);
    assert.equal(toastTest.text, 'セーブしました');
    assert.equal(toastTest.visible, true, 'Toast should be visible');
    assert.equal(toastTest.onTop, true, 'Toast should be shown above an open dialog');
    const contrast = (Math.max(toastTest.textLum, toastTest.bgLum) + 0.05) / (Math.min(toastTest.textLum, toastTest.bgLum) + 0.05);
    assert.ok(contrast >= 7, `Toast text should be readable (contrast ${contrast.toFixed(1)})`);
    console.log('[PASS] Toast is readable and shown above dialogs');

    // 19. 世界地図と推奨レベル／タップで行き先へ歩く
    await loadSave(cdp, { pos: VILLAGE_EXIT, defeatedEnemies: { world: Object.fromEntries(WORLD.enemies.map((e) => [e.id, true])) } });
    const worldTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      const save = () => JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const migrated = save().pos;
      const area = q('#ui-area-name').textContent;
      const rec = q('#ui-area-rec').textContent, recCls = q('#ui-area-rec').className;
      // 見えている少し離れたマスを押すと、そこまで歩く
      const target = [...document.querySelectorAll('#map-grid [data-goto]')].find((b) => {
        const [x, y] = b.dataset.goto.split(',').map(Number);
        return Math.abs(x - migrated.x) + Math.abs(y - migrated.y) >= 2 && !b.querySelector('.tile-entity');
      });
      const [tx, ty] = target.dataset.goto.split(',').map(Number);
      target.click();
      await wait(1200);
      const arrived = save().pos;
      // 世界地図のタブ
      q('#btn-map').click();
      await wait(60);
      const hereTitle = q('#modal-title').textContent;
      q('[data-map-tab="world"]').click();
      await wait(60);
      const rows = [...document.querySelectorAll('#modal-body .wm-row')].map((r) => r.textContent.replace(/\\s+/g, ' ').trim());
      const mini = document.querySelectorAll('#modal-body .world-mini .wm').length;
      const me = document.querySelectorAll('#modal-body .world-mini .wm.me').length;
      return { migrated, area, rec, recCls, target: [tx, ty], arrived: [arrived.x, arrived.y], hereTitle, rows, mini, me };
    `);
    assert.deepEqual(worldTest.migrated, VILLAGE_EXIT);
    assert.equal(worldTest.area, 'エルダ草原');
    assert.equal(worldTest.rec, '推奨 Lv.1');
    assert.deepEqual(worldTest.arrived, worldTest.target, 'Tapping a tile should walk there');
    assert.equal(worldTest.hereTitle, '地図');
    assert.equal(worldTest.mini, WORLD.width * WORLD.height, 'World map should draw the whole overworld');
    assert.equal(worldTest.me, 1, 'World map should mark the current position');
    assert.ok(worldTest.rows.some((r) => r.includes('エルダ草原') && r.includes('今ここ') && r.includes('推奨 Lv.1')), 'World list: ' + worldTest.rows.join(' | '));
    assert.ok(worldTest.rows.some((r) => r.includes('???') && r.includes('推奨 Lv.20')), 'Unvisited places should be hidden but show the level');
    console.log('[PASS] World map with recommended levels, tap-to-walk');

    // 19a. 前の版のセーブ: 前の仲間は新しい仲間に置き換わり、地上にいたら村から再開する
    await loadSave(cdp, {
      saveVersion: 3, pos: { mapId: 'world', x: 12, y: 23 },
      party: ['hero', 'gard', 'lila'].map((id) => ({ id, lv: 6, exp: 0, hp: 30, mp: 5, weaponUid: null, bonus: { atk: 3 } })),
      flags: { chests: {}, recruited: { hero: true, gard: true, lila: true }, bosses: { s_boss: true } },
      revealed: { world: ['12,23'], village: ['6,7'] }
    });
    const migTest = await cdp.eval(`
      const s = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { ids: s.party.map((m) => m.id), atk: s.party[1].bonus.atk, lv: s.party[2].lv, rec: s.flags.recruited, pos: s.pos, leader: s.leaderId, world: (s.revealed.world || []).length, area: document.getElementById('ui-area-name').textContent, pick: document.getElementById('pick-dialog').open };
    `);
    assert.deepEqual(migTest.ids, ['hero', 'rosetta', 'serena']);
    assert.equal(migTest.atk, 3, 'Growth should carry over to the new companion');
    assert.equal(migTest.lv, 6);
    assert.ok(migTest.rec.rosetta && migTest.rec.serena && !migTest.rec.gard, 'Recruit flags should be renamed: ' + JSON.stringify(migTest.rec));
    assert.equal(migTest.leader, 'hero');
    assert.equal(migTest.pos.mapId, 'village');
    assert.equal(migTest.area, 'はじまりの村 エルダ');
    assert.equal(migTest.pick, false, 'An old save should not ask for a protagonist');
    console.log('[PASS] Old saves: companions are replaced, world position moves to the village');

    // 19b. 宿屋に泊まると全回復し、次の数戦の効き目が付く（焚き火にはない）
    await loadSave(cdp, { pos: { mapId: 'village', x: 3, y: 2 }, gold: 100 });
    const innTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      const save = () => JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const before = { hidden: q('#ui-inn-buff').hidden };
      q('.dpad-btn[data-dir="-1,0"]').click();
      await wait(100);
      const title = q('#modal-title').textContent;
      const body = q('#modal-body').textContent;
      q('#m-inn-stay').click();
      await wait(100);
      const s = save();
      return { before, title, body, innBuff: s.innBuff, gold: s.gold, badge: q('#ui-inn-buff').hidden ? '' : q('#ui-inn-buff').textContent };
    `);
    assert.equal(innTest.before.hidden, true, 'Inn badge should be hidden before staying');
    assert.equal(innTest.title, '宿屋「炉端亭」');
    assert.ok(innTest.body.includes('経験値とお金'), 'Inn dialog should explain the effect');
    assert.equal(innTest.innBuff, 5);
    assert.equal(innTest.gold, 85);
    assert.equal(innTest.badge, '宿の効き目 あと5戦');
    console.log('[PASS] Inn stay gives a buff for the next battles');

    // 19c. 物語の場面: ボスの口上・倒したあとの場面・進み具合で変わる町の人・休んだときの掛け合い
    await loadSave(cdp, { pos: { mapId: 'shrine', x: 7, y: 2 } });
    const introTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      q('.dpad-btn[data-dir="0,-1"]').click();
      await wait(100);
      const title = q('#modal-title').textContent;
      const text = q('#modal-body').textContent;
      const battleBefore = !q('#battle-view').hidden;
      await wait(450);
      q('#btn-scene-ok').click();
      await wait(150);
      const s = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { title, text, battleBefore, battleAfter: !q('#battle-view').hidden, seen: !!s.flags.scenes['intro:s_boss'] };
    `);
    assert.equal(introTest.title, '錆びた巨像・グラナ');
    assert.ok(introTest.text.includes('テンチ'), 'Boss intro text expected');
    assert.equal(introTest.battleBefore, false, 'Battle should wait for the intro');
    assert.equal(introTest.battleAfter, true, 'Battle should start after the intro');
    assert.equal(introTest.seen, true);
    assert.equal(await cdp.eval('return window.Sound.scene()'), 'boss', 'Boss battle should pick the boss music');

    await loadSave(cdp, {
      pos: { mapId: 'sea_cave_2', x: 1, y: 1 },
      party: [{ id: 'hero', lv: 20, exp: 0, hp: 200, mp: 40, weaponUid: null }, { id: 'rosetta', lv: 20, exp: 0, hp: 200, mp: 10, weaponUid: null }],
      bag: { nextUid: 5, weapons: [], items: {} },
      flags: { chests: {}, recruited: { hero: true, rosetta: true }, bosses: { s_boss: true } },
      battle: {
        sourceMapId: 'sea_cave_2', symbolId: 'sc2_boss', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'boss_karkinos', name: '大鋏の主', art: 'crab', isBoss: true, hp: 1, maxHp: 900, atk: 1, def: 0, spd: 1, exp: 10, gold: 10, actions: 2 }],
        turnQueue: [{ side: 'ally', id: 'hero', spd: 99 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: []
      }
    });
    const afterTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      q('#cmd-attack').click();
      for (let i = 0; i < 40 && !q('#btn-result-ok'); i++) await new Promise(r => setTimeout(r, 50));
      q('#btn-result-ok').click();
      await new Promise(r => setTimeout(r, 50));
      return { title: q('#modal-title').textContent, text: q('#modal-body').textContent, faces: q('#modal-body').querySelectorAll('.scene-line').length };
    `);
    assert.equal(afterTest.title, '戦いのあとで');
    assert.ok(afterTest.text.includes('共用の錨') && afterTest.text.includes('海に沈めるもの'), 'Both party members should react: ' + afterTest.text);
    assert.ok(!afterTest.text.includes('砂糖漬け'), 'Absent members should not speak');
    assert.ok(afterTest.text.includes('残りの主は 2 体'), 'Thorn line should count the remaining bosses');

    await loadSave(cdp, { pos: { mapId: 'village', x: 9, y: 3 }, flags: { chests: {}, recruited: { hero: true }, bosses: { s_boss: true } } });
    const npcStage = await cdp.eval(`
      document.querySelector('.dpad-btn[data-dir="0,-1"]').click();
      await new Promise(r => setTimeout(r, 100));
      return document.querySelector('#modal-body').textContent;
    `);
    assert.ok(npcStage.includes('小石'), 'Village chief should talk about the beaten colossus: ' + npcStage);

    await loadSave(cdp, {
      pos: { mapId: 'world', x: 47, y: 33 },
      party: [{ id: 'hero', lv: 5, exp: 0, hp: 10, mp: 5, weaponUid: null }, { id: 'luciel', lv: 5, exp: 0, hp: 10, mp: 5, weaponUid: null }],
      flags: { chests: {}, recruited: { hero: true, luciel: true }, bosses: {} }
    });
    const banterTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      q('.dpad-btn[data-dir="1,0"]').click();
      await wait(100);
      const first = { title: q('#modal-title').textContent, text: q('#modal-body').textContent };
      await wait(450);
      q('#btn-scene-ok').click();
      await wait(50);
      q('.dpad-btn[data-dir="-1,0"]').click();
      await wait(50);
      q('.dpad-btn[data-dir="1,0"]').click();
      await wait(100);
      const s = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { first, againOpen: q('#modal-dialog').open, seen: !!s.flags.scenes['banter:meg_kona'] };
    `);
    assert.equal(banterTest.first.title, '焚き火を囲んで');
    assert.ok(banterTest.first.text.includes('コナって'), 'Meg and Kona banter expected: ' + banterTest.first.text);
    assert.equal(banterTest.againOpen, false, 'The same banter should not repeat');
    assert.equal(banterTest.seen, true);
    console.log('[PASS] Story scenes: boss intro, after-battle reactions, NPC stages, camp banter');

    // 19d. 地図の形が変わって木や岩の上になった前のセーブは、同じ地方の近くの歩けるマスへ移る
    const blocked = (() => {
      for (let y = 0; y < WORLD.height; y++) for (let x = 0; x < WORLD.width; x++) {
        if (WORLD.rows[y][x] === 'T' && GD.zoneAt(WORLD, x, y).id === 'meadow' && Math.abs(x - VILLAGE_EXIT.x) + Math.abs(y - VILLAGE_EXIT.y) > 3
          && DIRS.some(([dx, dy]) => '.=:'.includes(WORLD.rows[y + dy][x + dx]))) return { x, y };
      }
      return null;
    })();
    await loadSave(cdp, { pos: { mapId: 'world', ...blocked } });
    const moved = await cdp.eval(`
      const s = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const m = window.GameData.MAPS.world;
      return { x: s.pos.x, y: s.pos.y, ch: m.rows[s.pos.y][s.pos.x], zone: window.GameData.zoneAt(m, s.pos.x, s.pos.y).id, area: document.getElementById('ui-area-name').textContent };
    `);
    assert.ok('.=:'.includes(moved.ch), 'Moved position should be walkable: ' + JSON.stringify(moved));
    assert.equal(moved.zone, 'meadow');
    assert.ok(Math.abs(moved.x - blocked.x) + Math.abs(moved.y - blocked.y) <= 3, 'Should move to a nearby tile: ' + JSON.stringify(moved));
    console.log('[PASS] Saves standing on a now-blocked tile move to a nearby walkable tile');

    // 19e. 魔王を倒すと旅の終わりの場面が出て、閉じるとそのまま旅を続けられる
    await loadSave(cdp, {
      pos: { mapId: 'castle_2', x: 7, y: 2 },
      party: [{ id: 'hero', lv: 24, exp: 0, hp: 200, mp: 40, weaponUid: null }],
      bag: { nextUid: 5, weapons: [], items: {} },
      battle: {
        sourceMapId: 'castle_2', symbolId: 'cs2_boss', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'boss_noctis', name: '魔王カホウ', art: 'demon', isBoss: true, hp: 1, maxHp: 4800, atk: 1, def: 0, spd: 1, exp: 10, gold: 10, actions: 2 }],
        turnQueue: [{ side: 'ally', id: 'hero', spd: 99 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: []
      }
    });
    const endingTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const art = !!document.querySelector('.battle-stage .enemy-art');
      q('#cmd-attack').click();
      // 勝つと結果の画面が出る。「つづける」を押すと旅の終わりの場面が開く
      for (let i = 0; i < 40 && !q('#btn-result-ok'); i++) await new Promise(r => setTimeout(r, 50));
      q('#btn-result-ok').click();
      await new Promise(r => setTimeout(r, 50));
      // 先に「戦いのあとで」の場面が出て、閉じると旅の終わりへ続く
      const afterTitle = q('#modal-title').textContent;
      const afterText = q('#modal-body').textContent;
      await new Promise(r => setTimeout(r, 450));
      q('#btn-scene-ok').click();
      await new Promise(r => setTimeout(r, 50));
      const title = q('#modal-title').textContent;
      const open = q('#modal-dialog').open;
      const endText = q('#modal-body').textContent;
      const s1 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      await new Promise(r => setTimeout(r, 450));
      q('#btn-ending-close').click();
      await new Promise(r => setTimeout(r, 50));
      return { art, title, open, ending: s1.flags.ending, boss: !!s1.flags.bosses.cs2_boss, closed: !q('#modal-dialog').open, endText, afterTitle, afterText };
    `);
    assert.equal(endingTest.afterTitle, '戦いのあとで', 'After-battle scene should come before the ending');
    assert.ok(endingTest.afterText.includes('日よけの幕') && endingTest.afterText.includes('おじいちゃん'), 'Demon lord scene should reveal the sunshade and show Meg: ' + endingTest.afterText);
    assert.equal(endingTest.art, true, 'Demon lord art should be drawn');
    assert.equal(endingTest.open, true, 'Ending dialog should open');
    assert.equal(endingTest.title, '旅の終わり');
    assert.ok(endingTest.endText.includes('エルダ村の鍛冶場に'), 'Meg ending text expected: ' + endingTest.endText);
    assert.equal(endingTest.ending, true);
    assert.equal(endingTest.boss, true);
    assert.equal(endingTest.closed, true, 'Ending dialog should close');
    console.log('[PASS] Defeating the demon lord shows the ending and the journey continues');

    // 19f. クリア後: カホウから目録をもらって隠し蔵に入り、階を下り、番人を倒すと新しい目録が手に入る
    const deepBase = {
      party: [{ id: 'hero', lv: 30, exp: 0, hp: 500, mp: 60, weaponUid: null }],
      bag: { nextUid: 5, weapons: [], items: {} },
      flags: { chests: {}, recruited: { hero: true }, bosses: { cs2_boss: true }, clearedArea1: true, camps: {}, scenes: {}, ending: true }
    };
    await loadSave(cdp, { ...deepBase, pos: { mapId: 'castle_2', x: 8, y: 2 } });
    const deepTalk = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const label = q('#btn-inspect').textContent;
      q('#btn-inspect').click();
      await new Promise(r => setTimeout(r, 50));
      const title = q('#modal-title').textContent;
      const s0 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      q('[data-deep-go]').click();
      await new Promise(r => setTimeout(r, 50));
      const s1 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const map = window.GameData.MAPS.deep;
      return { label, title, maps: s0.deep.maps, found: s0.deep.found, pos: s1.pos, run: s1.deep.run, area: q('#ui-area-name').textContent,
        stair: map.portals.find(p => p.deepDown), floors: s1.deep.maps[0].floors, save: s1 };
    `);
    assert.equal(deepTalk.label, '話す');
    assert.equal(deepTalk.title, '宝物庫番 カホウ');
    assert.deepEqual(deepTalk.found, ['cs2_kahou']);
    assert.equal(deepTalk.maps.length, 1);
    assert.equal(deepTalk.maps[0].lv, 25);
    assert.equal(deepTalk.pos.mapId, 'deep');
    assert.deepEqual(deepTalk.run, { uid: deepTalk.maps[0].uid, floor: 1, bossDown: false, exit: { mapId: 'castle_2', x: 8, y: 2, label: '蔵を出て魔王城 玉座の間へ' } });
    assert.ok(deepTalk.area.endsWith('1階'), 'Area name should show the floor: ' + deepTalk.area);
    assert.ok(deepTalk.stair, 'Floor 1 should have stairs down');

    // 階段の上で調べると、次の階へ下りる（読み込み直しても同じ階が作られる）
    await loadSave(cdp, { ...deepTalk.save, pos: { mapId: 'deep', x: deepTalk.stair.x, y: deepTalk.stair.y } });
    const deepDown = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const label = q('#btn-inspect').textContent;
      q('#btn-inspect').click();
      await new Promise(r => setTimeout(r, 50));
      const s1 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { label, run: s1.deep.run, pos: s1.pos, area: q('#ui-area-name').textContent };
    `);
    assert.equal(deepDown.label, '下りる');
    assert.equal(deepDown.run.floor, 2);
    assert.equal(deepDown.pos.mapId, 'deep');
    assert.ok(deepDown.area.endsWith('2階'), deepDown.area);

    // いちばん下の階の番人に勝つ
    const lastSave = { ...deepTalk.save, deep: { ...deepTalk.save.deep, run: { ...deepTalk.save.deep.run, floor: deepTalk.floors } } };
    await loadSave(cdp, lastSave);
    const bossInfo = await cdp.eval(`
      const map = window.GameData.MAPS.deep;
      const b = map.enemies.find(e => e.guardian);
      return { x: b.x, y: b.y, boss: window.GameData.ENCOUNTER_GROUPS[b.group][0], hasStair: map.portals.some(p => p.deepDown) };
    `);
    assert.equal(bossInfo.hasStair, false, 'Last floor should have no stairs down');
    await loadSave(cdp, {
      ...lastSave,
      pos: { mapId: 'deep', x: bossInfo.x, y: bossInfo.y },
      battle: {
        sourceMapId: 'deep', symbolId: 'dp_boss', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: bossInfo.boss, name: '番人', art: 'golem', isBoss: true, hp: 1, maxHp: 9000, atk: 1, def: 0, spd: 1, exp: 10, gold: 10, dropWeapon: 'vault_blade', dropRate: 1, actions: 2 }],
        turnQueue: [{ side: 'ally', id: 'hero', spd: 99 }],
        guardState: {}, partyGuardMult: 1, endured: [], logs: []
      }
    });
    const deepWin = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      q('#cmd-attack').click();
      for (let i = 0; i < 40 && !q('#btn-result-ok'); i++) await new Promise(r => setTimeout(r, 50));
      const resultText = q('#battle-result').textContent;
      q('#btn-result-ok').click();
      await new Promise(r => setTimeout(r, 50));
      const s1 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const label = q('#btn-inspect').textContent;
      q('#btn-inspect').click();
      await new Promise(r => setTimeout(r, 50));
      const s2 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      return { resultText, maps: s1.deep.maps, run: s1.deep.run, best: s1.deep.best, bossFlag: !!s1.flags.bosses.dp_boss,
        weapons: s1.bag.weapons.map(w => w.defId), label, outPos: s2.pos, outRun: s2.deep.run };
    `);
    assert.ok(deepWin.resultText.includes('新しい目録'), 'Result should tell about the new map: ' + deepWin.resultText);
    assert.equal(deepWin.maps.length, 2);
    assert.ok(deepWin.maps[1].lv >= 27 && deepWin.maps[1].lv <= 29, 'New map level: ' + deepWin.maps[1].lv);
    assert.equal(deepWin.maps[0].cleared, 1);
    assert.equal(deepWin.best, 25);
    assert.equal(deepWin.run.bossDown, true);
    assert.equal(deepWin.bossFlag, false, 'Guardian should not be stored as a story boss');
    assert.ok(deepWin.weapons.includes('vault_blade'));
    assert.equal(deepWin.label, '出る', 'An exit should appear where the guardian stood');
    assert.equal(deepWin.outPos.mapId, 'castle_2');
    assert.equal(deepWin.outRun, null, 'Leaving the vault should end the run');
    console.log('[PASS] Post-game vaults: maps from Kahou, stairs down, and the guardian gives a deeper map');

    // 19g. 序盤: 地上の洞穴を調べると、その地方に合った目録が手に入り、出ると洞穴の前に戻る
    await loadSave(cdp, {
      party: [{ id: 'hero', lv: 3, exp: 0, hp: 80, mp: 10, weaponUid: null }],
      bag: { nextUid: 5, weapons: [], items: {} },
      flags: { chests: {}, recruited: { hero: true }, bosses: {}, clearedArea1: false, camps: {}, scenes: {} },
      pos: { mapId: 'world', x: 12, y: 34 }
    });
    const caveTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const label = q('#btn-inspect').textContent;
      q('#btn-inspect').click();
      await new Promise(r => setTimeout(r, 50));
      const title = q('#modal-title').textContent;
      const s0 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      q('[data-deep-go]').click();
      await new Promise(r => setTimeout(r, 50));
      const s1 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const map = window.GameData.MAPS.deep;
      const exit = map.portals.find(p => p.deepExit);
      return { label, title, maps: s0.deep.maps, found: s0.deep.found, pos: s1.pos, exit, rec: map.recLevel, save: s1 };
    `);
    assert.equal(caveTest.label, '調べる');
    assert.equal(caveTest.title, '古い洞穴');
    assert.deepEqual(caveTest.found, ['deep_cave_meadow']);
    assert.equal(caveTest.maps.length, 1);
    assert.equal(caveTest.maps[0].lv, 3, 'Meadow cave should give a low-level map');
    assert.equal(caveTest.pos.mapId, 'deep');
    assert.equal(caveTest.rec, 3);
    assert.equal(caveTest.exit.toMap, 'world');
    await loadSave(cdp, { ...caveTest.save, pos: { mapId: 'deep', x: caveTest.exit.x, y: caveTest.exit.y } });
    const caveOut = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      const label = q('#btn-inspect').textContent;
      q('#btn-inspect').click();
      await new Promise(r => setTimeout(r, 50));
      const s1 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const st = window.Deep.foeStats('kobold', 3, 'cave', false);
      return { label, pos: s1.pos, run: s1.deep.run, hp: st.maxHp, tier: window.Deep.vaultWeaponsFor(3) };
    `);
    assert.equal(caveOut.label, '出る');
    assert.deepEqual(caveOut.pos, { mapId: 'world', x: 12, y: 34 }, 'Leaving should return to the cave');
    assert.equal(caveOut.run, null);
    assert.ok(caveOut.hp < 150, 'Low-level vault foes should be weak: ' + caveOut.hp);
    assert.ok(caveOut.tier.includes('vault_sword_1'), JSON.stringify(caveOut.tier));
    console.log('[PASS] Early vaults: overworld caves give a map and lead back outside');

    // 20. Responsive viewports check (360x640, 844x390, 1366x768)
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
