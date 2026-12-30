(function(){
 const url='./desdobrador-pro-v388.html?thor_force_update=656';
 const seletor='[data-enviar-desdobrador]';
 const style=document.createElement('style');
 style.textContent=`
 [data-enviar-desdobrador]{cursor:pointer}
 [data-enviar-desdobrador]:focus-visible{outline:2px solid #2689cf;outline-offset:-2px}
 #thorDestinoResultado{position:fixed;z-index:2147483647;box-sizing:border-box;width:122px;padding:4px;border:1px solid #152538;border-radius:10px;background:#f3f9ff;box-shadow:0 3px 10px #071d3f55}
 #thorDestinoResultado button{display:block;box-sizing:border-box;width:100%;min-height:28px;margin:0;padding:4px;border:1px solid #152538;border-radius:7px;background:#e5f1fa;color:#143652;font:800 11px Arial,sans-serif;cursor:pointer}
 #thorDestinoResultado button+button{margin-top:4px}
 #thorDestinoResultado button[value=pro]{background:#163d68;color:#fff}
 `;
 document.head.appendChild(style);

 const menu=document.createElement('div');
 menu.id='thorDestinoResultado';
 menu.hidden=true;
 menu.setAttribute('role','group');
 menu.setAttribute('aria-label','Enviar dezenas');
 menu.innerHTML='<button type="button" value="comum">Desdobrador Comum</button><button type="button" value="pro">Desdobrador Pro</button>';
 let origem=null;
 const atributos=(loteria,fixas,falhas)=>fixas.length||falhas.length?{
  'data-enviar-desdobrador':'','data-loteria':loteria,'data-fixas':fixas.join(','),'data-falhas':falhas.join(','),
  role:'button',tabindex:'0','aria-expanded':'false','aria-controls':menu.id
 }:{};
 window.thorEnviarDesdobrador={
  atributos(...dados){return Object.entries(atributos(...dados)).map(([nome,valor])=>` ${nome}="${valor}"`).join('')},
  marcar(el,...dados){
   this.limpar(el);
   for(const [nome,valor] of Object.entries(atributos(...dados)))el.setAttribute(nome,valor);
  },
  limpar(el){
   if(origem===el)fechar();
   if(el.hasAttribute('data-enviar-desdobrador')){
    for(const nome of Object.keys(atributos('',[0],[])))el.removeAttribute(nome);
   }
  }
 };
 function fechar(foco=false){
  if(!origem)return;
  origem.setAttribute('aria-expanded','false');
  if(foco)origem.focus({preventScroll:true});
  origem=null;
  menu.hidden=true;
 }
 function abrir(alvo,x,y){
  if(origem===alvo){fechar(true);return}
  fechar();
  origem=alvo;
  alvo.setAttribute('aria-expanded','true');
  if(!menu.isConnected)document.body.appendChild(menu);
  menu.hidden=false;
  const {width,height}=menu.getBoundingClientRect();
  menu.style.left=Math.max(4,Math.min(innerWidth-width-4,x-width/2))+'px';
  menu.style.top=Math.max(4,Math.min(innerHeight-height-4,y+6))+'px';
  menu.firstElementChild.focus({preventScroll:true});
 }
 document.addEventListener('click',event=>{
  if(menu.contains(event.target))return;
  const alvo=event.target.closest(seletor);
  if(alvo)abrir(alvo,event.clientX,event.clientY);
  else fechar();
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&origem){event.preventDefault();fechar(true);return}
  const alvo=event.target.closest(seletor);
  if(alvo!==event.target||!['Enter',' '].includes(event.key))return;
  event.preventDefault();
  const {left,width,bottom}=alvo.getBoundingClientRect();
  abrir(alvo,left+width/2,bottom);
 });
 window.addEventListener('scroll',()=>fechar(),true);
 window.addEventListener('resize',()=>fechar());
 menu.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||!origem?.isConnected){fechar();return}
  const {loteria,fixas,falhas}=origem.dataset;
  const dezenas=value=>value?value.split(',').map(Number):[];
  const dados={type:'THOR_ENVIAR_DESDOBRADOR',loteria,fixas:dezenas(fixas),falhas:dezenas(falhas),destino:button.value,origem:location.pathname.split('/').pop()};
  fechar(true);
  if(top!==window){
   const destino=new URLSearchParams(location.search).get('fonte')==='turbo'?parent:top;
   destino.postMessage(dados,location.origin);
  }
  else{
   sessionStorage.setItem('thorFalhasDesdobrador',JSON.stringify(dados));
   location.assign(url);
  }
 });
})();
