function thorEnviarGrupoFalhas(nums,destino='comum'){
 const turbo=document.documentElement.hasAttribute('data-falhas-turbo');
 const numeros=[...new Set(nums.map(n=>key==='lotomania'&&n===100?0:n))];
 const payload={type:turbo?'THOR_TURBO_DESTINO':'THOR_FALHAS_PRO_PLAY',loteria:key,numeros,destino,origem:'falhas-pro'};
 if(turbo&&parent===window){
  sessionStorage.setItem('thorTurboDestino',JSON.stringify(payload));
  location.href='./Thor-Turbo.html?thor_force_update=682';
  return;
 }
 if(window.parent!==window){window.parent.postMessage(payload,new URL(document.baseURI).origin);return;}
 if(key!=='timemania'){
  sessionStorage.setItem('thorFalhasDesdobrador',JSON.stringify(payload));
  location.href='./desdobrador-pro-v388.html?thor_force_update=656';
 }else{
  sessionStorage.setItem('thorFalhasProPlay',JSON.stringify(payload));
  location.href='./index.html?thor_force_update=515';
 }
}
(function(){
 const menu=document.getElementById('falhasDestino');
 const juntar=document.getElementById('juntarFalhas');
 const opcoes=[...juntar.querySelectorAll('[data-juntar]')];
 const ok=document.getElementById('juntarFalhasOk');
 const cards=[...document.querySelectorAll('.card > .body.balls')].map(body=>body.parentElement);
 const escolhidos=new Map();
 const dezenasDoCard=card=>[...card.querySelectorAll('.body .ball')]
  .map(ball=>Number(ball.dataset.n??ball.textContent.trim())).filter(Number.isInteger);
 let origem=null,numeros=[],quantidade=0;
 function atualizarSelecao(){
  opcoes.forEach(opcao=>opcao.setAttribute('aria-pressed',String(Number(opcao.dataset.juntar)===quantidade)));
  cards.forEach(card=>{
   if(quantidade)card.setAttribute('aria-pressed',String(escolhidos.has(card)));
   else card.removeAttribute('aria-pressed');
  });
  ok.disabled=!quantidade||escolhidos.size!==quantidade;
 }
 function limparSelecao(){
  fechar();
  escolhidos.clear();
  atualizarSelecao();
 }
 opcoes.forEach(opcao=>opcao.addEventListener('click',()=>{
  const novaQuantidade=Number(opcao.dataset.juntar);
  quantidade=quantidade===novaQuantidade?0:novaQuantidade;
  limparSelecao();
 }));
 ok.addEventListener('click',()=>{
  if(ok.disabled)return;
  const uniao=[...new Set([...escolhidos.values()].flat())].sort((a,b)=>a-b);
  abrir(ok,uniao);
 });
 document.getElementById('calc').addEventListener('click',limparSelecao);
 document.querySelectorAll('.lot').forEach(botao=>botao.addEventListener('click',limparSelecao));
 function fechar(devolverFoco=false){
  if(!origem)return;
  origem.setAttribute('aria-expanded','false');
  if(devolverFoco)origem.focus({preventScroll:true});
  origem=null;
  menu.hidden=true;
 }
 function posicionar(){
  if(!origem)return;
  const card=origem.getBoundingClientRect();
  const {width,height}=menu.getBoundingClientRect();
  const left=card.left+(card.width-width)/2;
  menu.style.left=Math.max(4,Math.min(innerWidth-width-4,left))+'px';
  menu.style.top=Math.max(4,Math.min(innerHeight-height-4,card.top-height-4))+'px';
 }
 function abrir(card,dezenas){
  if(origem===card){fechar(true);return;}
  fechar();
  numeros=dezenas;
  if(!numeros.length){toast('Atualize e calcule as falhas primeiro.');return;}
  const pro=menu.querySelector('[value=pro]');
  pro.disabled=key==='timemania';
  pro.title=pro.disabled?'Indisponível para Timemania':'';
  origem=card;
  card.setAttribute('aria-expanded','true');
  menu.hidden=false;
  posicionar();
  menu.querySelector('button').focus({preventScroll:true});
 }
 function acionarCard(card){
  const dezenas=dezenasDoCard(card);
  if(!quantidade){abrir(card,dezenas);return;}
  if(!dezenas.length){toast('Atualize e calcule as falhas primeiro.');return;}
  fechar();
  if(escolhidos.has(card))escolhidos.delete(card);
  else if(escolhidos.size<quantidade)escolhidos.set(card,dezenas);
  else{toast('Desmarque um grupo para escolher outro.');return;}
  atualizarSelecao();
 }
 cards.forEach(card=>{
  card.setAttribute('role','button');
  card.setAttribute('aria-controls',menu.id);
  card.setAttribute('aria-expanded','false');
  card.tabIndex=0;
  card.addEventListener('click',()=>acionarCard(card));
  card.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();acionarCard(card);}
  });
 });
 menu.querySelectorAll('button').forEach(botao=>botao.addEventListener('click',()=>{
  fechar();
  thorEnviarGrupoFalhas(numeros,botao.value);
 }));
 document.addEventListener('click',e=>{
  if(origem&&!origem.contains(e.target)&&!menu.contains(e.target))fechar();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&origem){e.preventDefault();fechar(true);}});
 window.addEventListener('resize',posicionar);
 document.addEventListener('scroll',posicionar,true);
})();
