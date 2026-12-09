// Same-origin site endpoint; no browser credentials, no model upload.
export function parseRecipeText(text){
  const s=text.replace(/<think>[\s\S]*?<\/think>/gi,'').trim().replace(/^```(?:json)?\s*|\s*```$/gi,'').trim();
  const obj=JSON.parse(s); if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('OWL_AI não retornou uma receita JSON.'); return obj;
}
export function parseSSELine(line){
  if(!line.startsWith('data:'))return ''; const payload=line.slice(5).trim(); if(!payload||payload==='[DONE]')return '';
  const obj=JSON.parse(payload); if(obj.error)throw Error('OWL_AI indisponível.'); return obj.choices?.[0]?.delta?.content||'';
}
export async function requestSiteRecipe(prompt){
  const res=await fetch('/api/owl-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:'pt-BR',messages:[{role:'user',content:prompt}]}),signal:AbortSignal.timeout(150000)});
  if(!res.ok||!res.body)throw Error('OWL_AI indisponível: HTTP '+res.status);
  if(!res.headers.get('content-type')?.includes('text/event-stream'))throw Error('O serviço não retornou um fluxo de animação/receita válido.');
  const reader=res.body.getReader(),decoder=new TextDecoder();let buf='',answer='',bytes=0;
  try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1024*1024)throw Error('Resposta muito grande.');buf+=decoder.decode(value,{stream:true});let i;while((i=buf.indexOf('\n'))>=0){answer+=parseSSELine(buf.slice(0,i).trimEnd());buf=buf.slice(i+1);}}buf+=decoder.decode();if(buf.trim())answer+=parseSSELine(buf.trimEnd());return parseRecipeText(answer);}finally{await reader.cancel().catch(()=>{});}
}
