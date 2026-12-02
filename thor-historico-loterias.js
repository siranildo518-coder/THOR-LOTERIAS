(function () {
  'use strict';
  var pending = null;
  var memory = null;
  var loadedAt = 0;
  var sizes = {megasena:6,lotofacil:15,quina:5,diadesorte:7,lotomania:20,supersete:7,timemania:7,duplasena:6};
  function valid(slug, rows) {
    if (!Array.isArray(rows)) return [];
    var seen = new Set();
    return rows.filter(function (r) {
      var n = Number(r && r.concurso);
      var a = r && r.dezenas;
      if (!Number.isInteger(n) || n < 1 || seen.has(n) || !Array.isArray(a) || a.length !== sizes[slug] || !a.every(Number.isInteger)) return false;
      seen.add(n);
      return true;
    }).sort(function (a,b) {return b.concurso-a.concurso;});
  }
  async function database() {
    if (memory && Date.now()-loadedAt < 60000) return memory;
    if (pending) return pending;
    pending = (async function () {
      var controller = new AbortController();
      var timeout = setTimeout(function () {controller.abort();}, 12000);
      try {
        async function read(path) {
          var response = await fetch('./'+path+'?_thor='+Date.now(), {cache:'no-store',signal:controller.signal});
          if (!response.ok) throw Error('Base indisponível');
          return response.json();
        }
        var sources = await Promise.allSettled([read('historico-loterias.json'), read('resultados-atualizados.json')]);
        var history = sources[0].value?.loterias;
        var latest = sources[1].value?.resultados;
        if (!history && !latest) throw Error('Base indisponível');
        var saved = memory;
        if (!saved) {
          try {saved = JSON.parse(localStorage.getItem('thor_historico_oficial_v179'));} catch (_) {}
        }
        var data = {loterias:{}};
        Object.keys(sizes).forEach(function(slug) {
          data.loterias[slug] = valid(slug, [latest?.[slug], ...(history?.[slug] || []), ...(saved?.loterias?.[slug] || [])]).slice(0,100);
        });
        memory = data;
        loadedAt = Date.now();
        try {localStorage.setItem('thor_historico_oficial_v179', JSON.stringify(data));} catch (_) {}
        return data;
      } catch (error) {
        if (memory) return memory;
        try {
          var saved = JSON.parse(localStorage.getItem('thor_historico_oficial_v179') || 'null');
          if (saved && saved.loterias) return saved;
        } catch (_) {}
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    })();
    try {return await pending;} finally {pending = null;}
  }
  var limites = {megasena:60,lotofacil:25,quina:80,diadesorte:31,lotomania:99,supersete:9,timemania:80,duplasena:50};
  var slugsHome = {megasena:'mega-sena',diadesorte:'dia-de-sorte',duplasena:'dupla-sena',supersete:'super-sete'};
  var consultas = new Map();
  function normalizarUltimo(slug, bruto, esperado) {
    if (!bruto) return null;
    var concurso=Number(bruto.numero||bruto.concurso);
    var raw=bruto.listaDezenas||bruto.dezenas;
    if (!Number.isInteger(concurso)||concurso<1||(esperado&&concurso!==esperado)||!Array.isArray(raw))return null;
    var dezenas=raw.map(n=>String(n).trim()===''?NaN:Number(n));
    var min=slug==='lotomania'||slug==='supersete'?0:1;
    if(dezenas.length!==sizes[slug]||dezenas.some(n=>!Number.isInteger(n)||n<min||n>limites[slug])||(slug!=='supersete'&&new Set(dezenas).size!==dezenas.length))return null;
    return {...bruto,concurso,dezenas,data:bruto.dataApuracao||bruto.data||'',dezenasSegundoSorteio:bruto.listaDezenasSegundoSorteio||bruto.dezenasSegundoSorteio||[]};
  }
  async function consultarCaixa(host,slug,numero) {
    var controller=new AbortController();
    var timeout=setTimeout(()=>controller.abort(),2200);
    try{
      var resposta=await fetch('https://'+host+'.caixa.gov.br/portaldeloterias/api/'+slug+(numero?'/'+numero:'')+'?_thor='+Date.now(),{cache:'no-store',signal:controller.signal});
      return resposta.ok?normalizarUltimo(slug,await resposta.json(),numero):null;
    }catch(_){return null}
    finally{clearTimeout(timeout)}
  }
  function lerUltimoLocal(slug){
    try{return normalizarUltimo(slug,JSON.parse(localStorage.getItem('thor_home_resultado_'+(slugsHome[slug]||slug))))}catch(_){return null}
  }
  function maisNovo(resultados) {
    return resultados.filter(Boolean).sort((a,b)=>b.concurso-a.concurso)[0]||null;
  }
  function ultimoResultado(slug){
    var local=lerUltimoLocal(slug), anterior=consultas.get(slug);
    if(anterior&&Date.now()-anterior.hora<60000)return anterior.promise.then(resultado=>maisNovo([local,resultado]));
    var fontes=['servicebus3','servicebus2'];
    var promise=(async()=>{
      var base=database().then(data=>normalizarUltimo(slug,data.loterias[slug]?.[0])).catch(()=>null);
      if(navigator.onLine===false)return maisNovo([local,await base]);
      var leituras=await Promise.all([base,...fontes.map(host=>consultarCaixa(host,slug))]);
      var atual=maisNovo([...leituras,lerUltimoLocal(slug),local]);
      if(atual&&(!leituras[0]||atual.concurso<=leituras[0].concurso)){
        var proximos=await Promise.all(fontes.map(host=>consultarCaixa(host,slug,atual.concurso+1)));
        atual=maisNovo([...proximos,atual]);
      }
      return atual;
    })();
    consultas.set(slug,{hora:Date.now(),promise});
    return promise;
  }
  window.ThorHistorico = {
    obter: async function(slug, numero) {
      if (!sizes[slug]) return null;
      if(!numero)return ultimoResultado(slug);
      var data = await database();
      return valid(slug, data.loterias[slug]).find(r => r.concurso === Number(numero));
    },
    carregar: async function (slug, quantity) {
      if (!sizes[slug]) throw Error('Loteria inválida');
      var data = await database();
      var rows = valid(slug, data.loterias[slug]);
      var wanted = Math.max(3, Math.min(100, Number(quantity)||10));
      if (rows.length < wanted) throw Error('Histórico insuficiente');
      var selected = rows.slice(0,wanted);
      if (selected.some(function (r,i) {return r.concurso !== selected[0].concurso-i;})) throw Error('Histórico com concursos ausentes');
      return selected;
    }
  };
})();
