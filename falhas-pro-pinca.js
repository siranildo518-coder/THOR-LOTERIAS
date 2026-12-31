(() => {
 const app = document.querySelector('.app');
 if (!app) return;
 const root = document.documentElement;
 const body = document.body;
 const style = document.createElement('style');
 style.textContent = `
  html { touch-action: pan-x pan-y; }
  html[data-falhas-pinca] body { overflow-x: auto !important; }
  html[data-falhas-pinca] .app { zoom: var(--falhas-zoom); width: var(--falhas-width) !important; max-width: none !important; margin-inline: 0 !important; }
  html[data-falhas-pinca] .app:has(#juntarFalhas) { height: calc(100vh / var(--falhas-zoom)) !important; max-height: calc(100vh / var(--falhas-zoom)) !important; }
  .app[data-falhas-gesto] { transform-origin: top left; will-change: translate, scale; }
 `;
 document.head.append(style);

 let escala = 1;
 let largura = 0;
 let gesto = null;
 let quadro = 0;
 const distancia = ([a,b]) => Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 const centroX = ([a,b]) => (a.clientX+b.clientX)/2;

 function desenhar(){
  quadro = 0;
  if (!gesto) return;
  const {escalaFinal,rolagem} = gesto;
  gesto.escalaVisivel += (escalaFinal-gesto.escalaVisivel)*0.36;
  gesto.rolagemVisivel += (rolagem-gesto.rolagemVisivel)*0.36;
  const estabilizou = Math.abs(escalaFinal-gesto.escalaVisivel)<0.003 &&
   Math.abs(rolagem-gesto.rolagemVisivel)<0.5;
  if (estabilizou) {
   gesto.escalaVisivel = escalaFinal;
   gesto.rolagemVisivel = rolagem;
  }
  app.style.translate = (gesto.rolagemInicial-gesto.rolagemVisivel)/escala+'px';
  app.style.scale = gesto.escalaVisivel/escala;
  if (estabilizou && gesto.encerrado) finalizar();
  else if (!estabilizou) quadro = requestAnimationFrame(desenhar);
 }

 function encerrar(){
  if (!gesto) return;
  gesto.encerrado = true;
  if (!quadro) quadro = requestAnimationFrame(desenhar);
 }

 function finalizar(){
  if (!gesto) return;
  cancelAnimationFrame(quadro);
  quadro = 0;
  app.style.removeProperty('translate');
  app.style.removeProperty('scale');
  app.removeAttribute('data-falhas-gesto');
  const {escalaFinal,rolagem} = gesto;
  gesto = null;
  if (escalaFinal === escala) {
   body.scrollLeft = rolagem;
   return;
  }
  escala = escalaFinal;
  if (escala === 1) {
   body.scrollLeft = 0;
   root.removeAttribute('data-falhas-pinca');
   root.style.removeProperty('--falhas-zoom');
   root.style.removeProperty('--falhas-width');
   return;
  }
  root.style.setProperty('--falhas-zoom',escala);
  root.style.setProperty('--falhas-width',largura+'px');
  root.setAttribute('data-falhas-pinca','');
  body.scrollLeft = rolagem;
 }

 window.addEventListener('touchstart', event => {
  if (event.touches.length !== 2) return;
  if (event.cancelable) event.preventDefault();
  if (gesto) finalizar();
  if (escala === 1) largura = app.getBoundingClientRect().width;
  const rolagem = body.scrollLeft;
  gesto = {
   distancia: Math.max(1,distancia(event.touches)),
   ancora: (rolagem+centroX(event.touches))/escala,
   larguraVisivel:root.clientWidth,
   escalaFinal:escala,
   escalaVisivel:escala,
   rolagemVisivel:rolagem,
   encerrado:false,
   rolagemInicial:rolagem,
   rolagem
  };
  app.setAttribute('data-falhas-gesto','');
 }, { passive:false });

 window.addEventListener('touchmove', event => {
  if (!gesto || gesto.encerrado || event.touches.length !== 2) return;
  if (event.cancelable) event.preventDefault();
  const novaEscala = Math.max(1,Math.min(2.5,escala*Math.pow(distancia(event.touches)/gesto.distancia,0.8)));
  gesto.escalaFinal = novaEscala <= 1.025 ? 1 : novaEscala;
  const limite = Math.max(0,largura*gesto.escalaFinal-gesto.larguraVisivel);
  gesto.rolagem = Math.max(0,Math.min(limite,gesto.ancora*gesto.escalaFinal-centroX(event.touches)));
  if (!quadro) quadro = requestAnimationFrame(desenhar);
 }, { passive:false });

 window.addEventListener('touchend', event => { if (event.touches.length < 2) encerrar(); });
 window.addEventListener('touchcancel',encerrar);
})();
