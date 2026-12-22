// POST /api/coleta: cliente pede uma coleta pelo site (página /agendar ou área do cliente).
// O pedido fica guardado aqui até o sistema da loja buscar (api/sistema-coletas.js) e cair em Agendamentos.
const crypto = require('crypto');
const { mutate, clean, num, uid, send, body } = require('./_lib');

const MAX_ESPERA = 300;                 // pedidos guardados esperando o sistema buscar
const PERIODOS = ['manhã', 'tarde'];
const hojeSP = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'use POST' });
  const b = body(req);
  if (clean(b.site, 50)) return send(res, 200, { ok: true });          // campo escondido: só robô preenche
  const nome = clean(b.nome, 80), celular = clean(b.celular, 20).replace(/\D/g, '');
  const email = clean(b.email, 100).toLowerCase();
  const end = {
    cep: clean(b.cep, 9).replace(/\D/g, ''), rua: clean(b.rua, 100), numero: clean(b.numero, 15),
    complemento: clean(b.complemento, 60), bairro: clean(b.bairro, 60), cidade: clean(b.cidade, 40) || 'Marília'
  };
  const data = /^\d{4}-\d{2}-\d{2}$/.test(String(b.data || '')) ? b.data : '';
  const periodo = PERIODOS.includes(b.periodo) ? b.periodo : '';
  const falta = [];
  if (nome.length < 3) falta.push('nome');
  if (celular.length < 10 || celular.length > 13) falta.push('celular com DDD');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) falta.push('e-mail válido');
  if (!end.rua || !end.numero || !end.bairro) falta.push('endereço (rua, número e bairro)');
  if (!data || data < hojeSP()) falta.push('dia da coleta');
  if (!periodo) falta.push('período');
  if (falta.length) return send(res, 400, { error: 'Confira: ' + falta.join(', ') + '.' });
  const dia = new Date(data + 'T12:00:00Z').getUTCDay();
  if (dia === 0) return send(res, 400, { error: 'Não fazemos coleta no domingo. Escolha outro dia.' });
  if (dia === 6 && periodo === 'tarde') return send(res, 400, { error: 'No sábado a coleta é só de manhã.' });
  const pedido = {
    id: uid('c'), criado: Date.now(), nome, celular, email, ...end, data, periodo,
    obs: clean(b.obs, 300), cliente: Math.round(num(b.cliente, 1e9)) || null,
    ip: crypto.createHash('sha256').update(String(req.headers['x-forwarded-for'] || '').split(',')[0]).digest('hex').slice(0, 12)
  };
  try {
    const out = await mutate((s) => {
      s.coletasSite = Array.isArray(s.coletasSite) ? s.coletasSite : [];
      const doIp = s.coletasSite.filter((c) => c.ip === pedido.ip && Date.now() - c.criado < 36e5).length;
      if (doIp >= 5) return { erro: 'Muitos pedidos seguidos. Chame a Lav-Flex no WhatsApp.' };
      if (s.coletasSite.length >= MAX_ESPERA) return { erro: 'Não consegui registrar agora. Chame a Lav-Flex no WhatsApp.' };
      s.coletasSite.push(pedido);
      return {};
    });
    if (out.erro) return send(res, 429, { error: out.erro });
    send(res, 200, { ok: true });
  } catch (e) {
    send(res, 500, { error: 'Não consegui registrar agora. Tente de novo ou chame no WhatsApp.' });
  }
};
