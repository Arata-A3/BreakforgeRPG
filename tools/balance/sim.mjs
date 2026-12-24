// 難しさの点検: 本物のゲームをヘッドレス Chrome で開き、決まった考え方で戦う仲間に
// 各地の魔物と何度も戦わせて、勝った割合と、勝ったときに減った HP の割合を数える。
// 使い方: node tools/balance/sim.mjs [回数の倍率=1] [絞り込み（地図の id や group の一部）]
//   仲間の前提: レベルは場所の推奨レベル。人数は Lv3 まで2人、Lv8 まで3人、それより上は4人（だれが入るかは毎回ばらばら）。
//   武器はレベルに合う店の得意武器でいちばん強いもの。武器の記憶は、下の段の得意武器を (Lv-1)/4 本壊した分（GROWTH=1 で倍）。
//   道具は使わない。回復の技・守りの技・攻めの技は、決まった考え方で使う。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCALE = Number(process.argv[2]) || 1;
const FILTER = process.argv[3] || '';
// 武器の記憶の多さ（1 = 下の段の得意武器を (Lv-1)/2 本壊した分、0 = 壊していない。ふだんは 0.5）
const GROWTH = process.env.GROWTH === undefined ? 0.5 : Number(process.env.GROWTH);

const GD = (() => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8'), ctx);
  return ctx.window.GameData;
})();
const { MAPS, WEAPONS, CHARACTER_DEFS, ENCOUNTER_GROUPS, ENEMIES } = GD;

// ---------- 仲間の前提 ----------
const TIERS = [[3, 175], [6, 330], [10, 620], [14, 900], [19, 1350], [99, 2010]];
const budget = (lv) => TIERS.find(([l]) => lv <= l)[1];
const sold = new Set();
Object.values(MAPS).forEach((m) => (m.npcs || []).forEach((n) => { if (n.kind === 'shop') n.stockWeapons.forEach((w) => sold.add(w)); }));
const shopWeapons = Object.values(WEAPONS).filter((w) => sold.has(w.id) && w.price > 0);

function buildMember(id, lv) {
  const c = CHARACTER_DEFS[id];
  const fav = shopWeapons.filter((w) => c.favKinds.includes(w.kind));
  const magic = c.base.matk > c.base.atk;
  const score = (w) => (magic ? w.matk * 1.2 + w.atk * 0.3 : w.atk + w.matk * 0.3);
  const now = fav.filter((w) => w.price <= budget(lv)).sort((a, b) => score(b) - score(a))[0];
  // 下の段の得意武器を、安い順にくり返し壊した分の記憶
  const older = fav.filter((w) => w.price <= budget(lv) && w !== now).sort((a, b) => a.price - b.price);
  const broken = Math.floor((lv - 1) / 2 * GROWTH);
  const bonus = {};
  const skills = new Set(c.startSkills || []);
  for (let i = 0; i < broken && older.length; i++) {
    const w = older[i % older.length];
    Object.entries(w.breakBonus || {}).forEach(([k, v]) => { bonus[k] = (bonus[k] || 0) + Math.ceil(v * 2); });
    if (w.learnSkill) skills.add(w.learnSkill);
  }
  const st = { maxHp: c.base.maxHp + c.growth.maxHp * (lv - 1) + (bonus.maxHp || 0), maxMp: c.base.maxMp + c.growth.maxMp * (lv - 1) + (bonus.maxMp || 0) };
  return { member: { id, lv, exp: 0, hp: st.maxHp, mp: st.maxMp, weaponUid: null, skills: [...skills], bonus }, weapon: now };
}

const partySize = (lv) => (lv <= 3 ? 2 : lv <= 8 ? 3 : 4);
function makeSave(sc) {
  const ids = Object.keys(CHARACTER_DEFS).sort(() => Math.random() - 0.5).slice(0, partySize(sc.lv));
  const weapons = [];
  let uid = 1;
  const party = ids.map((id) => {
    const { member, weapon } = buildMember(id, sc.lv);
    if (weapon) {
      member.weaponUid = uid;
      weapons.push({ uid: uid++, defId: weapon.id, dur: weapon.maxDur });
      weapons.push({ uid: uid++, defId: weapon.id, dur: weapon.maxDur }); // 予備
    }
    return member;
  });
  const recruited = Object.fromEntries(ids.map((id) => [id, true]));
  return {
    saveVersion: 4, leaderId: ids[0], pos: { mapId: sc.mapId, x: sc.x, y: sc.y }, party,
    bag: { nextUid: uid, weapons, items: {} },
    flags: { chests: {}, recruited, bosses: {}, scenes: { ['intro:' + sc.symId]: true } },
    settings: { holdWalk: true, questMarker: true, autoEquip: true, battleSpeed: 'fast', bgmVol: 0, seVol: 0 },
    battle: {
      sourceMapId: sc.mapId, symbolId: sc.symId, selectedFoeIdx: 0,
      foes: sc.foes(), turnQueue: [], guardState: {}, partyGuardMult: 1, endured: [], logs: []
    }
  };
}

