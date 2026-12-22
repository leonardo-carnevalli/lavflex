// POST /api/cliente {cliente, senha}: área do cliente cadastrado no sistema da loja.
// Login = número do cliente (sai impresso na nota); senha = 4 últimos números do telefone.
// Versão simples, combinada com o Leonardo em 18/11/2026; endurecer depois.
const { read, num, clean, send, body } = require('./_lib');

// Trava contra quem tenta adivinhar a senha de 4 números (pedido do Renato em 22/12/2026):
// 5 erros no mesmo número de cliente travam esse número por 10 minutos;
// 20 erros do mesmo IP travam o IP por 15 minutos. Fica na memória do servidor (zera se ele reiniciar).
const TRAVA = globalThis.__lavflexTrava || (globalThis.__lavflexTrava = new Map());
const REGRAS = { cliente: { max: 5, janela: 15 * 6e4, bloqueio: 10 * 6e4 }, ip: { max: 20, janela: 15 * 6e4, bloqueio: 15 * 6e4 } };
function travado(chave) {
  const t = TRAVA.get(chave);
  return t && t.ate > Date.now() ? Math.ceil((t.ate - Date.now()) / 6e4) : 0;
}
function errou(chave, regra) {
  const agora = Date.now();
  const t = TRAVA.get(chave);
  const n = t && agora - t.inicio < regra.janela ? t.n + 1 : 1;
  TRAVA.set(chave, { n, inicio: n === 1 ? agora : t.inicio, ate: n >= regra.max ? agora + regra.bloqueio : 0 });
  if (TRAVA.size > 5000) for (const [k, v] of TRAVA) if (agora - v.inicio > 36e5 && v.ate < agora) TRAVA.delete(k);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'use POST' });
  const b = body(req);
  await new Promise((r) => setTimeout(r, 300)); // freia quem tenta adivinhar em série
  const id = Math.round(num(b.cliente, 1e9));
  const senha = clean(b.senha, 12).replace(/\D/g, '');
  if (!id || senha.length !== 4) return send(res, 400, { error: 'Digite o número do cliente e os 4 últimos números do seu telefone.' });
  const ip = 'ip:' + String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim();
  const cli = 'cliente:' + id;
  const espera = Math.max(travado(cli), travado(ip));
  if (espera) return send(res, 429, { error: 'Muitas tentativas erradas. Espere ' + espera + (espera === 1 ? ' minuto' : ' minutos') + ' e tente de novo, ou chame a Lav-Flex no WhatsApp.' });
  try {
    const { state } = await read();
    const sis = state.sistema;
    const c = sis && sis.clientes && sis.clientes[id];
    if (!c || !c.tel4 || c.tel4 !== senha) {
      errou(cli, REGRAS.cliente); errou(ip, REGRAS.ip);
      return send(res, 401, { error: 'Número do cliente ou senha não conferem. Confira na sua nota ou chame a Lav-Flex no WhatsApp.' });
    }
    TRAVA.delete(cli);
    // tudo que está na loja ou falta pagar vai sempre; do resto (entregue e pago), os 30 mais novos
    const doCliente = (sis.ordens || []).filter((o) => o.cliente === id).sort((x, y) => y.rol - x.rol);
    const pendentes = doCliente.filter((o) => o.producao !== 'entregue' || o.pagamento !== 'pago');
    const ordens = pendentes.concat(doCliente.filter((o) => o.producao === 'entregue' && o.pagamento === 'pago').slice(0, 30))
      .sort((x, y) => y.rol - x.rol);
    send(res, 200, {
      ok: true,
      cliente: {
        numero: id, nome: String(c.nome || '').split(' ')[0],
        // o total já gasto não vai ao cliente (pedido do Renato em 09/12/2026)
        pedidos: c.pedidos || 0, aPagar: c.aPagar || 0, credito: c.credito || 0, creditos: c.creditos || [], coletas: c.coletas || []
      },
      ordens, atualizado: sis.visto
    });
  } catch (e) {
    send(res, 500, { error: 'Não consegui consultar agora. Tente de novo em instantes.' });
  }
};
