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
  const deslocamento = (gesto.rolagemInicial-gesto.rolagem)/escala;
  app.style.translate = deslocamento+'px';
  app.style.scale = gesto.escalaFinal/escala;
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
  if (escala === 1) largura = app.getBoundingClientRect().width;
  const rolagem = body.scrollLeft;
  gesto = {
   distancia: Math.max(1,distancia(event.touches)),
   ancora: (rolagem+centroX(event.touches))/escala,
   larguraVisivel:root.clientWidth,
   escalaFinal:escala,
   rolagemInicial:rolagem,
   rolagem
  };
  app.setAttribute('data-falhas-gesto','');
 }, { passive:false });

 window.addEventListener('touchmove', event => {
  if (!gesto || event.touches.length !== 2) return;
  if (event.cancelable) event.preventDefault();
  const novaEscala = Math.max(1,Math.min(2.5,escala*distancia(event.touches)/gesto.distancia));
  gesto.escalaFinal = novaEscala <= 1.025 ? 1 : novaEscala;
  const limite = Math.max(0,largura*gesto.escalaFinal-gesto.larguraVisivel);
  gesto.rolagem = Math.max(0,Math.min(limite,gesto.ancora*gesto.escalaFinal-centroX(event.touches)));
  if (!quadro) quadro = requestAnimationFrame(desenhar);
 }, { passive:false });

 window.addEventListener('touchend', event => { if (event.touches.length < 2) finalizar(); });
 window.addEventListener('touchcancel',finalizar);
})();
