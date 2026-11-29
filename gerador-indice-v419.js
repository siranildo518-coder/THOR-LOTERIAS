(function(){
  function media(lista){
    return lista.reduce((total,n)=>total+n,0)/lista.length;
  }

  function proximidade(amostra){
    const centro=media(amostra);
    const desvio=Math.sqrt(media(amostra.map(n=>(n-centro)**2)))||1;
    return valor=>Math.max(0,1-Math.abs(valor-centro)/(2.5*desvio));
  }

  function perfil(jogo,colunas,min){
    const linhas=new Map(),cols=new Map();
    let pares=0,soma=0;
    for(const n of jogo){
      const linha=Math.floor((n-min)/colunas),coluna=(n-min)%colunas;
      linhas.set(linha,(linhas.get(linha)||0)+1);
      cols.set(coluna,(cols.get(coluna)||0)+1);
      pares+=n%2===0;
      soma+=n;
    }
    const assinatura=mapa=>[...mapa.values()].sort((a,b)=>a-b).join(',');
    return {linha:assinatura(linhas),coluna:assinatura(cols),pares,soma};
  }

  function ocorrencia(amostra){
    const contagens=new Map();
    for(const valor of amostra)contagens.set(valor,(contagens.get(valor)||0)+1);
    const maior=Math.max(1,...contagens.values());
    return valor=>(contagens.get(valor)||0)/maior;
  }

  window.thorPrepararIndicePalpites=function(historico,loteria,pontuacao){
    const {min,max}=loteria;
    const tamanho=max-min+1;
    const colunas=({25:5,31:7,50:10,60:10,80:10,99:10,100:10})[max]||Math.ceil(Math.sqrt(tamanho));
    const conjuntos=historico.map(jogo=>new Set(jogo));
    const contagem=Array(max+1).fill(0);
    const ultima=Array(max+1).fill(historico.length);
    const pares=Array.from({length:max+1},()=>new Uint16Array(max+1));
    let picoPares=1;
    const vistos=new Set();
    for(const [i,conjunto] of conjuntos.entries()){
      const dezenas=[...conjunto].sort((a,b)=>a-b);
      for(const [pos,n] of dezenas.entries()){
        contagem[n]++;
        ultima[n]=Math.min(ultima[n],i);
        for(let j=pos+1;j<dezenas.length;j++)picoPares=Math.max(picoPares,++pares[n][dezenas[j]]);
      }
      if(vistos.size<tamanho)for(const n of dezenas)vistos.add(n);
    }
    // Um ciclo completo encerra no concurso que trouxe as últimas dezenas faltantes.
    if(vistos.size===tamanho){
      vistos.clear();
      for(const conjunto of conjuntos){
        const proximo=new Set([...vistos,...conjunto]);
        if(proximo.size>=tamanho)break;
        for(const n of conjunto)vistos.add(n);
      }
    }
    const perfis=historico.map(jogo=>perfil(jogo,colunas,min));
    const linha=ocorrencia(perfis.map(p=>p.linha)),coluna=ocorrencia(perfis.map(p=>p.coluna));
    const paridade=proximidade(perfis.map(p=>p.pares)),soma=proximidade(perfis.map(p=>p.soma));
    const repeticao=proximidade(historico.slice(0,40).slice(0,historico.length-1).map((jogo,i)=>jogo.filter(n=>conjuntos[i+1].has(n)).length));
    const maiorFrequencia=Math.max(1,...contagem),maiorBase=Math.max(...pontuacao);
    const faltam=tamanho-vistos.size;
    return jogo=>{
      const p=perfil(jogo,colunas,min);
      let frequencia=0,recencia=0,atraso=0,coocorrencia=0,faltantes=0,repetidas=0,base=0;
      for(const [i,n] of jogo.entries()){
        frequencia+=contagem[n]/maiorFrequencia;
        recencia+=1-ultima[n]/historico.length;
        atraso+=Math.min(1,ultima[n]/Math.max(1,historico.length*.25));
        faltantes+=!vistos.has(n);
        repetidas+=conjuntos[0].has(n);
        base+=pontuacao[n]/maiorBase;
        for(let j=i+1;j<jogo.length;j++)coocorrencia+=pares[n][jogo[j]]/picoPares;
      }
      const qtd=jogo.length;
      const bonus=faltam>0&&faltam<=5?Math.min(1,faltantes/Math.min(faltam,Math.ceil(qtd*.35))):0;
      const ciclo=.45*Math.max(0,1-Math.abs(faltantes-qtd*faltam/tamanho)/Math.max(1,qtd*.4))
        +.35*bonus+.20*(vistos.size?Math.min(1,(qtd-faltantes)/Math.max(1,qtd-faltantes)):1);
      const adesao=.18*frequencia/qtd+.10*recencia/qtd+.10*atraso/qtd
        +.12*(qtd>1?coocorrencia/(qtd*(qtd-1)/2):1)
        +.10*linha(p.linha)+.10*coluna(p.coluna)+.10*ciclo
        +.07*paridade(p.pares)+.06*soma(p.soma)+.07*repeticao(repetidas);
      return Math.max(1,Math.min(99,Math.round(100*(.30*base/qtd+.70*adesao))));
    };
  };
})();
