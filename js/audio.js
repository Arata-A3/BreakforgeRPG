// BGM と効果音（Web Audio で、その場で音を作る。音のファイルは使わない）
(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let bgmGain = null;
  let seGain = null;
  let noiseBuf = null;
  let bgmVol = 0.3;
  let seVol = 0.6;
  let want = null;      // 鳴らしたい曲の名前
  let playing = null;   // 鳴っている曲 { name, timer, nextTime, step, out }

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // 曲: bpm・小節ごとの和音（MIDI の音の高さ）・旋律に使う音階・音色
  const TRACKS = {
    town: { bpm: 84, chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], scale: [72, 74, 76, 79, 81], arp: 0.7, mel: 0.35, bass: 'half', wave: 'triangle' },
    field: { bpm: 96, chords: [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], scale: [74, 76, 78, 81, 83, 86], arp: 0.45, mel: 0.45, bass: 'half', wave: 'triangle' },
    snow: { bpm: 76, chords: [[64, 67, 71], [60, 64, 67], [62, 65, 69], [59, 62, 67]], scale: [76, 79, 81, 83, 88], arp: 0.5, mel: 0.3, bass: 'whole', wave: 'sine', bell: true },
    dusk: { bpm: 72, chords: [[57, 60, 64], [53, 57, 60], [55, 58, 62], [52, 56, 59]], scale: [69, 72, 74, 76, 77], arp: 0.35, mel: 0.3, bass: 'whole', wave: 'triangle' },
    dungeon: { bpm: 66, chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 55, 59]], scale: [69, 71, 72, 76], arp: 0.2, mel: 0.2, bass: 'whole', wave: 'sine' },
    dark: { bpm: 58, chords: [[52, 55, 59], [53, 56, 60], [52, 55, 59], [50, 53, 57]], scale: [64, 65, 67, 71], arp: 0.12, mel: 0.15, bass: 'whole', wave: 'sine' },
    castle: { bpm: 62, chords: [[50, 53, 57], [46, 50, 53], [48, 51, 55], [49, 52, 56]], scale: [62, 65, 67, 68, 70], arp: 0.25, mel: 0.25, bass: 'whole', wave: 'sawtooth' },
    battle: { bpm: 138, chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], scale: [69, 72, 74, 76, 79], arp: 0.85, mel: 0.4, bass: 'eighth', wave: 'square' },
    boss: { bpm: 148, chords: [[52, 55, 59], [53, 56, 60], [50, 53, 56], [52, 56, 59]], scale: [64, 67, 68, 71, 72], arp: 0.9, mel: 0.45, bass: 'eighth', wave: 'sawtooth' }
  };

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    bgmGain = ctx.createGain();
    seGain = ctx.createGain();
    bgmGain.gain.value = bgmVol * 0.35;
    seGain.gain.value = seVol;
    bgmGain.connect(master);
    seGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  // 1音: 音色・高さ・始まり・長さ・大きさ・出口
  function tone(out, wave, freq, t, dur, vol, opts = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
    const atk = opts.attack ?? 0.01;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opts.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.lp;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(out, t, dur, vol, type = 'bandpass', freq = 1200, q = 1) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }

  // ---------- BGM ----------
  function stopTrack(fade = 0.8) {
    if (!playing) return;
    const p = playing;
    playing = null;
    clearInterval(p.timer);
    const t = ctx.currentTime;
    p.out.gain.cancelScheduledValues(t);
    p.out.gain.setValueAtTime(p.out.gain.value, t);
    p.out.gain.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => p.out.disconnect(), fade * 1000 + 200);
  }

  function startTrack(name) {
    const tr = TRACKS[name];
    if (!tr) return;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2);
    out.connect(bgmGain);
    const p = { name, out, step: 0, nextTime: ctx.currentTime + 0.1, mel: Math.floor(tr.scale.length / 2) };
    const eighth = 30 / tr.bpm;
    // 先の 0.3 秒ぶんの音を、8分音符ごとに予約していく
    const tick = () => {
      while (p.nextTime < ctx.currentTime + 0.3) {
        scheduleStep(tr, p, p.nextTime, eighth);
        p.nextTime += eighth;
        p.step += 1;
      }
    };
    p.timer = setInterval(tick, 80);
    tick();
    playing = p;
  }

  function scheduleStep(tr, p, t, eighth) {
    const bar = Math.floor(p.step / 8) % tr.chords.length;
    const pos = p.step % 8;
    const chord = tr.chords[bar];
    const soft = tr.wave === 'square' || tr.wave === 'sawtooth';
    if (pos === 0) {
      chord.forEach((m) => tone(p.out, soft ? 'triangle' : tr.wave, mtof(m), t, eighth * 8, 0.05, { attack: 0.3, lp: 1400 }));
    }
    const bassOn = tr.bass === 'eighth' ? true : tr.bass === 'half' ? pos % 4 === 0 : pos === 0;
    if (bassOn) {
      const len = tr.bass === 'eighth' ? eighth * 0.9 : tr.bass === 'half' ? eighth * 4 : eighth * 8;
      tone(p.out, soft ? 'square' : 'triangle', mtof(chord[0] - 24), t, len, tr.bass === 'eighth' ? 0.05 : 0.08, { lp: 500 });
    }
    if (Math.random() < tr.arp) {
      const m = chord[(p.step + (pos > 3 ? 1 : 0)) % chord.length] + 12;
      tone(p.out, tr.wave, mtof(m), t, eighth * 0.9, soft ? 0.018 : 0.035, { lp: soft ? 1800 : 3000 });
    }
    if (pos % 2 === 0 && Math.random() < tr.mel) {
      p.mel = Math.max(0, Math.min(tr.scale.length - 1, p.mel + [-1, -1, 0, 1, 1, 2, -2][Math.floor(Math.random() * 7)]));
      const len = eighth * (Math.random() < 0.5 ? 2 : 3);
      tone(p.out, tr.bell ? 'sine' : 'triangle', mtof(tr.scale[p.mel]), t, tr.bell ? len * 2 : len, 0.045, { attack: tr.bell ? 0.005 : 0.03 });
    }
    // 戦闘は、裏拍に小さな刻みを入れる
    if ((tr.bass === 'eighth') && pos % 2 === 1) noise(p.out, t, 0.05, 0.03, 'highpass', 6000);
  }

  function applyBgm() {
    if (!ctx || ctx.state !== 'running') return;
    const name = bgmVol > 0 ? want : null;
    if (playing && playing.name === name) return;
    stopTrack();
    if (name) startTrack(name);
  }

  // ---------- 効果音 ----------
  const SE = {
    hit(t) {
      noise(seGain, t, 0.09, 0.35, 'bandpass', 1800, 0.8);
      tone(seGain, 'triangle', 180, t, 0.1, 0.25, { to: 70 });
    },
    crit(t) {
      SE.hit(t);
      tone(seGain, 'square', 900, t, 0.12, 0.08, { to: 1500 });
    },
    // 砕撃: 重い一撃
    shatter(t) {
      noise(seGain, t, 0.35, 0.5, 'lowpass', 2500);
      tone(seGain, 'sawtooth', 160, t, 0.35, 0.25, { to: 45, lp: 900 });
    },
    // 武器が砕けて、壊した人が強くなる: ガラスが割れる音と、上がっていくきらめき
    break(t) {
      noise(seGain, t, 0.5, 0.35, 'highpass', 4000);
      [2637, 3136, 2349, 3520].forEach((f, i) => tone(seGain, 'sine', f, t + i * 0.03, 0.4, 0.06));
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(seGain, 'triangle', f, t + 0.35 + i * 0.07, 0.35, 0.12));
    },
    hurt(t) {
      tone(seGain, 'square', 220, t, 0.14, 0.1, { to: 110, lp: 1200 });
      noise(seGain, t, 0.08, 0.2, 'lowpass', 900);
    },
    down(t) {
      tone(seGain, 'triangle', 330, t, 0.5, 0.18, { to: 90 });
    },
    heal(t) {
      [659, 784, 988, 1319].forEach((f, i) => tone(seGain, 'sine', f, t + i * 0.06, 0.4, 0.09));
    },
    skill(t) {
      tone(seGain, 'sine', 440, t, 0.25, 0.1, { to: 1320 });
    },
    levelup(t) {
      [523, 659, 784, 1047].forEach((f, i) => tone(seGain, 'square', f, t + i * 0.09, 0.22, 0.06, { lp: 3000 }));
      tone(seGain, 'triangle', 1047, t + 0.36, 0.6, 0.12);
    },
    win(t) {
      [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4]].forEach(([f, d]) => tone(seGain, 'square', f, t + d, d === 0.4 ? 0.7 : 0.14, 0.07, { lp: 2800 }));
      tone(seGain, 'triangle', 262, t + 0.4, 0.7, 0.12);
    },
    lose(t) {
      [440, 392, 349, 294].forEach((f, i) => tone(seGain, 'triangle', f, t + i * 0.22, 0.35, 0.12));
    },
    chest(t) {
      tone(seGain, 'triangle', 784, t, 0.15, 0.12);
      tone(seGain, 'triangle', 1175, t + 0.1, 0.4, 0.12);
    },
    rest(t) {
      [392, 494, 587, 784].forEach((f, i) => tone(seGain, 'sine', f, t + i * 0.18, 0.8, 0.08, { attack: 0.05 }));
    },
    encounter(t) {
      [880, 659, 880, 1175].forEach((f, i) => tone(seGain, 'square', f, t + i * 0.05, 0.08, 0.05, { lp: 3000 }));
    }
  };

  function play(name) {
    if (!SE[name] || seVol <= 0 || !ensure() || ctx.state !== 'running') return;
    SE[name](ctx.currentTime + 0.01);
  }

  // ブラウザは、最初の操作のあとでないと音を出せない
  function unlock() {
    if (!ensure()) return;
    if (ctx.state !== 'running') ctx.resume().then(applyBgm).catch(() => {});
    else applyBgm();
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  // 裏に回ったら止め、戻ったら鳴らし直す
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (navigator.userActivation ? navigator.userActivation.hasBeenActive : true) ctx.resume().then(applyBgm).catch(() => {});
  });

  window.Sound = {
    bgm(name) {
      want = name;
      applyBgm();
    },
    play,
    setVolume(bgm, se) {
      bgmVol = bgm;
      seVol = se;
      if (ctx) {
        bgmGain.gain.setTargetAtTime(bgmVol * 0.35, ctx.currentTime, 0.05);
        seGain.gain.setTargetAtTime(seVol, ctx.currentTime, 0.05);
      }
      applyBgm();
    },
    current: () => (playing ? playing.name : null),
    scene: () => want,
    tracks: Object.keys(TRACKS)
  };
})();
