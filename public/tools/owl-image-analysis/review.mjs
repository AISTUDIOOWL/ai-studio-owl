const $=id=>document.getElementById(id);
let imported=null, busy=false;
const langs=['pt','en','es'];
function textOf(v){return typeof v==='string'?v:typeof v?.text==='string'?v.text:typeof v?.hypothesis==='string'?v.hypothesis:'';}
export function normalizeReport(data){
  if(!data||typeof data!=='object')throw Error('JSON inválido.');
  const raw=Array.isArray(data.segments)?data.segments:Array.isArray(data)?data:[data];
  const result=raw.slice(0,500).map(r=>{
    const b=textOf(r.best_hypothesis??r.best??r.hypothesis??r.transcription);
    const alts=(Array.isArray(r.alternatives)?r.alternatives:[]).slice(0,10).map(textOf).filter(Boolean);
    return {start:Number.isFinite(r.start)?r.start:null,end:Number.isFinite(r.end)?r.end:null,best:b.slice(0,5000),alternatives:alts.map(a=>a.slice(0,5000))};
  }).filter(r=>r.best||r.alternatives.length);
  if(!result.length)throw Error('Nenhuma hipótese neural encontrada neste JSON.');
  const lang=String(data.language||'').toLowerCase().slice(0,2);
  return {language:langs.includes(lang)?lang:null,segments:result};
}
function resetTranslations(){for(const l of langs)$(l+'Text').value='';}
if(typeof document!=='undefined'){
$('neuralFile').onchange=async()=>{
  const f=$('neuralFile').files[0];if(!f)return;
  imported=null;$('hypotheses').replaceChildren();$('sourceText').value='';resetTranslations();
  try{
    if(f.size>5*1024*1024)throw Error('Limite de 5 MB.');
    imported=normalizeReport(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));
    if(imported.language)$('language').value=imported.language;
    for(const r of imported.segments){
      const box=document.createElement('div');box.className='hypothesis';
      const title=document.createElement('strong');title.textContent=r.start!==null&&r.end!==null?r.start.toFixed(2)+' – '+r.end.toFixed(2)+' s':'Hipótese sem intervalo';box.append(title);
      for(const [i,t] of [r.best,...r.alternatives].filter(Boolean).entries()){
        const p=document.createElement('p');p.textContent=(i?'Alternativa '+i:'Principal')+': '+t;
        const b=document.createElement('button');b.type='button';b.textContent='Usar na revisão';b.onclick=()=>{$('sourceText').value=t;resetTranslations();};box.append(p,b);
      }$('hypotheses').append(box);
    }
    $('sourceText').value=imported.segments.map(r=>r.best||r.alternatives[0]).join('\n').slice(0,5000);
    $('neuralStatus').textContent='Relatório importado; origem e precisão não verificadas pelo site.';
  }catch(e){$('neuralStatus').textContent=e.message;}
};
$('sourceText').addEventListener('input',resetTranslations);
$('language').addEventListener('change',resetTranslations);
for(const b of document.querySelectorAll('[data-translate]'))b.onclick=async()=>{
  if(busy)return;const input=$('sourceText').value.trim(),source=$('language').value,target=b.dataset.translate,status=$('translationStatus');
  if(!input){status.textContent='Insira uma hipótese primeiro.';return;}
  if(source===target){$(target+'Text').value=input;status.textContent='Texto original copiado.';return;}
  if(!globalThis.Translator){status.textContent='Tradutor integrado indisponível. Preencha o campo manualmente.';return;}
  busy=true;let translator;
  try{
    status.textContent='Verificando tradutor...';
    const opts={sourceLanguage:source,targetLanguage:target};
    if(await Translator.availability(opts)==='unavailable')throw Error('Par de idiomas indisponível.');
    translator=await Translator.create({...opts,monitor(m){m.addEventListener('downloadprogress',()=>{status.textContent='Preparando modelo de tradução...';});}});
    const output=await translator.translate(input);
    if(input!==$('sourceText').value.trim()||source!==$('language').value)throw Error('Hipótese alterada durante a tradução. Tente novamente.');
    $(target+'Text').value=output;status.textContent='Tradução gerada a partir da hipótese; revise antes de usar.';
  }catch(e){status.textContent='Tradução indisponível: '+e.message+' Use revisão manual.';}finally{translator?.destroy?.();busy=false;}
};
$('reviewExport').onclick=()=>{
  const data={version:'0.4.0',source:'user-provided or imported hypothesis',verified:false,language:$('language').value,originalReport:imported,reviewedHypothesis:$('sourceText').value,translations:Object.fromEntries(langs.map(l=>[l,$(l+'Text').value]))};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='owl-neural-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
}
