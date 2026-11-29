(function(){
  const src='./Thor-Turbo.html?v=thor-turbo-v423';
  let layer,frame,opened=false,loaded=false;

  function show(){
    layer.style.visibility='visible';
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

  window.addEventListener('popstate',function(){
    if(!opened)return;
    opened=false;
    layer.style.visibility='hidden';
    layer.style.pointerEvents='none';
  });

  if(typeof thorPrepararTelaEmSegundoPlano==='function'){
    thorPrepararTelaEmSegundoPlano(prepare,2800);
  }
})();
