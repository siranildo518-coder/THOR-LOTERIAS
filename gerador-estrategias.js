// Perfis de seleção da tela Escolha pra mim, sobre a base oficial escolhida.
(function(){
  const limitar = n => Math.max(0, Math.min(1, n));

  function analisar(historico, universo, colunas) {
    const frequencia = Array.from({length:colunas}, () => Array(universo.at(-1)+1).fill(0));
    const atraso = frequencia.map(coluna => coluna.map(() => historico.length));
    const recente = frequencia.map(coluna => coluna.map(() => 0));
    const janelaRecente = Math.min(10, historico.length);
    historico.forEach((sorteio, i) => sorteio.forEach((n, posicao) => {
      const coluna = colunas===1 ? 0 : posicao;
      if (!frequencia[coluna] || !universo.includes(n)) return;
      frequencia[coluna][n]++;
      atraso[coluna][n] = Math.min(atraso[coluna][n], i);
      if (i<janelaRecente) recente[coluna][n]++;
    }));
    const perfis = frequencia.map((coluna, i) => {
      const maximo = Math.max(1, ...coluna);
      return Object.fromEntries(universo.map(n => {
        const freq = coluna[n]/maximo;
        const rec = recente[i][n]/janelaRecente;
        const falta = atraso[i][n]/historico.length;
        return [n, {aparicoes:coluna[n], quentes:.75*freq+.25*rec, frias:.6*(1-freq)+.4*falta, irregulares:falta}];
      }));
    });
    return perfis;
  }

  function pontuacaoEquilibrio(jogo, universo) {
    const pares = jogo.filter(n => n%2===0).length;
    const alvoPares = universo.filter(n => n%2===0).length/universo.length;
    const meio = (universo[0]+universo.at(-1))/2;
    const baixos = jogo.filter(n => n<=meio).length;
    const alvoBaixos = universo.filter(n => n<=meio).length/universo.length;
    const media = jogo.reduce((s,n)=>s+n,0)/jogo.length;
    return limitar(1-.45*Math.abs(pares/jogo.length-alvoPares)
      -.35*Math.abs(baixos/jogo.length-alvoBaixos)
      -.20*Math.abs(media-meio)/Math.max(1,meio));
  }

  function gerar({modo, universo, tamanho, quantidade, historico, porColuna}) {
    const perfis = analisar(historico, universo, porColuna?tamanho:1);
    const candidatos = new Map();
    const melhores = ['equilibrado','quentes','frias','irregulares'];
    const tentativas = quantidade*5+75;

    function adicionar(jogo) {
      const chave = jogo.join('-');
      if (candidatos.has(chave)) return;
      // A soma das frequências equivale à soma dos acertos em cada concurso.
      const acertos = jogo.reduce((s,n,i)=>s+perfis[porColuna?i:0][n].aparicoes,0);
      const maxAcertos = porColuna?tamanho:Math.min(tamanho,historico[0].length);
      const cobertura = acertos/(historico.length*maxAcertos);
      const equilibrio = pontuacaoEquilibrio(jogo,universo);
      let rank = 0;
      if (modo==='melhores') rank=.6*equilibrio+.4*cobertura;
      else if (modo==='equilibrado') rank=equilibrio;
      else if (modo!=='aleatorio'){
        rank = jogo.reduce((s,n,i)=>s+perfis[porColuna?i:0][n][modo],0)/tamanho;
      }
      candidatos.set(chave,{j:jogo,p:Math.round(100*cobertura),rank,estrategia:modo});
    }

    function pesos(perfil) {
      return universo.map(n=>({
        n, prioridade:Math.log(Math.max(Number.MIN_VALUE,Math.random())) /
          (perfil==='aleatorio'||perfil==='equilibrado'?1:.18+3*perfis[0][n][perfil])
      }));
    }
    if(!porColuna&&tamanho===universo.length){
      adicionar(universo.slice());
      return [...candidatos.values()];
    }
    for(let tentativa=0;tentativa<tentativas;tentativa++){
      const perfil=modo==='melhores'?melhores[tentativa%melhores.length]:modo;
      if(porColuna){
        const jogo=perfis.map(coluna=>universo.reduce((melhor,n)=>{
          const peso=perfil==='aleatorio'||perfil==='equilibrado'?1:.18+3*coluna[n][perfil];
          const prioridade=Math.log(Math.max(Number.MIN_VALUE,Math.random()))/peso;
          return prioridade>melhor.prioridade?{n,prioridade}:melhor;
        },{n:universo[0],prioridade:-Infinity}).n);
        adicionar(jogo);
      }else{
        adicionar(pesos(perfil).sort((a,b)=>b.prioridade-a.prioridade)
          .slice(0,tamanho).map(item=>item.n).sort((a,b)=>a-b));
      }
      if(modo==='aleatorio'&&candidatos.size===quantidade)break;
    }

    // Completa quando quase todas as combinações possíveis já foram sorteadas.
    if(candidatos.size<quantidade){
      const indices=Array.from({length:tamanho},(_,i)=>porColuna?0:i);
      while(candidatos.size<quantidade){
        adicionar(indices.map(i=>universo[i]));
        let pos=indices.length-1;
        while(pos>=0 && indices[pos]===(porColuna?universo.length-1:universo.length-tamanho+pos))pos--;
        if(pos<0)break;
        indices[pos]++;
        for(let i=pos+1;i<indices.length;i++)indices[i]=porColuna?0:indices[i-1]+1;
      }
    }
    return [...candidatos.values()].sort((a,b)=>b.rank-a.rank).slice(0,quantidade);
  }

  window.thorGerarPorEstrategia = gerar;
})();
