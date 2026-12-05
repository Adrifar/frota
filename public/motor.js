// Frota Periódica — motor do jogo (usado no navegador e no servidor)
(function (raiz) {
  var E = typeof module !== 'undefined' ? require('./elementos.js') : raiz.ELEMENTOS;

  // ---------- tabuleiro: a tabela periódica ----------
  // mapa simples: 18 grupos × 7 períodos, com La e Ac no grupo 3 (90 casas)
  // mapa completo: as séries dos lantanídeos (La–Lu) e actinídeos (Ac–Lr) em duas fileiras embaixo (y = 7 e 8),
  //   e no grupo 3 ficam só os marcadores "57–71" e "89–103" (118 casas). Nas fileiras f os navios ficam só na horizontal.
  var CEL = [], POR_XY = {}, POR_Z = {}, MAPA = { completa: false };
  function usarMapa(completa) {
    completa = !!completa;
    if (CEL.length && MAPA.completa === completa) return;
    MAPA.completa = completa;
    CEL.length = 0; Object.keys(POR_XY).forEach(function (k) { delete POR_XY[k]; }); Object.keys(POR_Z).forEach(function (k) { delete POR_Z[k]; });
    E.forEach(function (e) {
      var c = null, serie = e.c === 'lantanídeo' || e.c === 'actinídeo';
      if (completa && serie) c = { z: e.z, x: 2 + (e.z - (e.c === 'lantanídeo' ? 57 : 89)), y: e.c === 'lantanídeo' ? 7 : 8, f: true };
      else if (e.g) c = { z: e.z, x: e.g - 1, y: e.p - 1 };
      if (c) { CEL.push(c); POR_XY[c.x + ',' + c.y] = c.z; POR_Z[c.z] = c; }
    });
  }
  usarMapa(false);
  function el(z) { return E[z - 1]; }
  function zEm(x, y) { return POR_XY[x + ',' + y] || 0; }
  function periodo(z) { return el(z).p; }

  var FROTA = [
    { id: 'porta', nome: 'Porta-aviões', tam: 5 },
    { id: 'encouracado', nome: 'Encouraçado', tam: 4 },
    { id: 'submarino', nome: 'Submarino', tam: 3 },
    { id: 'fragata', nome: 'Fragata', tam: 3 },
    { id: 'lancha', nome: 'Lancha', tam: 2 },
    { id: 'mergulhador1', nome: 'Mergulhador', tam: 1 },
    { id: 'mergulhador2', nome: 'Mergulhador', tam: 1 },
  ];
  var BONUS_RADAR = { mergulhador1: 1, mergulhador2: 1 };   // capturar um mergulhador dá um mapa do tesouro (+1 radar se achar)

  function rnd(n) { return Math.floor(Math.random() * n); }
  function emb(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // casas de um navio a partir de (x,y) na horizontal (h) ou vertical (v); null se cair fora da tabela
  function casas(x, y, tam, ori) {
    var r = [];
    if (tam === 1) ori = 'h';
    for (var i = 0; i < tam; i++) { var z = zEm(ori === 'h' ? x + i : x, ori === 'h' ? y : y + i); if (!z) return null; r.push(z); }
    // nas séries f a vertical só vale para 2 casas: o par lantanídeo/actinídeo da mesma coluna (pares homólogos)
    if (ori !== 'h' && r.some(function (k) { return POR_Z[k].f; }) && !(tam === 2 && POR_Z[r[0]].y === 7 && POR_Z[r[1]].y === 8)) return null;
    return r;
  }
  function podeColocar(ocupadas, zs) { return zs && zs.every(function (z) { return !ocupadas[z]; }); }
  function frotaAleatoria() {
    for (var t = 0; t < 200; t++) {
      var oc = {}, navios = [], ok = true;
      for (var k = 0; k < FROTA.length && ok; k++) {
        var f = FROTA[k], achou = false;
        for (var tent = 0; tent < 400; tent++) {
          var c = CEL[rnd(CEL.length)], ori = Math.random() < 0.5 ? 'h' : 'v', zs = casas(c.x, c.y, f.tam, ori);
          if (podeColocar(oc, zs)) { zs.forEach(function (z) { oc[z] = f.id; }); navios.push({ id: f.id, casas: zs }); achou = true; break; }
        }
        ok = achou;
      }
      if (ok) return navios;
    }
    throw new Error('sem posição');
  }
  function validarFrota(navios) {
    if (!Array.isArray(navios) || navios.length !== FROTA.length) return false;
    var oc = {};
    return FROTA.every(function (f) {
      var n = navios.find(function (x) { return x.id === f.id; });
      if (!n || !Array.isArray(n.casas) || n.casas.length !== f.tam) return false;
      var cs = n.casas.map(function (z) { return POR_Z[z]; });
      if (cs.some(function (c) { return !c || oc[c.z]; })) return false;
      var h = cs.every(function (c, i) { return c.y === cs[0].y && c.x === cs[0].x + i; });
      var v = cs.every(function (c, i) { return c.x === cs[0].x && c.y === cs[0].y + i; })
        && (!cs.some(function (c) { return c.f; }) || (cs.length === 2 && cs[0].y === 7 && cs[1].y === 8));
      if (!h && !v) return false;
      cs.forEach(function (c) { oc[c.z] = 1; });
      return true;
    });
  }

  // ---------- partida ----------
  // jogadores: [{nome, navios, tiros:{z:'agua'|'acerto'}, radar:n, afundados:[]}]
  function novaPartida(nomes, frotas, opcoes) {
    opcoes = opcoes || {};
    return {
      jogadores: nomes.map(function (n, i) { return { nome: n, navios: frotas[i], tiros: {}, radar: 3, afundados: [], acertos: 0, erros: 0, quizOk: 0, quizErro: 0 }; }),
      vez: opcoes.comeca != null ? opcoes.comeca : rnd(nomes.length), turno: 1, vencedor: null, ultimo: null, log: [], completa: MAPA.completa,
    };
  }
  function alvoDe(est, j) { return (j + 1) % est.jogadores.length; }
  function navioEm(navios, z) { return navios.find(function (n) { return n.casas.indexOf(z) >= 0; }); }

  // jogada: {tipo:'tiro', z} | {tipo:'radar', z} | {tipo:'erroQuiz', z}
  function agir(est, j, jog) {
    if (est.vencedor != null) throw new Error('A partida acabou');
    if (est.vez !== j) throw new Error('Não é a sua vez');
    var eu = est.jogadores[j], op = est.jogadores[alvoDe(est, j)];
    if (jog.tipo === 'erroQuiz') {
      eu.quizErro++;
      est.ultimo = { j: j, tipo: 'erroQuiz', z: jog.z };
      passar(est); return est.ultimo;
    }
    if (jog.tipo === 'mapa') {
      if (!(eu.mapas > 0)) throw new Error('Nenhum mapa para usar');
      eu.mapas--; if (jog.achou) eu.radar++;
      est.ultimo = { j: j, tipo: 'mapa', achou: !!jog.achou };
      return est.ultimo;
    }
    if (jog.tipo === 'radar') {
      if (eu.radar <= 0) throw new Error('Radar esgotado');
      if (!POR_Z[jog.z]) throw new Error('Escolha um elemento');
      eu.radar--;
      est.ultimo = { j: j, tipo: 'radar', z: jog.z, pista: radar(op, eu.tiros, jog.z) };
      return est.ultimo;
    }
    if (jog.tipo === 'tiro') {
      var z = jog.z;
      if (!POR_Z[z]) throw new Error('Casa inválida');
      if (eu.tiros[z]) throw new Error('Você já atirou aí');
      if (jog.quiz) eu.quizOk++;
      var n = navioEm(op.navios, z), r = { j: j, tipo: 'tiro', z: z, acerto: !!n };
      eu.tiros[z] = n ? 'acerto' : 'agua';
      if (n) {
        eu.acertos++;
        if (n.casas.every(function (c) { return eu.tiros[c]; })) {
          r.afundou = n.id; r.casas = n.casas; eu.afundados.push(n.id);
          if (BONUS_RADAR[n.id]) { eu.mapas = (eu.mapas || 0) + 1; r.mapa = true; }   // o mergulhador traz um mapa do tesouro
        }
        if (op.navios.every(function (nv) { return nv.casas.every(function (c) { return eu.tiros[c]; }); })) est.vencedor = j;
      } else { eu.erros++; passar(est); }
      est.ultimo = r; est.log.push(r); return r;
    }
    throw new Error('Jogada inválida');
  }
  function passar(est) { est.vez = alvoDe(est, est.vez); est.turno++; }

  // ---------- radar: pista do navio mais próximo, dita em tendências periódicas ----------
  function radar(op, meusTiros, zRef) {
    var ref = POR_Z[zRef], melhor = null;
    op.navios.forEach(function (n) { n.casas.forEach(function (z) {
      if (meusTiros[z] || z === zRef) return;
      var c = POR_Z[z], d = Math.abs(c.x - ref.x) + Math.abs(c.y - ref.y);
      if (!melhor || d < melhor.d) melhor = { d: d, c: c };
    }); });
    if (!melhor) return { linhas: ['Nenhum navio restante.'], dx: 0, dy: 0, zs: [] };
    var alvo = melhor.c, e = el(zRef), linhas = [];
    var dy = Math.sign(periodo(alvo.z) - e.p);
    var mesmoBloco = !!alvo.f === !!ref.f, dx = mesmoBloco ? Math.sign(alvo.x - ref.x) : null, serieAlvo = alvo.f ? el(alvo.z).c : null;
    if (dy > 0) linhas.push('O alvo tem MAIS camadas eletrônicas que o ' + e.n + ' (período abaixo). Descendo no grupo, o raio atômico aumenta.');
    else if (dy < 0) linhas.push('O alvo tem MENOS camadas eletrônicas que o ' + e.n + ' (período acima). Subindo no grupo, o raio atômico diminui.');
    else linhas.push('O alvo tem o MESMO número de camadas que o ' + e.n + ' (mesmo período).');
    if (!mesmoBloco) linhas.push(alvo.f ? 'Ele está na série dos ' + (serieAlvo === 'lantanídeo' ? 'LANTANÍDEOS (4f)' : 'ACTINÍDEOS (5f)') + ', nas fileiras de baixo da tabela.' : 'Ele está FORA das séries f: no corpo principal da tabela.');
    else if (ref.f) linhas.push(dx > 0 ? 'Ele fica à DIREITA na série: Z maior, mais elétrons no subnível f.' : dx < 0 ? 'Ele fica à ESQUERDA na série: Z menor, menos elétrons no subnível f.' : 'Ele está na mesma coluna da outra série.');
    else if (dx > 0) linhas.push('Ele fica à DIREITA: no período, a eletronegatividade tende a aumentar e o raio a diminuir para a direita.');
    else if (dx < 0) linhas.push('Ele fica à ESQUERDA: no período, o raio tende a aumentar e a eletronegatividade a diminuir para a esquerda.');
    else linhas.push('Ele está no MESMO grupo (mesma família) do ' + e.n + '.');
    linhas.push(melhor.d <= 2 ? 'Sinal forte: está bem perto!' : melhor.d <= 5 ? 'Sinal médio.' : 'Sinal fraco: está longe.');
    // casas compatíveis com a pista (para o destaque no tabuleiro)
    var zs = CEL.filter(function (c) {
      if (meusTiros[c.z] || c.z === zRef) return false;
      if (Math.sign(periodo(c.z) - e.p) !== dy) return false;
      if (!mesmoBloco) return !!c.f === !!alvo.f && (!alvo.f || el(c.z).c === serieAlvo);
      if (!!c.f !== !!ref.f) return false;
      return Math.sign(c.x - ref.x) === dx;
    }).map(function (c) { return c.z; });
    return { linhas: linhas, dx: dx == null ? 0 : dx, dy: dy, zs: zs, dist: melhor.d <= 2 ? 'perto' : melhor.d <= 5 ? 'medio' : 'longe' };
  }

  // ---------- computador: caça e alvo ----------
  function jogadaBot(est, j, nivel) {
    var eu = est.jogadores[j], livres = CEL.filter(function (c) { return !eu.tiros[c.z]; });
    // alvo: vizinhos de acertos em navios ainda não afundados
    var op = est.jogadores[alvoDe(est, j)];
    var afund = {}; op.navios.forEach(function (n) { if (eu.afundados.indexOf(n.id) >= 0) n.casas.forEach(function (z) { afund[z] = 1; }); });
    var abertos = Object.keys(eu.tiros).map(Number).filter(function (z) { return eu.tiros[z] === 'acerto' && !afund[z]; });
    var cand = [];
    abertos.forEach(function (z) {
      var c = POR_Z[z];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var v = zEm(c.x + d[0], c.y + d[1]);
        if (v && d[1] && !!c.f !== !!POR_Z[v].f) v = 0;
        if (v && !eu.tiros[v]) {
          var peso = 1;
          // prioriza a linha de dois acertos seguidos
          var ant = zEm(c.x - d[0], c.y - d[1]); if (ant && eu.tiros[ant] === 'acerto' && !afund[ant]) peso = 3;
          cand.push({ z: v, p: peso });
        }
      });
    });
    if (nivel === 'dificil') return densidade(est, j, op, afund, abertos);
    if (cand.length && (nivel !== 'facil' || Math.random() < 0.6)) {
      var max = Math.max.apply(null, cand.map(function (c) { return c.p; }));
      var top = cand.filter(function (c) { return c.p === max; });
      return top[rnd(top.length)].z;
    }
    var par = livres.filter(function (c) { return (c.x + c.y) % 2 === 0; });
    var pool = nivel === 'facil' || !par.length ? livres : par;
    return pool[rnd(pool.length)].z;
  }

  // nível difícil: mapa de probabilidade com os navios que ainda restam
  function densidade(est, j, op, afund, abertos) {
    var eu = est.jogadores[j], peso = {}, restam = op.navios.filter(function (n) { return eu.afundados.indexOf(n.id) < 0; });
    var tamanhos = restam.map(function (n) { return n.casas.length; });
    var temAberto = abertos.length > 0;
    tamanhos.forEach(function (tam) {
      CEL.forEach(function (c) {
        ['h', 'v'].forEach(function (o) {
          var zs = casas(c.x, c.y, tam, o); if (!zs) return;
          var bloqueado = zs.some(function (z) { return eu.tiros[z] === 'agua' || afund[z]; }); if (bloqueado) return;
          var acertos = zs.filter(function (z) { return eu.tiros[z] === 'acerto'; }).length;
          if (temAberto && !acertos) return;
          var w = temAberto ? Math.pow(8, acertos) : 1;
          zs.forEach(function (z) { if (!eu.tiros[z]) peso[z] = (peso[z] || 0) + w; });
        });
      });
    });
    var zs = Object.keys(peso).map(Number);
    if (!zs.length) { var livres = CEL.filter(function (c) { return !eu.tiros[c.z]; }); return livres[rnd(livres.length)].z; }
    var max = Math.max.apply(null, zs.map(function (z) { return peso[z]; }));
    var top = zs.filter(function (z) { return peso[z] === max; });
    return top[rnd(top.length)];
  }

  // ---------- perguntas no estilo ENEM ----------
  function principal(e) { return e.g && (e.g <= 2 || e.g >= 13); }
  function valencia(e) { return e.z === 2 ? 2 : e.g <= 2 ? e.g : e.g - 10; }
  var CATS = ['metal alcalino', 'metal alcalino-terroso', 'metal de transição', 'metal representativo', 'semimetal', 'ametal', 'halogênio', 'gás nobre'];
  var FAMS = ['Metais alcalinos', 'Metais alcalino-terrosos', 'Família do boro', 'Família do carbono', 'Família do nitrogênio', 'Calcogênios', 'Halogênios', 'Gases nobres'];
  function opcoes(certa, outras, n) {
    var o = emb(outras.filter(function (x) { return String(x) !== String(certa); }).filter(function (x, i, a) { return a.indexOf(x) === i; })).slice(0, (n || 4) - 1);
    return emb(o.concat([certa]));
  }
  function camadasTxt(c) { var L = 'KLMNOPQ'; return c.map(function (n, i) { return L[i] + '=' + n; }).join(' · '); }
  function vizinho(e) {
    var c = POR_Z[e.z], vs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(function (d) { return zEm(c.x + d[0], c.y + d[1]); })
      .filter(function (z) { var v = z && el(z); return v && v.en && e.en && v.g !== 18 && Math.abs(v.en - e.en) >= 0.2; });
    return vs.length ? el(vs[rnd(vs.length)]) : null;
  }
  function pergunta(z) {
    var e = el(z), tipos = ['simbolo', 'numero'];
    if (e.c !== 'lantanídeo' && e.c !== 'actinídeo' && e.c !== 'hidrogênio') tipos.push('classe');
    if (e.fam) tipos.push('familia', 'familia');
    tipos.push('camadas');
    if (principal(e) && e.z <= 86) tipos.push('valencia', 'valencia');
    if (principal(e) && e.z <= 36) tipos.push('distribuicao');
    if (e.en && e.g !== 18 && vizinho(e)) tipos.push('eletroneg', 'eletroneg');
    if (e.est !== 'sólido' && e.est !== 'desconhecido') tipos.push('estado');
    if (e.uso) tipos.push('cotidiano', 'cotidiano');
    var serieF = e.c === 'lantanídeo' || e.c === 'actinídeo';
    if (serieF) tipos.push('serie', 'serie', 'subnivel');
    else if (e.z <= 56) tipos.push('subnivel');
    if (e.c === 'actinídeo') tipos.push('radioativo');
    var t = tipos[rnd(tipos.length)], q;
    var comuns = E.filter(function (x) { return x.z <= 56 || x.uso; });
    if (t === 'simbolo') q = { p: 'Qual é o símbolo do elemento ' + e.n + '?', certa: e.s, o: opcoes(e.s, comuns.map(function (x) { return x.s; }).filter(function (s) { return s[0] === e.s[0] || Math.random() < 0.15; }).concat([e.n.slice(0, 2), e.s + (e.s.length === 1 ? 'a' : '')])), x: e.n + ' tem símbolo ' + e.s + '.' };
    else if (t === 'numero') q = { p: 'Qual é o número atômico (Z) do ' + e.n + '?', certa: e.z, o: opcoes(e.z, [e.z + 1, e.z - 1, e.z + 2, e.z + 8, e.z - 8, Math.round(e.m || e.z * 2)].filter(function (v) { return v > 0 && v <= 118; })), x: 'Z = ' + e.z + ': o ' + e.n + ' tem ' + e.z + ' prótons no núcleo.' };
    else if (t === 'classe') q = { p: 'Como o ' + e.n + ' (' + e.s + ') é classificado na tabela periódica?', certa: e.c, o: opcoes(e.c, CATS), x: e.n + ' é ' + e.c + '.' };
    else if (t === 'familia') q = { p: 'A qual família (grupo ' + e.g + ') pertence o ' + e.n + '?', certa: e.fam, o: opcoes(e.fam, FAMS), x: 'Grupo ' + e.g + ': ' + e.fam + '.' };
    else if (t === 'camadas') q = { p: 'Quantas camadas eletrônicas (níveis de energia) tem o átomo de ' + e.n + ' no estado fundamental?', certa: e.p, o: opcoes(e.p, [1, 2, 3, 4, 5, 6, 7]), x: 'Está no ' + e.p + 'º período: ' + e.p + ' camada' + (e.p > 1 ? 's' : '') + ' eletrônica' + (e.p > 1 ? 's' : '') + '.' };
    else if (t === 'valencia') { var v = valencia(e); q = { p: 'Quantos elétrons o ' + e.n + ' tem na camada de valência?', certa: v, o: opcoes(v, [1, 2, 3, 4, 5, 6, 7, 8]), x: 'Grupo ' + e.g + (e.z === 2 ? ' (hélio é exceção: 2 elétrons)' : '') + ' → ' + v + ' elétron' + (v > 1 ? 's' : '') + ' de valência.' }; }
    else if (t === 'distribuicao') {
      var c = e.cam.slice(), certa = camadasTxt(c), erradas = [];
      for (var k = 0; k < 8 && erradas.length < 5; k++) {
        var d = c.slice(), i = rnd(d.length), j2 = rnd(d.length);
        if (i === j2) { d[i] += (Math.random() < 0.5 ? 1 : -1); } else { d[i] += 1; d[j2] -= 1; }
        if (d.every(function (n) { return n > 0; })) erradas.push(camadasTxt(d));
      }
      if (c.length > 1) { var d2 = c.slice(0, -2).concat([c[c.length - 2] + c[c.length - 1]]); erradas.push(camadasTxt(d2)); }
      q = { p: 'Qual a distribuição eletrônica por camadas do ' + e.n + ' (Z = ' + e.z + ')?', certa: certa, o: opcoes(certa, erradas), x: 'Pelo diagrama de Linus Pauling: ' + e.cfg + ' → ' + certa + '.' };
    } else if (t === 'eletroneg') {
      var vz = vizinho(e), mais = vz.en > e.en ? vz : e;
      q = { p: 'Entre ' + e.n + ' e ' + vz.n + ', qual é o mais eletronegativo?', certa: mais.n, o: emb([e.n, vz.n]), x: mais.n + ' (' + String(mais.en).replace('.', ',') + ') é mais eletronegativo que ' + (mais === e ? vz : e).n + ' (' + String((mais === e ? vz : e).en).replace('.', ',') + '). Na tabela, a eletronegatividade aumenta para a direita e para cima (sem os gases nobres).' };
    } else if (t === 'estado') q = { p: 'Qual o estado físico do ' + e.n + ' a 25 °C e 1 atm?', certa: e.est, o: emb(['sólido', 'líquido', 'gasoso']), x: e.n + ' é ' + e.est + ' nas condições ambientes.' };
    else if (t === 'serie') q = { p: 'O ' + e.n + ' (Z = ' + e.z + ') pertence a qual série ou bloco da tabela?', certa: e.c === 'lantanídeo' ? 'Lantanídeos (6º período, subnível 4f)' : 'Actinídeos (7º período, subnível 5f)',
      o: emb(['Lantanídeos (6º período, subnível 4f)', 'Actinídeos (7º período, subnível 5f)', 'Metais de transição (subnível d)', 'Metais alcalinos (subnível s)']), x: e.n + ' é um ' + e.c + ': elementos de transição interna, que preenchem o subnível ' + (e.c === 'lantanídeo' ? '4f, todos no 6º período.' : '5f, todos no 7º período.') };
    else if (t === 'subnivel') {
      var ult = e.cfg.split(' ').pop().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, ''), SUBS = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
      var k2 = SUBS.indexOf(ult);
      q = { p: 'Pelo diagrama de Linus Pauling, em que subnível fica o elétron mais energético do ' + e.n + ' (Z = ' + e.z + ')?', certa: ult,
        o: opcoes(ult, SUBS.slice(Math.max(0, k2 - 3), k2 + 4)), x: 'Distribuição do ' + e.n + ': ' + e.cfg + '. O último subnível preenchido é o ' + ult + '.' };
    } else if (t === 'radioativo') q = { p: 'O que todos os actinídeos, como o ' + e.n + ', têm em comum?', certa: 'São radioativos', o: emb(['São radioativos', 'São gases nobres', 'São ametais', 'Têm 2 camadas eletrônicas']), x: 'Todos os actinídeos são radioativos (núcleos instáveis); do amerício em diante são sintéticos.' };
    else { q = { p: 'Qual elemento está ligado a isto: "' + e.uso + '"', certa: e.n, o: opcoes(e.n, E.filter(function (x) { return x.uso && x.z !== e.z; }).map(function (x) { return x.n; })), x: e.n + ' (' + e.s + '): ' + e.uso }; }
    q.tipo = t; q.z = z; q.o = q.o.map(String); q.certa = String(q.certa);
    return q;
  }

  function visao(est, j) {
    // o que o jogador j pode ver: tudo dele, e do oponente só os tiros que ele mesmo deu
    var op = est.jogadores[alvoDe(est, j)], eu = est.jogadores[j];
    var afundadosOp = op.navios.filter(function (n) { return eu.afundados.indexOf(n.id) >= 0; });
    return {
      eu: j, vez: est.vez, turno: est.turno, vencedor: est.vencedor, ultimo: est.ultimo,
      meusNavios: eu.navios, meusTiros: eu.tiros, radar: eu.radar, afundeiCasas: afundadosOp,
      tirosDele: op.tiros, meusAfundados: op.afundados,
      nomes: est.jogadores.map(function (p) { return p.nome; }),
      placar: est.jogadores.map(function (p) { return { acertos: p.acertos, erros: p.erros, afundados: p.afundados.length, quizOk: p.quizOk, quizErro: p.quizErro }; }),
      frotaOp: est.vencedor != null ? op.navios : null,
    };
  }

  var api = { E: E, CEL: CEL, POR_Z: POR_Z, usarMapa: usarMapa, MAPA: MAPA, el: el, zEm: zEm, FROTA: FROTA, BONUS_RADAR: BONUS_RADAR, casas: casas, podeColocar: podeColocar, frotaAleatoria: frotaAleatoria, validarFrota: validarFrota,
    novaPartida: novaPartida, agir: agir, radar: radar, jogadaBot: jogadaBot, pergunta: pergunta, visao: visao, alvoDe: alvoDe, emb: emb };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
