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

function exibirJogos() {
  const {key, jogos} = atuais;
  $('out').innerHTML = jogos.map((jogo, i) => {
    const numero = i + 1;
    const bolas = jogo.j.map(dezena => '<span class="ball">' + formatarDezena(dezena, key) + '</span>').join('');
    return `<article class="game" data-indice="${i}">
      <h3>Jogo ${numero} <small class="percentil-jogo" title="Índice bruto: ${jogo.p}%">Percentil ${jogo.percentil}</small></h3>
      <div class="balls">${bolas}</div>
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
  jogos.sort((a, b) => b.percentil - a.percentil || b.p - a.p);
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

function selecionarPalpite(pool, pesos, quantidade, modo, aleatorio = Math.random) {
  if (modo !== 'balanced') {
    return pick(pool, pesos, quantidade, aleatorio);
  }
  const pares = pool.filter(dezena => dezena % 2 === 0);
  const impares = pool.filter(dezena => dezena % 2 !== 0);
  const quantidadePares = Math.max(quantidade - impares.length, Math.min(pares.length, Math.floor(quantidade / 2)));
  return [...pick(pares, pesos, quantidadePares, aleatorio), ...pick(impares, pesos, quantidade - quantidadePares, aleatorio)].sort((a,b) => a-b);
}

function pick(pool, pesos, quantidade, aleatorio = Math.random) {
  const candidatos = pool.slice();
  const dezenas = [];
  while (dezenas.length < quantidade && candidatos.length) {
    const total = candidatos.reduce((soma, dezena) => soma + pesos[dezena], 0);
    let sorteio = aleatorio() * total;
    const indice = candidatos.findIndex(dezena => {
      sorteio -= pesos[dezena];
      return sorteio <= 0;
    });
    dezenas.push(candidatos.splice(Math.max(0, indice), 1)[0]);
  }
  return dezenas.sort((a, b) => a - b);
}

function percentilPalpite(referencia, bruto) {
  function limite(incluirEmpates) {
    let inicio=0, fim=referencia.length;
    while(inicio<fim){
      const meio=Math.floor((inicio+fim)/2);
      const nota=Math.round(referencia[meio]*1e8)/1e8;
      if(nota<bruto || (incluirEmpates && nota===bruto))inicio=meio+1;
      else fim=meio;
    }
    return inicio;
  }
  return Math.floor(100*(limite(false)+limite(true))/(2*referencia.length));
}

function prepararIndiceSuperSete(historico) {
  const frequencias=Array.from({length:7},()=>Array(10).fill(0));
  for(const concurso of historico)concurso.forEach((digito,i)=>frequencias[i][digito]++);
  const maximos=frequencias.map(coluna=>Math.max(1,...coluna));
  return jogo=>100*jogo.reduce((total,digito,i)=>total+frequencias[i][digito]/maximos[i],0)/jogo.length;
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

    const frequencias = Array(loteria.max + 1).fill(0);
    for (const concurso of historico) {
      for (const dezena of concurso) {
        if (dezena >= loteria.min && dezena <= loteria.max) frequencias[dezena]++;
      }
    }
    const pontuacao = frequencias.map(frequencia => frequencia / historico.length + .03);
    const pesos = modo === 'random' ? pontuacao.map(() => 1) : pontuacao;
    const pool = Array.from({length: loteria.max - loteria.min + 1}, (_, i) => i + loteria.min);
    const minimo = 70;
    const meta = 87;
    const superSete = key === 'supersete';
    const pesosUniformes = pontuacao.map(() => 1);
    const gerarCandidato = (pesosDoModo, aleatorio = Math.random) => superSete
      ? Array.from({length: dezenas}, () => Math.floor(aleatorio() * 10))
      : selecionarPalpite(pool,pesosDoModo,dezenas,modo,aleatorio);
    const avaliar = superSete ? prepararIndiceSuperSete(historico) : thorPrepararIndicePalpites(historico,loteria,pontuacao);
    let semente = 0x71a943b9;
    function aleatorioReferencia() {
      semente ^= semente << 13;
      semente ^= semente >>> 17;
      semente ^= semente << 5;
      return (semente >>> 0) / 4294967296;
    }
    const referencia = Array.from({length: 2048}, () => avaliar(gerarCandidato(pesosUniformes,aleatorioReferencia))).sort((a,b)=>a-b);
    const candidatos = [];
    const vistos = new Set();
    let naMeta = 0;
    const limite = Math.max(6000, quantidade * 70);
    for(let i=0; i<limite && naMeta<quantidade; i++){
      // Alterna o peso do histórico com uma amostra uniforme para cobrir toda a faixa.
      const jogo=gerarCandidato(i%2===0?pesos:pesosUniformes);
      const assinatura=jogo.join('-');
      if(!vistos.has(assinatura)){
        vistos.add(assinatura);
        const bruto=Math.round(avaliar(jogo)*1e8)/1e8;
        const percentil=percentilPalpite(referencia,bruto);
        if(percentil>=minimo && percentil<=meta){
          candidatos.push({j:jogo,p:Math.round(bruto),percentil});
          if(percentil===meta)naMeta++;
        }
      }
      if(!superSete&&dezenas===pool.length)break;
      if(i%250===249)await new Promise(resolve=>setTimeout(resolve,0));
    }
    candidatos.sort((a,b)=>b.percentil-a.percentil||b.p-a.p);
    const jogos=candidatos.slice(0,quantidade);
    if(!jogos.length){
      $('status').textContent='Nenhum jogo ficou entre os percentis 70 e 87 com esses parâmetros.';
      return;
    }
    render(jogos,key,historico.length);
    const faixa=jogos[jogos.length-1].percentil===jogos[0].percentil
      ? String(jogos[0].percentil)
      : jogos[jogos.length-1].percentil+' a '+jogos[0].percentil;
    $('status').textContent=`${jogos.length} de ${quantidade} jogos · percentil de aderência ${faixa}. Comparação com combinações de referência, sem previsão de prêmio.`;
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
      percentual: jogo.p, percentilAderencia: jogo.percentil, concursos: n, origem: 'Gerador de Palpites', indice: i + 1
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
