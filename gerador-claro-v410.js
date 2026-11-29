const cfg={lotofacil:{nome:'Lotofácil',api:'lotofacil',max:25,qtd:15,min:1},megasena:{nome:'Mega-Sena',api:'megasena',max:60,qtd:6,min:1},quina:{nome:'Quina',api:'quina',max:80,qtd:5,min:1},lotomania:{nome:'Lotomania',api:'lotomania',max:100,qtd:50,min:1},diadesorte:{nome:'Dia de Sorte',api:'diadesorte',max:31,qtd:7,min:1},timemania:{nome:'Timemania',api:'timemania',max:80,qtd:10,min:1},duplasena:{nome:'Dupla Sena',api:'duplasena',max:50,qtd:6,min:1},supersete:{nome:'Super Sete',api:'supersete',max:9,qtd:7,min:0}};
const $ = id => document.getElementById(id);
const limites = {lotofacil:25,megasena:60,quina:80,lotomania:100,diadesorte:31,timemania:80,duplasena:50,supersete:7};
const botoesAcoes = ['salvar', 'compartilhar', 'copiar', 'limpar'].map($);
let atuais = null;
let resultadoOficial = null;
let concursoMaisRecente = 0;
let consultaResultado = 0;

for (const [key, loteria] of Object.entries(cfg)) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.dataset.key = key;
  botao.textContent = loteria.nome;
  botao.setAttribute('aria-pressed', 'false');
  botao.addEventListener('click', () => escolherLoteria(key));
  $('menu').appendChild(botao);
}

function escolherLoteria(key) {
  const anterior = $('lot').value;
  if (anterior === key) return;
  $('lot').value = key;
  for (const botao of $('menu').children) {
    botao.setAttribute('aria-pressed', String(botao.dataset.key === key));
  }
  const dezenas = $('qtdDezenas');
  dezenas.max = limites[key];
  dezenas.value = cfg[key].qtd;
  $('limiteDezenas').textContent = 'Digite de 1 a ' + dezenas.max;
  resultadoOficial = null;
  concursoMaisRecente = 0;
  $('tituloResultado').textContent = '🏆 Resultado oficial — ' + cfg[key].nome;
  consultarResultado();
}

$('tipos').addEventListener('click', evento => {
  const ativo = evento.target.closest('button[data-mode]');
  if (!ativo) return;
  for (const botao of $('tipos').children) {
    botao.setAttribute('aria-pressed', String(botao === ativo));
  }
});

async function consultarResultado(numero) {
  const pedido = ++consultaResultado;
  const key = $('lot').value;
  const concurso = $('concursoOficial');
  $('anterior').disabled = $('proximo').disabled = true;
  if (!resultadoOficial) {
    concurso.textContent = 'Consultando…';
    $('dezenasOficiais').replaceChildren();
  }
  let dados;
  try { dados = await ThorHistorico.obter(cfg[key].api, numero); } catch (_) {}
  if (pedido !== consultaResultado) return;
  if (dados) {
    resultadoOficial = dados;
    if (!numero) concursoMaisRecente = dados.concurso;
    concurso.textContent = 'Concurso ' + dados.concurso;
    $('dezenasOficiais').replaceChildren(...dados.dezenas.map(dezena => {
      const bola = document.createElement('span');
      bola.className = 'ball';
      bola.textContent = formatarDezena(dezena, key);
      return bola;
    }));
  } else if (!resultadoOficial) {
    concurso.textContent = 'Resultado indisponível';
  }
  $('anterior').disabled = !resultadoOficial || resultadoOficial.concurso <= 1 || Boolean(numero && numero < resultadoOficial.concurso);
  $('proximo').disabled = !resultadoOficial || resultadoOficial.concurso >= concursoMaisRecente;
}

$('anterior').addEventListener('click', () => consultarResultado(resultadoOficial.concurso - 1));
$('proximo').addEventListener('click', () => consultarResultado(resultadoOficial.concurso + 1));
function formatarDezena(dezena, key) {
  return String(key === 'lotomania' && dezena === 100 ? 0 : dezena).padStart(2, '0');
}

function limparJogos() {
  atuais = null;
  $('out').replaceChildren();
  $('palpites').hidden = true;
  for (const botao of botoesAcoes) botao.disabled = true;
}
$('limpar').addEventListener('click', () => {
  limparJogos();
  $('status').textContent = 'Palpites limpos.';
});

const colunasVolante = {lotofacil: 5, megasena: 10, quina: 10, lotomania: 10, diadesorte: 7, timemania: 8, duplasena: 10};
const fibonacci = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55, 89]);

