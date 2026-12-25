(function(){
  const src='./Thor-Turbo.html?thor_force_update=631';
  let layer,frame,opened=false,loaded=false;

  const mobile=()=>matchMedia('(max-width:650px)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const key='thorDesktopGlobal609:frame:Loterias Turbo';
  const defaults={w:100,h:100,mh:100,mw:100,f:100,b:100};
  let sizes={...defaults};
  function read(){try{sizes={...defaults,...JSON.parse(localStorage.getItem(key)||'{}')}}catch(_){}}
  function fit(){
    if(!layer||!opened)return;
    const base=mobile()?innerWidth:Math.max(320,innerWidth-252);
    const w=mobile()?innerWidth:Math.min(innerWidth-128,base*sizes.w/100);
    layer.style.cssText='position:fixed;inset:0;z-index:2147483000;visibility:visible;pointer-events:auto;background:#10141c;display:flex;justify-content:center;align-items:flex-start;overflow:hidden';
    frame.style.cssText='display:block;border:0;background:#fff0bf;flex:none;width:'+w+'px!important;height:'+(mobile()?innerHeight:innerHeight/sizes.h*100)+'px!important;max-width:none!important;transform:scaleY('+(mobile()?1:sizes.h/100)+');transform-origin:top center';
    try{const d=frame.contentDocument;let st=d.getElementById('thorTurboSizes631');if(!st){st=d.createElement('style');st.id='thorTurboSizes631';d.head.append(st)}
    st.textContent='.lottery-tabs button{min-width:'+Math.round(68*sizes.mw/100)+'px!important;height:'+Math.round(27*sizes.mh/100)+'px!important;font-size:'+11*sizes.f/100+'px!important}.feature{min-height:'+Math.round(52*sizes.b/100)+'px!important;height:auto!important}.feature b{font-size:'+14*sizes.f/100+'px!important}.feature small{font-size:'+11*sizes.f/100+'px!important}';
    }catch(_){}
    const bar=document.getElementById('thorGlobal609');if(bar)for(const k of Object.keys(defaults)){const n=bar.querySelector('[data-v="'+k+'"]');if(n)n.textContent=sizes[k]+'%'}
  }
  document.addEventListener('click',e=>{
    if(!opened||mobile())return;
    const b=e.target.closest('#thorGlobal609 button');if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(b.dataset.reset)sizes={...defaults};else if(b.dataset.a in defaults){const k=b.dataset.a;sizes[k]=Math.max(40,Math.min(160,Number(sizes[k])+Number(b.dataset.d)))}
    try{localStorage.setItem(key,JSON.stringify(sizes))}catch(_){}fit();
  },true);
  window.addEventListener('resize',fit);
  function show(){
    if(layer.parentNode!==document.documentElement)document.documentElement.appendChild(layer);
    read();fit();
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
