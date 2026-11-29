function combinacoes(n, k) {
  let total = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) total = total * (n - i + 1) / i;
  return Math.round(total);
}

function* subconjuntos(pool, quantidade, inicio = 0, atual = []) {
  if (!quantidade) {
    yield atual;
    return;
  }
  for (let i = inicio; i <= pool.length - quantidade; i++) {
    yield* subconjuntos(pool, quantidade - 1, i + 1, [...atual, pool[i]]);
  }
}

function amostra(pool, quantidade) {
  const copia = pool.slice();
  for (let i = 0; i < quantidade; i++) {
    const j = i + Math.floor(Math.random() * (copia.length - i));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, quantidade);
}

export async function calcularFechamento(opcoes, cooperativo = false) {
  const {min, max, tamanho, quantidade, ultimo, repetidas, filtros} = opcoes;
  const {fixasSet, fibSet, molduraSet, centroSet, soma} = filtros;
  const fixas = [...fixasSet].filter(n => n >= min && n <= max);
  const ultimoSet = new Set(ultimo);
  const fixasRepetidas = fixas.filter(n => ultimoSet.has(n)).length;
  const repetidasLivres = [];
  const outrasLivres = [];
  for (let n = min; n <= max; n++) {
    if (!fixasSet.has(n)) (ultimoSet.has(n) ? repetidasLivres : outrasLivres).push(n);
  }
  const primos = new Set();
  for (let n = Math.max(2, min); n <= max; n++) {
    let divisor = 2;
    while (divisor * divisor <= n && n % divisor !== 0) divisor++;
    if (divisor * divisor > n) primos.add(n);
  }
  const contagens = [
    [filtros.pares, n => n % 2 === 0], [filtros.impares, n => n % 2 !== 0],
    [filtros.primos, n => primos.has(n)], [filtros.fib, n => fibSet.has(n)],
    [filtros.moldura, n => molduraSet.has(n)], [filtros.centro, n => centroSet.has(n)],
    [filtros.mult3, n => n % 3 === 0]
  ].filter(([valores]) => valores != null);

  const jogos = [];
  const usados = new Set();
  function avaliar(parteA, parteB) {
    const jogo = fixas.concat(parteA, parteB);
    if (soma != null && jogo.reduce((total, n) => total + n, 0) !== soma) return;
    if (!contagens.every(([valores, pertence]) => valores.includes(jogo.filter(pertence).length))) return;
    jogo.sort((a, b) => a - b);
    const chave = jogo.join(',');
    if (usados.has(chave)) return;
    usados.add(chave);
    jogos.push(jogo);
  }

  const alvos = [...new Set(repetidas.map(rep => Math.max(0, Math.min(rep, tamanho, ultimoSet.size))))];
  const planos = alvos.map(rep => {
    const a = rep - fixasRepetidas;
    return {a, b: tamanho - fixas.length - a};
  }).filter(({a,b}) => a >= 0 && b >= 0 && a <= repetidasLivres.length && b <= outrasLivres.length);

  // Examina conjuntos pequenos sem repetir palpites impossíveis de completar.
  let totalExaustivo = 0;
  const buscas = planos.map(({a,b}) => {
    const total = combinacoes(repetidasLivres.length, a) * combinacoes(outrasLivres.length, b);
    if (total > 12000) return null;
    totalExaustivo += total + 1;
    const poolA = amostra(repetidasLivres, repetidasLivres.length);
    const poolB = amostra(outrasLivres, outrasLivres.length);
    return (function* () {
      for (const parteA of subconjuntos(poolA, a)) {
        for (const parteB of subconjuntos(poolB, b)) yield [parteA, parteB];
      }
    })();
  });
  const concluidos = new Set();
  const limite = Math.max(16000, quantidade * 32) + totalExaustivo;
  let ultimaNovidade = 0;
  for (let tentativa = 0; tentativa < limite && concluidos.size < planos.length && jogos.length < quantidade; tentativa++) {
    const pos = tentativa % planos.length;
    if (!concluidos.has(pos)) {
      const {a,b} = planos[pos];
      const busca = buscas[pos];
      const candidato = busca ? busca.next() : {value: [amostra(repetidasLivres, a), amostra(outrasLivres, b)]};
      const antes = jogos.length;
      if (candidato.done) concluidos.add(pos);
      else avaliar(...candidato.value);
      if (jogos.length > antes) ultimaNovidade = tentativa;
    }
    if (tentativa - ultimaNovidade >= 16000 && buscas.every((busca,i) => !busca || concluidos.has(i))) break;
    if (cooperativo && tentativa % 256 === 255) await new Promise(resolve => setTimeout(resolve, 0));
  }
  return jogos;
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async ({data}) => {
    try {
      self.postMessage({jogos: await calcularFechamento(data)});
    } catch (erro) {
      self.postMessage({erro: erro.message});
    }
  };
}
