/** Limited, deterministic site guide; not an LLM and never sends a request. */
export type GuideLang="en"|"pt-BR"|"es";
type Topic="hello"|"studio"|"games"|"tools"|"image"|"wallet"|"contact"|"cloud";
const normal=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9_ ]/g," ").replace(/\s+/g," ").trim();
const match=(s:string):Topic|undefined=>{
 if(/^(hi|hello|hey|oi|ola|bom dia|boa tarde|boa noite|hola|buenos dias|buenas tardes|buenas noches)$/.test(s))return "hello";
 if(/^(what is ai studio owl|what is owl_ai|o que e (a |o )?(ai studio owl|owl_ai)|que es (ai studio owl|owl_ai)|who are you|quem e voce|quien eres)$/.test(s))return "studio";
 if(/^(which games can i play|what games can i play|quais jogos posso jogar|que juegos puedo jugar|world owl|world owl survival|download world owl|baixar world owl|descargar world owl|onde baixar world owl|where (can i )?download world owl)$/.test(s))return "games";
 if(/^(tools|ferramentas|herramientas|what tools are available|quais ferramentas estao disponiveis|que herramientas hay disponibles)$/.test(s))return "tools";
 if(/^(owl image analysis|what is owl image analysis|o que e (o )?owl image analysis|que es owl image analysis)$/.test(s))return "image";
 if(/^(how do i stay safe with wallets|como me proteger com carteiras|como me protejo con billeteras|wallet safety|seguranca de carteiras|seguridad de billeteras)$/.test(s))return "wallet";
 if(/^(contact|contato|contacto|official channels|canais oficiais|canales oficiales)$/.test(s))return "contact";
 if(/^(cloud|nuvem|nube|beta|cloud free|nuvem free|nube free|como usar a nuvem|how to use cloud|como usar la nube)$/.test(s))return "cloud";
}
const messages:Record<GuideLang,Record<Topic|"unknown",string>>={
 en:{
 hello:"Hello! I'm OWL's offline site guide. I can help you find games, tools, official channels and wallet safety. For open-ended AI conversations, select an available AI mode.",
 studio:"AI STUDIO OWL is an independent ecosystem of games and AI tools. OWL_AI is its assistant; this guide provides fixed information, not generated answers.",
 games:"WORLD OWL SURVIVAL is the current survival project. Browse the Games section and the official download portal for available Windows and Android releases. GRIDBREAKERS is paused.",
 tools:"Explore the Tools section for OWL_AI, OWL Image Analysis and OWL Character Studio. Availability depends on the current release.",
 image:"OWL Image Analysis processes visual material locally. The private cloud beta can summarize aggregate scene statistics only; it does not send the source media or reconstruct speech.",
 wallet:"Never share recovery phrases, private keys or passwords. Verify official links yourself and review what you sign. The studio never needs your recovery phrase.",
 contact:"Official website: aistudioowl.vercel.app. X and YouTube: @aistudioowl. Contact: aistudioowl@gmail.com.",
 cloud:"OWL_AI Cloud FREE is public when enabled and has limited quotas. If cloud is disabled, use this guide or the local AI when the local server is online.",
 unknown:"I don't have a fixed answer for that question. Try: WORLD OWL SURVIVAL, Tools, OWL Image Analysis, Official channels, or Cloud FREE. Choose a connected AI mode for open-ended questions."
 },
 "pt-BR":{
 hello:"Olá! Sou o guia offline da OWL. Posso ajudar a encontrar jogos, ferramentas, canais oficiais e dicas de segurança. Para conversar livremente, escolha um modo de IA disponível.",
 studio:"A AI STUDIO OWL é um ecossistema independente de jogos e ferramentas de IA. OWL_AI é seu assistente; este guia apresenta informações fixas, não respostas geradas.",
 games:"WORLD OWL SURVIVAL é o projeto de sobrevivência atual. Consulte Jogos e o portal oficial de downloads para as versões Windows e Android disponíveis. GRIDBREAKERS está pausado.",
 tools:"Explore a seção Tools para OWL_AI, OWL Image Analysis e OWL Character Studio. A disponibilidade depende da versão atual.",
 image:"OWL Image Analysis processa o material visual localmente. O beta cloud privado pode resumir estatísticas agregadas da cena, sem enviar a mídia original ou reconstruir fala.",
 wallet:"Nunca compartilhe frases de recuperação, chaves privadas ou senhas. Verifique os links oficiais e revise o que assina. O estúdio nunca precisa da sua frase de recuperação.",
 contact:"Site oficial: aistudioowl.vercel.app. X e YouTube: @aistudioowl. Contato: aistudioowl@gmail.com.",
 cloud:"A nuvem FREE da OWL_AI é pública quando habilitada e tem cotas limitadas. Se estiver desativada, use este guia ou a IA local quando o servidor estiver online.",
 unknown:"Não tenho uma resposta fixa para essa pergunta. Experimente: WORLD OWL SURVIVAL, Ferramentas, OWL Image Analysis, Canais oficiais ou Nuvem FREE. Para perguntas abertas, escolha um modo de IA conectado."
 },
 es:{
 hello:"¡Hola! Soy la guía offline de OWL. Puedo ayudarte a encontrar juegos, herramientas, canales oficiales y consejos de seguridad. Para hablar libremente elige un modo de IA disponible.",
 studio:"AI STUDIO OWL es un ecosistema independiente de juegos y herramientas de IA. OWL_AI es su asistente; esta guía proporciona información fija, no respuestas generadas.",
 games:"WORLD OWL SURVIVAL es el proyecto de supervivencia actual. Consulta Juegos y el portal oficial de descargas para las versiones disponibles en Windows y Android. GRIDBREAKERS está en pausa.",
 tools:"Explora la sección Tools para OWL_AI, OWL Image Analysis y OWL Character Studio. La disponibilidad depende de la versión actual.",
 image:"OWL Image Analysis procesa los materiales visuales localmente. La beta privada en nube puede resumir estadísticas agregadas, sin enviar los archivos originales ni reconstruir habla.",
 wallet:"Nunca compartas frases de recuperación, claves privadas o contraseñas. Comprueba los enlaces oficiales y revisa lo que firmas. El estudio nunca necesita tu frase de recuperación.",
 contact:"Sitio oficial: aistudioowl.vercel.app. X y YouTube: @aistudioowl. Contacto: aistudioowl@gmail.com.",
 cloud:"La nube FREE de OWL_AI es pública cuando está habilitada y tiene cuotas limitadas. Si está desactivada, utiliza esta guía o la IA local cuando el servidor esté conectado.",
 unknown:"No tengo una respuesta fija para esa pregunta. Prueba: WORLD OWL SURVIVAL, Herramientas, OWL Image Analysis, Canales oficiales o Nube FREE. Para preguntas abiertas, selecciona un modo de IA conectado."
 }}
export function guideAnswer(prompt:string,lang:GuideLang){return messages[lang][match(normal(prompt))??"unknown"]}
export function recommendedMode(local:boolean):"local"|"guide"{return local?"local":"guide"}