function estatisticas(dezenas, key) {
  const loteria = cfg[key];
  const colunas = colunasVolante[key];
  const linhas = Math.ceil((loteria.max - loteria.min + 1) / colunas);
  const numeros = dezenas.map(dezena => key === 'lotomania' && dezena === 100 ? 0 : dezena);
  const pares = numeros.filter(numero => numero % 2 === 0).length;
  const primos = numeros.filter(numero => {
    if (numero < 2) return false;
    for (let divisor = 2; divisor * divisor <= numero; divisor++) {
      if (numero % divisor === 0) return false;
    }
    return true;
  }).length;
  const moldura = colunas ? dezenas.filter(dezena => {
    const posicao = dezena - loteria.min;
    const linha = Math.floor(posicao / colunas);
    const coluna = posicao % colunas;
    return linha === 0 || linha === linhas - 1 || coluna === 0 || coluna === colunas - 1;
  }).length : null;
  return [
    ['Par', pares],
    ['Ímpar', numeros.length - pares],
    ['Primo', primos],
    ['Fibonacci', numeros.filter(numero => fibonacci.has(numero)).length],
    ['Moldura', moldura ?? '—'],
    ['Retrato', moldura === null ? '—' : numeros.length - moldura],
    ['Múlt. 3', numeros.filter(numero => numero % 3 === 0).length],
    ['Soma', numeros.reduce((total, numero) => total + numero, 0)]
  ];
}

function exibirJogos() {
  const {key, jogos} = atuais;
  $('out').innerHTML = jogos.map((jogo, i) => {
    const numero = i + 1;
    const bolas = jogo.j.map(dezena => '<span class="ball">' + formatarDezena(dezena, key) + '</span>').join('');
    const resumo = estatisticas(jogo.j, key).map(([nome, valor]) =>
      '<div><dt>' + nome + '</dt><dd>' + valor + '</dd></div>'
    ).join('');
    return `<article class="game" data-indice="${i}">
      <h3>Jogo ${numero}</h3>
      <div class="balls">${bolas}</div>
      <dl class="resumo-jogo">${resumo}</dl>
      <div class="acoes-jogo">
        <button class="delete-game" type="button" aria-label="Excluir jogo ${numero}" title="Excluir jogo ${numero}"><span aria-hidden="true">🗑</span></button>
        <button class="copy-game" type="button" aria-label="Copiar jogo ${numero}" title="Copiar jogo ${numero}"><span aria-hidden="true">⧉</span></button>
      </div>
    </article>`;
  }).join('');
  $('palpites').hidden = !jogos.length;
  for (const botao of botoesAcoes) botao.disabled = !jogos.length;
}

function render(jogos, key, n) {
  jogos.sort((a, b) => b.p - a.p);
  atuais = {key, jogos, n};
  exibirJogos();
  $('status').textContent = jogos.length + ' jogos gerados com base em ' + n + ' concursos.';
}

function textoJogos(jogos) {
  return jogos.map(jogo => jogo.j.map(dezena => formatarDezena(dezena, atuais.key)).join(' ')).join('\n');
}

async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (_) {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(campo);
    campo.select();
    try { return document.execCommand('copy'); } catch (_) { return false; } finally { campo.remove(); }
  }
}
async function copiarJogos(jogos) {
  const copiou = await copiarTexto(textoJogos(jogos));
  $('status').textContent = copiou ? 'Palpites copiados.' : 'Não foi possível copiar os palpites.';
}
$('copiar').addEventListener('click', () => copiarJogos(atuais.jogos));
$('out').addEventListener('click', evento => {
  const botao = evento.target.closest('.copy-game, .delete-game');
  if (!botao) return;
  const indice = Number(botao.closest('.game').dataset.indice);
  if (botao.matches('.copy-game')) {
    copiarJogos([atuais.jogos[indice]]);
    return;
  }
  atuais.jogos.splice(indice, 1);
  exibirJogos();
  $('status').textContent = 'Jogo excluído.';
  const botoesExcluir = $('out').querySelectorAll('.delete-game');
  (botoesExcluir[Math.min(indice, botoesExcluir.length - 1)] || $('gerar')).focus({preventScroll: true});
});
$('compartilhar').addEventListener('click', async () => {
  if (!navigator.share) return copiarJogos(atuais.jogos);
  try {
    await navigator.share({title: 'Palpites — ' + cfg[atuais.key].nome, text: textoJogos(atuais.jogos)});
  } catch (erro) {
    if (erro.name !== 'AbortError') $('status').textContent = 'Não foi possível compartilhar os palpites.';
  }
});

function selecionarPalpite(pool, pesos, quantidade, modo) {
  if (modo !== 'balanced') {
    return pick(pool, pesos, quantidade);
  }
  const pares = pool.filter(dezena => dezena % 2 === 0);
  const impares = pool.filter(dezena => dezena % 2 !== 0);
  const quantidadePares = Math.max(quantidade - impares.length, Math.min(pares.length, Math.floor(quantidade / 2)));
  return [...pick(pares, pesos, quantidadePares), ...pick(impares, pesos, quantidade - quantidadePares)].sort((a,b) => a-b);
}

