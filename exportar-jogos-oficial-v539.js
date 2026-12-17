// THOR_FECHAMENTO_ACOES_BUILD_539
(function(){
  'use strict';
  if(window.__thorExportarJogosC4)return;
  window.__thorExportarJogosC4=true;

  function jogosDaTela(){
    if(typeof geradorUltimoJogosCtx!=='undefined'&&geradorUltimoJogosCtx?.jogos){
      return geradorUltimoJogosCtx.jogos.map(jogo=>jogo.map(n=>String(n).padStart(2,'0')).join(' '));
    }
    var painel=document.getElementById('geradorFiltroTabPanelJogos')||document;
    return Array.from(painel.querySelectorAll('.gerador-jogo-row')).map(function(linha){
      return Array.from(linha.querySelectorAll('.gerador-jogo-ball')).map(function(bola){
        var n=parseInt((bola.textContent||'').replace(/\D/g,''),10);
        return Number.isFinite(n)?String(n).padStart(2,'0'):'';
      }).filter(Boolean).join(' ');
    }).filter(Boolean);
  }

  function titulo(){
    var el=document.getElementById('geradorFiltroTitulo');
    return ((el&&el.textContent)||'Jogos THOR LOTERIAS').trim();
  }

  function avisar(msg){
    var antigo=document.getElementById('thorExportarAvisoC4');
    if(antigo)antigo.remove();
    var aviso=document.createElement('div');
    aviso.id='thorExportarAvisoC4';
    aviso.textContent=msg;
    aviso.style.cssText='position:fixed;left:50%;bottom:78px;transform:translateX(-50%);z-index:100700;background:#071a30;color:#fff;border:1px solid #31a8ff;border-radius:9px;padding:10px 14px;font:700 12px Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45);max-width:88%;text-align:center';
    document.body.appendChild(aviso);
    setTimeout(function(){aviso.remove()},2400);
  }

  function textoJogos(){
    var jogos=jogosDaTela();
    if(!jogos.length){avisar('Gere os jogos primeiro.');return null}
    return {jogos:jogos,texto:jogos.join('\n')};
  }

  async function copiarJogos(){
    var dados=textoJogos();if(!dados)return;
    var texto=titulo()+'\n\n'+dados.texto;
    var ok=false;
    try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(texto);ok=true}}catch(_){}
    if(!ok){
      var area=document.createElement('textarea');area.value=texto;area.setAttribute('readonly','');
      area.style.position='fixed';area.style.left='-9999px';document.body.appendChild(area);area.select();
      try{ok=document.execCommand('copy')}catch(_){}area.remove();
    }
    avisar(ok?'Copiado':'Não foi possível copiar os jogos.');
    fecharMenu();
  }

  function fecharMenu(){
    var menu=document.getElementById('thorExportarMenuC4');
    if(menu)menu.style.display='none';
  }

  function montar(){
    var salvar=document.getElementById('gfcSalvarJogosTopo');
    if(!salvar||document.getElementById('thorExportarJogosC4'))return false;
    var linha=document.getElementById('geradorFiltroTabs');
    var salvos=document.getElementById('geradorFiltroTabJogos');
    if(!linha||!salvos)return false;
    var antigo=salvar.parentElement;
    linha.insertBefore(salvar,salvos);
    if(antigo!==linha&&!antigo.children.length)antigo.remove();
    var css=document.createElement('style');
    css.id='thorFechamentoAcoesV539';
    css.textContent=`
html body #overlayGeradorFiltro #geradorFiltroTabs{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:5px!important;position:relative!important;width:100%!important;box-sizing:border-box!important;margin:8px 0 14px!important;overflow:visible!important}
html body #overlayGeradorFiltro #geradorFiltroTabs > button{min-width:0!important;width:100%!important;height:40px!important;min-height:40px!important;box-sizing:border-box!important;padding:3px 2px!important;font:700 clamp(9px,2.65vw,12px)/1.1 Arial,sans-serif!important;white-space:normal!important;overflow-wrap:normal!important;display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;border-radius:8px!important;box-shadow:inset 0 1px 2px #fff9,0 2px 3px #0004!important}
html body #overlayGeradorFiltro #geradorFiltroTabs > #geradorFiltroTabConfig{background:linear-gradient(#fff0a4,#eab923)!important;border:2px solid #292822!important;color:#24221c!important}
html body #overlayGeradorFiltro #geradorFiltroTabs > #gfcSalvarJogosTopo{background:linear-gradient(#24974d,#075c30)!important;border:2px solid #557a3b!important;color:#fff!important}
html body #overlayGeradorFiltro #geradorFiltroTabs > #thorExportarJogosC4{background:linear-gradient(#e94848,#a70e19)!important;border:2px solid #ae3036!important;color:#fff!important}
html body #overlayGeradorFiltro #geradorFiltroTabs > #geradorFiltroTabJogos{background:linear-gradient(#316f9f,#113e68)!important;border:2px solid #7793a7!important;color:#fff!important}
`;
    document.head.appendChild(css);

    var exportar=document.createElement('button');
    exportar.type='button';exportar.id='thorExportarJogosC4';exportar.textContent='Exportar jogos';
    exportar.style.cssText='display:block;flex:1;width:auto;padding:9px;border-radius:8px;border:1.5px solid #2ca7ff;background:linear-gradient(#36a9ff,#1476d4 48%,#07509e);color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:11px;cursor:pointer;box-shadow:inset 0 2px 2px rgba(255,255,255,.38),inset 0 -3px 4px rgba(0,0,0,.28)';
    linha.insertBefore(exportar,salvos);

    var menu=document.createElement('div');menu.id='thorExportarMenuC4';
    menu.style.cssText='display:none;position:absolute;z-index:10020;right:0;top:44px;width:50%;min-width:160px;background:linear-gradient(180deg,#14334f,#071a30);border:1.5px solid #7c3aed;border-radius:10px;overflow:hidden;box-shadow:0 7px 18px rgba(0,0,0,.55)';
    menu.innerHTML='<button type="button" id="thorCopiarJogosC7" style="width:100%;padding:13px 10px;border:0;background:transparent;color:#fff;text-align:center;font:700 12px Arial,sans-serif;">▣ Copiar jogos</button>';
    linha.appendChild(menu);

    exportar.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();menu.style.display=menu.style.display==='block'?'none':'block'});
    menu.querySelector('#thorCopiarJogosC7').addEventListener('click',copiarJogos);
    document.addEventListener('click',function(e){if(!linha.contains(e.target))fecharMenu()});
    return true;
  }

  if(!montar()){
    var tentativas=0,timer=setInterval(function(){if(montar()||++tentativas>80)clearInterval(timer)},250);
  }
})();