// ---------- 戦う場面の一覧 ----------
function zoneLevel(map, e) {
  if (!map.zoneRows) return map.recLevel;
  const code = map.zoneRows[e.y] && map.zoneRows[e.y][e.x];
  const z = (map.zones || []).find((zz) => zz.code === code);
  return z ? z.recLevel : map.recLevel;
}
const scenarios = [];
const seen = new Set();
for (const [mapId, map] of Object.entries(MAPS)) {
  for (const e of map.enemies) {
    const key = mapId + '|' + e.group + '|' + (e.strong ? 1 : 0) + '|' + (e.isBoss ? 1 : 0);
    if (seen.has(key)) continue;
    seen.add(key);
    const lv = Math.max(1, zoneLevel(map, e));
    const kind = e.isBoss ? 'boss' : e.strong ? 'strong' : 'normal';
    const label = `${map.name}${map.zoneRows ? '・' + ((map.zones || []).find((z) => z.code === map.zoneRows[e.y][e.x]) || {}).name : ''} ${e.label}`;
    if (FILTER && !(mapId + e.group + label).includes(FILTER)) continue;
    scenarios.push({
      mapId, symId: e.id, x: e.x, y: e.y, lv, kind, label,
      foes: () => (ENCOUNTER_GROUPS[e.group] || []).map((id, idx) => {
        const d = ENEMIES[id];
        return { uid: idx, defId: id, name: d.name, art: d.art, isBoss: !!d.isBoss, hp: d.maxHp, maxHp: d.maxHp, atk: d.atk, def: d.def, spd: d.spd,
          exp: d.exp, gold: d.gold, dropWeapon: null, dropRate: 0, dropItem: null, actions: d.actions || 1 };
      })
    });
  }
}
const TRIALS = { normal: 6, strong: 10, boss: 24 };

