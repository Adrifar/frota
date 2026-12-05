// Frota Periódica — interface (contra o computador, online e sala de aula)
(function () {
  'use strict';
  var M = window.MOTOR, E = M.E;
  var $ = function (id) { return document.getElementById(id); };
  var som = function (n, a) { try { if (window.SOM && SOM[n]) SOM[n](a); } catch (e) {} };
  var esperar = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var KCLASSE = { 'metal alcalino': 'k-alc', 'metal alcalino-terroso': 'k-ter', 'metal de transição': 'k-tra', 'lantanídeo': 'k-lan', 'actinídeo': 'k-act',
    'metal representativo': 'k-rep', 'semimetal': 'k-semi', 'ametal': 'k-ame', 'halogênio': 'k-hal', 'gás nobre': 'k-gas', 'hidrogênio': 'k-h' };
  var COR_CAT = { 'k-h': '#3B56A6', 'k-alc': '#7B5BA7', 'k-ter': '#F27EB2', 'k-tra': '#F58132', 'k-lan': '#EE3432', 'k-act': '#A62439', 'k-rep': '#3FAEE0', 'k-semi': '#1FA39A', 'k-ame': '#38B66B', 'k-hal': '#23864C', 'k-gas': '#D4BA0E' };
  var LEG = [['k-h', 'Hidrogênio'], ['k-alc', 'Metais alcalinos'], ['k-ter', 'Alcalinoterrosos'], ['k-tra', 'Transição'], ['k-lan', 'Lantanídeos'], ['k-act', 'Actinídeos'], ['k-rep', 'Outros metais'], ['k-semi', 'Semimetais'], ['k-ame', 'Ametais'], ['k-hal', 'Halogênios'], ['k-gas', 'Gases nobres']];
  var CORES_TIMES = ['#17E9D5', '#FFC93C', '#FF5C6C', '#5BB8FF', '#3DDC97', '#C39BFF'];
  var NOMES_TIMES = ['Equipe Hidrogênio', 'Equipe Carbono', 'Equipe Oxigênio', 'Equipe Ferro', 'Equipe Ouro', 'Equipe Neônio'];
  function virg(n) { return String(n).replace('.', ','); }

  // ---------------- estado geral ----------------
  var cfg = { estudo: true, nivel: 'normal', completa: true };
  var modoTeste = false, modoLivre = false;   // partida grátis / tabela livre (sem pagamento)
  function irComprar(msgTxt) { modoTeste = false; modo = null; fechar('mInfo'); tela('tInicio'); if (window.ACESSO) ACESSO.comprar(msgTxt); }
  var modo = null;           // 'bot' | 'online' | 'aula'
  var est = null;            // estado local (bot)
  var V = null;              // visão atual do jogador (bot/online)
  var aula = null;           // estado do modo sala de aula
  var on = null;             // {codigo, token, versao, sala}
  var ocupado = false;       // bloqueia cliques durante animações/perguntas
  var radarModo = false;
  var radarRefs = {};        // z -> true (casas onde usei o radar)
  var dicaZs = [];

  function tela(id) { document.querySelectorAll('.tela').forEach(function (t) { t.classList.toggle('ativa', t.id === id); }); window.scrollTo(0, 0); }
  function abrir(id) { $(id).hidden = false; }
  function fechar(id) { $(id).hidden = true; }
  var tT;
  function toast(t, ms) { var el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { el.classList.remove('on'); }, ms || 2600); }
  function msg(t) { $('msg').innerHTML = t || ''; }

  // ---------------- tabela ----------------
  function montarTabela(cont, aoTocar) {
    // o quadro grande mora dentro da tabela: tira-o antes de limpar para não perdê-lo
    var dq = cont.querySelector('.destaque'); if (dq) { dq.classList.remove('na-tab'); document.body.appendChild(dq); }
    cont.innerHTML = ''; cont._cel = {};
    var completa = M.MAPA.completa, linhas = completa ? 9 : 7, grade = [];
    for (var y = 0; y < linhas; y++) { grade[y] = []; }
    M.CEL.forEach(function (c) { grade[c.y][c.x] = c.z; });
    var frag = document.createDocumentFragment();
    // linha da grade: cabeçalho = 1, períodos 2..8, espaço = 9, fileiras f = 10 e 11
    function linhaDe(y) { return y < 7 ? y + 2 : y + 3; }
    function pos(el, col, lin) { el.style.gridColumn = col; el.style.gridRow = lin; return el; }
    var canto = document.createElement('div'); canto.className = 'ax'; frag.appendChild(pos(canto, 1, 1));
    for (var g = 1; g <= 18; g++) { var a = document.createElement('div'); a.className = 'ax'; a.textContent = g; frag.appendChild(pos(a, g + 1, 1)); }
    if (completa) { var esp = document.createElement('div'); esp.className = 'esp-f'; frag.appendChild(pos(esp, '1 / 20', 9)); }
    for (y = 0; y < linhas; y++) {
      var p = document.createElement('div'); p.className = 'ax'; p.textContent = y < 7 ? y + 1 : (y === 7 ? '6' : '7'); frag.appendChild(pos(p, 1, linhaDe(y)));
      for (var x = 0; x < 18; x++) {
        var z = grade[y][x];
        var d = pos(document.createElement('div'), x + 2, linhaDe(y));
        if (!z) {
          if (completa && x === 2 && (y === 5 || y === 6)) { d.className = 'ph ' + (y === 5 ? 'k-lan' : 'k-act'); d.innerHTML = '<span>' + (y === 5 ? '57–71' : '89–103') + '</span>'; }
          else d.className = 'vazia';
          frag.appendChild(d); continue;
        }
        var e = E[z - 1];
        d.className = 'cel ' + (KCLASSE[e.c] || '');
        d.dataset.z = z;
        d.innerHTML = '<span class="zz">' + z + '</span><span class="s">' + e.s + '</span>';
        cont._cel[z] = d; frag.appendChild(d);
      }
    }
    cont.classList.toggle('completa', completa);
    cont.appendChild(frag);
    cont.onclick = function (ev) { var c = ev.target.closest('.cel'); if (c && aoTocar) aoTocar(Number(c.dataset.z), c); };
  }
  function limparEstados(cont) { Object.keys(cont._cel).forEach(function (z) { cont._cel[z].classList.remove('agua', 'acerto', 'afundado', 'navio', 'atingido', 'mira', 'radar-ref', 'dica', 'revela'); }); }
  function setMuda(cont, muda) {
    cont.classList.toggle('muda', !!muda);
    Object.keys(cont._cel).forEach(function (z) {
      var c = cont._cel[z], e = E[z - 1], revelada = c.classList.contains('agua') || c.classList.contains('acerto') || c.classList.contains('afundado') || c.classList.contains('navio');
      c.querySelector('.s').textContent = (!muda || revelada) ? e.s : '';
      c.querySelector('.zz').textContent = (!muda || revelada) ? z : '';
    });
  }
  function pintarAlvo(cont, tiros, casasAfundadas, muda) {
    limparEstados(cont);
    var af = {}; (casasAfundadas || []).forEach(function (z) { af[z] = 1; });
    Object.keys(tiros || {}).forEach(function (z) { var c = cont._cel[z]; if (!c) return; c.classList.add(af[z] ? 'afundado' : tiros[z] === 'acerto' ? 'acerto' : 'agua'); });
    Object.keys(radarRefs).forEach(function (z) { if (cont._cel[z] && !(tiros || {})[z]) cont._cel[z].classList.add('radar-ref'); });
    dicaZs.forEach(function (z) { if (cont._cel[z] && !(tiros || {})[z]) cont._cel[z].classList.add('dica'); });
    setMuda(cont, muda);
  }
  function pintarMinha(cont, navios, tirosDele) {
    limparEstados(cont);
    (navios || []).forEach(function (n) { n.casas.forEach(function (z) { cont._cel[z].classList.add('navio'); }); });
    Object.keys(tirosDele || {}).forEach(function (z) { var c = cont._cel[z]; if (c.classList.contains('navio')) c.classList.add('atingido'); else c.classList.add('agua'); });
  }
  function pulso(cont, z, cls) { var c = cont._cel[z]; if (!c) return; c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls); setTimeout(function () { c.classList.remove(cls); }, 800); }

  // ---------------- destaque e legenda (estudo) ----------------
  function corDe(e) { return COR_CAT[KCLASSE[e.c]] || '#ddd'; }
  function destaque(id, z, txtVazio) {
    var d = $(id); if (!d) return;
    if (!z) { d.innerHTML = '<div class="dq-vazio">' + (txtVazio || 'Passe o mouse ou toque num elemento para ver os detalhes.') + '</div>'; return; }
    var e = E[z - 1];
    d.innerHTML = '<div class="dq-cx" style="background:' + corDe(e) + '"><span class="zz">' + e.z + '</span><span class="mm">' + virg(Math.round(e.m * 100) / 100) + '</span><span class="s">' + e.s + '</span><span class="n">' + e.n + '</span></div>'
      + '<div class="dq-info"><b>' + e.n + '</b><span>' + e.c + (e.fam ? ' · ' + e.fam : '') + '</span><span>' + e.cfg + '</span></div>';
  }
  function legenda(id, tab) {
    var L = $(id); if (!L) return; var ativa = null;
    L.innerHTML = LEG.map(function (l) { return '<button data-k="' + l[0] + '"><i style="background:' + COR_CAT[l[0]] + '"></i>' + l[1] + '</button>'; }).join('');
    L.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        ativa = ativa === b.dataset.k ? null : b.dataset.k;
        L.querySelectorAll('button').forEach(function (x) { x.classList.toggle('sel', x.dataset.k === ativa); });
        Object.keys(tab._cel).forEach(function (z) { tab._cel[z].classList.toggle('apagada', !!ativa && !tab._cel[z].classList.contains(ativa)); });
      };
    });
  }
  // põe o quadro grande no vão da tabela (grupos 3 a 12, períodos 1 a 3), como nas tabelas escolares
  function embutirDestaque(tab, idDest) { var d = $(idDest); d.classList.add('na-tab'); tab.appendChild(d); }
  function ligarHover(tab, idDest) {
    var foco = 0;
    tab.onmouseover = function (ev) { var c = ev.target.closest('.cel'); if (c && Number(c.dataset.z) !== foco) { foco = Number(c.dataset.z); destaque(idDest, foco); } };
    ligarToque(tab, function (z) { if (z !== foco) { foco = z; destaque(idDest, z); } });
  }
  // celular: deslizar o dedo sobre a tabela muda o quadro grande, como o mouse no computador
  function ligarToque(tab, aoPassar) {
    if (tab._toque) return; tab._toque = true;
    var ativo = false;
    function celEm(t) { var e = document.elementFromPoint(t.clientX, t.clientY); return e && e.closest ? e.closest('.cel') : null; }
    tab.addEventListener('touchstart', function (ev) { var c = celEm(ev.touches[0]); ativo = !!c && tab.contains(c); if (ativo) aoPassar(Number(c.dataset.z)); }, { passive: true });
    tab.addEventListener('touchmove', function (ev) {
      if (!ativo) return;
      var c = celEm(ev.touches[0]);
      ev.preventDefault();
      if (c && tab.contains(c)) aoPassar(Number(c.dataset.z));
    }, { passive: false });
    tab.addEventListener('touchend', function () { ativo = false; }, { passive: true });
  }
  function mostrarFicha(z) {
    var e = E[z - 1];
    $('infoCorpo').innerHTML = '<div class="info-top">' + ficha(e) + '<div><div class="info-tit">' + e.n + '</div><div class="info-res" style="color:' + corDe(e) + '">' + e.c + '</div></div></div>' + dadosEl(e);
    $('bInfoOk').textContent = 'Fechar'; $('bInfoOk').onclick = function () { fechar('mInfo'); $('bInfoOk').textContent = 'Continuar'; };
    abrir('mInfo');
  }
  // tela Explorar
  function abrirExplorar() {
    tela('tTabela'); M.usarMapa(true);
    var t = $('tabTabela'); montarTabela(t, function (z) { destaque('destTabela', z); som('clique'); mostrarFicha(z); });
    embutirDestaque(t, 'destTabela'); ligarHover(t, 'destTabela'); legenda('legTabela', t); destaque('destTabela', 0, 'Passe o mouse ou toque num elemento.');
  }

  // ---------------- ficha de elemento ----------------
  function ficha(e, oculta) {
    return '<div class="ficha' + (oculta ? ' oculta' : ' cor') + '"' + (oculta ? '' : ' style="background:' + corDe(e) + '"') + '><span class="zz">' + (oculta ? '?' : e.z) + '</span><span class="s">' + (oculta ? '?' : e.s) + '</span><span class="n">' + (oculta ? 'elemento oculto' : e.n) + '</span></div>';
  }
  function dadosEl(e) {
    var linhas = [
      ['Posição', (e.g ? 'Grupo ' + e.g : 'Série dos ' + e.c + 's (bloco f)') + ' · ' + e.p + 'º período'],
      ['Classificação', e.c + (e.fam ? ' · ' + e.fam : '')],
      ['Massa atômica', virg(Math.round(e.m * 100) / 100) + ' u'],
      ['Distribuição', e.cfg],
      ['Camadas', e.cam.map(function (n, i) { return 'KLMNOPQ'[i] + '=' + n; }).join(' · ')],
      ['Estado (25 °C)', e.est],
    ];
    if (e.en) linhas.push(['Eletronegatividade', virg(e.en) + ' (Pauling)']);
    return '<dl class="dados">' + linhas.map(function (l) { return '<dt>' + l[0] + '</dt><dd>' + l[1] + '</dd>'; }).join('') + '</dl>' + (e.uso ? '<div class="uso">💡 ' + e.uso + '</div>' : '');
  }
  function emComum(casas) {
    var es = casas.map(function (z) { return E[z - 1]; });
    if (es.length === 1) return '<div class="comum">🤿 Mergulhador capturado no <b>' + es[0].n + '</b>: um elemento sozinho, para estudar com calma. Ele trouxe um <b>mapa do tesouro</b>!</div>';
    var cs = casas.map(function (z) { return M.POR_Z[z]; });
    if (cs.length === 2 && cs[0].f && cs[1].f && cs[0].x === cs[1].x) {
      var f = function (e) { return e.cfg.split(' ').pop(); };
      return '<div class="comum">⚓ <b>' + es[0].s + '</b> e <b>' + es[1].s + '</b> são um <b>par homólogo</b> das séries f: pelo diagrama de Pauling, têm o <b>mesmo número de elétrons no subnível f</b> (' + es[0].s + ' termina em ' + f(es[0]) + ' e ' + es[1].s + ' em ' + f(es[1]) + '). O de cima é lantanídeo (6º período, 4f) e o de baixo, actinídeo (7º período, 5f).</div>';
    }
    var mesmoP = es.every(function (e) { return e.p === es[0].p; });
    var nomes = es.map(function (e) { return e.s; }).join(', ');
    if (mesmoP) return '<div class="comum">⚓ <b>' + nomes + '</b> estão no <b>' + es[0].p + 'º período</b>: todos têm <b>' + es[0].p + ' camada' + (es[0].p > 1 ? 's' : '') + ' eletrônica' + (es[0].p > 1 ? 's' : '') + '</b>. Da esquerda para a direita o raio atômico diminui e a eletronegatividade aumenta.</div>';
    var g = es[0].g, fam = es[0].fam || es.map(function (e) { return e.fam; }).find(Boolean);
    return '<div class="comum">⚓ <b>' + nomes + '</b> estão no <b>grupo ' + g + '</b>' + (fam ? ' (' + fam + ')' : '') + ': mesma família, ' + (g <= 2 || g >= 13 ? 'mesmo número de elétrons na camada de valência e ' : '') + 'propriedades químicas parecidas. Descendo no grupo, o raio aumenta.</div>';
  }
  var FEM = { fragata: 1, lancha: 1 };
  function ehMergulhador(id) { return /^mergulhador/.test(id); }
  function afundadoTxt(id) { return nomeNavio(id) + (ehMergulhador(id) ? ' capturado' : FEM[id] ? ' afundada' : ' afundado'); }
  function seuNavio(id) { return (FEM[id] ? 'sua ' : 'seu ') + nomeNavio(id); }
  function nomeNavio(id) { var f = M.FROTA.find(function (x) { return x.id === id; }); return f ? f.nome : 'Navio'; }

  function mostrarInfo(html) {
    return new Promise(function (ok) { $('infoCorpo').innerHTML = html; abrir('mInfo'); $('bInfoOk').onclick = function () { fechar('mInfo'); som('clique'); ok(); }; });
  }
  function infoTiro(r, quem) {
    var e = E[r.z - 1], res;
    if (!r.acerto) res = '<div class="info-res res-agua">💧 ' + (quem ? quem + ' acertou a água' : 'Água!') + '</div>';
    else if (r.afundou) res = '<div class="info-res res-afund">' + (ehMergulhador(r.afundou) ? '🤿 ' : '🔥 ') + afundadoTxt(r.afundou) + '!</div>';
    else res = '<div class="info-res res-acerto">💥 Fogo! ' + (quem ? quem + ' acertou um navio' : 'Acertou um navio') + '</div>';
    return '<div class="info-top">' + ficha(e) + '<div><div class="info-tit">' + e.n + '</div>' + res + '</div></div>' + (r.afundou ? emComum(r.casas) : '') + dadosEl(e);
  }

  // ---------------- perguntas ----------------
  function perguntar(z, rotulo) {
    return new Promise(function (ok) {
      var q = M.pergunta(z), L = 'ABCDE';
      $('pergTag').textContent = rotulo || 'Pergunta para disparar';
      $('pergTxt').textContent = q.p;
      $('pergExpl').hidden = true; $('bPergOk').hidden = true;
      var alts = $('pergAlts'); alts.innerHTML = '';
      q.o.forEach(function (op, i) {
        var b = document.createElement('button');
        b.innerHTML = '<span>' + L[i] + '</span>' + op;
        b.onclick = function () {
          var certo = op === q.certa;
          alts.querySelectorAll('button').forEach(function (x, k) { x.disabled = true; if (q.o[k] === q.certa) x.classList.add('certa'); });
          if (!certo) b.classList.add('errada');
          som(certo ? 'acerto' : 'erro');
          $('pergExpl').innerHTML = (certo ? '✅ <b>Correto!</b> ' : '❌ <b>Errou.</b> ') + q.x + (certo ? '' : ' Você perde este tiro.');
          $('pergExpl').hidden = false; $('bPergOk').hidden = false;
          $('bPergOk').textContent = certo ? 'Disparar 💥' : 'Continuar';
          $('bPergOk').onclick = function () { fechar('mPerg'); ok(certo); };
        };
        alts.appendChild(b);
      });
      abrir('mPerg');
    });
  }

  // ---------------- mira ----------------
  var miraZ = 0;
  function estudoAtivo() { return modo === 'aula' ? aula.muda : modo === 'online' ? !!(on && on.sala && on.sala.modoEstudo) : cfg.estudo; }
  function perguntasAtivas() { return modo === 'aula' ? true : estudoAtivo(); }
  function meusTirosAtuais() { return modo === 'aula' ? aula.tiros : (V ? V.meusTiros : {}); }
  function radarRestante() { return modo === 'aula' ? aula.times[aula.vez].radar : (V ? V.radar : 0); }
  var botRodando = false;
  function modalAberto() { return !$('mInfo').hidden || !$('mPerg').hidden || !$('mMira').hidden || !$('mMapa').hidden; }
  function podeJogar() {
    if (ocupado || botRodando || modalAberto()) return false;
    if (modo === 'aula') return aula && aula.vencedor == null;
    return V && V.vencedor == null && V.vez === V.eu;
  }
  function tocarInimigo(z) {
    if (!podeJogar()) { if (!ocupado && !botRodando && !modalAberto() && V && V.vencedor == null) toast('Espere a sua vez.'); return; }
    if (radarModo) { radarModo = false; $('bRadar').classList.remove('ativo'); usarRadar(z); return; }
    if (meusTirosAtuais()[z]) { toast('Você já atirou em ' + (estudoAtivo() ? 'essa casa' : E[z - 1].n) + '.'); return; }
    som('clique'); abrirMira(z);
  }
  function abrirMira(z) {
    miraZ = z; atualizarMira(); abrir('mMira');
  }
  function atualizarMira() {
    var tab = $('tabInimiga'), c = M.POR_Z[miraZ], e = E[miraZ - 1], muda = estudoAtivo();
    Object.keys(tab._cel).forEach(function (k) { tab._cel[k].classList.remove('mira'); });
    tab._cel[miraZ].classList.add('mira');
    $('miraPos').textContent = (c.f ? 'Série dos ' + e.c + 's' : 'Grupo ' + (c.x + 1)) + ' · ' + e.p + 'º período';
    $('miraEl').innerHTML = ficha(e, muda);
    var ja = !!meusTirosAtuais()[miraZ];
    $('bDisparar').disabled = ja; $('bDisparar').textContent = ja ? 'Já atirou aqui' : (perguntasAtivas() ? '🎯 Mirar e responder' : '💥 Disparar');
    var rr = radarRestante(); $('bRadarAqui').disabled = rr <= 0; $('bRadarAqui').textContent = '📡 Usar radar daqui (' + rr + ')';
    document.querySelectorAll('#mMira .setas button').forEach(function (b) { var d = b.dataset.d.split(',').map(Number); b.disabled = !M.zEm(c.x + d[0], c.y + d[1]); });
  }
  document.querySelectorAll('#mMira .setas button').forEach(function (b) {
    b.onclick = function () { var d = b.dataset.d.split(',').map(Number), c = M.POR_Z[miraZ], z = M.zEm(c.x + d[0], c.y + d[1]); if (z) { miraZ = z; som('clique'); atualizarMira(); } };
  });
  function fecharMira() { fechar('mMira'); var tab = $('tabInimiga'); if (tab._cel[miraZ]) tab._cel[miraZ].classList.remove('mira'); }
  $('bCancelaMira').onclick = fecharMira;
  $('bRadarAqui').onclick = function () { fecharMira(); usarRadar(miraZ); };
  $('bDisparar').onclick = async function () {
    if (ocupado || botRodando) return;
    var z = miraZ; fecharMira(); ocupado = true;
    try {
      if (perguntasAtivas()) {
        var certo = await perguntar(z, modo === 'aula' ? aula.times[aula.vez].nome : 'Pergunta para disparar');
        if (!certo) { await jogar({ tipo: 'erroQuiz', z: z }); return; }
        await jogar({ tipo: 'tiro', z: z, quiz: true });
      } else await jogar({ tipo: 'tiro', z: z });
    } finally { ocupado = false; atualizar(); }
  };
  $('bRadar').onclick = function () {
    if (!podeJogar()) return;
    if (radarRestante() <= 0) { toast('Radar esgotado.'); return; }
    radarModo = !radarModo; this.classList.toggle('ativo', radarModo);
    if (radarModo) toast('📡 Toque no elemento de referência do radar.');
  };

  async function usarRadar(z) {
    ocupado = true;
    try {
      var r = await jogar({ tipo: 'radar', z: z });
      if (!r || !r.pista) return;
      som('sonar');
      radarRefs[z] = true;
      // destaca a região indicada
      var p = r.pista; dicaZs = (p.zs || []).slice();
      var setas = { '-1,-1': '↖', '0,-1': '↑', '1,-1': '↗', '-1,0': '←', '1,0': '→', '-1,1': '↙', '0,1': '↓', '1,1': '↘', '0,0': '◎' };
      var e = E[z - 1];
      atualizar();
      await mostrarInfo('<div class="perg-tag">📡 Radar a partir do ' + (estudoAtivo() ? (M.POR_Z[z].f ? 'série dos ' + e.c + 's' : 'grupo ' + e.g) + ', ' + e.p + 'º período (' + e.n + ')' : e.n) + '</div>'
        + '<div class="bussola">' + setas[p.dx + ',' + p.dy] + '</div><ul class="pista">' + p.linhas.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>'
        + '<p class="dica">As casas com contorno verde estão na direção indicada. Usar o radar não gasta a sua vez.</p>');
    } finally { ocupado = false; atualizar(); }
  }

  // ---------------- jogada (despacha por modo) ----------------
  async function jogar(j) {
    if (modo === 'bot') return jogarBot(j);
    if (modo === 'online') return jogarOnline(j);
    if (modo === 'aula') return jogarAula(j);
  }
  async function animarTiro(cont, r) {
    som('disparo'); await esperar(380);
    if (r.acerto) { som('explosao', !!r.afundou); pulso(cont, r.z, 'boom'); } else { som('agua'); pulso(cont, r.z, 'ultimo'); }
    if (r.tipo === 'tiro') { dicaZs = dicaZs.filter(function (z) { return z !== r.z; }); }
  }

  // ================= CONTRA O COMPUTADOR =================
  function iniciarBot(frota) {
    modo = 'bot'; radarRefs = {}; dicaZs = [];
    var nome = $('nome').value.trim() || 'Jogador';
    M.usarMapa(cfg.completa);
    est = M.novaPartida([nome, 'Computador'], [frota, M.frotaAleatoria()]);
    V = M.visao(est, 0);
    entrarJogo();
    if (est.vez === 1) { toast('O computador começa.'); vezDoBot(); } else toast('Você começa! Escolha um elemento.');
  }
  async function jogarBot(j) {
    var r;
    try { r = M.agir(est, 0, j); } catch (e) { toast(e.message); return null; }
    V = M.visao(est, 0);
    if (j.tipo === 'radar') return r;
    if (j.tipo === 'erroQuiz') { msg('Pergunta errada: você perdeu o tiro.'); atualizar(); await esperar(400); vezDoBot(); return r; }
    atualizar(); await animarTiro($('tabInimiga'), r);
    await mostrarInfo(infoTiro(r));
    if (est.vencedor != null) { fimDeJogo(); return r; }
    if (r.mapa) { var achou = await MODELO.mapa(cfg.estudo); M.agir(est, 0, { tipo: 'mapa', achou: achou }); V = M.visao(est, 0); atualizar(); }
    msg(r.acerto ? '💥 Acertou! Jogue de novo.' : '💧 Água. Vez do computador.');
    if (est.vez === 1) vezDoBot();
    return r;
  }
  async function vezDoBot() {
    if (botRodando) return;
    botRodando = true; atualizar();
    try {
      while (est.vez === 1 && est.vencedor == null) {
        await esperar(900);
        var z = M.jogadaBot(est, 1, cfg.nivel), r;
        if (cfg.estudo && Math.random() > ({ facil: 0.6, normal: 0.78, dificil: 0.92 })[cfg.nivel]) {
          r = M.agir(est, 1, { tipo: 'erroQuiz', z: z }); V = M.visao(est, 0);
          msg('🤖 O computador errou a pergunta sobre o ' + E[z - 1].n + ' e perdeu o tiro.'); som('erro'); atualizar(); break;
        }
        r = M.agir(est, 1, { tipo: 'tiro', z: z, quiz: cfg.estudo }); V = M.visao(est, 0);
        if (r.mapa && est.vencedor == null) { var ach = Math.random() < ({ facil: 0.4, normal: 0.6, dificil: 0.8 })[cfg.nivel]; M.agir(est, 1, { tipo: 'mapa', achou: ach }); V = M.visao(est, 0); setTimeout(function (a2) { toast(a2 ? '🗺️ O computador achou o tesouro do mapa: +1 radar para ele.' : '🗺️ O computador não achou o tesouro do mapa.'); }, 1200, ach); }
        atualizar(); await animarTiro($('tabMinha'), r);
        var e = E[z - 1];
        msg(r.afundou ? '🔥 O computador afundou ' + seuNavio(r.afundou) + ' (' + e.s + ')!' : r.acerto ? '💥 O computador acertou seu navio em ' + e.n + ' (' + e.s + ').' : '💧 O computador atirou no ' + e.n + ' (' + e.s + ') e errou.');
      }
    } finally { botRodando = false; }
    if (est.vencedor != null) { await esperar(700); fimDeJogo(); return; }
    som('vez'); atualizar();
  }

  // ================= TELA DE JOGO (bot/online) =================
  function entrarJogo() {
    tela('tJogo');
    montarTabela($('tabInimiga'), tocarInimigo);
    montarTabela($('tabMinha'), null); $('tabMinha').classList.add('travada');
    $('areaMinha').hidden = modo === 'aula'; $('areaTimes').hidden = true; $('tJogo').classList.toggle('aula', modo === 'aula');
    $('legRadar').hidden = false; msg('');
    ['tabInimiga', 'tabMinha'].forEach(function (id) {
      var p = document.createElement('div'); p.className = 'painel-frota'; p.id = 'pf-' + id; $(id).appendChild(p);
      p.onclick = function (ev) { var r = ev.target.closest('[data-nm]'); if (r) toast(r.dataset.nm); };
    });
    atualizar();
  }
  // painel de navios no vão da tabela: no mar inimigo só mostra os afundados (não revela qual navio foi atingido);
  // na sua frota mostra o estrago casa a casa
  var CURTO = { porta: 'Porta-aviões', encouracado: 'Encouraçado', submarino: 'Submarino', fragata: 'Fragata', lancha: 'Lancha', mergulhador1: 'Mergulhador', mergulhador2: 'Mergulhador' };
  function painelFrota(id, navios, opcoes) {
    var p = $(id); if (!p) return;
    var html = M.FROTA.map(function (f) {
      var n = navios ? navios.find(function (x) { return x.id === f.id; }) : null, af = opcoes.afundados.indexOf(f.id) >= 0;
      var qs = '';
      for (var i = 0; i < f.tam; i++) {
        var cls = af ? 'q af' : (opcoes.danos && n && opcoes.danos[n.casas[i]] ? 'q dn' : 'q');
        qs += '<i class="' + cls + '"></i>';
      }
      return '<div class="pf-nv' + (af ? ' afundou' : '') + '" data-nm="' + CURTO[f.id] + ' (' + f.tam + ' casa' + (f.tam > 1 ? 's' : '') + ')' + (af ? ': afundado' : '') + '"><span class="qs">' + qs + '</span><span class="nm">' + CURTO[f.id] + '</span></div>';
    }).join('');
    if (opcoes.rodape) html += '<div class="pf-rod">' + opcoes.rodape + '</div>';
    p.innerHTML = html;
  }
  var TOTAL_CASAS = function () { return M.FROTA.reduce(function (s, f) { return s + f.tam; }, 0); };
  function atualizar() {
    if (modo === 'aula') return atualizarAula();
    if (!V || !$('tabInimiga')._cel) return;
    var afund = []; (V.afundeiCasas || []).forEach(function (n) { afund = afund.concat(n.casas); });
    pintarAlvo($('tabInimiga'), V.meusTiros, afund, estudoAtivo());
    if (V.frotaOp) V.frotaOp.forEach(function (n) { n.casas.forEach(function (z) { var c = $('tabInimiga')._cel[z]; if (!V.meusTiros[z]) { c.classList.add('navio'); } }); });
    if (V.frotaOp) setMuda($('tabInimiga'), estudoAtivo());
    pintarMinha($('tabMinha'), V.meusNavios, V.tirosDele);
    var acertosMeus = V.placar[V.eu].acertos;
    painelFrota('pf-tabInimiga', null, { afundados: (V.afundeiCasas || []).map(function (n) { return n.id; }), rodape: '💥 ' + acertosMeus + ' acerto' + (acertosMeus === 1 ? '' : 's') + ' · ' + (TOTAL_CASAS() - acertosMeus) + ' casas em pé' });
    painelFrota('pf-tabMinha', V.meusNavios, { afundados: V.meusAfundados || [], danos: V.tirosDele });
    var minha = V.vez === V.eu, fim = V.vencedor != null;
    var vt = $('vezTxt'); vt.className = minha ? 'minha' : 'dele';
    vt.textContent = fim ? (V.vencedor === V.eu ? 'Vitória!' : 'Derrota') : botRodando ? 'Vez do computador' : minha ? (ocupado ? 'Sua vez…' : 'Sua vez') : 'Vez de ' + V.nomes[1 - V.eu];
    $('tabInimiga').classList.toggle('travada', !minha || fim);
    $('radarN').textContent = V.radar; $('bRadar').disabled = V.radar <= 0 || !minha || fim;
    $('rotInimigo').textContent = modo === 'bot' ? 'Mar do computador' : 'Mar de ' + V.nomes[1 - V.eu];
    var vivas = 0, total = 0; V.meusNavios.forEach(function (n) { n.casas.forEach(function (z) { total++; if (!V.tirosDele[z]) vivas++; }); });
    $('minhaVida').textContent = vivas + '/' + total + ' casas inteiras';
    $('placar').innerHTML = V.nomes.map(function (n, i) {
      var p = V.placar[i];
      return '<div class="pl' + (V.vez === i && !fim ? ' vez' : '') + '"><b>' + esc(n) + (i === V.eu ? ' (você)' : '') + '</b>🔥 ' + p.afundados + '/' + M.FROTA.length + ' afundados · 💥 ' + p.acertos + ' · 💧 ' + p.erros + (estudoAtivo() ? ' · ✅ ' + p.quizOk + ' ❌ ' + p.quizErro : '') + '</div>';
    }).join('');
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  async function fimDeJogo() {
    var ganhei = V.vencedor === V.eu; atualizar();
    som(ganhei ? 'vitoria' : 'derrota');
    var p = V.placar[V.eu], tot = p.quizOk + p.quizErro;
    $('infoCorpo').innerHTML = '<div class="fim-tit">' + (ganhei ? '🏆 Vitória!' : '⚓ Sua frota afundou') + '</div>'
      + '<p class="sub" style="text-align:center">' + (ganhei ? 'Você afundou toda a frota ' + (modo === 'bot' ? 'do computador' : 'de ' + esc(V.nomes[1 - V.eu])) + '.' : esc(V.nomes[1 - V.eu]) + ' venceu desta vez. Os navios que sobraram aparecem no mar inimigo.') + '</p>'
      + '<dl class="dados"><dt>Tiros certeiros</dt><dd>' + p.acertos + '</dd><dt>Tiros na água</dt><dd>' + p.erros + '</dd><dt>Precisão</dt><dd>' + Math.round(100 * p.acertos / Math.max(1, p.acertos + p.erros)) + '%</dd>'
      + (tot ? '<dt>Perguntas</dt><dd>' + p.quizOk + ' de ' + tot + ' certas (' + Math.round(100 * p.quizOk / tot) + '%)</dd>' : '') + '</dl>'
      + '<button class="link" id="bVerMar">Ver o tabuleiro</button>';
    if (modoTeste) $('infoCorpo').innerHTML += '<div class="uso">⚓ Essa foi sua partida grátis. Libere a Frota Periódica para jogar quantas vezes quiser, online com amigos e em sala de aula.</div>';
    abrir('mInfo'); verMar();
    $('bInfoOk').textContent = modoTeste ? 'Liberar o jogo completo' : modo === 'online' ? 'Revanche' : 'Jogar de novo';
    if (modoTeste) { $('bInfoOk').onclick = function () { $('bInfoOk').textContent = 'Continuar'; irComprar(); }; return; }
    $('bInfoOk').onclick = function () {
      fechar('mInfo'); $('bInfoOk').textContent = 'Continuar';
      if (modo === 'online') postar({ acao: 'revanche' }).then(function (d) { if (d) processarOnline(d, true); });
      else abrirFrota();
    };
  }
  function verMar() {
    var b = $('bVerMar'); if (!b) return;
    b.onclick = function () { fechar('mInfo'); var html = $('infoCorpo').innerHTML, rot = $('bInfoOk').textContent, acao = $('bInfoOk').onclick;
      msg('<button class="btn btn-p" id="bReabrir">Ver resultado</button>');
      $('bReabrir').onclick = function () { msg(''); $('infoCorpo').innerHTML = html; $('bInfoOk').textContent = rot; $('bInfoOk').onclick = acao; abrir('mInfo'); verMar(); }; };
  }
  $('bSairJogo').onclick = function () {
    if (!confirmarSaida()) return;
    if (modoTeste) { irComprar('Sua partida grátis foi encerrada.'); return; }
    if (modo === 'online') postar({ acao: 'sair' }); pararPoll(); on = null; modo = null; tela('tInicio');
  };
  function confirmarSaida() { return (V && V.vencedor != null) || (aula && aula.vencedor != null) || window.confirm('Sair da partida?'); }

  // ================= POSICIONAR FROTA =================
  // nada vem pré-selecionado: tocar num elemento sem navio escolhido mostra a ficha (estudo);
  // escolha um navio na lista e toque na tabela para colocá-lo; o navio colocado continua selecionado,
  // então "Girar" vira ele no lugar e um novo toque o muda de lugar.
  var frota = {}, navSel = null, ori = 'h', aoPronto = null, oriNav = {};
  function abrirFrota(cb) {
    aoPronto = cb || aoPronto || function (f) { iniciarBot(f); };
    M.usarMapa(modo === 'online' && on && on.sala ? on.sala.completa : cfg.completa);
    frota = {}; oriNav = {}; navSel = null; ori = 'h';
    fechar('mInfo'); fechar('mPerg'); fechar('mMira'); $('bInfoOk').textContent = 'Continuar';
    tela('tFrota');
    $('frotaEspera').hidden = true; $('bPronto').hidden = false;
    var t = $('tabFrota');
    montarTabela(t, tocarFrota); embutirDestaque(t, 'destFrota');
    legenda('legFrota', t);
    t.onmouseover = function (ev) { var c = ev.target.closest('.cel'); if (c) { var z = Number(c.dataset.z); destaque('destFrota', z); previa(z); } };
    t.onmouseleave = function () { previa(0); };
    ligarToque(t, function (z) { destaque('destFrota', z); previa(z); });
    destaque('destFrota', 0, 'Toque num elemento para ver a ficha.');
    desenharFrota();
  }
  function tamDe(id) { return M.FROTA.find(function (x) { return x.id === id; }).tam; }
  function ocupadas(exceto) { var o = {}; Object.keys(frota).forEach(function (id) { if (id !== exceto) frota[id].forEach(function (z) { o[z] = id; }); }); return o; }
  function previa(z) {
    var t = $('tabFrota'); Object.keys(t._cel).forEach(function (k) { t._cel[k].classList.remove('prev-ok', 'prev-no'); });
    if (!z || !navSel) return;
    var c = M.POR_Z[z], zs = M.casas(c.x, c.y, tamDe(navSel), ori), ok = M.podeColocar(ocupadas(navSel), zs);
    (zs || [z]).forEach(function (k) { if (t._cel[k]) t._cel[k].classList.add(ok ? 'prev-ok' : 'prev-no'); });
  }
  function colocar(id, z0, o) {
    var c = M.POR_Z[z0], zs = M.casas(c.x, c.y, tamDe(id), o);
    if (!M.podeColocar(ocupadas(id), zs)) return false;
    frota[id] = zs; oriNav[id] = o; return true;
  }
  function tocarFrota(z) {
    var o = ocupadas();
    destaque('destFrota', z);
    if (o[z] && o[z] !== navSel) { navSel = o[z]; ori = oriNav[navSel] || 'h'; som('clique'); desenharFrota(); return; }   // seleciona navio já posto
    if (!navSel) { som('clique'); mostrarFicha(z); return; }                                                                // modo estudo
    if (!colocar(navSel, z, ori)) {
      som('erro'); var cz = M.POR_Z[z];
      toast(M.casas(cz.x, cz.y, tamDe(navSel), ori) ? 'Já tem navio aí.' : 'Não cabe aqui na ' + (ori === 'h' ? 'horizontal' : 'vertical') + ': precisa de ' + tamDe(navSel) + ' casas seguidas.');
      return;
    }
    som('clique'); desenharFrota();
  }
  function desenharFrota() {
    $('listaNavios').innerHTML = M.FROTA.map(function (f) {
      return '<button class="nv' + (navSel === f.id ? ' sel' : '') + (frota[f.id] ? ' feito' : '') + '" data-id="' + f.id + '"><i style="--t:' + f.tam + '"></i>' + f.nome + ' (' + f.tam + ')</button>';
    }).join('');
    $('listaNavios').querySelectorAll('.nv').forEach(function (b) {
      b.onclick = function () { navSel = navSel === b.dataset.id ? null : b.dataset.id; if (navSel && oriNav[navSel]) ori = oriNav[navSel]; som('clique'); desenharFrota(); };
    });
    var t = $('tabFrota'); limparEstados(t);
    t.classList.toggle('com-frota', Object.keys(frota).length > 0 || !!navSel);
    Object.keys(frota).forEach(function (id) { frota[id].forEach(function (z) { t._cel[z].classList.add('navio'); if (id === navSel) t._cel[z].classList.add('nsel'); }); });
    $('oriTxt').textContent = ori === 'h' ? 'Horizontal' : 'Vertical';
    $('bGirar').disabled = !navSel || tamDe(navSel) === 1;
    var n = navSel && M.FROTA.find(function (x) { return x.id === navSel; });
    $('dicaFrota').innerHTML = !navSel
      ? (Object.keys(frota).length === M.FROTA.length ? 'Frota completa! Toque num navio para ajustá-lo ou em <b>Pronto</b>.' : '<b>Escolha um navio</b> acima para posicioná-lo. Sem navio escolhido, tocar num elemento abre a ficha dele.')
      : frota[navSel] ? '<b>' + n.nome + '</b> selecionad' + (FEM[navSel] ? 'a' : 'o') + ': toque em outra casa para mudar de lugar' + (n.tam > 1 ? ' ou no botão de girar para virar' : '') + '. Toque no nome de novo para soltar.'
      : 'Toque na tabela para colocar o <b>' + n.nome + '</b> (' + n.tam + ' casas, ' + (ori === 'h' ? 'horizontal: mesmo período' : 'vertical: mesmo grupo') + ').';
    $('bPronto').disabled = Object.keys(frota).length !== M.FROTA.length;
  }
  function frotaLista() { return M.FROTA.map(function (f) { return { id: f.id, casas: frota[f.id] }; }); }
  $('bGirar').onclick = function () {
    if (!navSel) { toast('Escolha um navio primeiro.'); return; }
    var nova = ori === 'h' ? 'v' : 'h';
    if (frota[navSel]) {
      // gira em torno das casas do próprio navio (do centro para as pontas), deslizando se precisar
      var atuais = frota[navSel], tam = atuais.length, meio = Math.floor(tam / 2);
      var ordem = atuais.map(function (z, i) { return { z: z, d: Math.abs(i - meio) }; }).sort(function (p, q) { return p.d - q.d; });
      var ok = ordem.some(function (p) {
        var c = M.POR_Z[p.z];
        for (var k = 0; k < tam; k++) {
          var s = nova === 'v' ? M.zEm(c.x, c.y - k) : M.zEm(c.x - k, c.y);
          if (s && colocar(navSel, s, nova)) return true;
        }
        return false;
      });
      if (!ok) { som('erro'); toast('Não dá para girar aqui: na ' + (nova === 'h' ? 'horizontal' : 'vertical') + ' ele sai da tabela ou bate em outro navio. Toque em outra casa.'); ori = nova; desenharFrota(); return; }
    }
    ori = nova; som('clique'); desenharFrota();
  };
  $('bAleat').onclick = function () { var nv = M.frotaAleatoria(); frota = {}; oriNav = {}; nv.forEach(function (n) { frota[n.id] = n.casas; oriNav[n.id] = n.casas.length > 1 && M.POR_Z[n.casas[1]].y !== M.POR_Z[n.casas[0]].y ? 'v' : 'h'; }); navSel = null; som('embaralhar'); desenharFrota(); };
  $('bLimpar').onclick = function () { frota = {}; oriNav = {}; navSel = null; desenharFrota(); };
  $('bPronto').onclick = function () { som('alerta'); aoPronto(frotaLista()); };
  $('bVoltarFrota').onclick = function () { if (modoTeste) { irComprar(); return; } if (modo === 'online') { postar({ acao: 'sair' }); pararPoll(); on = null; } modo = null; tela('tInicio'); };

  // ================= ONLINE =================
  var pollT = null, ultimoVisto = '';
  function pararPoll() { clearTimeout(pollT); pollT = null; }
  async function api(corpo, metodo) {
    try {
      var r = metodo === 'GET'
        ? await fetch('/api/sala?' + new URLSearchParams(corpo), { cache: 'no-store' })
        : await fetch('/api/sala', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok) { toast(d.erro || 'Erro de conexão.'); return null; }
      return d;
    } catch (e) { toast('Sem conexão com o servidor.'); return null; }
  }
  function postar(c) { c.codigo = on && on.codigo; c.token = on && on.token; return api(c); }
  function salvarSessao() { try { sessionStorage.setItem('frota_sala', JSON.stringify({ codigo: on.codigo, token: on.token })); } catch (e) {} }
  async function criarSala() {
    var nome = $('nome').value.trim(); if (!nome) { toast('Digite seu nome.'); $('nome').focus(); return; }
    var d = await api({ acao: 'criar', nome: nome, modoEstudo: cfg.estudo, completa: cfg.completa }); if (!d) return;
    modo = 'online'; on = { codigo: d.codigo, token: d.token, versao: 0, sala: null }; salvarSessao();
    $('codGrande').textContent = d.codigo; tela('tEspera'); poll();
  }
  async function entrarSala() {
    var nome = $('nome').value.trim(), cod = $('codigo').value.trim();
    if (!nome) { toast('Digite seu nome.'); $('nome').focus(); return; }
    if (!/^\d{4}$/.test(cod)) { toast('O código tem 4 números.'); return; }
    var d = await api({ acao: 'entrar', nome: nome, codigo: cod }); if (!d) return;
    modo = 'online'; on = { codigo: d.codigo, token: d.token, versao: 0, sala: null }; salvarSessao(); poll();
  }
  async function poll() {
    pararPoll(); if (!on) return;
    var d = await api({ codigo: on.codigo, token: on.token, v: on.versao }, 'GET');
    if (d && !d.igual) processarOnline(d);
    if (on) pollT = setTimeout(poll, document.hidden ? 4000 : 1300);
  }
  var etapaOnline = '';
  async function processarOnline(d, forcar) {
    if (!on) return;
    var antes = on.sala; on.sala = d; on.versao = d.versao;
    if (d.status === 'encerrada') { pararPoll(); toast('A sala foi encerrada.'); on = null; modo = null; tela('tInicio'); return; }
    if (d.status === 'espera') { if (etapaOnline !== 'espera') { etapaOnline = 'espera'; tela('tEspera'); $('codGrande').textContent = d.codigo; } return; }
    if (d.status === 'frota') {
      var eu = d.lobby[d.meuIdx];
      if (etapaOnline !== 'frota' || forcar) {
        etapaOnline = 'frota'; radarRefs = {}; dicaZs = []; V = null;
        som('vez'); cfg.estudo = d.modoEstudo; M.usarMapa(d.completa);
        abrirFrota(async function (f) {
          var r = await postar({ acao: 'frota', navios: f }); if (!r) return;
          $('bPronto').hidden = true; $('frotaEspera').hidden = false;
          processarOnline(r);
        });
        toast('Adversário: ' + d.lobby[1 - d.meuIdx].nome + '. Posicione sua frota!');
      } else if (eu && eu.pronto) { $('bPronto').hidden = true; $('frotaEspera').hidden = false; }
      return;
    }
    if (d.status === 'jogo' || d.status === 'fim') {
      var novo = !V; V = d.jogo;
      if (etapaOnline !== 'jogo') { etapaOnline = 'jogo'; M.usarMapa(d.completa); entrarJogo(); toast(V.vez === V.eu ? 'Você começa!' : V.nomes[1 - V.eu] + ' começa.'); }
      var u = V.ultimo, chave = u ? JSON.stringify(u) + V.turno + '|' + V.placar.map(function (p) { return p.acertos + p.erros + p.quizErro; }).join() : '';
      if (u && chave !== ultimoVisto) {
        ultimoVisto = chave;
        if (u.j !== V.eu && !novo) {
          atualizar();
          if (u.tipo === 'tiro') { await animarTiro($('tabMinha'), u); var e = E[u.z - 1]; msg(u.afundou ? '🔥 ' + esc(V.nomes[u.j]) + ' afundou ' + seuNavio(u.afundou) + '!' : u.acerto ? '💥 ' + esc(V.nomes[u.j]) + ' acertou seu navio em ' + e.n + ' (' + e.s + ').' : '💧 ' + esc(V.nomes[u.j]) + ' atirou no ' + e.n + ' (' + e.s + ') e errou.'); }
          else if (u.tipo === 'erroQuiz') msg('❌ ' + esc(V.nomes[u.j]) + ' errou a pergunta e perdeu o tiro.');
          else if (u.tipo === 'radar') msg('📡 ' + esc(V.nomes[u.j]) + ' usou o radar.');
          else if (u.tipo === 'mapa') msg('🗺️ ' + esc(V.nomes[u.j]) + (u.achou ? ' achou o tesouro do mapa: +1 radar.' : ' não achou o tesouro do mapa.'));
          if (V.vez === V.eu && V.vencedor == null) som('vez');
        }
      }
      atualizar();
      if (V.vencedor != null && etapaOnline !== 'fim') { etapaOnline = 'fim'; if (!ocupado) fimDeJogo(); }
      if (d.status === 'jogo' && etapaOnline === 'fim') etapaOnline = 'jogo';
    }
  }
  async function jogarOnline(j) {
    var d = await postar({ acao: 'agir', jogada: j }); if (!d) return null;
    var u = d.jogo.ultimo; ultimoVisto = JSON.stringify(u) + d.jogo.turno + '|' + d.jogo.placar.map(function (p) { return p.acertos + p.erros + p.quizErro; }).join();
    on.sala = d; on.versao = d.versao; V = d.jogo;
    if (j.tipo === 'radar') return u;
    if (j.tipo === 'erroQuiz') { msg('Pergunta errada: você perdeu o tiro.'); atualizar(); return u; }
    atualizar(); await animarTiro($('tabInimiga'), u);
    await mostrarInfo(infoTiro(u));
    if (u.mapa && V.vencedor == null) {
      var achouM = await MODELO.mapa(!!(on.sala && on.sala.modoEstudo));
      var d2 = await postar({ acao: 'agir', jogada: { tipo: 'mapa', achou: achouM } });
      if (d2) { on.sala = d2; on.versao = d2.versao; V = d2.jogo; ultimoVisto = JSON.stringify(V.ultimo) + V.turno + '|' + V.placar.map(function (p) { return p.acertos + p.erros + p.quizErro; }).join(); atualizar(); }
    }
    if (V.vencedor != null) { etapaOnline = 'fim'; fimDeJogo(); }
    else msg(u.acerto ? '💥 Acertou! Jogue de novo.' : '💧 Água. Vez de ' + esc(V.nomes[1 - V.eu]) + '.');
    return u;
  }
  $('bCopiar').onclick = function () {
    var t = 'Bora uma batalha na Frota Periódica? Entre em ' + location.origin + '/?sala=' + (on && on.codigo) + ' (código ' + (on && on.codigo) + ')';
    if (navigator.share) navigator.share({ text: t }).catch(function () {}); else navigator.clipboard.writeText(t).then(function () { toast('Convite copiado!'); });
  };
  $('bSairEspera').onclick = function () { postar({ acao: 'sair' }); pararPoll(); on = null; modo = null; etapaOnline = ''; tela('tInicio'); };

  // ================= SALA DE AULA =================
  var nTimes = 2;
  function desenharTimes() {
    var atuais = Array.from(document.querySelectorAll('#times input')).map(function (i) { return i.value; });
    $('times').innerHTML = '';
    for (var i = 0; i < nTimes; i++) {
      var d = document.createElement('div'); d.className = 'times-in';
      d.innerHTML = '<i style="background:' + CORES_TIMES[i] + '"></i><input maxlength="20">';
      d.querySelector('input').value = atuais[i] || NOMES_TIMES[i];
      $('times').appendChild(d);
    }
  }
  $('bMaisTime').onclick = function () { if (nTimes < 6) { nTimes++; desenharTimes(); } };
  $('bMenosTime').onclick = function () { if (nTimes > 2) { nTimes--; desenharTimes(); } };
  $('bVoltarAula').onclick = function () { tela('tInicio'); };
  $('bComecarAula').onclick = function () {
    var nomes = Array.from(document.querySelectorAll('#times input')).map(function (i, k) { return i.value.trim() || NOMES_TIMES[k]; });
    modo = 'aula'; radarRefs = {}; dicaZs = []; V = null; M.usarMapa($('aulaCompleta').checked);
    aula = { times: nomes.map(function (n, i) { return { nome: n, cor: CORES_TIMES[i], pts: 0, acertos: 0, erros: 0, quizOk: 0, quizErro: 0, radar: 2 }; }),
      vez: 0, frota: M.frotaAleatoria(), tiros: {}, afundados: [], vencedor: null, muda: $('aulaMuda').checked };
    entrarJogo(); $('areaTimes').hidden = true;
    toast(aula.times[0].nome + ' começa!');
  };
  function atualizarAula() {
    if (!aula || !$('tabInimiga')._cel) return;
    var af = []; aula.frota.forEach(function (n) { if (aula.afundados.indexOf(n.id) >= 0) af = af.concat(n.casas); });
    pintarAlvo($('tabInimiga'), aula.tiros, af, aula.muda);
    var acA = Object.keys(aula.tiros).filter(function (z) { return aula.tiros[z] === 'acerto'; }).length;
    painelFrota('pf-tabInimiga', null, { afundados: aula.afundados, rodape: '💥 ' + acA + ' acerto' + (acA === 1 ? '' : 's') + ' · ' + (TOTAL_CASAS() - acA) + ' casas em pé' });
    if (aula.vencedor != null) { aula.frota.forEach(function (n) { n.casas.forEach(function (z) { if (!aula.tiros[z]) $('tabInimiga')._cel[z].classList.add('navio'); }); }); setMuda($('tabInimiga'), aula.muda); }
    var t = aula.times[aula.vez], fim = aula.vencedor != null;
    $('vezTxt').className = ''; $('vezTxt').style.color = fim ? '' : t.cor;
    $('vezTxt').textContent = fim ? 'Fim da batalha' : 'Vez: ' + t.nome;
    $('rotInimigo').textContent = 'Frota do computador · ' + aula.afundados.length + '/' + M.FROTA.length + ' afundados';
    $('radarN').textContent = t.radar; $('bRadar').disabled = t.radar <= 0 || fim;
    $('tabInimiga').classList.toggle('travada', fim);
    $('placar').innerHTML = aula.times.map(function (x, i) {
      return '<div class="pl' + (i === aula.vez && !fim ? ' vez' : '') + '" style="' + (i === aula.vez && !fim ? 'border-color:' + x.cor : '') + '"><b style="color:' + x.cor + '">' + esc(x.nome) + '</b><span class="pts">' + x.pts + '</span> pts · 💥 ' + x.acertos + ' · ✅ ' + x.quizOk + ' ❌ ' + x.quizErro + ' · 📡 ' + x.radar + '</div>';
    }).join('');
  }
  async function jogarAula(j) {
    var t = aula.times[aula.vez];
    if (j.tipo === 'radar') {
      if (t.radar <= 0) { toast('Radar esgotado.'); return null; }
      t.radar--; return { tipo: 'radar', z: j.z, pista: M.radar({ navios: aula.frota }, aula.tiros, j.z) };
    }
    if (j.tipo === 'erroQuiz') { t.quizErro++; msg('❌ ' + esc(t.nome) + ' errou a pergunta. Passa a vez.'); passarAula(); return null; }
    t.quizOk++; t.pts += 5;
    var n = aula.frota.find(function (x) { return x.casas.indexOf(j.z) >= 0; }), r = { tipo: 'tiro', z: j.z, acerto: !!n };
    aula.tiros[j.z] = n ? 'acerto' : 'agua';
    if (n) {
      t.acertos++; t.pts += 10;
      if (n.casas.every(function (z) { return aula.tiros[z]; })) { r.afundou = n.id; r.casas = n.casas; aula.afundados.push(n.id); t.pts += 20; if (M.BONUS_RADAR[n.id]) r.mapa = true; }
    } else t.erros++;
    atualizar(); await animarTiro($('tabInimiga'), r);
    await mostrarInfo(infoTiro(r, t.nome));
    if (aula.afundados.length === aula.frota.length) { fimAula(); return r; }
    if (r.mapa) { if (await MODELO.mapa(true)) t.radar++; atualizar(); }
    if (r.acerto) msg('💥 ' + esc(t.nome) + ' acertou e joga de novo!'); else { msg('💧 Água! Vez da próxima equipe.'); passarAula(); }
    return r;
  }
  function passarAula() { aula.vez = (aula.vez + 1) % aula.times.length; som('vez'); atualizar(); }
  function fimAula() {
    var max = Math.max.apply(null, aula.times.map(function (t) { return t.pts; }));
    aula.vencedor = aula.times.findIndex(function (t) { return t.pts === max; });
    var vencedores = aula.times.filter(function (t) { return t.pts === max; });
    atualizar(); som('vitoria');
    var rank = aula.times.slice().sort(function (a, b) { return b.pts - a.pts; });
    $('infoCorpo').innerHTML = '<div class="fim-tit">🏆 ' + vencedores.map(function (t) { return esc(t.nome); }).join(' e ') + '</div><p class="sub" style="text-align:center">' + (vencedores.length > 1 ? 'Empate na liderança!' : 'Vence a batalha!') + ' A frota do computador foi toda ao fundo.</p>'
      + '<dl class="dados">' + rank.map(function (t, i) { return '<dt style="color:' + t.cor + '">' + (i + 1) + 'º ' + esc(t.nome) + '</dt><dd>' + t.pts + ' pts (✅ ' + t.quizOk + ' · ❌ ' + t.quizErro + ')</dd>'; }).join('') + '</dl>'
      + '<p class="dica">Pontos: +5 por pergunta certa, +10 por navio atingido, +20 por navio afundado.</p><button class="link" id="bVerMar">Ver o tabuleiro</button>';
    abrir('mInfo'); verMar(); $('bInfoOk').textContent = 'Nova batalha';
    $('bInfoOk').onclick = function () { fechar('mInfo'); $('bInfoOk').textContent = 'Continuar'; tela('tAula'); };
  }

  // ================= INÍCIO =================
  try { $('nome').value = localStorage.getItem('frota_nome') || ''; } catch (e) {}
  $('nome').onchange = function () { try { localStorage.setItem('frota_nome', $('nome').value.trim()); } catch (e) {} };
  $('estudo').onchange = function () { cfg.estudo = this.checked; };
  $('completa').onchange = function () { cfg.completa = this.checked; };
  $('nivel').querySelectorAll('button').forEach(function (b) { b.onclick = function () { cfg.nivel = b.dataset.n; $('nivel').querySelectorAll('button').forEach(function (x) { x.classList.toggle('sel', x === b); }); }; });
  $('bBot').onclick = function () { cfg.estudo = $('estudo').checked; modo = 'bot'; aoPronto = function (f) { iniciarBot(f); }; abrirFrota(aoPronto); };
  $('bSalaAula').onclick = function () { desenharTimes(); tela('tAula'); };
  $('bCriar').onclick = function () { cfg.estudo = $('estudo').checked; criarSala(); };
  $('bEntrar').onclick = entrarSala;
  $('codigo').onkeydown = function (e) { if (e.key === 'Enter') entrarSala(); };
  $('bComo').onclick = function () { abrir('mComo'); };
  $('bExplorar').onclick = abrirExplorar;
  $('bModelo').onclick = function () { MODELO.abrirExplorar(function () { tela('tInicio'); }); };
  $('bModeloTab').onclick = function () { MODELO.abrirExplorar(function () { tela('tTabela'); }); };
  $('bVoltarTabela').onclick = function () { if (modoLivre) { modoLivre = false; $('bannerTeste').hidden = true; if (window.ACESSO) ACESSO.voltar(); return; } tela('tInicio'); };
  $('bBannerTeste').onclick = function () { modoLivre = false; $('bannerTeste').hidden = true; if (window.ACESSO) ACESSO.voltar(); };
  // ganchos usados pela tela de acesso
  window.FROTA_JOGO = {
    explorar: function () { modoLivre = true; $('bannerTeste').hidden = false; abrirExplorar(); },
    teste: function () {
      modoTeste = true; modo = 'bot'; cfg.estudo = true; cfg.nivel = 'normal'; cfg.completa = true;
      aoPronto = function (f) {
        $('bPronto').disabled = true;
        ACESSO.consumirTeste().then(function (ok) { $('bPronto').disabled = false; if (ok) { iniciarBot(f); toast('🎯 Partida grátis: Modo Estudo, nível Normal, tabela completa.', 3500); } else irComprar('Sua partida grátis já foi usada neste e-mail.'); });
      };
      abrirFrota(aoPronto);
    },
    sair: function () { modoTeste = false; modoLivre = false; },
  };
  document.querySelectorAll('[data-fecha]').forEach(function (b) { b.onclick = function () { b.closest('.modal').hidden = true; }; });
  function iconeSom() { document.querySelectorAll('.mudo').forEach(function (b) { b.textContent = window.SOM && SOM.mudo() ? '🔇' : '🔊'; }); }
  document.querySelectorAll('.mudo').forEach(function (b) { b.onclick = function () { som('alternar'); iconeSom(); }; });
  iconeSom();
  // convite por link ?sala=1234
  var qs = new URLSearchParams(location.search); if (qs.get('sala')) $('codigo').value = qs.get('sala').slice(0, 4);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(function () {});
  window.__frota = { get est() { return est; }, get aula() { return aula; }, atualizar: function () { if (est && modo === 'bot') V = M.visao(est, 0); atualizar(); }, fim: function () { V = M.visao(est, 0); fimDeJogo(); } };
})();
