(function () {
  'use strict';
  if(window.ThorHistorico?.guardar)return;
  var storage;
  function abrirArquivo() {
    if(!storage)storage=new Promise(resolve=>{
      try{
        var request=indexedDB.open('thor-historico-oficial',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('concursos',{keyPath:['loteria','concurso']});
        request.onsuccess=()=>resolve(request.result);
        request.onerror=request.onblocked=()=>resolve(null);
      }catch(_){resolve(null);}
    });
    return storage;
  }
  async function lerArquivo(slug,numero) {
    var db=await abrirArquivo();
    if(!db)return numero?null:[];
    return new Promise(resolve=>{
      var found=[];
      try{
        var store=db.transaction('concursos').objectStore('concursos');
        var request=numero?store.get([slug,numero]):store.openCursor(IDBKeyRange.bound([slug,1],[slug,Number.MAX_SAFE_INTEGER]),'prev');
        request.onsuccess=()=>{
          if(numero){resolve(request.result||null);return;}
          var row=request.result;
          if(!row||found.length>=100){resolve(found);return;}
          found.push(row.value);row.continue();
        };
        request.onerror=()=>resolve(numero?null:found);
      }catch(_){resolve(numero?null:found);}
    });
  }
  async function guardar(slug,bruto) {
    var row=normalizarUltimo(slug,bruto);
    if(!row)return false;
    var db=await abrirArquivo();
    if(!db)return false;
    return new Promise(resolve=>{
      try{
        var tx=db.transaction('concursos','readwrite'), store=tx.objectStore('concursos');
        var key=[slug,row.concurso], request=store.get(key);
        request.onsuccess=()=>{
          var anterior=request.result||{};
          var preenchido=Object.fromEntries(Object.entries(row).filter(([,value])=>
            value!=null&&value!==''&&(!Array.isArray(value)||value.length>0)));
          store.put({...anterior,...preenchido,loteria:slug,concurso:row.concurso});
        };
        tx.oncomplete=()=>resolve(true);
        tx.onerror=tx.onabort=()=>resolve(false);
      }catch(_){resolve(false);}
    });
  }
  var embutido;
  function baseEmbutida(){
    if(embutido===undefined){
      try{embutido=JSON.parse(document.getElementById('thorHistoricoEmbutido')?.textContent||'null');}
      catch(_){embutido=null;}
    }
    return embutido;
  }
  function lerBaseSalva(){
    try{return JSON.parse(localStorage.getItem('thor_historico_oficial_v179')||'null');}
    catch(_){return null;}
  }
  function procurar(data,slug,numero){
    return data?.loterias?.[slug]?.find(row=>Number(row.concurso)===numero)||null;
  }
  var pending = null;
  var memory = null;
  var loadedAt = 0;
  var sizes = {megasena:6,lotofacil:15,quina:5,diadesorte:7,lotomania:20,supersete:7,timemania:7,duplasena:6};
  function completarData(row, extra) {
    if(!row || !extra || Number(row.concurso)!==Number(extra.concurso))return row;
    var data=row.dataApuracao||row.data||extra.dataApuracao||extra.data||'';
    const copy={...row,data,dataColeta:row.dataColeta||extra.dataColeta,fonteData:row.fonteData||extra.fonteData};
    if(extra.corrigidoPelaCaixa===true&&Array.isArray(extra.dezenas)){
      copy.dezenas=extra.dezenas.map(Number);copy.listaDezenas=copy.dezenas.map(x=>String(x).padStart(2,'0'));copy.corrigidoPelaCaixa=true;
    }
    if(extra.numeroConcursoProximo&&(!copy.numeroConcursoProximo||copy.numeroConcursoProximo===extra.numeroConcursoProximo)){
      for(const campo of ['numeroConcursoProximo','dataProximoConcurso','valorEstimadoProximoConcurso','fontePremio','acumulado']){
        if((copy[campo]==null||(campo!=='acumulado'&&!copy[campo]))&&extra[campo]!=null)copy[campo]=extra[campo];
      }
    }
    return copy;
  }
  function valid(slug, rows) {
    if (!Array.isArray(rows)) return [];
    var seen = new Map();
    rows.forEach(function(r) {
      var n = Number(r && r.concurso), a = r && r.dezenas;
      if (!Number.isInteger(n) || n < 1 || !Array.isArray(a) || a.length !== sizes[slug] || !a.every(Number.isInteger)) return;
      seen.set(n,seen.has(n)?completarData(seen.get(n),r):r);
    });
    return [...seen.values()].sort(function(a,b){return b.concurso-a.concurso;});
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
          data.loterias[slug] = valid(slug, [latest?.[slug], ...(history?.[slug] || []), ...(saved?.loterias?.[slug] || []), ...(baseEmbutida()?.loterias?.[slug] || [])]).slice(0,100);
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
        if(baseEmbutida())return baseEmbutida();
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
    var ordenados=resultados.filter(Boolean).sort((a,b)=>b.concurso-a.concurso);
    return ordenados.slice(1).reduce(completarData,ordenados[0]||null);
  }
  function ultimoResultado(slug){
    var local=lerUltimoLocal(slug), anterior=consultas.get(slug);
    if(anterior&&Date.now()-anterior.hora<60000)return anterior.promise.then(resultado=>maisNovo([local,resultado]));
    var fontes=['servicebus3','servicebus2'];
    var promise=(async()=>{
      var base=database().then(data=>normalizarUltimo(slug,data.loterias[slug]?.[0])).catch(()=>null);
      if(navigator.onLine===false)return maisNovo([local,...(await lerArquivo(slug)).slice(0,1),await base]);
      var leituras=await Promise.all([base,...fontes.map(host=>consultarCaixa(host,slug))]);
      var atual=maisNovo([...leituras,lerUltimoLocal(slug),local]);
      if(atual&&(!leituras[0]||atual.concurso<=leituras[0].concurso)){
        var proximos=await Promise.all(fontes.map(host=>consultarCaixa(host,slug,atual.concurso+1)));
        atual=maisNovo([...proximos,atual]);
      }
      if(atual)await guardar(slug,atual);
      return atual;
    })();
    consultas.set(slug,{hora:Date.now(),promise});
    return promise;
  }
  window.ThorHistorico = {
    guardar,
    listarSalvos: slug=>sizes[slug]?lerArquivo(slug):Promise.resolve([]),
    obter: async function(slug, numero) {
      if (!sizes[slug]) return null;
      if(!numero)return ultimoResultado(slug);
      numero=Number(numero);
      if(!Number.isSafeInteger(numero)||numero<1)return null;
      var arquivo=await lerArquivo(slug,numero);
      var ultimo=lerUltimoLocal(slug);
      var candidatos=[arquivo,ultimo?.concurso===numero?ultimo:null,procurar(memory,slug,numero),procurar(lerBaseSalva(),slug,numero),procurar(baseEmbutida(),slug,numero)].map(row=>normalizarUltimo(slug,row,numero)).filter(Boolean);
      var salvo=candidatos.slice(1).reduce(completarData,candidatos[0]||null);
      if(salvo?.data)return salvo;
      try{
        var remoto=normalizarUltimo(slug,procurar(await database(),slug,numero),numero);
        var resultado=salvo?completarData(salvo,remoto):remoto;
        if(resultado?.data)void guardar(slug,resultado);
        return resultado;
      }catch(_){return salvo;}
    },
    carregar: async function (slug, quantity) {
      if (!sizes[slug]) throw Error('Loteria inválida');
      var [arquivo,data]=await Promise.all([lerArquivo(slug),database().catch(()=>null)]);
      var rows=valid(slug,[...arquivo,...(data?.loterias?.[slug]||[]),...(baseEmbutida()?.loterias?.[slug]||[])]);
      var wanted = Math.max(3, Math.min(100, Number(quantity)||10));
      if (rows.length < wanted) throw Error('Histórico insuficiente');
      var selected = rows.slice(0,wanted);
      if (selected.some(function (r,i) {return r.concurso !== selected[0].concurso-i;})) throw Error('Histórico com concursos ausentes');
      return selected;
    }
  };
})();
