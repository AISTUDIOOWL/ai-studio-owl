import {requestSiteRecipe} from './site-ai.js';
const profiles={GAME:{triangles:30000,texture:'2K'},PREMIUM:{triangles:100000,texture:'4K'},ULTRA:{triangles:250000,texture:'4K'}};
export function validateFactoryPlan(p){
  if(!p||typeof p!=='object'||Array.isArray(p)||!Object.hasOwn(profiles,p.profile)||!['PRESERVE','PROJECT'].includes(p.texture_mode)||['rig','bind','winged'].some(k=>typeof p[k]!=='boolean'))throw Error('Configuração fora do esquema.');
  return {profile:p.profile,texture_mode:p.texture_mode,rig:p.rig,bind:p.rig&&p.bind,winged:p.winged};
}
export function makeFactoryRecipe(p){
  const plan=validateFactoryPlan(p);
  if(typeof p.height!=='number'||!Number.isFinite(p.height)||p.height<.2||p.height>10||typeof p.extra_exports!=='boolean')throw Error('Altura ou exportação inválida.');
  return {schema:'owl.factory.plan.v1',...plan,height:p.height,extra_exports:p.extra_exports};
}
const $=id=>document.getElementById(id);
export function initFactoryWeb(){
 const tab=$('panel-factory-web');if(!tab)return;
 if(location.pathname.startsWith('/studio/')){document.querySelector('[data-tab="factory-web"]').hidden=true;return;}
 const status=m=>{$('fwStatus').textContent=m;};
 let suggestion=null;
 const read=()=>makeFactoryRecipe({profile:$('fwProfile').value,texture_mode:$('fwTexture').value,rig:$('fwRig').checked,bind:$('fwBind').checked,winged:$('fwWings').checked,height:Number($('fwHeight').value),extra_exports:$('fwExtra').checked});
 function refresh(){const p=profiles[$('fwProfile').value];$('fwTargets').textContent=p.triangles.toLocaleString('pt-BR')+' triângulos alvo · novas texturas '+p.texture;$('fwBind').disabled=!$('fwRig').checked;if(!$('fwRig').checked)$('fwBind').checked=false;$('fwRefHelp').hidden=$('fwTexture').value!=='PROJECT';}
 for(const id of ['fwProfile','fwTexture','fwRig'])$(id).addEventListener('change',refresh);
 $('fwDownload').onclick=()=>{try{const blob=new Blob([JSON.stringify(read(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='OWL_FACTORY_PLAN.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Receita exportada. Abra a Fusion local, selecione o modelo e aplique os parâmetros. Nenhum trabalho foi iniciado.');}catch(e){status(e.message);}};
 $('fwCopy').onclick=async()=>{try{await navigator.clipboard.writeText('http://127.0.0.1:8100/studio/');status('Endereço copiado. Inicie o aplicativo Fusion instalado e cole o endereço em uma nova aba.');}catch{status('Inicie Fusion e digite http://127.0.0.1:8100/studio/ em uma nova aba.');}};
 $('fwSuggest').onclick=async()=>{const prompt=$('fwPrompt').value.trim();if(!prompt){status('Descreva a produção.');return;}suggestion=null;$('fwApply').disabled=true;$('fwSuggest').disabled=true;$('fwSuggestion').hidden=true;status('Consultando OWL_AI… Apenas o texto é enviado.');try{suggestion=validateFactoryPlan(await requestSiteRecipe('Retorne somente JSON com profile (GAME/PREMIUM/ULTRA), texture_mode (PRESERVE/PROJECT), rig, bind, winged (booleanos). Preserve materiais por padrão; não execute ações. Pedido: '+prompt));$('fwSuggestion').textContent=JSON.stringify(suggestion,null,2);$('fwSuggestion').hidden=false;$('fwApply').disabled=false;status('Sugestão validada. Revise antes de aplicar.');}catch(e){status('OWL_AI indisponível ou resposta inválida. Configure manualmente.');}finally{$('fwSuggest').disabled=false;}};
 $('fwApply').onclick=()=>{if(!suggestion)return;$('fwProfile').value=suggestion.profile;$('fwTexture').value=suggestion.texture_mode;$('fwRig').checked=suggestion.rig;$('fwBind').checked=suggestion.bind;$('fwWings').checked=suggestion.winged;refresh();status('Configuração aplicada. Nenhum processamento iniciado.');};
 $('fwResult').onchange=()=>{const f=$('fwResult').files[0];if(!f)return;if(!/\.glb$/i.test(f.name)){status('Selecione GLB.');return;}const dt=new DataTransfer();dt.items.add(f);$('file').files=dt.files;$('file').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-tab="viewer"]').click();$('fwResult').value='';};
 refresh();
}
if(typeof document!=='undefined')initFactoryWeb();
