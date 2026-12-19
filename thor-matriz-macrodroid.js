/* THOR V549 — fonte adicional de resultados oficiais, nunca Loterias Turbo. */
(function () {
  'use strict';
  if (window.ThorMatriz) return;
  // Reutiliza uma única leitura da matriz nas abas integradas da Home.
  let parentMatrix=null;
  try { if(window.parent!==window && window.parent.ThorMatriz) parentMatrix=window.parent.ThorMatriz; }catch(_){}
  const nativeFetch = window.fetch.bind(window);
  const endpoint = 'https://raw.githubusercontent.com/siranildo518-coder/Matriz-Tor-Loterias/main/resultados.json';
  const modalidades = {lotofacil:['LF',15,1,25], megasena:['MS',6,1,60], quina:['QN',5,1,80], lotomania:['LM',20,0,99], diadesorte:['DI',7,1,31]};
  const fonte = 'Matriz MacroDroid';
  let memory = null, loadedAt = 0, pending = null;
  function parse(raw) {
    const loterias = {};
    for (const [slug,[key,count,min,max]] of Object.entries(modalidades)) {
      const rows = [];
      for (const [id,item] of Object.entries(raw?.[key] || {})) {
        const concurso = Number(id);
        const a = item?.dezenas;
        if (!/^\d+$/.test(id) || !Number.isSafeInteger(concurso) || concurso < 1 || !Array.isArray(a) || a.length !== count) continue;
        if (a.some(x => !/^\d{1,2}$/.test(String(x).trim()))) continue;
        const dezenas = a.map(Number);
        if (new Set(dezenas).size !== count || dezenas.some(x => !Number.isInteger(x) || x < min || x > max)) continue;
        const row = {concurso, dezenas, fonte};
        // A matriz pode não fornecer data, prêmio ou mês da sorte. Nunca inventar.
        if (typeof item.data === 'string' && item.data.trim()) row.data = item.data;
        if (typeof item.dataApuracao === 'string' && item.dataApuracao.trim()) row.data = item.dataApuracao;
        if (typeof item.dataColeta === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(item.dataColeta)) row.dataColeta = item.dataColeta;
        if (typeof item.fonteData === 'string' && item.fonteData.trim()) row.fonteData = item.fonteData;
        if (typeof item.mesSorte === 'string' && item.mesSorte.trim()) row.mesSorte = item.mesSorte;
        if(Number(item.numeroConcursoProximo)>concurso){
          row.numeroConcursoProximo=Number(item.numeroConcursoProximo);
          if(/^\d{2}\/\d{2}\/\d{4}$/.test(item.dataProximoConcurso||''))row.dataProximoConcurso=item.dataProximoConcurso;
          if(Number(item.valorEstimadoProximoConcurso)>0){row.valorEstimadoProximoConcurso=Number(item.valorEstimadoProximoConcurso);row.fontePremio=item.fontePremio;}
          if(typeof item.acumulado==='boolean')row.acumulado=item.acumulado;
        }
        if(item.corrigidoPelaCaixa===true)row.corrigidoPelaCaixa=true;
        rows.push(row);
      }
      loterias[slug] = rows.sort((a,b)=>b.concurso-a.concurso);
    }
    return loterias;
  }
  function history() {
    if (parentMatrix) return parentMatrix.history();
    if (memory && Date.now()-loadedAt < 45000) return Promise.resolve(memory);
    if (pending) return pending;
    if (navigator.onLine === false) return Promise.resolve(memory || {});
    pending = (async () => {
      const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),2200);
      try {
        const r = await nativeFetch(endpoint+'?_thor='+Date.now(), {cache:'no-store',signal:controller.signal,headers:{Accept:'application/json'}});
        if (!r.ok) throw Error('Matriz indisponível');
        const data=parse(await r.json());
        if (!Object.values(data).some(rows=>rows.length)) throw Error('Matriz vazia');
        memory=data; loadedAt=Date.now();
        return memory;
      } catch (_) { return memory || {}; }
      finally { clearTimeout(timer); pending=null; }
    })();
    return pending;
  }
  const number = row => Number(row?.numero || row?.concurso || row?.numeroConcurso || 0);
  function validRemote(row,slug,id) {
    const [,count,min,max] = modalidades[slug];
    const a = row?.listaDezenas || row?.dezenas || row?.numeros;
    return Number.isSafeInteger(number(row)) && number(row)>0 && (!id||number(row)===id) &&
      Array.isArray(a) && a.length===count && a.every(x=>/^\d{1,2}$/.test(String(x).trim())&&Number(x)>=min&&Number(x)<=max) &&
      new Set(a.map(Number)).size===count;
  }
  // Metadados de data só podem ser combinados entre registros do MESMO concurso.
  function completarData(destino,origem) {
    if (!destino || !origem || number(destino)!==number(origem)) return destino;
    const copy={...destino};
    const data=origem.dataApuracao||origem.data;
    if (!(copy.dataApuracao||copy.data) && data) {
      copy.data=data; copy.dataApuracao=data;
      if(origem.fonteData)copy.fonteData=origem.fonteData;
    }
    if(!copy.dataColeta&&origem.dataColeta)copy.dataColeta=origem.dataColeta;
    const prox=Number(origem.numeroConcursoProximo||origem.proximoConcurso||0);
    const atual=Number(copy.numeroConcursoProximo||copy.proximoConcurso||0);
    if(prox>number(copy)&&(!atual||atual===prox)){
      copy.numeroConcursoProximo=prox;
      if(!(copy.dataProximoConcurso||copy.dataProxConcurso)&&origem.dataProximoConcurso)copy.dataProximoConcurso=origem.dataProximoConcurso;
      if(!(Number(copy.valorEstimadoProximoConcurso||copy.acumuladaProxConcurso)>0)&&Number(origem.valorEstimadoProximoConcurso)>0){
        copy.valorEstimadoProximoConcurso=origem.valorEstimadoProximoConcurso;
        copy.fontePremio=origem.fontePremio;
      }
      if(copy.acumulado==null&&copy.acumulou==null&&typeof origem.acumulado==='boolean')copy.acumulado=origem.acumulado;
    }
    if(origem.corrigidoPelaCaixa===true&&Array.isArray(origem.dezenas)){
      copy.dezenas=origem.dezenas.map(Number);
      copy.listaDezenas=copy.dezenas.map(x=>String(x).padStart(2,'0'));
      copy.corrigidoPelaCaixa=true;
    }
    return copy;
  }
  function apiRow(row) {
    return {...row, numero:row.concurso, listaDezenas:row.dezenas.map(x=>String(x).padStart(2,'0')), dataApuracao:row.data||'', nomeTimeCoracaoMesSorte:row.mesSorte};
  }
  function jsonResponse(data) {
    return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json; charset=utf-8'}});
  }
  function classify(input,init) {
    try {
      if ((init?.method || input?.method || 'GET').toUpperCase() !== 'GET') return null;
      const baseURL=new URL(document.baseURI);
      const u=new URL(typeof input==='string'||input instanceof URL?input:input.url,baseURL);
      if (u.protocol!=='https:' && u.protocol!=='http:') return null;
      if ((u.origin===baseURL.origin && /\/(?:resultados-atualizados|historico-loterias)\.json$/.test(u.pathname)) ||
          (u.hostname==='raw.githubusercontent.com' && /^\/siranildo518-coder\/THOR-LOTERIAS\/main\/(?:resultados-atualizados|historico-loterias)\.json$/i.test(u.pathname))) {
        return {base:u.pathname.endsWith('/historico-loterias.json')?'history':'latest'};
      }
      let path;
      if (['servicebus2.caixa.gov.br','servicebus3.caixa.gov.br'].includes(u.hostname)) path=u.pathname.match(/^\/portaldeloterias\/api\/([^/]+)(?:\/([^/]+))?\/?$/);
      else if (['loteriascaixa-api.herokuapp.com','loterias-gutotech.herokuapp.com','loterias-caixa-gov.herokuapp.com'].includes(u.hostname)) path=u.pathname.match(/^\/api\/([^/]+)(?:\/([^/]+))?\/?$/);
      else if(u.hostname==='api.guidi.dev.br') path=u.pathname.match(/^\/loteria\/([^/]+)(?:\/([^/]+))?\/?$/);
      if (!path) return null;
      const slug=path[1].toLowerCase().replace(/-/g,'');
      if (!modalidades[slug]) return null;
      const id=path[2] && !['latest','ultimo'].includes(path[2]) ? Number(path[2]) : 0;
      if (path[2] && !['latest','ultimo'].includes(path[2]) && (!/^\d+$/.test(path[2])||!Number.isSafeInteger(id)||id<1)) return null;
      return {slug,id};
    }catch(_){return null;}
  }
  function mergeBase(base,matrix,kind) {
    if(!base || typeof base!=='object')return base;
    if(kind==='latest'){
      const resultados={...base.resultados};
      for(const [slug,rows] of Object.entries(matrix)){
        const row=rows[0], anterior=resultados[slug];
        if(row && row.concurso>number(anterior)) resultados[slug]=row;
        else if(row && row.concurso===number(anterior)) resultados[slug]=completarData(anterior,row);
      }
      return {...base,resultados};
    }
    const loterias={...base.loterias};
    for(const [slug,rows] of Object.entries(matrix)){
      const indexed=new Map(rows.map(r=>[r.concurso,r]));
      for(const row of loterias[slug]||[]) indexed.set(number(row),completarData(row,indexed.get(number(row))));
      loterias[slug]=[...indexed.values()].sort((a,b)=>number(b)-number(a)).slice(0,100);
    }
    return {...base,loterias};
  }
  async function sourceFetch(input,init) {
    const target=classify(input,init);
    if(!target)return nativeFetch(input,init);
    const signal=init?.signal || input?.signal;
    if(signal?.aborted) return nativeFetch(input,init);
    // Consultas em paralelo; o JSON da matriz é compartilhado entre todas as chamadas.
    const remote=nativeFetch(input,init).then(async r=>{
      let body=null;
      if(r.ok)try{body=await r.clone().json()}catch(_){}
      return {r,body};
    }).catch(error=>({error}));
    const matrix=await history();
    const candidate=target.slug?(target.id?matrix[target.slug]?.find(x=>x.concurso===target.id):matrix[target.slug]?.[0]):null;
    const canHelp=target.base?Object.values(matrix).some(rows=>rows.length):Boolean(candidate);
    // Se a matriz não tem o concurso, a consulta normal segue intacta.
    let result;
    if(canHelp){
      let timer;
      try{ result=await Promise.race([remote,new Promise(resolve=>{timer=setTimeout(()=>resolve({}),2300)})]); }
      finally{clearTimeout(timer);}
    }else result=await remote;
    if(signal?.aborted)throw new DOMException('Consulta cancelada','AbortError');
    if(target.base && result.body) return jsonResponse(mergeBase(result.body,matrix,target.base));
    if(candidate && (!validRemote(result.body,target.slug,target.id) || number(result.body)<candidate.concurso))return jsonResponse(apiRow(candidate));
    if(candidate && validRemote(result.body,target.slug,target.id) && number(result.body)===candidate.concurso) return jsonResponse(completarData(result.body,candidate));
    if(result.r)return result.r;
    if(result.error)throw result.error;
    const original=await remote;
    if(original.r)return original.r;
    throw original.error||Error('Fonte indisponível');
  }
  window.ThorMatriz={history,parse,mergeBase,fetch:sourceFetch,endpoint};
  window.fetch=sourceFetch;
})();