function pick(pool, pesos, quantidade) {
  const candidatos = pool.slice();
  const dezenas = [];
  while (dezenas.length < quantidade && candidatos.length) {
    const total = candidatos.reduce((soma, dezena) => soma + pesos[dezena], 0);
    let sorteio = Math.random() * total;
    const indice = candidatos.findIndex(dezena => {
      sorteio -= pesos[dezena];
      return sorteio <= 0;
    });
    dezenas.push(candidatos.splice(Math.max(0, indice), 1)[0]);
  }
  return dezenas.sort((a, b) => a - b);
}

function lerLimite(id, minimo, maximo, padrao) {
  const campo = $(id);
  const valor = Math.max(minimo, Math.min(maximo, Math.floor(Number(campo.value)) || padrao));
  campo.value = valor;
  return valor;
}

$('gerar').onclick = async () => {
  const key = $('lot').value;
  const botao = $('gerar');
  const rotulo = botao.textContent;
  if (!key || botao.disabled) return;

  const loteria = cfg[key];
  const modo = $('tipos').querySelector('[aria-pressed=true]').dataset.mode;
  const quantidade = lerLimite('qtdJogos', 1, 1000, 30);
  const concursos = lerLimite('conc', 3, 100, 10);
  const dezenas = lerLimite('qtdDezenas', 1, limites[key], loteria.qtd);
  const controles = [botao, ...$('menu').children, ...$('tipos').children];
  for (const controle of controles) controle.disabled = true;
  botao.textContent = 'Gerando ' + quantidade + ' jogos…';
  limparJogos();
  $('status').textContent = 'Analisando ' + concursos + ' concursos…';

  try {
    const registros = await ThorHistorico.carregar(loteria.api, concursos);
    const historico = registros.map(registro => registro.dezenas.map(dezena =>
      key === 'lotomania' && dezena === 0 ? 100 : dezena
    ));
    window.__thorGeradorHistorico ||= {};
    window.__thorGeradorHistorico[key] = historico;

    const frequencias = Array(loteria.max + 1).fill(0);
    for (const concurso of historico) {
      for (const dezena of concurso) {
        if (dezena >= loteria.min && dezena <= loteria.max) frequencias[dezena]++;
      }
    }
    const pontuacao = frequencias.map(frequencia => frequencia / historico.length + .03);
    const pesos = modo === 'random' ? pontuacao.map(() => 1) : pontuacao;
    const pool = Array.from({length: loteria.max - loteria.min + 1}, (_, i) => i + loteria.min);
    const maximo = Math.max(...pool.map(dezena => pontuacao[dezena]));
    const jogos = [];
    const usados = new Set();
    const limiteTentativas = Math.max(10000, quantidade * 100) + Math.max(20000, quantidade * 250);
    for (let tentativa = 0; tentativa < limiteTentativas && jogos.length < quantidade; tentativa++) {
      const jogo = key === 'supersete'
        ? Array.from({length: dezenas}, () => Math.floor(Math.random() * 10))
        : selecionarPalpite(pool, pesos, dezenas, modo);
      const assinatura = jogo.join('-');
      if (usados.has(assinatura)) continue;
      usados.add(assinatura);
      const media = jogo.reduce((soma, dezena) => soma + pontuacao[dezena], 0) / jogo.length;
      const indice = key === 'supersete' ? 50 : Math.max(1, Math.min(99, Math.round(100 * media / maximo)));
      jogos.push({j: jogo, p: indice});
      if (key !== 'supersete' && dezenas === pool.length) break;
    }
    window.render(jogos, key, historico.length);
    if (jogos.length < quantidade) {
      $('status').textContent += ' Não há combinações distintas suficientes com essa quantidade de dezenas.';
    }
  } catch (_) {
    $('status').textContent = 'Não foi possível carregar o histórico agora. Tente novamente.';
  } finally {
    for (const controle of controles) controle.disabled = false;
    botao.textContent = rotulo;
  }
};

$('salvar').onclick = () => {
  if (!atuais?.jogos.length) return;
  const chaveAcervo = 'thor_jogos_oficiais_v1';
  let acervo = {};
  try { acervo = JSON.parse(localStorage.getItem(chaveAcervo)) || {}; } catch (_) {}
  if (typeof acervo !== 'object' || Array.isArray(acervo)) acervo = {};
  const {key, jogos, n} = atuais;
  if (!Array.isArray(acervo[key])) acervo[key] = [];
  const data = new Date().toISOString();
  for (const [i, jogo] of jogos.entries()) {
    const dezenas = jogo.j.map(dezena => key === 'lotomania' && dezena === 100 ? 0 : dezena);
    acervo[key].push({
      data, loteria: key, nome: cfg[key].nome, numeros: dezenas, dezenas,
      percentual: jogo.p, concursos: n, origem: 'Gerador de Palpites', indice: i + 1
    });
  }
  try {
    localStorage.setItem(chaveAcervo, JSON.stringify(acervo));
    $('status').textContent = 'Salvo em Meus Jogos — ' + cfg[key].nome + '.';
  } catch (_) {
    $('status').textContent = 'Não foi possível salvar os jogos neste aparelho.';
  }
};

escolherLoteria('megasena');
