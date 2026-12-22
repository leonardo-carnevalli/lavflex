// GET  /api/sistema-coletas: o sistema da loja busca os pedidos de coleta feitos no site.
// POST /api/sistema-coletas {ids: [...]}: o sistema avisa que gravou; os pedidos saem daqui.
// Mesma chave do envio (SISTEMA_CHAVE, cabeçalho x-lavflex-chave).
const crypto = require('crypto');
const { read, mutate, send, body } = require('./_lib');

function chaveOk(req) {
  const real = process.env.SISTEMA_CHAVE || '';
  if (!real) return false;
  const a = crypto.createHash('sha256').update(String(req.headers['x-lavflex-chave'] || '')).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  if (!chaveOk(req)) return send(res, 401, { error: 'chave inválida' });
  try {
    if (req.method === 'GET') {
      const { state } = await read();
      const lista = (state.coletasSite || []).map(({ ip, ...c }) => c);
      return send(res, 200, { ok: true, coletas: lista });
    }
    if (req.method === 'POST') {
      const ids = new Set((Array.isArray(body(req).ids) ? body(req).ids : []).map(String));
      await mutate((s) => { s.coletasSite = (s.coletasSite || []).filter((c) => !ids.has(c.id)); });
      return send(res, 200, { ok: true });
    }
    send(res, 405, { error: 'use GET ou POST' });
  } catch (e) {
    send(res, 500, { error: 'erro no servidor' });
  }
};
