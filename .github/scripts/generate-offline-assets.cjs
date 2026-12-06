const fs = require('node:fs');
const path = require('node:path');

const tracked = fs.readFileSync(0, 'utf8').split('\0');
const candidates = tracked.filter(file =>
  /^[a-z0-9/_.-]+\.(?:html|css|js|json|png|jpe?g|webp|mp3)$/i.test(file) &&
  !/^(?:gerenciador-|usuarios-gerenciador\.json$|cadastros-liberados\.json$|THOR_TURBO_V)/.test(file));
const existing = new Set(candidates);
const assets = new Set([
  'index.html', 'index-core-thor7.html', 'app-main.html', 'app-direct.html', 'Thor-Turbo.html',
  'manifest.json', 'historico-loterias.json', 'resultados-atualizados.json', 'turbo-historico-inicial.json'
]);

// Inclui nomes completos referenciados em HTML, CSS e JS, inclusive links montados em scripts.
const localReference = /(?:^|[^\w./-])(?:\.\/)?([\w-]+(?:\/[\w-]+)*\.(?:html|css|js|json|png|jpe?g|webp|mp3))(?=$|[^\w.-])/gim;
for (const file of assets) {
  if (!/\.(html|css|js|json)$/.test(file) || /(?:historico|resultados).*\.json$/.test(file)) continue;
  const source = fs.readFileSync(file, 'utf8');
  for (const [, dependency] of source.matchAll(localReference)) {
    if (existing.has(dependency)) assets.add(dependency);
  }
}
// A atualização do service worker deve continuar sendo buscada no servidor.
assets.delete('sw.js');
assets.delete('sw-core-thor7.js');

const sorted = [...assets].sort();
fs.writeFileSync('offline-assets.json', JSON.stringify(sorted, null, 2) + '\n');
if (process.argv[2]) {
  for (const file of sorted) {
    const destination = path.join(process.argv[2], file);
    fs.mkdirSync(path.dirname(destination), {recursive:true});
    fs.copyFileSync(file, destination);
  }
}
