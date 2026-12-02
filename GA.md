# Google Analytics 4 (Lav-Flex)

**ID de medição:** fica numa linha só, no topo de `ga.js`: `var GA_ID = 'G-G9D8E68BX1';`. Para trocar, edite essa linha e publique (`powershell -NoProfile -File C:\Users\Leonardo\vetor\infra\vps\deploy\deploy.ps1 lavflex-marilia`). Com `GA_ID = ''` nada do Google carrega.

`ga.js` entra em todas as páginas públicas (início, `/conta` e as páginas de serviço). O painel fica de fora de propósito.

## Eventos

- `clique_whatsapp`: clique em qualquer link do WhatsApp da loja (`wa.me`).
- `clique_telefone`: clique em link `tel:`.
- Os dois levam `page_path` (a página do clique) e `link_text` (o texto do botão). O link "Quer um site assim?" da Vetor no rodapé não conta.

## Marcar como evento principal (key event) no GA4

1. Abra o site e clique uma vez num botão de WhatsApp e num de telefone (o evento só aparece no GA depois de acontecer; pode levar até 24 h para surgir na lista).
2. No GA4: **Administrador** > **Exibição de dados** > **Eventos**.
3. Na linha `clique_whatsapp`, ligue a chave **Marcar como evento principal**. Faça o mesmo em `clique_telefone`.
4. Para ver por página: em **Administrador** > **Definições personalizadas** > **Criar dimensão personalizada**, escopo Evento, parâmetro `page_path`.

Teste rápido: **Relatórios** > **Tempo real**, ou a extensão Tag Assistant, e clique nos botões.
