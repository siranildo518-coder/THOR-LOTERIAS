(function(){
 const url='./desdobrador-pro-v388.html?thor_force_update=650';
 const style=document.createElement('style');
 style.textContent=`
.thor-enviar-desdobrador{box-sizing:border-box;width:fit-content;max-width:100%;margin:5px auto;color:#143652;font:800 11px Arial,sans-serif}
.thor-enviar-desdobrador summary,.thor-enviar-desdobrador button{box-sizing:border-box;border:1px solid #152538;border-radius:7px;background:#e5f1fa;color:#143652;padding:5px;cursor:pointer;font:inherit;text-align:center}
.thor-enviar-desdobrador[open]{padding:3px;border:1px solid #152538;border-radius:9px;background:#f3f9ff}
.thor-enviar-desdobrador button{display:block;width:100%;min-height:26px;margin:3px 0 0;white-space:normal}
.thor-enviar-desdobrador button[value=pro]{background:#163d68;color:#fff}
`;
 document.head.appendChild(style);
 window.thorEnviarDesdobrador={
  botao(loteria,fixas,falhas){
   if(!fixas.length&&!falhas.length)return '';
   return `<details class="thor-enviar-desdobrador" data-loteria="${loteria}" data-fixas="${fixas.join(',')}" data-falhas="${falhas.join(',')}"><summary>Desdobrador</summary><button type="button" value="comum">Desdobrador Comum</button><button type="button" value="pro">Desdobrador Pro</button></details>`;
  }
 };
 document.addEventListener('click',event=>{
  const button=event.target.closest('.thor-enviar-desdobrador button');
  if(!button)return;
  const menu=button.closest('details'),{loteria,fixas,falhas}=menu.dataset;
  const dezenas=value=>value?value.split(',').map(Number):[];
  const dados={type:'THOR_ENVIAR_DESDOBRADOR',loteria,fixas:dezenas(fixas),falhas:dezenas(falhas),destino:button.value};
  menu.open=false;
  if(top!==window){
   top.postMessage(dados,location.origin);
   return;
  }
  sessionStorage.setItem('thorFalhasDesdobrador',JSON.stringify(dados));
  location.assign(url);
 });
})();
