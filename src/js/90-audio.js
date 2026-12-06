/* ============================================================
   8. 音效（Web Audio 程序化合成，无外部素材）
   ============================================================ */
const AUDIO = (function(){
  let ctx = null, master = null, eng = null, noiseBuf = null, muted = false, ready = false;

  function makeNoise(sec){
    const n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function init(){
    if (ready) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);

    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 48;
    const osc2 = ctx.createOscillator(); osc2.type = 'triangle'; osc2.frequency.value = 96;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 1.3;
    const eg = ctx.createGain(); eg.gain.value = 0;
    osc.connect(lp); osc2.connect(lp); lp.connect(eg); eg.connect(master);
    osc.start(); osc2.start();

    noiseBuf = makeNoise(1.5);
    const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 640; nf.Q.value = 0.7;
    const ng = ctx.createGain(); ng.gain.value = 0;
    ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start();

    eng = { osc, osc2, eg, ng, lp };
    ready = true;
  }

  function engine(vNorm, gas, rev, on){
    if (!ready) return;
    if (!on || muted){
      eng.eg.gain.value = 0;
      eng.ng.gain.value = 0;
      return;
    }
    const k = Math.min(1, vNorm);
    const f = 44 + k * 56 + (gas ? 11 : 0) + (rev ? 5 : 0);
    eng.osc.frequency.value = f;
    eng.osc2.frequency.value = f * 2.04;
    eng.lp.frequency.value = 230 + k * 540;
    eng.eg.gain.value = 0.030 + k * 0.115 + (gas ? 0.030 : 0);
    eng.ng.gain.value = k * 0.085;
  }

  function hiss(dur, gain, freq){
    if (!ready || muted) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass';
    flt.frequency.value = freq || 1800; flt.Q.value = 1.0;
    const g = ctx.createGain(); const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.06);
  }

  /* 长气流声：气动门放气的“呲——”，频率由高向低扫，衰减平缓 */
  function airHiss(dur, gain, f0, f1, q){
    if (!ready || muted) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass';
    flt.Q.value = q || 0.55;
    const g = ctx.createGain(); const t = ctx.currentTime;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.06);        // 阀门一开就是一声脆响
    g.gain.setValueAtTime(gain, t + 0.14);
    g.gain.exponentialRampToValueAtTime(gain * 0.45, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.06);
  }

  function tone(freq, dur, gain, type){
    if (!ready || muted) return;
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    const g = ctx.createGain(); const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.06);
  }

  /* 拧钥匙：纯粹的机械两段声，启动“咔→哒”，熄火“哒→咔”（顺序正好相反） */
  function keyTurn(reverse){
    if (!ready || muted) return;
    /* 一下脆响：极短噪声脉冲，几乎不拖尾 */
    const burst = (t, dur, f0, q, gain) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = f0; bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.0012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t, Math.random() * 1.3); src.stop(t + dur + 0.015);
    };
    const t0 = ctx.currentTime;

    /* 两个音色固定的角色：咔（高、硬）和 哒（略低、略重） */
    const KA = { f: 3900, q: 1.5, dur: 0.040, g: 0.17, sub: { f: 1500, q: 1.0, dur: 0.026, g: 0.09 } };
    const DA = { f: 2600, q: 1.4, dur: 0.048, g: 0.15, sub: { f:  980, q: 1.0, dur: 0.032, g: 0.075 } };

    const seq = reverse ? [DA, KA] : [KA, DA];
    seq.forEach((p, i) => {
      const t = t0 + i * 0.115;
      burst(t, p.dur, p.f, p.q, p.g);
      burst(t + 0.002, p.sub.dur, p.sub.f, p.sub.q, p.sub.g);
    });
  }

  /* 车辆高速掠过身边：一阵由远及近再远去的气流噪声 */
  function passby(relSpd){
    if (!ready || muted) return;
    const t = ctx.currentTime, dur = 1.6;
    const amp = Math.min(0.075, 0.03 + Math.max(0, relSpd) * 0.0022);

    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650, t);
    bp.frequency.linearRampToValueAtTime(1500, t + dur * 0.42);   // 靠近时音高抬升
    bp.frequency.linearRampToValueAtTime(600, t + dur);           // 远去时落下
    bp.Q.value = 1.1;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + dur * 0.34);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);

    // 低频胎噪尾音
    const rum = ctx.createOscillator(); rum.type = 'triangle';
    rum.frequency.setValueAtTime(120, t);
    rum.frequency.linearRampToValueAtTime(70, t + dur);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, t);
    rg.gain.linearRampToValueAtTime(amp * 0.35, t + dur * 0.36);
    rg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    rum.connect(rg); rg.connect(master);
    rum.start(t); rum.stop(t + dur + 0.02);
  }

  return {
    init,
    engine,
    /* 音效时长与车门动画（2 秒）对齐，音量已两次下调：共降至原 40% */
    door(open){
      const DOOR_T = 2.0;   // 与 2 秒车门动画对齐
      if (open){
        // 开门：气动阀放气，2 秒长的“呲——”
        airHiss(DOOR_T * 0.94, 0.0272, 2900, 700, 0.45);
        setTimeout(() => airHiss(DOOR_T * 0.82, 0.0128, 1500, 560, 0.7), 240);  // 叠一层余气
        setTimeout(() => tone(126, 0.12, 0.0096, 'triangle'), (DOOR_T - 0.16) * 1000);
      } else {
        // 关门：2 秒放气，收尾带到位的闷响
        airHiss(DOOR_T * 0.94, 0.0192, 2400, 760, 0.5);
        setTimeout(() => tone(104, 0.09, 0.0144, 'triangle'), (DOOR_T - 0.14) * 1000);
      }
    },
    passby,
    /* NPC 双音喇叭 */
    honk(){
      if (!ready || muted) return;
      const t = ctx.currentTime, dur = 0.6;
      for (const f of [392, 523]){
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.07, t + 0.03);
        g.gain.setValueAtTime(0.07, t + dur - 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(lp); lp.connect(g); g.connect(master);
        o.start(t); o.stop(t + dur + 0.05);
      }
    },
    /* 启动“咔哒”，熄火“哒咔”，两段顺序相反 */
    engineStart(){ keyTurn(false); },
    engineStop(){ keyTurn(true); },
    bell(){ tone(988, 0.16, 0.32); setTimeout(() => tone(740, 0.32, 0.28), 175); },
    chime(){ tone(1180, 0.11, 0.18); setTimeout(() => tone(1420, 0.15, 0.14), 135); },
    thud(){ tone(70, 0.22, 0.30, 'triangle'); hiss(0.20, 0.20, 320); },
    toggle(){
      init();
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 1;
      return !muted;
    },
    get on(){ return !muted; },
  };
})();

document.addEventListener('pointerdown', () => AUDIO.init(), { once: true });
