// Modelo Padrão: quadro para explorar e o "mapa do tesouro" que o mergulhador traz
(function () {
  'use strict';
  var PP = window.PARTICULAS, P = PP.P;
  var $ = function (id) { return document.getElementById(id); };
  var som = function (n) { try { if (window.SOM && SOM[n]) SOM[n](); } catch (e) {} };
  var porId = {}; P.forEach(function (p) { porId[p.id] = p; });
  var COR = { quark: '#8B5CF6', lepton: '#22B573', boson: '#F05A4F', higgs: '#E8B21A' };
  var NOME_TIPO = { quark: 'quark', lepton: 'lépton', boson: 'bóson de calibre', higgs: 'bóson de Higgs' };

  function celula(p) {
    return '<div class="pt" data-id="' + p.id + '" style="grid-column:' + p.col + ';grid-row:' + p.lin + ';--c:' + COR[p.tipo] + '">'
      + '<span class="pc">' + p.carga + '</span><span class="pm">' + p.massa + '</span><b>' + p.s + '</b><span class="pn">' + p.n + '</span></div>';
  }
  function montar(cont, aoTocar, comDestaque) {
    cont.innerHTML = P.map(celula).join('') + (comDestaque ? '<div class="pt-dest" id="' + comDestaque + '"></div>' : '');
    cont.onclick = function (ev) { var c = ev.target.closest('.pt'); if (c && aoTocar) aoTocar(porId[c.dataset.id], c); };
  }
  function destaque(id, p) {
    var d = $(id); if (!d) return;
    if (!p) { d.innerHTML = '<span class="pt-vazio">Passe o mouse ou toque numa partícula.</span>'; return; }
    d.innerHTML = '<div class="pt-grande" style="--c:' + COR[p.tipo] + '"><b>' + p.s + '</b><span>' + p.n + '</span></div>'
      + '<div class="pt-info"><b>' + p.n + '</b><span>' + PP.TIPOS[p.tipo] + (p.ger ? ' · ' + p.ger + 'ª geração' : '') + '</span><span>carga ' + p.carga + ' · ' + p.massa + '</span></div>';
  }
  function fichaHTML(p) {
    return '<div class="info-top"><div class="ficha cor" style="background:' + COR[p.tipo] + '"><span class="zz">' + p.carga + '</span><span class="s">' + p.s + '</span><span class="n">' + p.n + '</span></div>'
      + '<div><div class="info-tit">' + p.n + '</div><div class="info-res">' + PP.TIPOS[p.tipo] + (p.ger ? ' · ' + p.ger + 'ª geração' : '') + '</div></div></div>'
      + '<dl class="dados"><dt>Carga elétrica</dt><dd>' + p.carga + '</dd><dt>Massa</dt><dd>' + p.massa + '</dd><dt>Spin</dt><dd>' + p.spin + '</dd><dt>Forças</dt><dd>' + p.forcas + '</dd></dl>'
      + '<div class="uso">💡 ' + p.fato + '</div>';
  }
  function mostrarFicha(p) { $('ptFicha').innerHTML = fichaHTML(p); $('mParticula').hidden = false; som('clique'); }
  $('bPtFechar').onclick = function () { $('mParticula').hidden = true; };

  // hover e deslizar o dedo mudam o quadro grande
  function ligar(cont, idDest) {
    var foco = '';
    function por(alvo) { var c = alvo && alvo.closest ? alvo.closest('.pt') : null; if (c && c.dataset.id !== foco) { foco = c.dataset.id; destaque(idDest, porId[foco]); } }
    cont.onmouseover = function (ev) { por(ev.target); };
    if (cont._toque) return; cont._toque = true;
    var ativo = false;
    cont.addEventListener('touchstart', function (ev) { var t = ev.touches[0], e = document.elementFromPoint(t.clientX, t.clientY); ativo = !!(e && e.closest && e.closest('.pt')); por(e); }, { passive: true });
    cont.addEventListener('touchmove', function (ev) { if (!ativo) return; ev.preventDefault(); var t = ev.touches[0]; por(document.elementFromPoint(t.clientX, t.clientY)); }, { passive: false });
    cont.addEventListener('touchend', function () { ativo = false; }, { passive: true });
  }

  // ---------- tela Explorar o Modelo Padrão ----------
  var voltarPara = null;
  function abrirExplorar(aoVoltar) {
    voltarPara = aoVoltar || null;
    document.querySelectorAll('.tela').forEach(function (t) { t.classList.toggle('ativa', t.id === 'tModelo'); }); window.scrollTo(0, 0);
    var g = $('gradeModelo'); montar(g, mostrarFicha, 'destModelo'); ligar(g, 'destModelo'); destaque('destModelo', null);
  }
  $('bVoltarModelo').onclick = function () { if (voltarPara) voltarPara(); };

  // ---------- mapa do tesouro ----------
  // modoPerguntas: uma pista que aponta a partícula; acertou → tesouro
  // sem perguntas: tesouro escondido, 3 tiros, e cada erro dá uma pista pelas propriedades
  function pistaDeErro(q, alvo) {
    if (q.tipo !== alvo.tipo) return 'Não é ' + (q.tipo === 'quark' ? 'um quark' : q.tipo === 'lepton' ? 'um lépton' : 'um bóson') + ': o tesouro está num <b>' + NOME_TIPO[alvo.tipo] + '</b>.';
    if (alvo.tipo === 'boson') return 'Bóson certo, partícula errada: o tesouro <b>' + alvo.forcas + '</b>.';
    if (q.ger !== alvo.ger) return 'O tesouro está numa geração mais <b>' + (alvo.ger > q.ger ? 'pesada (à direita)' : 'leve (à esquerda)') + '</b>.';
    return 'Geração certa! O tesouro tem <b>carga ' + alvo.carga + '</b>.';
  }
  function mapa(modoPerguntas) {
    return new Promise(function (fim) {
      var alvo = P[Math.floor(Math.random() * P.length)], tiros = modoPerguntas ? 1 : 3, acabou = false;
      var g = $('gradeMapa'); montar(g, tocar);
      $('mapaRes').innerHTML = ''; $('bMapaOk').hidden = true;
      if (modoPerguntas) {
        var ps = PP.PISTAS[alvo.id];
        $('mapaTxt').innerHTML = 'O mergulhador trouxe um mapa! O tesouro está escondido na partícula da pista:<div class="mapa-pista">🗝️ ' + ps[Math.floor(Math.random() * ps.length)] + '</div>Acerte e ganhe <b>+1 radar</b>.';
      } else {
        $('mapaTxt').innerHTML = 'O mergulhador trouxe um mapa! O tesouro está escondido numa destas partículas. Você tem <b id="mapaN">3</b> tiros. Cada erro dá uma pista. Achou? <b>+1 radar</b>.';
      }
      $('mMapa').hidden = false;
      function terminar(achou) {
        acabou = true;
        var c = g.querySelector('[data-id="' + alvo.id + '"]'); c.classList.add('tesouro');
        $('mapaRes').innerHTML = (achou ? '<div class="mapa-ok">💰 Tesouro encontrado: <b>+1 radar!</b></div>' : '<div class="mapa-no">O tesouro estava no <b>' + alvo.n + '</b>.</div>') + fichaHTML(alvo);
        som(achou ? 'vitoria' : 'erro');
        $('bMapaOk').hidden = false;
        $('bMapaOk').onclick = function () { $('mMapa').hidden = true; fim(achou); };
      }
      function tocar(p, c) {
        if (acabou || c.classList.contains('tiro')) return;
        if (p.id === alvo.id) { c.classList.add('tiro'); terminar(true); return; }
        c.classList.add('tiro'); tiros--; som('agua');
        if (modoPerguntas || tiros <= 0) { terminar(false); return; }
        $('mapaN').textContent = tiros;
        $('mapaRes').innerHTML = '<div class="mapa-dica">💧 ' + p.n + ' (' + PP.TIPOS[p.tipo].toLowerCase() + (p.ger ? ', ' + p.ger + 'ª geração' : '') + ', carga ' + p.carga + '). ' + pistaDeErro(p, alvo) + '</div>';
      }
    });
  }

  window.MODELO = { abrirExplorar: abrirExplorar, mapa: mapa };
})();
