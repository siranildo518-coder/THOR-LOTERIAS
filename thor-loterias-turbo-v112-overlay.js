(function(){
  const src='./Thor-Turbo.html?thor_force_update=630';
  let layer,frame,opened=false,loaded=false;

  function show(){
    layer.style.visibility='visible';
    if(layer.parentNode!==document.documentElement)document.documentElement.appendChild(layer);
    layer.style.setProperty('width','calc(100vw - 128px)','important');
    layer.style.setProperty('max-width','none','important');
    if(matchMedia('(max-width:650px)').matches)layer.style.setProperty('width','100vw','important');
    layer.style.pointerEvents='auto';
  }

  function prepare(){
    if(layer)return;
    layer=document.createElement('div');
    layer.id='thorTurboLayer';
    layer.style.cssText='position:fixed;inset:0;z-index:2147483000;visibility:hidden;pointer-events:none;background:#f7f9fc';
    frame=document.createElement('iframe');
    frame.title='Loterias Turbo';
    frame.setAttribute('allow','fullscreen');
    frame.style.cssText='display:block;width:100%;height:100%;border:0;background:#f7f9fc';
    thorQuandoTelaPronta(frame,function(){
      loaded=true;
      if(opened)show();
    });
    frame.src=src;
    layer.appendChild(frame);
    document.body.appendChild(layer);
  }

  window.thorAbrirLoteriasTurbo=function(){
    if(opened)return;
    opened=true;
    prepare();
    if(loaded)show();
    try{history.pushState({thorTurboOverlay:true},'',location.href)}catch(_){}
  };

  window.thorRotaTurbo=function(origem){
    if(!opened||origem!==frame?.contentWindow||!history.state?.thorTurboOverlay)return null;
    return history.state.thorRotaTurbo||{thorTurboPage:'home'};
  };

  window.thorRegistrarRotaTurbo=function(origem,rota,substituir){
    const atual=window.thorRotaTurbo(origem);
    if(!atual)return false;
    if(atual.thorTurboPage!==rota.thorTurboPage||atual.name!==rota.name){
      const estado={...history.state,thorRotaTurbo:rota};
      if(substituir)history.replaceState(estado,'',location.href);
      else history.pushState(estado,'',location.href);
    }
    return true;
  };

  window.addEventListener('popstate',function(evento){
    if(evento.state?.thorTurboOverlay&&layer){
      opened=true;
      frame.contentWindow?.thorRestaurarRotaTurbo?.(evento.state.thorRotaTurbo||{thorTurboPage:'home'});
      if(loaded)show();
      return;
    }
    if(!opened)return;
    opened=false;
    layer.style.visibility='hidden';
    layer.style.pointerEvents='none';
    frame.contentWindow?.thorRestaurarRotaTurbo?.({thorTurboPage:'home'});
  });

  if(typeof thorPrepararTelaEmSegundoPlano==='function'){
    thorPrepararTelaEmSegundoPlano(prepare,150,900);
    const atalho=document.getElementById('btnLoteriasTurboBreve');
    atalho?.addEventListener('pointerdown',prepare,{once:true,passive:true});
    atalho?.addEventListener('focus',prepare,{once:true});
  }
})();
