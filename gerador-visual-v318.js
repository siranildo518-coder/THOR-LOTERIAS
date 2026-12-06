(function(){
  function iniciar(){
    var head=document.querySelector('.head'),controls=document.querySelector('.controls'),out=document.getElementById('out'),status=document.getElementById('status'),go=document.getElementById('gerar'),save=document.getElementById('salvar');
    if(!head||!controls||!out||!go||window.__thorGeradorVisual)return;window.__thorGeradorVisual=true;
    head.innerHTML='<img class="thor-gerador-topo" src="./gerador-topo-v319.jpg" alt="Gerador de Palpites">';
    var baseLabel=controls.querySelector('label[for="conc"],.label'),baseInput=document.getElementById('conc');
    if(baseLabel)baseLabel.textContent='BASE DE ANÁLISE — concursos anteriores (3 a 100)';
    if(baseInput){baseInput.min='3';baseInput.max='100';if(baseInput.value==='50')baseInput.value='10'}
    var dezenas=document.createElement('div');dezenas.id='thorQtdDezenas';dezenas.innerHTML='<label class="label" for="qtdDezenas">QUANTAS DEZENAS USAR? <small>Selecione a loteria</small></label><input class="field" id="qtdDezenas" type="number" min="1" max="100" value="15" inputmode="numeric">';controls.insertBefore(dezenas,controls.firstChild);
    function atualizarLimiteDezenas(){var k=document.getElementById('lot')?.value,c=typeof cfg!=='undefined'&&cfg[k],input=document.getElementById('qtdDezenas');if(!c||!input)return;var limites={lotofacil:25,megasena:60,quina:80,lotomania:100,diadesorte:31,timemania:80,duplasena:50,supersete:7};var limite=limites[k]||(c.max-c.min+1);input.min=1;input.max=limite;input.previousElementSibling.innerHTML='QUANTAS DEZENAS USAR? <small>Digite de 1 a '+limite+'</small>';var atual=parseInt(input.value,10);if(!Number.isFinite(atual)||atual>limite)input.value=Math.min(c.qtd,limite)};document.querySelectorAll('.opt').forEach(function(b){b.addEventListener('click',function(){setTimeout(atualizarLimiteDezenas,0)})});atualizarLimiteDezenas();document.querySelectorAll('.opt').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.opt').forEach(function(x){x.classList.remove('active')});b.classList.add('active')})});
    var modes=document.createElement('div');
    modes.className='thor-mode-wrap';
    modes.innerHTML='<div class="thor-mode-title"><b>3</b> TIPO DE PALPITE</div>';
    var tipos={sequencial:'⚙ Sequencial',aleatorio:'⤨ Aleatório',equilibrado:'▥ Equilibrado',
      quentes:'🔥 Quentes',frias:'❄ Frias e atrasadas',irregulares:'📈 Irregulares',melhores:'★ Melhores opções'};
    for(var [tipo,label] of Object.entries(tipos)){
      var botao=document.createElement('button');
      botao.className='thor-mode';
      botao.type='button';
      botao.dataset.estrategia=tipo;
      botao.textContent=label;
      modes.append(botao);
    }
    function marcarTipo(tipo){
      modes.querySelectorAll('.thor-mode').forEach(function(botao){
        var ativo=botao.dataset.estrategia===tipo;
        botao.classList.toggle('active',ativo);
        botao.setAttribute('aria-pressed',String(ativo));
      });
    }
    modes.addEventListener('click',function(e){
      var botao=e.target.closest('button[data-estrategia]');
      if(botao)marcarTipo(botao.dataset.estrategia);
    });
    marcarTipo('sequencial');
    controls.after(modes);
    var title=document.createElement('div');title.className='thor-results-title';title.innerHTML='<span>★ SEUS PALPITES</span><small>GERADOS COM BASE NA ESTATÍSTICA</small>';out.before(title);
    var actions=document.createElement('div');actions.className='thor-actions';actions.innerHTML='<button class="thor-action thor-clear" type="button">🗑 LIMPAR</button>';actions.insertBefore(save,actions.lastChild);go.after(actions);
    actions.querySelector('.thor-clear').onclick=function(){out.innerHTML='';save.style.display='none';status.textContent='Palpites limpos.'};
    out.addEventListener('click',function(e){var b=e.target.closest('.copy-game');if(!b)return;var nums;try{nums=window.thorCopiarNumerosCard(b.closest('.game'))}catch(err){status.textContent='Não copiado: '+err.message;return}if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(nums).then(function(){status.textContent='Jogo copiado.'}).catch(function(){status.textContent='Falha ao copiar o jogo.'})}else{var area=document.createElement('textarea');area.value=nums;document.body.appendChild(area);area.select();var ok=document.execCommand('copy');area.remove();status.textContent=ok?'Jogo copiado.':'Falha ao copiar o jogo.'}});
    var obs=new MutationObserver(function(){out.querySelectorAll('.game').forEach(function(g){if(g.querySelector('.copy-game'))return;var b=document.createElement('button');b.className='copy-game';b.type='button';b.textContent='▣ Copiar';g.appendChild(b)})});obs.observe(out,{childList:true,subtree:true});
    var footer=document.createElement('div');footer.className='thor-footer';footer.textContent='SONHE · ANALISE · JOGUE · BOA SORTE! · V474';document.querySelector('.body').appendChild(footer);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else iniciar();
})();
