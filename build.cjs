// Monta a pasta public/ para a Vercel (site estático; api/ vira função sozinha).
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'public');
const SITE = process.env.SITE_URL || 'https://lavflexmarilia.com.br';
// páginas de serviço: servidas sem .html (cleanUrls no vercel.json, que o vetor-funcs também lê)
const SERVICOS = ['lavagem-de-tapete-marilia', 'lavagem-de-cortina-marilia', 'lavagem-de-tenis-marilia'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
['index.html', 'painel.html', 'conta.html', 'agendar.html', 'seed.js', 'ga.js', 'servico.css', 'img', 'og.png', ...SERVICOS.map((s) => s + '.html')].forEach((rel) => {
  const from = path.join(ROOT, rel);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(OUT, rel), { recursive: true });
});

const ld = {
  '@context': 'https://schema.org', '@type': 'DryCleaningOrLaundry', name: 'Lav-Flex Lavanderia', url: SITE + '/',
  image: SITE + '/og.png', telephone: '+55-14-99885-2752',
  description: 'Lavanderia em Marília-SP desde 2013: lava e seca, passadoria, Wet Cleaning para roupas finas, lavagem de tênis, tapete e cortina, com busca e entrega.',
  foundingDate: '2013-01-13', priceRange: '$$', areaServed: { '@type': 'City', name: 'Marília' },
  sameAs: ['https://www.instagram.com/lavflexmarilia/', 'https://www.facebook.com/61580409217068/'],
  address: { '@type': 'PostalAddress', streetAddress: 'Av. Santo Antônio, 3220', addressLocality: 'Marília', addressRegion: 'SP', postalCode: '17507-050', addressCountry: 'BR' },
  geo: { '@type': 'GeoCoordinates', latitude: -22.196382, longitude: -49.9614483 },
  // fim de semana só para retirada e coleta (pedido do Renato em 09/12/2026, escala 5x2 a partir de 16/12)
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '07:30', closes: '18:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday', 'Sunday'], opens: '09:30', closes: '11:30' }
  ]
};
const tags = `<link rel="canonical" href="${SITE}/">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:url" content="${SITE}/">
<meta property="og:title" content="Lavanderia em Marília | Lav-Flex: Wet Cleaning, passadoria e lava e seca">
<meta property="og:description" content="Lavanderia em Marília desde 2013: lava e seca, passadoria peça por peça, Wet Cleaning, tênis, tapete e cortina. Busca e entrega e estacionamento grátis.">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>`;
// as páginas de serviço já trazem canonical e JSON-LD com lavflexmarilia.com.br; outro SITE_URL troca o domínio
SERVICOS.forEach((s) => {
  const f = path.join(OUT, s + '.html');
  if (fs.existsSync(f)) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('https://lavflexmarilia.com.br').join(SITE));
});
const idx = path.join(OUT, 'index.html');
if (fs.existsSync(idx)) fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('</head>', () => tags)); // função: "$$" do priceRange não vira "$"
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /painel\nDisallow: /conta\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  ['/', '/agendar', ...SERVICOS.map((s) => '/' + s)].map((u) => `  <url><loc>${SITE}${u}</loc></url>\n`).join('') + `</urlset>\n`);
console.log('public/ pronto');
