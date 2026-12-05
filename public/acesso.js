// Frota Periódica — acesso: login por código no e-mail + Pix de R$ 29,90 (acesso vitalício). Sem modo grátis.
(function () {
  'use strict';
  var API = 'https://opus.mindspyre.com/api';
  var APP = 'frota';
  var PRECO = 29.90;
  var el = document.getElementById('acesso');
  var $ = function (id) { return document.getElementById(id); };
  var ls = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  var instalado = function () { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; };
  var reais = function (n) { return 'R$ ' + Number(n).toFixed(2).replace('.', ','); };

  function passo(n) {
    el.querySelectorAll('section[data-passo]').forEach(function (s) { s.hidden = s.dataset.passo !== n; });
    el.classList.add('aberto'); el.scrollTop = 0; document.body.style.overflow = 'hidden';
  }
  function liberar() { el.classList.remove('aberto'); document.body.style.overflow = ''; pararEspera(); }

  function post(caminho, corpo, tk) {
    var h = { 'Content-Type': 'application/json' }; if (tk) h.Authorization = 'Bearer ' + tk;
    return fetch(API + '/' + caminho, { method: 'POST', headers: h, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { j.status = r.status; throw j; } return j; }); });
  }
  function api(caminho, corpo) {
    var s = ls.get('frota_conta'); if (!s || !s.token) return Promise.reject('sem sessão');
    return post(caminho, corpo, s.token).catch(function (er) {
      if (er && er.status === 401) { ls.del('frota_conta'); ls.del('frota_liberado'); throw 'sem sessão'; }
      throw er;
    });
  }
  // confere no servidor se a conta já pagou (e se ainda tem a partida grátis)
  var testeDisp = false;
  function conferir() {
    return api('app-entrar', { app: APP, instalado: instalado() }).then(function (j) {
      testeDisp = !!j.teste_disponivel; $('acTesteBox').hidden = !testeDisp;
      if (j.liberado) { ls.set('frota_liberado', true); return true; }
      ls.del('frota_liberado'); return false;
    });
  }
  function mostrarConta() { var s = ls.get('frota_conta'); $('acContaEmail').textContent = s ? s.email : ''; }

  // 1. e-mail
  $('acFormEmail').addEventListener('submit', function (e) {
    e.preventDefault(); var b = e.target.querySelector('button'), email = $('acEmail').value.trim().toLowerCase();
    $('acErroEmail').textContent = '';
    if (!navigator.onLine) { $('acErroEmail').textContent = 'Conecte-se à internet para entrar.'; return; }
    b.disabled = true;
    post('app-codigo', { app: APP, email: email })
      .then(function () { ls.set('frota_email_pend', email); $('acEmailMostra').textContent = email; $('acCodigo').value = ''; passo('codigo'); contagem(60); setTimeout(function () { $('acCodigo').focus(); }, 50); })
      .catch(function (er) {
        if (er && er.espera && ls.get('frota_email_pend') === email) { $('acEmailMostra').textContent = email; passo('codigo'); contagem(er.espera); return; }
        $('acErroEmail').textContent = (er && er.erro) || 'Não foi possível enviar o código. Confira o e-mail e tente de novo.';
      })
      .finally(function () { b.disabled = false; });
  });

  // 2. código
  $('acFormCodigo').addEventListener('submit', function (e) {
    e.preventDefault(); var b = e.target.querySelector('button'); $('acErroCodigo').textContent = ''; b.disabled = true;
    post('app-verificar', { app: APP, email: ls.get('frota_email_pend'), codigo: $('acCodigo').value })
      .then(function (j) {
        ls.set('frota_conta', { email: j.email, token: j.token }); mostrarConta();
        return conferir().then(function (ok) { ok ? liberar() : passo('comprar'); });
      })
      .catch(function (er) { $('acErroCodigo').textContent = (er && er.erro) || 'Não foi possível conferir o código. Tente de novo.'; })
      .finally(function () { b.disabled = false; });
  });
  $('acTrocar').addEventListener('click', function () { $('acCodigo').value = ''; passo('email'); });
  var relogio = null;
  function contagem(seg) {
    var s = seg || 60, b = $('acReenviar'); clearInterval(relogio); b.disabled = true; b.textContent = 'Reenviar código (' + s + 's)';
    relogio = setInterval(function () { s--; if (s <= 0) { clearInterval(relogio); b.disabled = false; b.textContent = 'Reenviar código'; } else b.textContent = 'Reenviar código (' + s + 's)'; }, 1000);
  }
  $('acReenviar').addEventListener('click', function () {
    var b = this; b.disabled = true; $('acErroCodigo').textContent = '';
    post('app-codigo', { app: APP, email: ls.get('frota_email_pend') })
      .then(function () { $('acCodigo').value = ''; $('acErroCodigo').textContent = 'Novo código enviado. Use o do e-mail mais recente.'; contagem(60); })
      .catch(function (er) { $('acErroCodigo').textContent = (er && er.erro) || 'Não foi possível reenviar agora.'; contagem((er && er.espera) || 30); });
  });

  // 3. comprar → Pix
  var espera = null;
  function pararEspera() { if (espera) { clearInterval(espera); espera = null; } }
  $('acGerar').addEventListener('click', function () {
    var b = this; $('acErroCompra').textContent = '';
    if (!navigator.onLine) { $('acErroCompra').textContent = 'Conecte-se à internet para gerar o Pix.'; return; }
    b.disabled = true;
    api('colaborar', { app: APP, valor: PRECO }).then(function (j) {
      if (j.ja_liberado) { ls.set('frota_liberado', true); passo('obrigado'); return; }
      $('acValorPix').textContent = reais(j.valor);
      $('acQr').src = 'data:image/png;base64,' + j.qr_base64; $('acCopia').value = j.pix_copia_cola || '';
      passo('pix'); pararEspera(); var t0 = Date.now();
      espera = setInterval(function () {
        if (Date.now() - t0 > 30 * 60e3) { pararEspera(); $('acEsperaTxt').textContent = 'O Pix expirou. Volte e gere outro.'; return; }
        fetch(API + '/status-colaboracao?ref=' + encodeURIComponent(j.referencia)).then(function (r) { return r.json(); })
          .then(function (s) { if (s.status === 'approved') { pararEspera(); ls.set('frota_liberado', true); passo('obrigado'); } }).catch(function () {});
      }, 4000);
    }).catch(function (er) {
      if (er === 'sem sessão') { passo('email'); return; }
      $('acErroCompra').textContent = (er && er.erro) || 'Não foi possível gerar o Pix agora.';
    }).finally(function () { b.disabled = false; });
  });
  $('acJaPaguei').addEventListener('click', function () {
    var b = this; b.disabled = true; $('acErroCompra').textContent = '';
    conferir().then(function (ok) { ok ? passo('obrigado') : ($('acErroCompra').textContent = 'Ainda não encontramos pagamento para ' + (ls.get('frota_conta') || {}).email + '.'); })
      .catch(function () { $('acErroCompra').textContent = 'Sem conexão para conferir agora.'; })
      .finally(function () { b.disabled = false; });
  });
  $('acVoltarPix').addEventListener('click', function () { pararEspera(); passo('comprar'); });
  $('acCopiar').addEventListener('click', function () {
    var c = $('acCopia'); c.select();
    (navigator.clipboard ? navigator.clipboard.writeText(c.value) : Promise.resolve(document.execCommand('copy')))
      .then(function () { $('acCopiar').textContent = 'Código copiado!'; setTimeout(function () { $('acCopiar').textContent = 'Copiar código Pix'; }, 2500); });
  });
  $('acSair').addEventListener('click', function () { pararEspera(); ls.del('frota_conta'); ls.del('frota_liberado'); $('acEmail').value = ''; passo('email'); });
  $('acEntrarJogo').addEventListener('click', function () { if (window.FROTA_JOGO) FROTA_JOGO.sair(); liberar(); });
  // tabela livre (sem login) e partida grátis
  function explorarLivre() { pararEspera(); liberar(); if (window.FROTA_JOGO) FROTA_JOGO.explorar(); }
  $('acExplorar1').addEventListener('click', explorarLivre);
  $('acExplorar2').addEventListener('click', explorarLivre);
  function modeloLivre() { pararEspera(); liberar(); if (window.MODELO) MODELO.abrirExplorar(function () { if (window.ACESSO) ACESSO.voltar(); }); }
  $('acModelo1').addEventListener('click', modeloLivre);
  $('acModelo2').addEventListener('click', modeloLivre);
  $('acTeste').addEventListener('click', function () { $('acMsgCompra').textContent = ''; liberar(); if (window.FROTA_JOGO) FROTA_JOGO.teste(); });
  window.ACESSO = {
    comprar: function (txt) {
      $('acMsgCompra').textContent = txt || '';
      if (!ls.get('frota_conta')) { passo('email'); return; }
      passo('comprar'); if (navigator.onLine) conferir().then(function (ok) { if (ok) passo('obrigado'); }).catch(function (er) { if (er === 'sem sessão') passo('email'); });
    },
    voltar: function () { if (ls.get('frota_conta')) this.comprar(); else passo('email'); },
    consumirTeste: function () {
      return api('app-entrar', { app: APP, instalado: instalado(), usar_teste: true }).then(function (j) {
        testeDisp = false; $('acTesteBox').hidden = true;
        if (j.liberado) { ls.set('frota_liberado', true); return true; }
        return !!j.teste_ok;
      }).catch(function () { return false; });
    },
  };

  // início: sem conta → e-mail; com conta liberada → abre e confere em segundo plano; sem pagamento → compra
  mostrarConta();
  if (!ls.get('frota_conta')) passo('email');
  else if (ls.get('frota_liberado')) {
    if (navigator.onLine) conferir().then(function (ok) { if (!ok) passo('comprar'); }).catch(function (er) { if (er === 'sem sessão') passo('email'); });
  } else {
    passo('comprar');
    if (navigator.onLine) conferir().then(function (ok) { if (ok) liberar(); }).catch(function (er) { if (er === 'sem sessão') passo('email'); });
  }
})();
