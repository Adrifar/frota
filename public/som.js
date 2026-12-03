// Sons da Frota Periódica — gerados na hora (Web Audio), sem arquivos, e o grito em voz sintetizada
(function () {
  var ctx = null, mudo = false, vozPt = null;
  try { mudo = localStorage.getItem('frota_mudo') === '1'; } catch (e) {}
  function ac() {
    if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // o celular só libera o áudio depois do primeiro toque
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { ac(); }, { once: true, passive: true }); });

  function ruido(dur) {
    var c = ac(), n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(); s.buffer = b; return s;
  }
  function env(g, t, a, v, r) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + r); }
  function tom(freq, t, dur, tipo, vol, freqFim) {
    var c = ac(), o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (freqFim) o.frequency.exponentialRampToValueAtTime(freqFim, t + dur);
    env(g, t, 0.01, vol || 0.2, dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }

  // carta batendo na mesa: estalo de papel + batida grave
  function carta(forte) {
    if (mudo || !ac()) return; var c = ctx, t = c.currentTime;
    var s = ruido(0.12), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.9;
    env(g, t, 0.004, forte ? 0.9 : 0.6, 0.09); s.connect(f).connect(g).connect(c.destination); s.start(t);
    tom(150, t, 0.09, 'sine', forte ? 0.35 : 0.22, 70);
  }
  // compra: carta deslizando do monte
  function compra(suave) {
    if (mudo || !ac()) return; var c = ctx, t = c.currentTime;
    var s = ruido(0.22), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(4200, t + 0.18);
    env(g, t, 0.03, suave ? 0.18 : 0.4, 0.17); s.connect(f).connect(g).connect(c.destination); s.start(t);
  }
  // +2 / +4 / sedação: efeito de castigo descendo
  function castigo() {
    if (mudo || !ac()) return; var t = ctx.currentTime;
    tom(520, t, 0.16, 'square', 0.07, 380); tom(380, t + 0.15, 0.22, 'square', 0.07, 220);
  }
  // inverter a ordem: subida rápida
  function rebote() {
    if (mudo || !ac()) return; var t = ctx.currentTime;
    tom(300, t, 0.12, 'triangle', 0.15, 700); tom(700, t + 0.11, 0.12, 'triangle', 0.15, 300);
  }
  // grito UMADROGA!: fanfarra + voz em português
  function escolherVoz() {
    if (!('speechSynthesis' in window)) return null;
    var vs = speechSynthesis.getVoices();
    return vs.find(function (v) { return /pt-BR/i.test(v.lang) && /google|luciana|francisca|female|feminina/i.test(v.name); }) ||
      vs.find(function (v) { return /pt-BR/i.test(v.lang); }) || vs.find(function (v) { return /^pt/i.test(v.lang); }) || null;
  }
  if ('speechSynthesis' in window) { vozPt = escolherVoz(); speechSynthesis.onvoiceschanged = function () { vozPt = escolherVoz(); }; }
  function grito(outro) {
    if (mudo) return;
    if (ac()) { var t = ctx.currentTime; [523, 659, 784, 1047].forEach(function (f, i) { tom(f, t + i * 0.07, 0.22, 'triangle', 0.13); }); }
    if ('speechSynthesis' in window) {
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance('Uma droga!');
        u.lang = 'pt-BR'; if (vozPt) u.voice = vozPt;
        u.rate = 1.05; u.pitch = outro ? 0.8 : 1.3; u.volume = 1;
        setTimeout(function () { speechSynthesis.speak(u); }, 180);
      } catch (e) {}
    }
  }
  // vitória: arpejo alegre
  function vitoria() {
    if (mudo || !ac()) return; var t = ctx.currentTime;
    [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tom(f, t + i * 0.11, 0.3, 'triangle', 0.14); });
  }
  function derrota() {
    if (mudo || !ac()) return; var t = ctx.currentTime;
    [392, 349, 311, 262].forEach(function (f, i) { tom(f, t + i * 0.18, 0.3, 'sine', 0.13); });
  }
  // sua vez: "plim" de dois tons
  function vez() { if (mudo || !ac()) return; var t = ctx.currentTime; tom(880, t, 0.18, 'sine', 0.12); tom(1320, t + 0.1, 0.25, 'sine', 0.1); }
  // quiz
  function acerto() { if (mudo || !ac()) return; var t = ctx.currentTime; tom(660, t, 0.12, 'triangle', 0.15); tom(990, t + 0.09, 0.22, 'triangle', 0.15); }
  function erro() { if (mudo || !ac()) return; var t = ctx.currentTime; tom(220, t, 0.28, 'sawtooth', 0.06, 160); tom(180, t + 0.02, 0.28, 'square', 0.04, 130); }
  // toque em botão / escolha de cor
  function clique() { if (mudo || !ac()) return; tom(1200, ctx.currentTime, 0.04, 'sine', 0.08, 900); }
  // pegou alguém sem gritar: sirene curta
  function alerta() { if (mudo || !ac()) return; var t = ctx.currentTime; for (var i = 0; i < 3; i++) { tom(700, t + i * 0.16, 0.08, 'square', 0.06); tom(950, t + i * 0.16 + 0.08, 0.08, 'square', 0.06); } }
  // embaralhar no início da partida
  function embaralhar() {
    if (mudo || !ac()) return; var c = ctx, t = c.currentTime;
    for (var i = 0; i < 7; i++) { var s = ruido(0.05), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 2000 + Math.random() * 2500; f.Q.value = 1;
      env(g, t + i * 0.055, 0.003, 0.35, 0.04); s.connect(f).connect(g).connect(c.destination); s.start(t + i * 0.055); }
  }
  // vale-receita: brilho de escolha de cor
  function coringa() { if (mudo || !ac()) return; var t = ctx.currentTime; [784, 988, 1175, 1568].forEach(function (f, i) { tom(f, t + i * 0.05, 0.18, 'sine', 0.08); }); }
  // disparo de canhão
  function disparo() { if (mudo || !ac()) return; var c = ctx, t = c.currentTime; var s = ruido(0.35), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.3); env(g, t, 0.005, 0.7, 0.3); s.connect(f).connect(g).connect(c.destination); s.start(t); tom(90, t, 0.25, 'sine', 0.35, 40); }
  // splash na água
  function agua() { if (mudo || !ac()) return; var c = ctx, t = c.currentTime + 0.25; var s = ruido(0.5), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.15); f.frequency.exponentialRampToValueAtTime(400, t + 0.45); env(g, t, 0.02, 0.4, 0.45); s.connect(f).connect(g).connect(c.destination); s.start(t); }
  // explosão no navio
  function explosao(grande) { if (mudo || !ac()) return; var c = ctx, t = c.currentTime + 0.22; var s = ruido(grande ? 1.1 : 0.7), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(120, t + (grande ? 1 : 0.6)); env(g, t, 0.005, grande ? 0.95 : 0.75, grande ? 1 : 0.6); s.connect(f).connect(g).connect(c.destination); s.start(t); tom(70, t, grande ? 0.8 : 0.45, 'sine', 0.4, 30); if (grande) [392, 330, 262].forEach(function (fq, i) { tom(fq, t + 0.5 + i * 0.16, 0.25, 'square', 0.05); }); }
  // radar: bipes de sonar
  function sonar() { if (mudo || !ac()) return; var t = ctx.currentTime; for (var i = 0; i < 3; i++) tom(1480, t + i * 0.35, 0.3, 'sine', 0.1 / (i + 1), 1400); }
  function alternar() {
    mudo = !mudo; try { localStorage.setItem('frota_mudo', mudo ? '1' : '0'); } catch (e) {}
    if (mudo && 'speechSynthesis' in window) speechSynthesis.cancel();
    if (!mudo) carta();
    return mudo;
  }
  window.SOM = { carta: carta, compra: compra, castigo: castigo, rebote: rebote, grito: grito, vitoria: vitoria, derrota: derrota, vez: vez, acerto: acerto, erro: erro, clique: clique, alerta: alerta, embaralhar: embaralhar, coringa: coringa, alternar: alternar, disparo: disparo, agua: agua, explosao: explosao, sonar: sonar, mudo: function () { return mudo; } };
})();
