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
 `;
 document.head.append(style);

 let escala = 1;
 let largura = 0;
 let gesto = null;
 const distancia = ([a,b]) => Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 const centroX = ([a,b]) => (a.clientX+b.clientX)/2;
 const limparGesto = () => { gesto = null; };
 window.addEventListener('touchstart', event => {
  if (event.touches.length !== 2) return;
  if (event.cancelable) event.preventDefault();
  if (escala === 1) largura = app.getBoundingClientRect().width;
  gesto = {
   distancia: Math.max(1,distancia(event.touches)),
   escala,
   ancora: (body.scrollLeft+centroX(event.touches))/escala
  };
 }, { passive:false });

 window.addEventListener('touchmove', event => {
  if (!gesto || event.touches.length !== 2) return;
  if (event.cancelable) event.preventDefault();
  escala = Math.max(1,Math.min(2.5,gesto.escala*distancia(event.touches)/gesto.distancia));
  if (escala <= 1.025) {
   escala = 1;
   body.scrollLeft = 0;
   root.removeAttribute('data-falhas-pinca');
   root.style.removeProperty('--falhas-zoom');
   root.style.removeProperty('--falhas-width');
   return;
  }
  root.style.setProperty('--falhas-zoom',escala);
  root.style.setProperty('--falhas-width',largura+'px');
  root.setAttribute('data-falhas-pinca','');
  body.scrollLeft = gesto.ancora*escala-centroX(event.touches);
 }, { passive:false });

 window.addEventListener('touchend',limparGesto);
 window.addEventListener('touchcancel',limparGesto);
})();
