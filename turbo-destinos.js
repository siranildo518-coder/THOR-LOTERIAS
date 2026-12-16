function instalarDestinosTurbo(obterGrupo) {
  const menu = document.createElement('section');
  menu.id = 'turboDestino';
  menu.hidden = true;
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Enviar dezenas');
  menu.innerHTML = '<button type="button" value="comum">Desdobrador Comum</button><button type="button" value="pro">Desdobrador Pro</button>';
  document.body.append(menu);
  let origem = null;

  function fechar(restaurarFoco = false) {
    if (!origem) return;
    origem.setAttribute('aria-expanded', 'false');
    if (restaurarFoco) origem.focus({preventScroll:true});
    origem = null;
    menu.hidden = true;
  }

  function posicionar() {
    if (!origem) return;
    const botao = origem.getBoundingClientRect();
    const caixa = menu.getBoundingClientRect();
    menu.style.left = Math.max(4, Math.min(innerWidth-caixa.width-4, botao.left+(botao.width-caixa.width)/2))+'px';
    menu.style.top = Math.max(4, Math.min(innerHeight-caixa.height-4, botao.top-caixa.height-4))+'px';
  }

  document.querySelectorAll('[data-turbo-destino]').forEach(botao => {
    botao.setAttribute('aria-controls', menu.id);
    botao.setAttribute('aria-expanded', 'false');
    botao.addEventListener('click', () => {
      if (origem === botao) { fechar(true); return; }
      fechar();
      if (!obterGrupo(botao).numeros.length) return;
      origem = botao;
      origem.setAttribute('aria-expanded', 'true');
      menu.hidden = false;
      posicionar();
      menu.firstElementChild.focus({preventScroll:true});
    });
    if (botao.tagName !== 'BUTTON') {
      botao.tabIndex = 0;
      botao.setAttribute('role', 'button');
      botao.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); botao.click(); }
      });
    }
  });

  menu.addEventListener('click', e => {
    if (!origem || !e.target.matches('button')) return;
    const grupo = obterGrupo(origem);
    fechar(true);
    if (!grupo.numeros.length) return;
    const mensagem = {type:'THOR_TURBO_DESTINO', destino:e.target.value, ...grupo};
    if (parent !== window) {
      parent.postMessage(mensagem, new URL(document.baseURI).origin);
    } else {
      sessionStorage.setItem('thorTurboDestino', JSON.stringify(mensagem));
      location.href = './Thor-Turbo.html?thor_force_update=530';
    }
  });
  document.addEventListener('click', e => {
    if (origem && !origem.contains(e.target) && !menu.contains(e.target)) fechar();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(true); });
  document.addEventListener('scroll', posicionar, true);
  window.addEventListener('resize', posicionar);
}