// ---------- ブラウザ ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
function startServer() {
  const server = http.createServer((req, res) => {
    const rel = (req.url || '/').split('?')[0].replace(/^\/+/, '') || 'index.html';
    const fp = path.join(ROOT, rel);
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
    fs.createReadStream(fp).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}
async function launchChrome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-sim-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
  const ws = await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Chrome timeout')), 10000);
    const on = (c) => { const m = c.toString().match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); resolve(m[1]); } };
    proc.stderr.on('data', on); proc.stdout.on('data', on);
  });
  const base = ws.replace('ws://', 'http://').split('/devtools/')[0];
  const targets = await (await fetch(`${base}/json/list`)).json();
  return { proc, pageWs: targets.find((t) => t.type === 'page').webSocketDebuggerUrl };
}
class CDP {
  constructor(url) { this.ws = new WebSocket(url); this.id = 1; this.p = new Map(); this.ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && this.p.has(m.id)) { const { res, rej } = this.p.get(m.id); this.p.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } }); }
  open() { return new Promise((r) => this.ws.addEventListener('open', r, { once: true })); }
  send(method, params = {}) { const id = this.id++; return new Promise((res, rej) => { this.p.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
}

// ページの中で動く、仲間の考え方
const BOT = `
  const GDp = window.GameData;
  const q = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const realWait = (ms) => new Promise((r) => window.__realSetTimeout(r, ms));
  const save = () => JSON.parse(localStorage.getItem('breakforge_rpg_save'));
  for (let step = 0; step < 4000; step++) {
    const res = q('#battle-result:not([hidden]) .res-title');
    if (res) {
      // 勝ったあとのレベルアップで HP が戻る前の、戦闘画面に残った HP
      const hp = [...document.querySelectorAll('#battle-party .stat-hp')].map((el) => Number(el.firstChild.textContent));
      return { win: res.classList.contains('win'), party: hp.map((h) => ({ hp: h })), rounds: step };
    }
    if (q('#cmd-attack').disabled || q('#battle-view').hidden) { await realWait(2); continue; }
    const s = save();
    if (!s.battle) { await realWait(2); continue; }
    const cur = s.battle.turnQueue[0];
    const actor = s.party.find((m) => m.id === (cur && cur.id));
    if (!actor) { await realWait(2); continue; }
    const maxHp = (m) => { const c = GDp.CHARACTER_DEFS[m.id]; return c.base.maxHp + c.growth.maxHp * (m.lv - 1) + ((m.bonus || {}).maxHp || 0); };
    const alive = s.party.filter((m) => m.hp > 0);
    const low = alive.filter((m) => m.hp < maxHp(m) * 0.45).sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b));
    const dead = s.party.filter((m) => m.hp <= 0);
    const foes = s.battle.foes.filter((f) => f.hp > 0);
    const sk = actor.skills.map((id) => GDp.SKILLS[id]).filter((k) => k && k.mp <= actor.mp);
    const pick = (fn) => sk.filter(fn).sort((a, b) => (b.power || 0) - (a.power || 0))[0];
    const use = async (k, allyId) => {
      q('#cmd-skill').click(); await wait(0);
      const b = q('[data-use-skill="' + k.id + '"]'); if (!b || b.disabled) { q('#sub-back') && q('#sub-back').click(); return false; }
      b.click(); await wait(0);
      if (allyId) { const t = q('[data-target-ally="' + allyId + '"]'); if (!t || t.disabled) return false; t.click(); }
      return true;
    };
    let done = false;
    const revive = pick((k) => k.type === 'revive');
    if (!done && dead.length && revive) done = await use(revive, dead[0].id);
    const healAll = pick((k) => k.type === 'heal_all');
    if (!done && low.length >= 2 && healAll) done = await use(healAll);
    const heal = pick((k) => k.type === 'heal');
    if (!done && low.length && heal) done = await use(heal, low[0].id);
    // ボスが力をためていたら、守りの技で備える
    const guard = pick((k) => k.type === 'party_guard') || pick((k) => k.type === 'guard');
    if (!done && guard && foes.some((f) => f.charging)) done = await use(guard);
    const healer = actor.skills.some((id) => /heal/.test(GDp.SKILLS[id].type));
    const reserve = healer ? 10 : 0;
    const atkSk = pick((k) => /^(phys|magic|hybrid)/.test(k.type) && k.type !== 'phys_guard' && (foes.length >= 2 || k.target !== 'all_enemies' || true) && actor.mp - k.mp >= reserve);
    // 狙うのは HP のいちばん少ない魔物
    const target = foes.sort((a, b) => a.hp - b.hp)[0];
    if (target) { const card = q('[data-foe="' + target.uid + '"]'); if (card) card.click(); await wait(0); }
    if (!done && atkSk) done = await use(atkSk);
    if (!done) { q('#sub-back') && q('#sub-back').click(); q('#cmd-attack').click(); }
    await realWait(1);
  }
  return { win: false, timeout: true, party: [] };
`;

async function main() {
  const { server, url } = await startServer();
  const { proc, pageWs } = await launchChrome();
  const cdp = new CDP(pageWs);
  await cdp.open();
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__bfModalGuardMs = 0; window.__realSetTimeout = window.setTimeout.bind(window);
      window.setTimeout = (f, ms, ...a) => window.__realSetTimeout(f, 0, ...a);
      if (window.__simSave) localStorage.setItem('breakforge_rpg_save', window.__simSave);
      const s = sessionStorage.getItem('simSave'); if (s) { localStorage.setItem('breakforge_rpg_save', s); sessionStorage.removeItem('simSave'); }`
  });
  await cdp.send('Page.navigate', { url });
  await new Promise((r) => setTimeout(r, 800));
  const rows = [];
  for (const sc of scenarios) {
    const n = Math.max(2, Math.round(TRIALS[sc.kind] * SCALE));
    let wins = 0; const lost = []; let timeouts = 0;
    for (let i = 0; i < n; i++) {
      const save = makeSave(sc);
      await cdp.eval(`sessionStorage.setItem('simSave', ${JSON.stringify(JSON.stringify(save))}); location.reload();`).catch(() => {});
      await new Promise((r) => setTimeout(r, 250));
      for (let k = 0; k < 40; k++) {
        const ok = await cdp.eval(`return !!document.querySelector('#battle-view') && !document.querySelector('#battle-view').hidden;`).catch(() => false);
        if (ok) break;
        await new Promise((r) => setTimeout(r, 50));
      }
      const r = await cdp.eval(BOT).catch((e) => ({ win: false, error: String(e).slice(0, 200) }));
      if (r.timeout) timeouts++;
      if (r.error) console.error(sc.label, r.error);
      if (r.win) {
        wins++;
        const hpMax = save.party.reduce((s2, m) => s2 + m.hp, 0);
        const hpNow = r.party.reduce((s2, m) => s2 + Math.max(0, m.hp), 0);
        lost.push(1 - hpNow / hpMax);
      }
    }
    const avgLost = lost.length ? lost.reduce((a, b) => a + b, 0) / lost.length : null;
    const row = { kind: sc.kind, lv: sc.lv, label: sc.label, n, win: wins / n, lost: avgLost, timeouts };
    rows.push(row);
    console.log(`${sc.kind.padEnd(6)} Lv${String(sc.lv).padStart(2)} 勝ち ${String(Math.round(row.win * 100)).padStart(3)}%  減ったHP ${avgLost == null ? '  -' : String(Math.round(avgLost * 100)).padStart(3) + '%'}  ${sc.label}${timeouts ? ' 時間切れ' + timeouts : ''}`);
  }
  fs.writeFileSync(path.join(os.tmpdir(), 'bf-sim-result.json'), JSON.stringify(rows, null, 1));
  cdp.ws.close(); proc.kill(); server.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
