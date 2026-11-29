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
const html = new Function('html', transform + '; return html;')(app);
const version = (html.match(/Versão V(\d+)/) || [])[1];
if (!version) throw new Error('Versão ausente');

fs.writeFileSync('app-direct.html', html);
fs.writeFileSync('app-version.json', JSON.stringify({version: Number(version)}) + '\n');
console.log('app-direct.html gerado:', Buffer.byteLength(html), 'bytes');
