(function(){
const modosConferidor={lotofacil:'lf',megasena:'mega',quina:'quina',lotomania:'lotomania',duplasena:'dupla',diadesorte:'dia',timemania:'timemania',supersete:'super'};
const chaveLotesConferidor='thor_colar_jogos_salvos_v1';
function lotesLocaisConferidor(){
 const items=JSON.parse(localStorage.getItem(chaveLotesConferidor)||'[]');
 return Array.isArray(items)?items:[];
}
async function guardarLoteNoConferidor(lote){
 let db;
 try{
  db=await new Promise((resolve,reject)=>{
   const request=indexedDB.open('thor_jogos_mobile_v2',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('sets');
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(new Error('Banco de jogos ocupado'));
  });
 }catch(error){
  if(window.indexedDB&&error?.name!=='SecurityError')throw error;
  localStorage.setItem(chaveLotesConferidor,JSON.stringify([lote,...lotesLocaisConferidor()]));
  return;
 }
 try{
  await new Promise((resolve,reject)=>{
   const transaction=db.transaction('sets','readwrite');
   const store=transaction.objectStore('sets');
   const request=store.get('all');
   request.onsuccess=()=>{
    try{
     const items=Array.isArray(request.result)?request.result:lotesLocaisConferidor();
     store.put([lote,...items],'all');
    }catch(error){transaction.abort();reject(error);}
   };
   transaction.oncomplete=resolve;
   transaction.onabort=()=>reject(transaction.error||new Error('Não foi possível gravar os jogos'));
  });
 }finally{db.close();}
}
window.thorGuardarLoteNoConferidor=async({key,name,rows,savedAt=new Date().toISOString(),source})=>{
 const mode=modosConferidor[key];
 if(!mode||!rows.length)throw new Error('Lote sem loteria ou jogos');
 const lote={
  id:Date.now().toString(36)+'_'+Math.random().toString(36).slice(2),
  name,mode,savedAt,source,
  games:rows.map(row=>({selected:mode,nums:row.map(n=>mode==='lotomania'&&Number(n)===100?0:Number(n))}))
 };
 await guardarLoteNoConferidor(lote);
 return lote;
};
})();
