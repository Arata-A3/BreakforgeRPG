import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SHOT_DIR = process.argv[2] || null;
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version;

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
  const files = ['index.html', 'version.json', 'css/style.css', 'js/version-history.js', 'js/sprites.js', 'js/icons.js', 'js/data.js', 'js/save-store.js', 'js/codex.js', 'js/app.js'];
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

  // 公開に要るもの: head の項目、manifest、サービスワーカー
  for (const re of [/<title>BreakforgeRPG<\/title>/, /name="description"/, /rel="icon"/, /rel="apple-touch-icon"/, /rel="manifest"/, /og:image/]) {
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
async function loadSave(cdp, save) {
  await cdp.send('Page.navigate', { url: 'about:blank' });
  await new Promise((r) => setTimeout(r, 150));
  const { identifier } = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('breakforge_rpg_save', ${JSON.stringify(JSON.stringify(save))});`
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
    assert.equal(initCheck.ver, 'v' + VERSION);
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
      return { open, hasVer: txt.includes('v' + ${JSON.stringify(VERSION)}) };
    `);
    assert.equal(vhOk.open, true);
    assert.equal(vhOk.hasVer, true);
    console.log('[PASS] VersionHistory modal works');

    // 3. 村の入口 (6,7) から上・上・左・左・上・左に歩いてグレタ (3,4) に話しかける
    const recruitRes = await cdp.eval(`
      const step = (dir) => document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click();
      step('0,-1'); step('0,-1'); step('-1,0'); step('-1,0'); step('0,-1'); step('-1,0');
      await new Promise(r => setTimeout(r, 100));
      const title = document.getElementById('modal-title').textContent;
      document.getElementById('m-recruit-yes').click();
      await new Promise(r => setTimeout(r, 100));
      return {
        title,
        partyCount: document.querySelectorAll('#explore-party .member-card:not(.empty)').length
      };
    `);
    assert.equal(recruitRes.title, '重戦士グレタ');
    assert.equal(recruitRes.partyCount, 2);
    console.log('[PASS] Map movement & companion recruitment');

    // 4. 村の出口（下の (6,8)）から地上へ出ると、エルダ草原
    const meadowRes = await cdp.eval(`
      const step = (dir) => document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click();
      step('0,1'); step('1,0'); step('0,1'); step('0,1'); step('1,0'); step('0,1');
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
      raw.pos = { mapId: 'world', x: 5, y: 19 };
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
      // 西の (4,19) に青スライム（m_e1）がいる
      document.querySelector('.dpad-btn[data-dir="-1,0"]').click();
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
      pos: { mapId: 'world', x: 5, y: 20 },
      party: [
        { id: 'hero', lv: 1, exp: 0, hp: 0, mp: 0, weaponUid: null },
        { id: 'lila', lv: 3, exp: 0, hp: 30, mp: 30, weaponUid: null, skills: ['healing_light', 'revive_prayer'] }
      ],
      bag: { nextUid: 5, weapons: [], items: {} },
      battle: {
        sourceMapId: 'world', symbolId: 'm_e3', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'goblin', name: '野良ゴブリン', art: 'goblin', isBoss: false, hp: 30, maxHp: 32, atk: 1, def: 2, spd: 1, exp: 14, gold: 20, actions: 1 }],
        turnQueue: [{ side: 'ally', id: 'lila', spd: 99 }],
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
      const healSelfEnabled = !q('[data-target-ally="lila"]').disabled;
      q('#sub-back').click();
      q('#cmd-skill').click();
      q('[data-use-skill="revive_prayer"]').click();
      const reviveSelfDisabled = q('[data-target-ally="lila"]').disabled;
      q('[data-target-ally="hero"]').click();
      await new Promise(r => setTimeout(r, 50));
      const heroHp = document.querySelector('#battle-party .member-card .stat-hp').textContent;
      return { inBattle, resumed, banner1, fleeBlocked, sameTurn: banner1 === banner2, healDeadDisabled, healSelfEnabled, reviveSelfDisabled, heroHp };
    `);
    assert.equal(resumeTest.inBattle, true, 'Saved battle was not resumed');
    assert.equal(resumeTest.resumed, true, 'Resume log missing');
    assert.ok(resumeTest.banner1.includes('リラ'), 'Resumed turn should be Lila: ' + resumeTest.banner1);
    assert.equal(resumeTest.fleeBlocked, true, 'Flee from strong enemy should be blocked');
    assert.equal(resumeTest.sameTurn, true, 'Blocked flee should not consume the turn');
    assert.equal(resumeTest.healDeadDisabled, true, 'Heal should not target a fallen ally');
    assert.equal(resumeTest.healSelfEnabled, true, 'Heal should target a standing ally');
    assert.equal(resumeTest.reviveSelfDisabled, true, 'Revive should not target a standing ally');
    assert.ok(!resumeTest.heroHp.startsWith('0/'), 'Revive did not work: ' + resumeTest.heroHp);
    console.log('[PASS] Battle resume, strong-enemy flee block, heal/revive targeting');

    // 7. 連続攻撃の砕撃は最後の一撃だけ / 2本目を壊して上位技を閃く
    await loadSave(cdp, {
      pos: { mapId: 'world', x: 5, y: 20 },
      party: [{ id: 'seth', lv: 3, exp: 0, hp: 40, mp: 20, weaponUid: 1, skills: ['twin_fang'], brokenCounts: { yew_bow: 1 } }],
      bag: { nextUid: 5, weapons: [{ uid: 1, defId: 'thief_dagger', dur: 1 }], items: {} },
      battle: {
        sourceMapId: 'world', symbolId: 'm_e1', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'slime', name: '青スライム', art: 'slime', isBoss: false, hp: 999, maxHp: 999, atk: 1, def: 0, spd: 1, exp: 1, gold: 1, actions: 1 }],
        turnQueue: [{ side: 'ally', id: 'seth', spd: 99 }],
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

    // 8. 森の北の石門は、古祠の巨像を倒すまで開かない（地上の地図）
    await loadSave(cdp, { pos: { mapId: 'world', x: 30, y: 15 }, flags: { chests: {}, recruited: { hero: true }, bosses: {} }, defeatedEnemies: { world: Object.fromEntries(['m_e1', 'm_e2', 'm_e4', 'f_e1', 'f_e2', 'f_e4', 'mt_e1', 'mt_e2', 'mt_e3', 'c_e1', 'c_e2', 'c_e3'].map((id) => [id, true])) } });
    const lockTest = await cdp.eval(`
      document.querySelector('.dpad-btn[data-dir="0,-1"]').click();
      await new Promise(r => setTimeout(r, 50));
      return {
        area: document.getElementById('ui-area-name').textContent,
        log: document.getElementById('explore-log').textContent
      };
    `);
    assert.equal(lockTest.area, '霧の深森', 'Locked gate should not let the party through');
    assert.ok(lockTest.log.includes('閉ざされている'), 'Locked door message missing');
    await loadSave(cdp, { pos: { mapId: 'world', x: 30, y: 15 }, flags: { chests: {}, recruited: { hero: true }, bosses: { s_boss: true } }, defeatedEnemies: { world: Object.fromEntries(['m_e1', 'm_e2', 'm_e4', 'f_e1', 'f_e2', 'f_e4', 'mt_e1', 'mt_e2', 'mt_e3', 'c_e1', 'c_e2', 'c_e3'].map((id) => [id, true])) } });
    const openTest = await cdp.eval(`
      const step = (dir, n) => { for (let i = 0; i < n; i++) document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click(); };
      step('0,-1', 2);
      await new Promise(r => setTimeout(r, 50));
      const mountain = document.getElementById('ui-area-name').textContent;
      // 山道の道を北へ、西へ、北へ進んで鉱夫の町へ
      step('0,-1', 3); step('-1,0', 3); step('0,-1', 4);
      await new Promise(r => setTimeout(r, 50));
      return { mountain, town: document.getElementById('ui-area-name').textContent };
    `);
    assert.equal(openTest.mountain, 'ガルナ山道', 'Gate should open after the boss');
    assert.equal(openTest.town, '鉱夫の町 ガルナ', 'Mountain road should lead to the town');
    const errs = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    assert.equal(errs.length, 0, 'Runtime exceptions occurred: ' + JSON.stringify(errs));
    console.log('[PASS] Stone gate lock/unlock on the world map & mountain town access');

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
    assert.ok(codexTest.weapons.includes('錆びた旅剣') && codexTest.weapons.includes('青スライムが落とす（28%）'), 'Weapon sources missing');
    assert.ok(!codexTest.weapons.includes('玻璃の短剣'), 'Unseen weapon name should be hidden');
    assert.ok(codexTest.weapons.includes('霧の深森の宝箱'), 'Unseen weapon should still show where to get it');
    assert.ok(codexTest.monsters.includes('青スライム') && codexTest.monsters.includes('HP 53'), 'Seen monster details missing');
    // 青スライム: 錆びた旅剣 28%、薬草の水薬 (1-0.28)*0.28 = 20.2%
    assert.ok(codexTest.monsters.includes('（20.2%）'), 'Item drop rate missing');
    assert.ok(!codexTest.monsters.includes('黒鉄の大蛇'), 'Unseen boss name should be hidden');
    assert.ok(codexTest.monsters.includes('古坑道 最深部「???」'), 'Unseen boss should show only its place');
    assert.ok(codexTest.items.includes('薬草の水薬') && codexTest.items.includes('40 G'), 'Item shop price missing');
    assert.ok(codexTest.places.includes('鍛冶武器屋') && codexTest.places.includes('鉱夫の町 ガルナ'), 'Places tab missing info');
    assert.ok(codexTest.places.includes('を倒すと開く'), 'Locked route hint missing');
    assert.ok(codexTest.party.includes('アイラ') && codexTest.party.includes('霧の深森で仲間になる'), 'Party tab missing info');
    assert.ok(codexTest.rules.includes('砕撃') && codexTest.rules.includes('65%'), 'Rules tab missing info');
    assert.ok(codexTest.skills.includes('疾風斬り') === false && codexTest.skills.includes('鉄の長剣') === false, 'Unknown skill / unseen weapon should be hidden');
    assert.ok(codexTest.combos.includes('進み具合'), 'Combo progress missing');
    console.log('[PASS] Codex tabs, hidden entries, drop rates & sources');

    // 10. 探索画面: 4人そろっても、移動ボタンとメニューが1画面に収まる
    for (const [w, h] of [[360, 640], [375, 667], [390, 844], [412, 915], [375, 812], [844, 390], [667, 375]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
      await loadSave(cdp, {
        pos: { mapId: 'village', x: 6, y: 5 },
        party: ['hero', 'gard', 'lila', 'seth'].map((id) => ({ id, lv: 5, exp: 0, hp: 20, mp: 5, weaponUid: null })),
        flags: { chests: {}, recruited: { hero: true, gard: true, lila: true, seth: true }, bosses: {} }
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
    assert.equal(uxTest.objective1, '村を出て、エルダ草原を歩いてみよう');
    assert.ok(uxTest.mapTitle.includes('地図'), 'Map modal title: ' + uxTest.mapTitle);
    assert.equal(uxTest.mapTiles, 12 * 9, 'Full map should draw every tile');
    assert.equal(uxTest.xAfterHold, 3, 'Hold should walk west until the pond');
    assert.equal(uxTest.xAfterTap, 4, 'A quick press should move exactly one step');
    assert.equal(uxTest.xHoldOff, 4, 'With hold-walk off, pressing should not move');
    assert.equal(uxTest.xClickOff, 5, 'With hold-walk off, a click should move one step');
    assert.equal(uxTest.holdSetting, false, 'Hold-walk setting should be saved');
    await loadSave(cdp, {
      pos: { mapId: 'world', x: 26, y: 20 },
      revealed: { village: ['4,5'], world: ['12,23', '26,20'] }
    });
    const objective2 = await cdp.eval(`return document.getElementById('ui-objective').textContent;`);
    assert.equal(objective2, '霧の深森の北東にある古祠を目指そう');
    console.log('[PASS] Objective, full map, hold-to-walk on/off');

    // 12. PC: 2列（左にマップと移動ボタン、右に仲間・ログ・メニュー）で、移動ボタンが画面内・文字が大きい
    for (const [w, h] of [[1366, 650], [1280, 720], [1920, 960]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await loadSave(cdp, {
        pos: { mapId: 'village', x: 6, y: 5 },
        party: ['hero', 'gard', 'lila', 'seth'].map((id) => ({ id, lv: 5, exp: 0, hp: 20, mp: 5, weaponUid: null })),
        flags: { chests: {}, recruited: { hero: true, gard: true, lila: true, seth: true }, bosses: {} }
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
        { id: 'gard', lv: 3, exp: 0, hp: 50, mp: 5, weaponUid: null }
      ],
      bag: { nextUid: 3, weapons: [{ uid: 1, defId: 'rusty_sword', dur: 3 }, { uid: 2, defId: 'iron_sword', dur: 10 }], items: {} },
      flags: { chests: {}, recruited: { hero: true, gard: true }, bosses: {} }
    });
    const bagTest = await cdp.eval(`
      const q = (s) => document.querySelector(s);
      q('#btn-menu-bag').click();
      await new Promise(r => setTimeout(r, 50));
      const card = [...document.querySelectorAll('#modal-body .wep-card')].find(c => c.textContent.includes('錆びた旅剣'));
      const row = (id) => card.querySelector('[data-eq-char="' + id + '"]').textContent.replace(/\\s+/g, ' ');
      const heroRow = row('hero'), gardRow = row('gard');
      // 鉄の長剣の行を押すと、グレタが装備する
      const iron = [...document.querySelectorAll('#modal-body .wep-card')].find(c => c.textContent.includes('鉄の長剣'));
      iron.querySelector('[data-eq-char="gard"]').click();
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
    // 最大HP: アイラ 34+6x2+4=50、グレタ 44+8x2=60 → 端 60。攻撃: グレタ 11+3x2+鉄の長剣9=26 → 端 30
    assert.deepEqual(bagTest.groupHeads, ['HP・MP端 = 60', '攻撃・魔力・守り・素早さ端 = 30'], 'Group scales: ' + JSON.stringify(bagTest.groupHeads));
    assert.equal(bagTest.hpAfterRight, '-2px', 'Gauge separators should overflow to the right so no dark line is left at the end');
    // 戦闘中のバッグ: 手番の仲間の得意・上がる量が出て、一覧が画面内に収まる
    for (const [w, h, mobile] of [[360, 640, true], [844, 390, true], [1366, 650, false]]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await loadSave(cdp, {
      pos: { mapId: 'world', x: 5, y: 20 },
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

    // 14. タブを切り替えても、ダイアログの位置と大きさが変わらない（図鑑・仲間・バッグ）
    for (const [w, h, mobile] of [[390, 844, true], [360, 640, true], [1366, 650, false]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
      await loadSave(cdp, {
        pos: { mapId: 'village', x: 6, y: 5 },
        party: ['hero', 'gard', 'lila'].map((id) => ({ id, lv: 3, exp: 0, hp: 30, mp: 5, weaponUid: null })),
        bag: { nextUid: 2, weapons: [{ uid: 1, defId: 'iron_sword', dur: 10 }], items: { potion: 1 } },
        flags: { chests: {}, recruited: { hero: true, gard: true, lila: true }, bosses: {} }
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

    // 18. 山道の西の落石は、坑道の大蛇を倒すまで通れない／倒すと海岸、港町、南西の潮騒の洞窟へ
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await loadSave(cdp, { pos: { mapId: 'world', x: 20, y: 7 }, flags: { chests: {}, recruited: { hero: true }, bosses: { s_boss: true } }, defeatedEnemies: { world: Object.fromEntries(['m_e1', 'm_e2', 'm_e4', 'f_e1', 'f_e2', 'f_e4', 'mt_e1', 'mt_e2', 'mt_e3', 'c_e1', 'c_e2', 'c_e3'].map((id) => [id, true])) } });
    const seaLocked = await cdp.eval(`
      document.querySelector('.dpad-btn[data-dir="-1,0"]').click();
      await new Promise(r => setTimeout(r, 50));
      return { area: document.getElementById('ui-area-name').textContent, log: document.getElementById('explore-log').textContent };
    `);
    assert.equal(seaLocked.area, 'ガルナ山道', 'Fallen rocks should block the way before the boss');
    assert.ok(seaLocked.log.includes('潮の香り'), 'Locked harbor exit message missing');
    await loadSave(cdp, { pos: { mapId: 'world', x: 20, y: 7 }, flags: { chests: {}, recruited: { hero: true }, bosses: { s_boss: true, b2_boss: true } }, defeatedEnemies: { world: Object.fromEntries(['m_e1', 'm_e2', 'm_e4', 'f_e1', 'f_e2', 'f_e4', 'mt_e1', 'mt_e2', 'mt_e3', 'c_e1', 'c_e2', 'c_e3'].map((id) => [id, true])) }, revealed: { ...Object.fromEntries(['village', 'shrine', 'mine_town', 'mine_b1', 'mine_b2'].map((m) => [m, ['1,1']])), world: ['12,23', '26,20', '30,10'] } });
    const seaOpen = await cdp.eval(`
      const step = (dir, n) => { for (let i = 0; i < n; i++) document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click(); };
      step('-1,0', 2);
      await new Promise(r => setTimeout(r, 50));
      const coast = document.getElementById('ui-area-name').textContent;
      // 海岸の道を西・南・西・北・西・北へ進んで港町へ
      step('-1,0', 1); step('0,1', 1); step('-1,0', 5); step('0,-1', 3); step('-1,0', 3); step('0,-1', 1);
      await new Promise(r => setTimeout(r, 50));
      const town = document.getElementById('ui-area-name').textContent;
      const objective = document.getElementById('ui-objective').textContent;
      // 町を出て、道を東・南・西・南・西へ進んで洞窟へ
      step('0,1', 1); step('1,0', 3); step('0,1', 3); step('-1,0', 5); step('0,1', 3); step('-1,0', 3);
      await new Promise(r => setTimeout(r, 50));
      return { coast, town, objective, cave: document.getElementById('ui-area-name').textContent };
    `);
    assert.equal(seaOpen.coast, '潮風の海岸', 'Fallen rocks should be cleared after the mine boss');
    assert.equal(seaOpen.town, '港町 セイラ', 'Coast should lead to the harbor town');
    assert.equal(seaOpen.objective, '海岸の南西にある潮騒の洞窟へ');
    assert.equal(seaOpen.cave, '潮騒の洞窟 浅瀬', 'Town should lead to the sea cave');
    console.log('[PASS] Fallen rocks unlock after the mine boss; coast, harbor town and sea cave are reachable');

    // 19. 世界地図と推奨レベル／タップで行き先へ歩く／前のセーブ（草原にいた）は地上の草原へ移る
    await loadSave(cdp, { pos: { mapId: 'meadow', x: 3, y: 5 }, defeatedEnemies: { world: Object.fromEntries(['m_e1', 'm_e2', 'm_e4', 'f_e1', 'f_e2', 'f_e4', 'mt_e1', 'mt_e2', 'mt_e3', 'c_e1', 'c_e2', 'c_e3'].map((id) => [id, true])) } });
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
    assert.deepEqual(worldTest.migrated, { mapId: 'world', x: 12, y: 23 }, 'Old meadow save should move to the meadow on the world map');
    assert.equal(worldTest.area, 'エルダ草原');
    assert.equal(worldTest.rec, '推奨 Lv.2');
    assert.ok(worldTest.recCls.includes('rec-near'), 'Party Lv.1 vs recommended Lv.2 should be a warning: ' + worldTest.recCls);
    assert.deepEqual(worldTest.arrived, worldTest.target, 'Tapping a tile should walk there');
    assert.equal(worldTest.hereTitle, '地図');
    assert.equal(worldTest.mini, 60 * 30, 'World map should draw the whole overworld');
    assert.equal(worldTest.me, 1, 'World map should mark the current position');
    assert.ok(worldTest.rows.some((r) => r.includes('エルダ草原') && r.includes('今ここ') && r.includes('推奨 Lv.2')), 'World list: ' + worldTest.rows.join(' | '));
    assert.ok(worldTest.rows.some((r) => r.includes('???') && r.includes('推奨 Lv.13')), 'Unvisited places should be hidden but show the level');
    console.log('[PASS] World map with recommended levels, tap-to-walk, old meadow save moves to the world map');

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

    // 19c. 吹雪の峠は大鋏の主、黒い茨の門は氷牙の竜を倒すまで開かない／開くと雪の村・魔王城へ行ける
    {
      const allWorld = Object.fromEntries(['m_e1', 'm_e2', 'm_e3', 'm_e4', 'f_e1', 'f_e2', 'f_e3', 'f_e4', 'mt_e1', 'mt_e2', 'mt_e3', 'c_e1', 'c_e2', 'c_e3',
        'sn_e1', 'sn_e2', 'sn_e3', 'sn_e4', 'dk_e1', 'dk_e2', 'dk_e3', 'dk_e4'].map((id) => [id, true]));
      const walk = (steps) => cdp.eval(`
        const step = (dir, n) => { for (let i = 0; i < n; i++) document.querySelector('.dpad-btn[data-dir="' + dir + '"]').click(); };
        const out = [];
        for (const [dir, n] of ${JSON.stringify(steps)}) {
          if (dir === 'look') { await new Promise(r => setTimeout(r, 50)); out.push(document.getElementById('ui-area-name').textContent); continue; }
          step(dir, n);
        }
        await new Promise(r => setTimeout(r, 50));
        out.push(document.getElementById('ui-area-name').textContent);
        out.push(document.getElementById('explore-log').textContent);
        return out;
      `);
      const bosses3 = { s_boss: true, b2_boss: true };
      await loadSave(cdp, { pos: { mapId: 'world', x: 39, y: 9 }, flags: { chests: {}, recruited: { hero: true }, bosses: bosses3 }, defeatedEnemies: { world: allWorld } });
      const snowLocked = await walk([['1,0', 1]]);
      assert.equal(snowLocked[0], 'ガルナ山道', 'Snow pass should be closed before the sea boss');
      assert.ok(snowLocked[1].includes('吹雪'), 'Snow pass locked message missing');
      await loadSave(cdp, { pos: { mapId: 'world', x: 39, y: 9 }, flags: { chests: {}, recruited: { hero: true }, bosses: { ...bosses3, sc2_boss: true } }, defeatedEnemies: { world: allWorld } });
      const snowOpen = await walk([['1,0', 2], ['look'], ['1,0', 3], ['0,-1', 1], ['1,0', 3], ['0,-1', 1]]);
      assert.equal(snowOpen[0], '白霜の雪原', 'Snow pass should open after the sea boss');
      assert.equal(snowOpen[1], '雪の村 リーヴェ', 'Snowfield road should lead to the snow village');
      await loadSave(cdp, { pos: { mapId: 'world', x: 47, y: 14 }, flags: { chests: {}, recruited: { hero: true }, bosses: { ...bosses3, sc2_boss: true } }, defeatedEnemies: { world: allWorld } });
      const darkLocked = await walk([['0,1', 1]]);
      assert.equal(darkLocked[0], '白霜の雪原', 'Thorn gate should be closed before the ice dragon');
      assert.ok(darkLocked[1].includes('茨'), 'Thorn gate locked message missing');
      await loadSave(cdp, { pos: { mapId: 'world', x: 47, y: 14 }, flags: { chests: {}, recruited: { hero: true }, bosses: { ...bosses3, sc2_boss: true, ic2_boss: true } }, defeatedEnemies: { world: allWorld } });
      const darkOpen = await walk([['0,1', 2], ['look'], ['0,1', 2], ['1,0', 3], ['0,1', 4], ['1,0', 3], ['0,1', 3]]);
      assert.equal(darkOpen[0], '黄昏の荒野', 'Thorn gate should open after the ice dragon');
      assert.equal(darkOpen[1], '魔王城 城門', 'Wasteland road should lead to the demon castle');
      console.log('[PASS] Snow pass and thorn gate unlock in order; snow village and demon castle are reachable');
    }

    // 19d. 地図の形が変わって木や岩の上になった前のセーブは、同じ地方の近くの歩けるマスへ移る
    await loadSave(cdp, { pos: { mapId: 'world', x: 9, y: 21 } });
    const moved = await cdp.eval(`
      const s = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      const m = window.GameData.MAPS.world;
      return { x: s.pos.x, y: s.pos.y, ch: m.rows[s.pos.y][s.pos.x], zone: window.GameData.zoneAt(m, s.pos.x, s.pos.y).id, area: document.getElementById('ui-area-name').textContent };
    `);
    assert.ok('.=:'.includes(moved.ch), 'Moved position should be walkable: ' + JSON.stringify(moved));
    assert.equal(moved.zone, 'meadow');
    assert.ok(Math.abs(moved.x - 9) + Math.abs(moved.y - 21) <= 3, 'Should move to a nearby tile: ' + JSON.stringify(moved));
    console.log('[PASS] Saves standing on a now-blocked tile move to a nearby walkable tile');

    // 19e. 魔王を倒すと旅の終わりの場面が出て、閉じるとそのまま旅を続けられる
    await loadSave(cdp, {
      pos: { mapId: 'castle_2', x: 7, y: 2 },
      party: [{ id: 'hero', lv: 24, exp: 0, hp: 200, mp: 40, weaponUid: null }],
      bag: { nextUid: 5, weapons: [], items: {} },
      battle: {
        sourceMapId: 'castle_2', symbolId: 'cs2_boss', selectedFoeIdx: 0,
        foes: [{ uid: 0, defId: 'boss_noctis', name: '魔王ノクス', art: 'demon', isBoss: true, hp: 1, maxHp: 4800, atk: 1, def: 0, spd: 1, exp: 10, gold: 10, actions: 2 }],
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
      const title = q('#modal-title').textContent;
      const open = q('#modal-dialog').open;
      const s1 = JSON.parse(localStorage.getItem('breakforge_rpg_save'));
      await new Promise(r => setTimeout(r, 450));
      q('#btn-ending-close').click();
      await new Promise(r => setTimeout(r, 50));
      return { art, title, open, ending: s1.flags.ending, boss: !!s1.flags.bosses.cs2_boss, closed: !q('#modal-dialog').open };
    `);
    assert.equal(endingTest.art, true, 'Demon lord art should be drawn');
    assert.equal(endingTest.open, true, 'Ending dialog should open');
    assert.equal(endingTest.title, '旅の終わり');
    assert.equal(endingTest.ending, true);
    assert.equal(endingTest.boss, true);
    assert.equal(endingTest.closed, true, 'Ending dialog should close');
    console.log('[PASS] Defeating the demon lord shows the ending and the journey continues');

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
