// Salas online da Frota Periódica — estado no Netlify Blobs, regras no motor compartilhado
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import MOTOR from '../../public/motor.js';

const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const loja = () => getStore({ name: 'salas-frota', consistency: 'strong' });
const limpar = (s) => String(s || '').replace(/[<>]/g, '').trim().slice(0, 18);

async function ler(codigo) {
  const r = await loja().getWithMetadata(codigo, { type: 'json' });
  return r ? { sala: r.data, etag: r.etag } : null;
}
async function alterar(codigo, fn) {
  for (let t = 0; t < 6; t++) {
    const atual = await ler(codigo);
    if (!atual) return { erro: 'Sala não encontrada.', status: 404 };
    const res = fn(atual.sala);
    if (res && res.erro) return res;
    atual.sala.versao = (atual.sala.versao || 0) + 1;
    atual.sala.atualizada = Date.now();
    const w = await loja().setJSON(codigo, atual.sala, { onlyIfMatch: atual.etag });
    if (w.modified) return { sala: atual.sala, res };
    await new Promise((r) => setTimeout(r, 60 + Math.random() * 120));
  }
  return { erro: 'Muita gente jogando ao mesmo tempo. Tente de novo.', status: 409 };
}
function publico(sala, token) {
  MOTOR.usarMapa(!!sala.completa);
  const i = sala.jogadores.findIndex((j) => j.token === token);
  return {
    codigo: sala.codigo, status: sala.status, versao: sala.versao, modoEstudo: sala.modoEstudo, completa: !!sala.completa,
    souDono: i === 0, meuIdx: i,
    lobby: sala.jogadores.map((j, k) => ({ nome: j.nome, pronto: !!(sala.frotas || {})[k] })),
    jogo: sala.estado && i >= 0 ? MOTOR.visao(sala.estado, i) : null,
    placar: sala.placar || [0, 0],
  };
}

export default async (req) => {
  try {
    if (req.method === 'GET') {
      const q = Object.fromEntries(new URL(req.url).searchParams);
      const r = await ler(String(q.codigo || ''));
      if (!r) return json(404, { erro: 'Sala não encontrada.' });
      if (q.v && Number(q.v) === r.sala.versao) return json(200, { igual: true });
      return json(200, publico(r.sala, q.token));
    }
    if (req.method !== 'POST') return json(405, { erro: 'Método não permitido' });
    const b = await req.json().catch(() => ({}));

    if (b.acao === 'criar') {
      const nome = limpar(b.nome); if (!nome) return json(400, { erro: 'Digite seu nome.' });
      let codigo;
      for (let t = 0; t < 10; t++) { codigo = String(crypto.randomInt(1000, 10000)); if (!(await ler(codigo))) break; }
      const token = crypto.randomBytes(16).toString('hex');
      const sala = { codigo, status: 'espera', modoEstudo: !!b.modoEstudo, completa: b.completa !== false, jogadores: [{ nome, token }], frotas: {}, estado: null, versao: 1, criada: Date.now(), placar: [0, 0] };
      await loja().setJSON(codigo, sala);
      return json(200, { codigo, token });
    }

    const codigo = String(b.codigo || '');
    if (b.acao === 'entrar') {
      const nome = limpar(b.nome); if (!nome) return json(400, { erro: 'Digite seu nome.' });
      const token = crypto.randomBytes(16).toString('hex');
      const r = await alterar(codigo, (s) => {
        if (s.jogadores.length >= 2) return { erro: 'Sala cheia: a batalha é de 2 jogadores.', status: 409 };
        s.jogadores.push({ nome, token }); s.status = 'frota';
      });
      if (r.erro) return json(r.status || 400, { erro: r.erro });
      return json(200, { codigo, token });
    }

    const token = String(b.token || '');
    const r = await alterar(codigo, (s) => {
      const i = s.jogadores.findIndex((j) => j.token === token);
      if (i < 0) return { erro: 'Você não está nesta sala.', status: 403 };
      MOTOR.usarMapa(!!s.completa);
      if (b.acao === 'frota') {
        if (s.status !== 'frota') return { erro: 'Não é hora de posicionar a frota.', status: 400 };
        if (!MOTOR.validarFrota(b.navios)) return { erro: 'Frota inválida.', status: 400 };
        s.frotas = s.frotas || {}; s.frotas[i] = b.navios;
        if (s.frotas[0] && s.frotas[1]) {
          s.estado = MOTOR.novaPartida(s.jogadores.map((j) => j.nome), [s.frotas[0], s.frotas[1]]);
          s.status = 'jogo';
        }
        return {};
      }
      if (b.acao === 'agir') {
        if (s.status !== 'jogo') return { erro: 'A batalha ainda não começou.', status: 400 };
        try { MOTOR.agir(s.estado, i, b.jogada || {}); } catch (e) { return { erro: e.message, status: 400 }; }
        if (s.estado.vencedor != null) { s.placar[s.estado.vencedor]++; s.status = 'fim'; }
        return {};
      }
      if (b.acao === 'revanche') {
        if (s.status !== 'fim') return { erro: 'A partida ainda não acabou.', status: 400 };
        s.frotas = {}; s.estado = null; s.status = 'frota';
        return {};
      }
      if (b.acao === 'sair') {
        s.status = 'encerrada';
        return {};
      }
      return { erro: 'Ação desconhecida.', status: 400 };
    });
    if (r.erro) return json(r.status || 400, { erro: r.erro });
    return json(200, publico(r.sala, token));
  } catch (e) {
    console.error(e);
    return json(500, { erro: 'Erro no servidor do jogo.' });
  }
};
