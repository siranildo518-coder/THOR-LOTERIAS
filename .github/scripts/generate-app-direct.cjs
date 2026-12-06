const fs = require('fs');

const app = fs.readFileSync('app-main.html', 'utf8');
const core = fs.readFileSync('index-core-thor7.html', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');

const marker = '.then(function(html){';
const write = 'document.open();document.write(html);document.close()';
const start = core.indexOf(marker);
const end = core.lastIndexOf(write);
const injection = index.match(/;var novo=("(?:\\.|[^"\\])*");if\(s\.indexOf\(alvo\)/);
if (start < 0 || end < 0 || !injection) {
  throw new Error('Transformação da abertura oficial não encontrada');
}

// Usa a mesma transformação da abertura antiga, incluindo a ordem e o defer dos scripts.
const fallbackTransform = JSON.parse(injection[1]);
if (!fallbackTransform.endsWith(write)) throw new Error('Final da transformação inválido');
const transform = core.slice(start + marker.length, end) + fallbackTransform.slice(0, -write.length);
let html = new Function('html', transform + '; return html;')(app);

// Todos os estilos locais são da raiz; seus URLs relativos continuam válidos no HTML.
const importRule = /^@import url\(['"]\.\/([a-z0-9-]+\.css)['"]\);[ \t]*$/gm;
function readStylesheet(path, ancestors = []) {
  if (ancestors.includes(path)) throw new Error('Ciclo de estilos em ' + path);
  const css = fs.readFileSync(path, 'utf8').replace(importRule, (_, imported) =>
    readStylesheet(imported, [...ancestors, path])
  );
  if (/@import\b|<\/style/i.test(css)) throw new Error('Estilo incompatível com a página inicial: ' + path);
  return css;
}
html = html.replace(/<link rel="stylesheet" href="\.\/([a-z0-9-]+\.css)(?:\?[^"]*)?">/g, (_, path) =>
  '<style data-thor-css="' + path + '">\n' + readStylesheet(path) + '\n</style>'
);
const version = (html.match(/Versão V(\d+)/) || [])[1];
if (!version) throw new Error('Versão ausente');

// Abre a Falhas Pro da própria versão da Home, mesmo durante a troca do cache.
const falhas = JSON.stringify(fs.readFileSync('falhas-pro.html', 'utf8')).replace(/</g, '\\u003c');
html = html.replace('<body', () => '<script type="application/json" id="thorFalhasProEmbutida">' + falhas + '</script><body');

const historico = JSON.stringify(JSON.parse(fs.readFileSync('historico-loterias.json', 'utf8'))).replace(/</g, '\\u003c');
const leitorHistorico = fs.readFileSync('thor-historico-loterias.js', 'utf8');
html = html.replace('<body', () => '<script type="application/json" id="thorHistoricoEmbutido">' + historico +
  '</script><script>' + leitorHistorico + '</script><body');

const alertaSaida = fs.readFileSync('thor-alerta-sair-v482.mp3').toString('base64');
html = html.replace('src="./thor-alerta-sair-v482.mp3"', () => 'src="data:audio/mpeg;base64,' + alertaSaida + '"');

fs.writeFileSync('app-direct.html', html);
fs.writeFileSync('app-version.json', JSON.stringify({version: Number(version)}) + '\n');
console.log('app-direct.html gerado:', Buffer.byteLength(html), 'bytes');
