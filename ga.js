// Google Analytics 4 da Lav-Flex. Para ligar, coloque o ID de medição abaixo (ex.: 'G-ABC123XYZ') e publique.
// Vazio = não carrega nada do Google. Ver GA.md.
var GA_ID = 'G-G9D8E68BX1';

(function () {
  if (!GA_ID) return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID);

  // cliques no WhatsApp e no telefone da loja (o link da Vetor no rodapé não conta)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.closest('.vetor-cred')) return;
    var href = a.getAttribute('href') || '';
    var nome = /^https:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//.test(href) ? 'clique_whatsapp'
      : /^tel:/i.test(href) ? 'clique_telefone' : '';
    if (!nome) return;
    gtag('event', nome, { page_path: location.pathname, link_text: (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 80) });
  }, true);
})();
