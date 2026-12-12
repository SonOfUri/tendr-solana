const pages = [
  'https://brand.coingecko.com/resources/brand-kit',
  'https://brand.coingecko.com/visual-identity/logo/symbol',
  'https://brand.coingecko.com/resources/attribution-guide',
  'https://www.coingecko.com/',
];
for (const page of pages) {
  const res = await fetch(page);
  const html = await res.text();
  const urls = [...html.matchAll(/https?:[^"'\\\s>]+/gi)]
    .map((m) => m[0])
    .filter((url) => /logo|symbol|gecko|svg|zip|png|framerusercontent/i.test(url));
  console.log('\n# ' + page);
  console.log([...new Set(urls)].slice(0, 40).join('\n'));
}
