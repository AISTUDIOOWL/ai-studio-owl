import { owlTwinsTranslations } from "./owl-twins";

export type SiteLanguage = "en" | "pt-BR" | "es";

const dictionaries: Record<Exclude<SiteLanguage, "en">, Record<string, string>> = {
  "pt-BR": {
    "WELCOME TO": "BOAS-VINDAS A",
    "AEON \u2014 THE SUPREME ARCHITECT": "AEON — O ARQUITETO SUPREMO",
    "Hologram graphics settings": "Configurações gráficas do holograma",
    "Hologram quality": "Qualidade do holograma",
    "Automatic": "Automática",
    "Detailed": "Detalhada",
    "Lightweight": "Leve",
    "Static": "Estática",
    "Glow": "Brilho",
    "Opacity": "Opacidade",
    "Motion speed": "Velocidade do movimento",
    "Scanner": "Scanner",
    "Qubit rain": "Chuva de qubits",
    "Float": "Flutuação",
    "Rotation": "Rotação",
    "Artificial Intelligence. Infinite Worlds.": "Inteligência artificial. Mundos infinitos.",
    "EXPLORE THE UNIVERSE": "EXPLORE O UNIVERSO",
    "DIVINE COLLECTION": "COLEÇÃO DIVINA",
    "OPERATOR COLLECTION": "COLEÇÃO DE OPERADORES",
    "OPERATOR": "OPERADOR",
    "STREET SAMURAI": "SAMURAI URBANO",
    "SLEEK ROGUE": "INFILTRADORA ÁGIL",
    "HEAVY PILOT": "PILOTO PESADO",
    "TECHNO-STALKER": "RASTREADOR TECNOLÓGICO",
    "BIO-MECHANIC": "BIOMECÂNICA",
    "NEURAL HACKER": "HACKER NEURAL",
    "3D MODEL": "MODELO 3D",
    "LOADING 3D MODEL…": "CARREGANDO MODELO 3D…",
    "COULD NOT LOAD THE 3D MODEL.": "NÃO FOI POSSÍVEL CARREGAR O MODELO 3D.",
    "Close 3D viewer": "Fechar visualizador 3D",
    "DRAG TO ROTATE // SCROLL OR PINCH TO ZOOM": "ARRASTE PARA GIRAR // USE A RODA OU FAÇA PINÇA PARA AMPLIAR",
    "SEE THE CARD": "VER O CARD",
    "DOSSIER // AI WORLD OWL": "DOSSIÊ // AI WORLD OWL",
    "THE ARCHITECT & THE GUARDIAN": "O ARQUITETO E O GUARDIÃO",
    "THE ETERNAL GUARDIAN": "O GUARDIÃO ETERNO",
    "THE SUPREME ARCHITECT": "O ARQUITETO SUPREMO",
    "STREET SAMURAI // CYPHER OPERATIVE": "SAMURAI URBANO // AGENTE CYPHER",
    "SLEEK ROGUE // STEALTH": "INFILTRADORA ÁGIL // FURTIVIDADE",
    "HEAVY PILOT // TANK": "PILOTO PESADO // TANQUE",
    "BIO-MECHANIC // CYPHER OPERATOR": "BIOMECÂNICA // OPERADORA CYPHER",
    "NEURAL HACKER // CYPHER OPERATOR": "HACKER NEURAL // OPERADOR CYPHER",
    "3D model of ORION": "Modelo 3D de ORION",
    "3D model of AEON": "Modelo 3D de AEON",
    "3D model of JAX": "Modelo 3D de JAX",
    "Genesis Operator NFT card: JAX": "Card NFT de Operador da Coleção Gênesis: JAX",
    "3D model of KIRA": "Modelo 3D de KIRA",
    "Genesis Operator NFT card: KIRA": "Card NFT de Operador da Coleção Gênesis: KIRA",
    "3D model of TITAN": "Modelo 3D de TITAN",
    "Genesis Operator NFT card: TITAN": "Card NFT de Operador da Coleção Gênesis: TITAN",
    "3D model of KAI": "Modelo 3D de KAI",
    "Genesis Operator NFT card: KAI": "Card NFT de Operador da Coleção Gênesis: KAI",
    "3D model of LYRA": "Modelo 3D de LYRA",
    "Genesis Operator NFT card: LYRA": "Card NFT de Operador da Coleção Gênesis: LYRA",
    "3D model of VEX": "Modelo 3D de VEX",
    "Genesis Operator NFT card: VEX": "Card NFT de Operador da Coleção Gênesis: VEX",
    "The eternal guardian of Aethelgard and protagonist of AI World Owl. Orion is the keeper of time and eternal code, holding the cosmic wisdom that binds the virtual worlds together.": "O guardião eterno de Aethelgard e protagonista de AI World Owl. Orion guarda o tempo e o código eterno e detém a sabedoria cósmica que mantém os mundos virtuais unidos.",
    "They say his golden light is the only force able to hold back the total collapse of the network.": "Dizem que sua luz dourada é a única força capaz de conter o colapso total da rede.",
    "The supreme entity of Aethelgard and architect of The Grid. With cybernetic wings wrapped in pure energy and binary runes, Aeon designs the realities where the studio's games and worlds take place.": "A entidade suprema de Aethelgard e arquiteto da Grid. Com asas cibernéticas envoltas em energia pura e runas binárias, Aeon projeta as realidades onde se passam os jogos e mundos do estúdio.",
    "He is the mentor behind the entire architecture of AI World Owl.": "Ele é o mentor por trás de toda a arquitetura de AI World Owl.",
    "A master of neon energy blades and urban samurai culture. Jax moves through the streets of a digital neo-Tokyo with lethal precision, pairing traditional honor with high-performance cybernetic implants.": "Mestre das lâminas de energia neon e da cultura samurai urbana. Jax percorre as ruas de uma Neo-Tóquio digital com precisão letal, unindo a honra tradicional a implantes cibernéticos de alto desempenho.",
    "He is the defensive and offensive front line of the resistance.": "Ele atua na linha de frente da resistência, tanto no ataque quanto na defesa.",
    "A stealthy, agile cybernetic infiltrator. Kira moves like a shadow between the core servers, using electromagnetic-pulse daggers to bypass any security system or take out corporate targets without a trace.": "Uma infiltradora cibernética ágil e furtiva. Kira se move como uma sombra entre os servidores centrais e usa adagas de pulso eletromagnético para burlar sistemas de segurança ou eliminar alvos corporativos sem deixar rastros.",
    "The armored colossus of the crew. A specialist in heavy piloting and high-endurance support, Titan absorbs the most devastating attacks of the corrupted network, so his team can keep advancing under crossfire.": "O colosso blindado da equipe. Especialista em pilotagem pesada e suporte de alta resistência, Titan absorve os ataques mais devastadores da rede corrompida para que sua equipe possa continuar avançando sob fogo cruzado.",
    "A rebellious digital tracker. Armed with a tactical hood, a breathing mask and floating holographic displays, Kai specializes in decoding lost routes and hunting down valuable assets in the underworld of The Grid.": "Um rastreador digital rebelde. Equipado com capuz tático, máscara respiratória e visores holográficos flutuantes, Kai se especializa em decifrar rotas perdidas e localizar ativos valiosos no submundo da Grid.",
    "The brilliant mind behind techno-biological repair. Lyra works with high-precision tools and advanced reality goggles to mend armor, reactivate corrupted code and keep the team's vital systems running at the limit.": "A mente brilhante por trás dos reparos tecnobiológicos. Lyra usa ferramentas de alta precisão e óculos de realidade avançada para consertar armaduras, reativar código corrompido e manter os sistemas vitais da equipe funcionando no limite.",
    "An elite neural hacker who plugs straight into the data stream through cyber visors and holographic logbooks. Vex can rewrite enemy algorithms in seconds, bending the virtual battlefield through sheer mind.": "Um hacker neural de elite que se conecta diretamente ao fluxo de dados por meio de visores cibernéticos e diários holográficos. Vex consegue reescrever algoritmos inimigos em segundos e moldar o campo de batalha virtual apenas com a mente.",
    "PLAY ALPHA": "JOGAR ALPHA",
    "PROTOTYPE — ALPHA TEST": "PROTÓTIPO — TESTE ALPHA",
    "Explore a fantasy world in the AI STUDIO OWL action RPG prototype.": "Explore um mundo de fantasia no protótipo de RPG de ação da AI STUDIO OWL.",
    "TACTICAL IDLE RPG": "RPG IDLE TÁTICO",
    "Assemble your party and take on tactical battles across the Grid.": "Monte sua equipe e encare batalhas táticas pela Grid.",
    "IDLE RPG": "RPG IDLE",
    "FLAGSHIP PROJECT": "PROJETO PRINCIPAL",
    "FLAGSHIP PROJECT // ACTION RPG": "PROJETO PRINCIPAL // RPG DE AÇÃO",
    "ACTION RPG": "RPG DE AÇÃO",
    "IN DEVELOPMENT": "EM DESENVOLVIMENTO",
    "IN DEVELOPMENT.": "EM DESENVOLVIMENTO.",
    "COMING SOON.": "EM BREVE.",
    "COMING SOON ↗": "EM BREVE ↗",
    "AI WORLD OWL — ACTION RPG IN DEVELOPMENT.": "AI WORLD OWL — RPG DE AÇÃO EM DESENVOLVIMENTO.",
    "DISCOVER AI WORLD OWL": "CONHEÇA AI WORLD OWL",
    "A fantasy action RPG in development. Follow Orion's journey through the world of AI WORLD OWL.": "Um RPG de ação e fantasia em desenvolvimento. Acompanhe a jornada de Orion pelo mundo de AI WORLD OWL.",
    "Follow Orion's journey. Our new fantasy action RPG is in development.": "Acompanhe a jornada de Orion. Nosso novo RPG de ação e fantasia está em desenvolvimento.",
    
    "Our game development focus is now AI WORLD OWL, a fantasy action RPG in development.": "Nosso foco é AI WORLD OWL, um RPG de ação e fantasia em desenvolvimento.",
    "AI WORLD OWL cover": "Banner de AI WORLD OWL",
    "AI WORLD OWL cover art": "Arte de capa de AI WORLD OWL",
    "THE UNIVERSE OF AI": "O UNIVERSO DA IA", "EXPLORE": "EXPLORAR", "AI UNIVERSE": "UNIVERSO IA",
    "GAMES": "JOGOS", "TRAILER": "TRAILER",  "LORE": "UNIVERSO", "VIDEO": "VÍDEO", "AI WORLD": "MUNDO IA", "STUDIO": "ESTÚDIO",
    "THE STUDIO": "O ESTÚDIO", "JOIN": "PARTICIPE", "CONNECT WALLET": "CONECTAR CARTEIRA",
    "AI-POWERED WORLDS. HUMAN IMAGINATION.": "MUNDOS COM IA. IMAGINAÇÃO HUMANA.",
    "ONE PLATFORM.": "UMA PLATAFORMA.", "MANY WORLDS.": "MUITOS UNIVERSOS.",
    "Explore the growing universe of AI STUDIO OWL — from games and short-form storytelling to virtual creators, internet culture, crypto and useful AI tools.": "Explore o universo em expansão do AI STUDIO OWL — de games e histórias curtas a criadores virtuais, cultura da internet, cripto e ferramentas úteis de IA.",
    "TIKTOK SERIES": "SÉRIES DO TIKTOK", "AI VIDEOS & MEMES": "VÍDEOS E MEMES DE IA",
    "AI INFLUENCERS": "INFLUENCIADORES DE IA", "CRYPTO & BLOCKCHAIN": "CRIPTO E BLOCKCHAIN", "AI TOOLS & TECHNOLOGY": "FERRAMENTAS E TECNOLOGIA DE IA",
    "PLAYABLE WORLDS, CHARACTERS AND EXPERIMENTS.": "MUNDOS JOGÁVEIS, PERSONAGENS E EXPERIMENTOS.",
    "SHORT EPISODES, ORIGINAL STORIES AND VERTICAL ENTERTAINMENT.": "EPISÓDIOS CURTOS, HISTÓRIAS ORIGINAIS E ENTRETENIMENTO VERTICAL.",
    "GENERATIVE CLIPS, INTERNET HUMOR AND CREATIVE EXPERIMENTS.": "CLIPES GENERATIVOS, HUMOR DA INTERNET E EXPERIMENTOS CRIATIVOS.",
    "VIRTUAL PERSONALITIES, DIGITAL AVATARS AND CREATOR WORLDS.": "PERSONALIDADES VIRTUAIS, AVATARES DIGITAIS E UNIVERSOS DE CRIADORES.",
    "AI, DIGITAL ASSETS AND EMERGING BLOCKCHAIN CULTURE.": "IA, ATIVOS DIGITAIS E CULTURA BLOCKCHAIN EMERGENTE.",
    "DISCOVER USEFUL SYSTEMS, CREATIVE WORKFLOWS AND NEW AI TECHNOLOGY.": "DESCUBRA SISTEMAS ÚTEIS, FLUXOS CRIATIVOS E NOVAS TECNOLOGIAS DE IA.",
    "EXPLORE GAMES": "EXPLORAR GAMES", "COMING SOON": "EM BREVE", "EXPLORE THE AI UNIVERSE": "EXPLORE O UNIVERSO DA IA",
    "FEATURED WORLDS & EXPERIMENTS": "MUNDOS E EXPERIMENTOS EM DESTAQUE", "DISCOVER WHAT'S NEXT": "DESCUBRA O QUE VEM A SEGUIR",
    "WATCH THE": "ASSISTA AO", "THE UNIVERSE": "O UNIVERSO", "THE ARCADE": "OS GAMES",
    "ENTER THE": "ENTRE NO", "PLAYGROUND": "UNIVERSO DE JOGOS", "MORE GAMES": "MAIS GAMES",
    "THE FUTURE COMMUNITY TOKEN": "O FUTURO TOKEN DA COMUNIDADE",
    "AI STUDIO OWL TOKEN": "TOKEN AI STUDIO OWL", "LAUNCH STATUS": "STATUS DO LANÇAMENTO",
    "LAUNCH PLATFORM": "PLATAFORMA DE LANÇAMENTO", "CONTRACT ADDRESS (CA)": "ENDEREÇO DO CONTRATO (CA)",
    "OUR DIRECTIVE": "NOSSA DIRETRIZ", "IDEAS FIRST.": "IDEIAS EM PRIMEIRO LUGAR.",
    "LIMITS LAST.": "LIMITES POR ÚLTIMO.", "GAMES, CREATIVITY AND TECHNOLOGY — ONE OPEN UNIVERSE.": "GAMES, CRIATIVIDADE E TECNOLOGIA — UM UNIVERSO ABERTO.",
    "THE MISSION LOG": "DIÁRIO DA MISSÃO", "QUESTIONS": "PERGUNTAS", "SAFETY": "SEGURANÇA",
    "GOOD TO KNOW": "BOM SABER", "STRAIGHT ANSWERS.": "RESPOSTAS DIRETAS.", "NO HYPE.": "SEM HYPE.",
    "BACK TO HOME": "VOLTAR AO INÍCIO", "OFFICIAL LINKS": "LINKS OFICIAIS", "STAY SAFE.": "MANTENHA-SE SEGURO.",
    "OFFICIAL TRAILER": "TRAILER OFICIAL", "SUBSCRIBE ON YOUTUBE": "INSCREVA-SE NO YOUTUBE", "OPEN FULL PAGE": "ABRIR PÁGINA COMPLETA",
     "PLAY NOW": "JOGAR AGORA", "WATCH NOW": "ASSISTIR AGORA",
    "THE COMMUNITY TOKEN": "TOKEN DA COMUNIDADE", "DARK MODE": "MODO ESCURO", "LIGHT MODE": "MODO CLARO", "Toggle dark / light mode": "Alternar modo escuro / claro", "DESERT MODE": "MODO DESERTO", "NEON MODE": "MODO NEON", "Switch theme": "Alternar tema", "AI STUDIO OWL MAKES AI-POWERED EXPERIENCES AND CONTENT ACROSS THE DIGITAL UNIVERSE.": "O AI STUDIO OWL CRIA EXPERIÊNCIAS E CONTEÚDOS COM IA EM TODO O UNIVERSO DIGITAL.",
    "WEBSITE": "SITE", "YOUTUBE": "YOUTUBE", "X": "X"
  },
  "es": {
    "WELCOME TO": "TE DAMOS LA BIENVENIDA A",
    "AEON \u2014 THE SUPREME ARCHITECT": "AEON — EL ARQUITECTO SUPREMO",
    "Hologram graphics settings": "Ajustes gráficos del holograma",
    "Hologram quality": "Calidad del holograma",
    "Automatic": "Automática",
    "Detailed": "Detallada",
    "Lightweight": "Ligera",
    "Static": "Estática",
    "Glow": "Brillo",
    "Opacity": "Opacidad",
    "Motion speed": "Velocidad del movimiento",
    "Scanner": "Escáner",
    "Qubit rain": "Lluvia de cúbits",
    "Float": "Flotación",
    "Rotation": "Rotación",
    "Artificial Intelligence. Infinite Worlds.": "Inteligencia artificial. Mundos infinitos.",
    "EXPLORE THE UNIVERSE": "EXPLORA EL UNIVERSO",
    "DIVINE COLLECTION": "COLECCIÓN DIVINA",
    "OPERATOR COLLECTION": "COLECCIÓN DE OPERADORES",
    "OPERATOR": "OPERADOR",
    "STREET SAMURAI": "SAMURÁI URBANO",
    "SLEEK ROGUE": "INFILTRADORA ÁGIL",
    "HEAVY PILOT": "PILOTO PESADO",
    "TECHNO-STALKER": "RASTREADOR TECNOLÓGICO",
    "BIO-MECHANIC": "BIOMECÁNICA",
    "NEURAL HACKER": "HACKER NEURAL",
    "3D MODEL": "MODELO 3D",
    "LOADING 3D MODEL…": "CARGANDO MODELO 3D…",
    "COULD NOT LOAD THE 3D MODEL.": "NO SE PUDO CARGAR EL MODELO 3D.",
    "Close 3D viewer": "Cerrar visor 3D",
    "DRAG TO ROTATE // SCROLL OR PINCH TO ZOOM": "ARRASTRA PARA GIRAR // USA LA RUEDA O PELLIZCA PARA AMPLIAR",
    "SEE THE CARD": "VER LA TARJETA",
    "DOSSIER // AI WORLD OWL": "DOSIER // AI WORLD OWL",
    "THE ARCHITECT & THE GUARDIAN": "EL ARQUITECTO Y EL GUARDIÁN",
    "THE ETERNAL GUARDIAN": "EL GUARDIÁN ETERNO",
    "THE SUPREME ARCHITECT": "EL ARQUITECTO SUPREMO",
    "STREET SAMURAI // CYPHER OPERATIVE": "SAMURÁI URBANO // AGENTE CYPHER",
    "SLEEK ROGUE // STEALTH": "INFILTRADORA ÁGIL // SIGILO",
    "HEAVY PILOT // TANK": "PILOTO PESADO // TANQUE",
    "BIO-MECHANIC // CYPHER OPERATOR": "BIOMECÁNICA // OPERADORA CYPHER",
    "NEURAL HACKER // CYPHER OPERATOR": "HACKER NEURAL // OPERADOR CYPHER",
    "3D model of ORION": "Modelo 3D de ORION",
    "3D model of AEON": "Modelo 3D de AEON",
    "3D model of JAX": "Modelo 3D de JAX",
    "Genesis Operator NFT card: JAX": "Tarjeta NFT de Operador de la Colección Génesis: JAX",
    "3D model of KIRA": "Modelo 3D de KIRA",
    "Genesis Operator NFT card: KIRA": "Tarjeta NFT de Operador de la Colección Génesis: KIRA",
    "3D model of TITAN": "Modelo 3D de TITAN",
    "Genesis Operator NFT card: TITAN": "Tarjeta NFT de Operador de la Colección Génesis: TITAN",
    "3D model of KAI": "Modelo 3D de KAI",
    "Genesis Operator NFT card: KAI": "Tarjeta NFT de Operador de la Colección Génesis: KAI",
    "3D model of LYRA": "Modelo 3D de LYRA",
    "Genesis Operator NFT card: LYRA": "Tarjeta NFT de Operador de la Colección Génesis: LYRA",
    "3D model of VEX": "Modelo 3D de VEX",
    "Genesis Operator NFT card: VEX": "Tarjeta NFT de Operador de la Colección Génesis: VEX",
    "The eternal guardian of Aethelgard and protagonist of AI World Owl. Orion is the keeper of time and eternal code, holding the cosmic wisdom that binds the virtual worlds together.": "El guardián eterno de Aethelgard y protagonista de AI World Owl. Orion custodia el tiempo y el código eterno y posee la sabiduría cósmica que mantiene unidos los mundos virtuales.",
    "They say his golden light is the only force able to hold back the total collapse of the network.": "Dicen que su luz dorada es la única fuerza capaz de contener el colapso total de la red.",
    "The supreme entity of Aethelgard and architect of The Grid. With cybernetic wings wrapped in pure energy and binary runes, Aeon designs the realities where the studio's games and worlds take place.": "La entidad suprema de Aethelgard y arquitecto de The Grid. Con alas cibernéticas envueltas en energía pura y runas binarias, Aeon diseña las realidades donde transcurren los juegos y mundos del estudio.",
    "He is the mentor behind the entire architecture of AI World Owl.": "Es el mentor detrás de toda la arquitectura de AI World Owl.",
    "A master of neon energy blades and urban samurai culture. Jax moves through the streets of a digital neo-Tokyo with lethal precision, pairing traditional honor with high-performance cybernetic implants.": "Maestro de las hojas de energía neón y de la cultura samurái urbana. Jax recorre las calles de una Neo-Tokio digital con precisión letal, combinando el honor tradicional con implantes cibernéticos de alto rendimiento.",
    "He is the defensive and offensive front line of the resistance.": "Está en la primera línea de la resistencia, tanto en ataque como en defensa.",
    "A stealthy, agile cybernetic infiltrator. Kira moves like a shadow between the core servers, using electromagnetic-pulse daggers to bypass any security system or take out corporate targets without a trace.": "Una infiltradora cibernética ágil y sigilosa. Kira se mueve como una sombra entre los servidores centrales y usa dagas de pulso electromagnético para eludir sistemas de seguridad o eliminar objetivos corporativos sin dejar rastro.",
    "The armored colossus of the crew. A specialist in heavy piloting and high-endurance support, Titan absorbs the most devastating attacks of the corrupted network, so his team can keep advancing under crossfire.": "El coloso blindado del equipo. Especialista en pilotaje pesado y apoyo de alta resistencia, Titan absorbe los ataques más devastadores de la red corrompida para que su equipo pueda seguir avanzando bajo fuego cruzado.",
    "A rebellious digital tracker. Armed with a tactical hood, a breathing mask and floating holographic displays, Kai specializes in decoding lost routes and hunting down valuable assets in the underworld of The Grid.": "Un rastreador digital rebelde. Equipado con capucha táctica, máscara respiratoria y pantallas holográficas flotantes, Kai se especializa en descifrar rutas perdidas y localizar activos valiosos en los bajos fondos de The Grid.",
    "The brilliant mind behind techno-biological repair. Lyra works with high-precision tools and advanced reality goggles to mend armor, reactivate corrupted code and keep the team's vital systems running at the limit.": "La mente brillante detrás de las reparaciones tecnobiológicas. Lyra usa herramientas de alta precisión y gafas de realidad avanzada para reparar armaduras, reactivar código corrompido y mantener en funcionamiento los sistemas vitales del equipo en condiciones extremas.",
    "An elite neural hacker who plugs straight into the data stream through cyber visors and holographic logbooks. Vex can rewrite enemy algorithms in seconds, bending the virtual battlefield through sheer mind.": "Un hacker neural de élite que se conecta directamente al flujo de datos mediante visores cibernéticos y cuadernos holográficos. Vex puede reescribir algoritmos enemigos en segundos y moldear el campo de batalla virtual con el poder de su mente.",
    "PLAY ALPHA": "JUGAR ALFA",
    "PROTOTYPE — ALPHA TEST": "PROTOTIPO — PRUEBA ALFA",
    "Explore a fantasy world in the AI STUDIO OWL action RPG prototype.": "Explora un mundo de fantasía en el prototipo de RPG de acción de AI STUDIO OWL.",
    "TACTICAL IDLE RPG": "RPG IDLE TÁCTICO",
    "Assemble your party and take on tactical battles across the Grid.": "Forma tu equipo y afronta batallas tácticas por toda la Grid.",
    "IDLE RPG": "RPG IDLE",
    "FLAGSHIP PROJECT": "PROYECTO PRINCIPAL",
    "FLAGSHIP PROJECT // ACTION RPG": "PROYECTO PRINCIPAL // RPG DE ACCIÓN",
    "ACTION RPG": "RPG DE ACCIÓN",
    "IN DEVELOPMENT": "EN DESARROLLO",
    "IN DEVELOPMENT.": "EN DESARROLLO.",
    "COMING SOON.": "MUY PRONTO.",
    "COMING SOON ↗": "MUY PRONTO ↗",
    "AI WORLD OWL — ACTION RPG IN DEVELOPMENT.": "AI WORLD OWL — RPG DE ACCIÓN EN DESARROLLO.",
    "DISCOVER AI WORLD OWL": "DESCUBRE AI WORLD OWL",
    "A fantasy action RPG in development. Follow Orion's journey through the world of AI WORLD OWL.": "Un RPG de acción y fantasía en desarrollo. Sigue la aventura de Orión por el mundo de AI WORLD OWL.",
    "Follow Orion's journey. Our new fantasy action RPG is in development.": "Sigue la aventura de Orión. Nuestro nuevo RPG de acción y fantasía está en desarrollo.",
    
    "Our game development focus is now AI WORLD OWL, a fantasy action RPG in development.": "Nuestro foco es AI WORLD OWL, un RPG de acción y fantasía en desarrollo.",
    "AI WORLD OWL cover": "Banner de AI WORLD OWL",
    "AI WORLD OWL cover art": "Ilustración de portada de AI WORLD OWL",
    "THE UNIVERSE OF AI": "EL UNIVERSO DE LA IA", "EXPLORE": "EXPLORAR", "AI UNIVERSE": "UNIVERSO IA",
    "GAMES": "JUEGOS", "TRAILER": "TRÁILER",  "LORE": "UNIVERSO", "VIDEO": "VÍDEO", "AI WORLD": "MUNDO IA", "STUDIO": "ESTUDIO",
    "THE STUDIO": "EL ESTUDIO", "JOIN": "ÚNETE", "CONNECT WALLET": "CONECTAR BILLETERA",
    "AI-POWERED WORLDS. HUMAN IMAGINATION.": "MUNDOS CON IA. IMAGINACIÓN HUMANA.",
    "ONE PLATFORM.": "UNA PLATAFORMA.", "MANY WORLDS.": "MUCHOS UNIVERSOS.",
    "Explore the growing universe of AI STUDIO OWL — from games and short-form storytelling to virtual creators, internet culture, crypto and useful AI tools.": "Explora el universo en expansión de AI STUDIO OWL: desde juegos e historias breves hasta creadores virtuales, cultura de internet, cripto y herramientas útiles de IA.",
    "TIKTOK SERIES": "SERIES DE TIKTOK", "AI VIDEOS & MEMES": "VÍDEOS Y MEMES DE IA",
    "AI INFLUENCERS": "INFLUENCERS DE IA", "CRYPTO & BLOCKCHAIN": "CRIPTO Y BLOCKCHAIN", "AI TOOLS & TECHNOLOGY": "HERRAMIENTAS Y TECNOLOGÍA DE IA",
    "PLAYABLE WORLDS, CHARACTERS AND EXPERIMENTS.": "MUNDOS JUGABLES, PERSONAJES Y EXPERIMENTOS.",
    "SHORT EPISODES, ORIGINAL STORIES AND VERTICAL ENTERTAINMENT.": "EPISODIOS CORTOS, HISTORIAS ORIGINALES Y ENTRETENIMIENTO VERTICAL.",
    "GENERATIVE CLIPS, INTERNET HUMOR AND CREATIVE EXPERIMENTS.": "CLIPS GENERATIVOS, HUMOR DE INTERNET Y EXPERIMENTOS CREATIVOS.",
    "VIRTUAL PERSONALITIES, DIGITAL AVATARS AND CREATOR WORLDS.": "PERSONALIDADES VIRTUALES, AVATARES DIGITALES Y UNIVERSOS DE CREADORES.",
    "AI, DIGITAL ASSETS AND EMERGING BLOCKCHAIN CULTURE.": "IA, ACTIVOS DIGITALES Y CULTURA BLOCKCHAIN EMERGENTE.",
    "DISCOVER USEFUL SYSTEMS, CREATIVE WORKFLOWS AND NEW AI TECHNOLOGY.": "DESCUBRE SISTEMAS ÚTILES, FLUJOS CREATIVOS Y NUEVAS TECNOLOGÍAS DE IA.",
    "EXPLORE GAMES": "EXPLORAR JUEGOS", "COMING SOON": "MUY PRONTO", "EXPLORE THE AI UNIVERSE": "EXPLORA EL UNIVERSO DE LA IA",
    "FEATURED WORLDS & EXPERIMENTS": "MUNDOS Y EXPERIMENTOS DESTACADOS", "DISCOVER WHAT'S NEXT": "DESCUBRE LO QUE VIENE",
    "WATCH THE": "VER EL", "THE UNIVERSE": "EL UNIVERSO", "THE ARCADE": "LOS JUEGOS",
    "ENTER THE": "ENTRA EN EL", "PLAYGROUND": "UNIVERSO DE JUEGOS", "MORE GAMES": "MÁS JUEGOS",
    "THE FUTURE COMMUNITY TOKEN": "EL FUTURO TOKEN DE LA COMUNIDAD", "DARK MODE": "MODO OSCURO", "LIGHT MODE": "MODO CLARO", "Toggle dark / light mode": "Alternar modo oscuro / claro", "DESERT MODE": "MODO DESIERTO", "NEON MODE": "MODO NEÓN", "Switch theme": "Cambiar tema", "AI STUDIO OWL TOKEN": "TOKEN AI STUDIO OWL",
    "LAUNCH STATUS": "ESTADO DEL LANZAMIENTO", "LAUNCH PLATFORM": "PLATAFORMA DE LANZAMIENTO", "CONTRACT ADDRESS (CA)": "DIRECCIÓN DEL CONTRATO (CA)",
    "OUR DIRECTIVE": "NUESTRA DIRECTRIZ", "IDEAS FIRST.": "LAS IDEAS PRIMERO.", "LIMITS LAST.": "LOS LÍMITES AL FINAL.",
    "GAMES, CREATIVITY AND TECHNOLOGY — ONE OPEN UNIVERSE.": "JUEGOS, CREATIVIDAD Y TECNOLOGÍA: UN UNIVERSO ABIERTO.",
    "THE MISSION LOG": "DIARIO DE MISIÓN", "QUESTIONS": "PREGUNTAS", "SAFETY": "SEGURIDAD",
    "GOOD TO KNOW": "BUENO SABERLO", "STRAIGHT ANSWERS.": "RESPUESTAS DIRECTAS.", "NO HYPE.": "SIN HUMO.",
    "BACK TO HOME": "VOLVER AL INICIO", "OFFICIAL LINKS": "ENLACES OFICIALES", "STAY SAFE.": "MANTENTE A SALVO.",
    "OFFICIAL TRAILER": "TRÁILER OFICIAL", "SUBSCRIBE ON YOUTUBE": "SUSCRÍBETE EN YOUTUBE", "OPEN FULL PAGE": "ABRIR PÁGINA COMPLETA",
     "PLAY NOW": "JUGAR AHORA", "WATCH NOW": "VER AHORA",
    "WEBSITE": "SITIO WEB", "YOUTUBE": "YOUTUBE", "X": "X"
  }
};


Object.assign(dictionaries["pt-BR"], {
  "AI WORLD": "MUNDO IA", "VIDEO": "VÍDEO",  
   "OPEN FULL PAGE": "ABRIR PÁGINA COMPLETA", "SUBSCRIBE ON YOUTUBE": "INSCREVA-SE NO YOUTUBE",
   
   "MEET THE LEGENDS": "CONHEÇA AS LENDAS",
   "THE VAULT": "O COFRE", "THE GENESIS COLLECTION": "A COLEÇÃO GÊNESIS", "THE DIVINE & OPERATORS": "DIVINDADES E OPERADORES", "THE DIVINE": "AS DIVINDADES",
  "VIEW IN 3D": "VER EM 3D", "READ BIO": "LER BIOGRAFIA", "CONCEPT ART // PREVIEW ONLY // MINTING IS NOT LIVE": "ARTE CONCEITUAL // APENAS PRÉVIA // MINT AINDA NÃO DISPONÍVEL",
  "WHAT'S NEW": "NOVIDADES", "THE STUDIO LOG": "DIÁRIO DO ESTÚDIO", "SHIPPING": "PUBLICANDO", "IN PUBLIC.": "EM PÚBLICO.",
  "THE COMMUNITY": "A COMUNIDADE", "JOIN": "PARTICIPE", "THE OWL UNIVERSE": "DO UNIVERSO OWL", "NEW IDEAS. NEW WORLDS.": "NOVAS IDEIAS. NOVOS MUNDOS.",
  "BE PART OF WHAT'S NEXT.": "FAÇA PARTE DO QUE VEM A SEGUIR.", "FOLLOW AI STUDIO OWL": "SIGA O AI STUDIO OWL",
  "Follow our official channels for new AI projects, experiments, creator culture, games and platform announcements.": "Acompanhe nossos canais oficiais para conhecer novos projetos de IA, experimentos, cultura de criadores, games e novidades da plataforma.",
  "JOIN THE GRID": "ENTRE NO UNIVERSO", "OFFICIAL LINKS": "LINKS OFICIAIS", "STAY SAFE.": "MANTENHA-SE SEGURO.",
  "QUESTIONS": "PERGUNTAS", "SAFETY": "SEGURANÇA", "THE ARCADE": "OS GAMES", "THE UNIVERSE": "O UNIVERSO",
  "THE FUTURE COMMUNITY TOKEN": "O FUTURO TOKEN DA COMUNIDADE", "AI STUDIO OWL TOKEN": "TOKEN AI STUDIO OWL",
  "The future community token for the AI STUDIO OWL ecosystem. Official launch details will be published on our verified channels.": "O futuro token comunitário do ecossistema AI STUDIO OWL. Os detalhes oficiais do lançamento serão publicados em nossos canais verificados.",
  "The token has not launched. There is no official contract address, market price, liquidity pool, or trading link at this time. Beware of impersonators and unofficial tokens.": "O token ainda não foi lançado. Não há endereço oficial de contrato, preço de mercado, pool de liquidez ou link de negociação neste momento. Cuidado com imitadores e tokens não oficiais.",
  "TICKER": "TICKER", "LAUNCH STATUS": "STATUS DO LANÇAMENTO", "LAUNCH PLATFORM": "PLATAFORMA DE LANÇAMENTO", "CONTRACT ADDRESS (CA)": "ENDEREÇO DO CONTRATO (CA)",
  "CA: COMING SOON": "CA: EM BREVE", "ANNOUNCEMENT COMING SOON": "ANÚNCIO EM BREVE", "PUMP.FUN LAUNCH": "LANÇAMENTO NA PUMP.FUN", "EXPLORE GAMES ↗": "EXPLORAR GAMES ↗",
  "EXPERIMENT": "EXPERIMENTO", "PROTOTYPE": "PROTÓTIPO", "LIVE": "AO VIVO", "COMING SOON": "EM BREVE", 
  "The studio's independent platform exploring the universe of artificial intelligence.": "A plataforma independente do estúdio que explora o universo da inteligência artificial.",
  "A snake game with an idle twist. Collect coins to grow, take down rivals, or let the Auto-Bot play while you are away. Opens in a new tab.": "Um jogo de cobrinha com mecânicas idle. Colete moedas para crescer, derrote rivais ou deixe o Auto-Bot jogar enquanto você estiver ausente. Abre em uma nova aba.",
  "An idle auto-battler RPG in the universe of the Grid. Summon Operators, build a 5-slot formation, clear 100 campaign stages, run dungeons and the Ancient Tower, and gear up with Obsidian, Lunar and Thread sets. Opens in a new tab.": "Um RPG auto-battler idle no universo da Grid. Invoque Operadores, monte uma formação de 5 espaços, conclua 100 fases da campanha, explore masmorras e a Torre Antiga e equipe conjuntos Obsidiana, Lunar e Thread. Abre em uma nova aba.",
  "An idle grid bomber. Send your Operators into the field to plant bombs, blow open chests and farm $BOMBERSI while you are away. Manage stamina, speed and luck, and level up legends like Jax and Orion. Opens in a new tab.": "Um bomber de grade com mecânicas idle. Envie seus Operadores para plantar bombas, abrir baús e coletar $BOMBERSI enquanto você estiver ausente. Gerencie energia, velocidade e sorte e evolua lendas como Jax e Orion. Abre em uma nova aba.",
  "Do I need a wallet to play?": "Preciso de uma carteira para jogar?", "No. Games open in your browser. On this site the wallet button is optional, and it only asks to connect. It never requests a signature or a transaction. Some game sites have their own optional wallet features, so always read what a wallet asks you to approve.": "Não. Os games abrem no navegador. Neste site, o botão de carteira é opcional e apenas solicita a conexão. Ele nunca pede assinatura ou transação. Alguns jogos podem ter recursos opcionais de carteira; sempre leia o que está sendo solicitado.",
  "Are the NFT cards for sale?": "As cartas NFT estão à venda?", "Not yet. The cards on this site are concept-art previews and minting is not live. Prices shown are planned values and may change.": "Ainda não. As cartas são prévias de arte conceitual e o mint ainda não está disponível. Os preços exibidos são valores planejados e podem mudar.",
  "Is any of this an investment?": "Isso é um investimento?", "No. AI STUDIO OWL explores artificial intelligence and digital creativity. Nothing here is financial advice or a promise of returns or value, and digital items can lose all of their value. Only spend what you would spend on entertainment.": "Não. O AI STUDIO OWL explora inteligência artificial e criatividade digital. Nada aqui é aconselhamento financeiro ou promessa de retorno ou valorização; itens digitais podem perder todo o valor. Gaste apenas o que gastaria com entretenimento.",
  "Will you ever ask for my seed phrase?": "Vocês pedirão minha frase-semente?", "Never. Do not share your seed phrase or private key with anyone, and be careful with anyone who messages you first asking you to connect a wallet or sign something. The official links are listed in the Join section of this page.": "Nunca. Não compartilhe sua frase-semente ou chave privada. Tenha cuidado com quem enviar mensagens primeiro pedindo conexão de carteira ou assinatura. Os links oficiais estão na seção de comunidade desta página.",
  "What does Experiment or Prototype mean?": "O que significa Experimento ou Protótipo?", "These are early builds. They can have bugs, change quickly, or be reset as we learn what makes them fun.": "São versões iniciais. Podem conter bugs, mudar rapidamente ou ser reiniciadas enquanto descobrimos como torná-las mais divertidas.",
  "Where do I follow updates?": "Onde acompanho as novidades?", "The Studio Log on this page lists what ships. The Join section has the community links and the waitlist as soon as they are open.": "O Diário do Estúdio nesta página lista as novidades. A seção de comunidade reúne os links oficiais e a lista de espera, quando estiver disponível.",
   
  "The AI World Owl universe is live": "O universo AI World Owl está no ar", "Read the prologue and open the dossier of every Operator, from Orion to Vex.": "Leia o prólogo e abra o dossiê de cada Operador, de Orion a Vex.",
  "Operator card previews": "Prévia das cartas de Operadores", "Eight collectible concept cards are on display. Minting is not live yet.": "Oito cartas colecionáveis conceituais estão em exibição. O mint ainda não está disponível."
});

Object.assign(dictionaries.es, {
    
  "OPEN FULL PAGE": "ABRIR PÁGINA COMPLETA", "SUBSCRIBE ON YOUTUBE": "SUSCRÍBETE EN YOUTUBE", 
    "MEET THE LEGENDS": "CONOCE A LAS LEYENDAS",
   "THE VAULT": "LA BÓVEDA", "THE GENESIS COLLECTION": "LA COLECCIÓN GÉNESIS", "THE DIVINE & OPERATORS": "DIVINIDADES Y OPERADORES", "THE DIVINE": "LO DIVINO", "VIEW IN 3D": "VER EN 3D",
  "READ BIO": "LEER BIOGRAFÍA", "CONCEPT ART // PREVIEW ONLY // MINTING IS NOT LIVE": "ARTE CONCEPTUAL // SOLO VISTA PREVIA // MINT NO DISPONIBLE",
  "WHAT'S NEW": "NOVEDADES", "THE STUDIO LOG": "REGISTRO DEL ESTUDIO", "SHIPPING": "PUBLICANDO", "IN PUBLIC.": "EN PÚBLICO.",
  "THE COMMUNITY": "LA COMUNIDAD", "THE OWL UNIVERSE": "AL UNIVERSO OWL", "NEW IDEAS. NEW WORLDS.": "NUEVAS IDEAS. NUEVOS MUNDOS.",
  "BE PART OF WHAT'S NEXT.": "FORMA PARTE DE LO QUE VIENE.", "FOLLOW AI STUDIO OWL": "SIGUE A AI STUDIO OWL",
  "Follow our official channels for new AI projects, experiments, creator culture, games and platform announcements.": "Sigue nuestros canales oficiales para conocer nuevos proyectos de IA, experimentos, cultura de creadores, juegos y novedades de la plataforma.",
  "The future community token for the AI STUDIO OWL ecosystem. Official launch details will be published on our verified channels.": "El futuro token comunitario del ecosistema AI STUDIO OWL. Los detalles oficiales del lanzamiento se publicarán en nuestros canales verificados.",
  "The token has not launched. There is no official contract address, market price, liquidity pool, or trading link at this time. Beware of impersonators and unofficial tokens.": "El token aún no se ha lanzado. No existe una dirección de contrato oficial, precio de mercado, pool de liquidez ni enlace de negociación. Cuidado con imitadores y tokens no oficiales.",
  "TICKER": "TICKER", "EXPERIMENT": "EXPERIMENTO", "PROTOTYPE": "PROTOTIPO", "LIVE": "EN VIVO", 
  "A snake game with an idle twist. Collect coins to grow, take down rivals, or let the Auto-Bot play while you are away. Opens in a new tab.": "Un juego de serpientes con mecánicas idle. Recoge monedas para crecer, derrota rivales o deja que el Auto-Bot juegue mientras estás fuera. Se abre en una nueva pestaña.",
  "An idle auto-battler RPG in the universe of the Grid. Summon Operators, build a 5-slot formation, clear 100 campaign stages, run dungeons and the Ancient Tower, and gear up with Obsidian, Lunar and Thread sets. Opens in a new tab.": "Un RPG auto-battler idle en el universo de Grid. Invoca Operadores, crea una formación de 5 espacios, supera 100 etapas de campaña, explora mazmorras y la Torre Antigua y equipa conjuntos Obsidiana, Lunar y Thread. Se abre en una nueva pestaña.",
  "An idle grid bomber. Send your Operators into the field to plant bombs, blow open chests and farm $BOMBERSI while you are away. Manage stamina, speed and luck, and level up legends like Jax and Orion. Opens in a new tab.": "Un bomber de cuadrícula con mecánicas idle. Envía a tus Operadores a colocar bombas, abrir cofres y conseguir $BOMBERSI mientras estás fuera. Gestiona energía, velocidad y suerte y mejora leyendas como Jax y Orion. Se abre en una nueva pestaña.",
  "Do I need a wallet to play?": "¿Necesito una billetera para jugar?", "Are the NFT cards for sale?": "¿Las cartas NFT están a la venta?", "Is any of this an investment?": "¿Esto es una inversión?",
  "Will you ever ask for my seed phrase?": "¿Alguna vez pedirán mi frase semilla?", "What does Experiment or Prototype mean?": "¿Qué significa Experimento o Prototipo?", "Where do I follow updates?": "¿Dónde sigo las novedades?",
   "The AI World Owl universe is live": "El universo AI World Owl ya está disponible", "Operator card previews": "Vistas previas de cartas de Operadores"
});

Object.assign(dictionaries["pt-BR"], {
  "VIDEO SERIES": "SÉRIE DE VÍDEOS", "OWL VIDEO SERIES": "SÉRIE OWL", "CINEMATIC SERIES": "SÉRIE CINEMATOGRÁFICA",
  "AI STUDIO OWL // ORIGINAL STORIES": "AI STUDIO OWL // HISTÓRIAS ORIGINAIS",
  "Cinematic stories from the AI STUDIO OWL universe. New episodes are in development.": "Histórias cinematográficas do universo AI STUDIO OWL. Novos episódios em desenvolvimento.",
  "Step into the Grid. Discover the AI WORLD OWL universe.": "Entre na Grid. Descubra o universo AI WORLD OWL.",
  "AI WORLD OWL — Alpha online": "AI WORLD OWL — Alpha online",
  "AI WORLD OWL and OWL GRIDBREAKERS are available as early Alpha prototypes through the Games section.": "AI WORLD OWL e OWL GRIDBREAKERS estão disponíveis como protótipos Alpha na seção Jogos.",
  "Both Alpha games open in your browser. The website wallet button is optional and never requests a signature or transaction.": "Os dois jogos Alpha abrem no navegador. A carteira do website é opcional e nunca solicita assinatura ou transação."
});
Object.assign(dictionaries.es, {
  "VIDEO SERIES": "SERIE DE VÍDEOS", "OWL VIDEO SERIES": "SERIE OWL", "CINEMATIC SERIES": "SERIE CINEMATOGRÁFICA",
  "AI STUDIO OWL // ORIGINAL STORIES": "AI STUDIO OWL // HISTORIAS ORIGINALES",
  "Cinematic stories from the AI STUDIO OWL universe. New episodes are in development.": "Historias cinematográficas del universo AI STUDIO OWL. Nuevos episodios en desarrollo.",
  "Step into the Grid. Discover the AI WORLD OWL universe.": "Entra en Grid. Descubre el universo AI WORLD OWL.",
  "AI WORLD OWL — Alpha online": "AI WORLD OWL — Alpha en línea",
  "AI WORLD OWL and OWL GRIDBREAKERS are available as early Alpha prototypes through the Games section.": "AI WORLD OWL y OWL GRIDBREAKERS están disponibles como prototipos Alpha en la sección Juegos.",
  "Both Alpha games open in your browser. The website wallet button is optional and never requests a signature or transaction.": "Ambos juegos Alpha se abren en el navegador. La billetera del sitio es opcional y nunca solicita una firma o transacción."
});

// Games page and the World Owl Survival download copy (audit fix).
Object.assign(dictionaries["pt-BR"], {
  "Survive the wild. Endure the night. Discover our flagship survival game.": "Sobreviva na natureza. Enfrente a noite. Conheça nosso jogo de sobrevivência principal.",
  "AI STUDIO OWL / GAME STUDIO": "AI STUDIO OWL / ESTÚDIO DE JOGOS",
  "FLAGSHIP PROJECT // SURVIVAL": "PROJETO PRINCIPAL // SOBREVIVÊNCIA",
  "Explore an abandoned world, gather resources and survive the night. Available for Windows and Android in public testing.": "Explore um mundo abandonado, colete recursos e sobreviva à noite. Disponível para Windows e Android em teste público.",
  "SURVIVAL": "SOBREVIVÊNCIA", "WINDOWS": "WINDOWS", "ANDROID": "ANDROID",
  "DOWNLOAD NOW": "BAIXAR AGORA", "SHARE": "COMPARTILHAR",
  "Public test build": "Versão de teste pública", "Installation guide": "Guia de instalação",
  "WORLD OWL SURVIVAL · DOWNLOADS": "WORLD OWL SURVIVAL · DOWNLOADS",
  "Direct links are unavailable right now. Use the download page below.": "Os links diretos estão indisponíveis agora. Use a página de downloads.",
  "Game catalogue": "Catálogo de jogos", "Select language": "Selecionar idioma", "Navigation": "Navegação",
  "AI STUDIO OWL · GAMES": "AI STUDIO OWL · JOGOS",
  "WORLD OWL SURVIVAL is a downloadable game. The website wallet button is optional and never requests a signature or transaction.": "WORLD OWL SURVIVAL é um jogo para baixar. O botão de carteira do site é opcional e nunca solicita assinatura ou transação."
});
Object.assign(dictionaries.es, {
  "Survive the wild. Endure the night. Discover our flagship survival game.": "Sobrevive en la naturaleza. Resiste la noche. Descubre nuestro juego de supervivencia principal.",
  "AI STUDIO OWL / GAME STUDIO": "AI STUDIO OWL / ESTUDIO DE JUEGOS",
  "FLAGSHIP PROJECT // SURVIVAL": "PROYECTO PRINCIPAL // SUPERVIVENCIA",
  "Explore an abandoned world, gather resources and survive the night. Available for Windows and Android in public testing.": "Explora un mundo abandonado, reúne recursos y sobrevive a la noche. Disponible para Windows y Android en prueba pública.",
  "SURVIVAL": "SUPERVIVENCIA", "WINDOWS": "WINDOWS", "ANDROID": "ANDROID",
  "DOWNLOAD NOW": "DESCARGAR AHORA", "SHARE": "COMPARTIR",
  "Public test build": "Versión de prueba pública", "Installation guide": "Guía de instalación",
  "WORLD OWL SURVIVAL · DOWNLOADS": "WORLD OWL SURVIVAL · DESCARGAS",
  "Direct links are unavailable right now. Use the download page below.": "Los enlaces directos no están disponibles ahora. Usa la página de descargas.",
  "Game catalogue": "Catálogo de juegos", "Select language": "Seleccionar idioma", "Navigation": "Navegación",
  "AI STUDIO OWL · GAMES": "AI STUDIO OWL · JUEGOS",
  "WORLD OWL SURVIVAL is a downloadable game. The website wallet button is optional and never requests a signature or transaction.": "WORLD OWL SURVIVAL es un juego descargable. El botón de billetera del sitio es opcional y nunca solicita una firma o transacción."
});

Object.assign(dictionaries["pt-BR"], owlTwinsTranslations["pt-BR"]);
Object.assign(dictionaries.es, owlTwinsTranslations.es);

Object.assign(dictionaries["pt-BR"], {"TOOLS":"FERRAMENTAS","CREATORS":"CRIADORES","Back to main site":"Voltar ao site principal","Back to Tools":"Voltar às ferramentas","AI assistant":"Assistente de IA","Open OWL_AI chat":"Abrir chat da OWL_AI","Explore the assistant, its development roadmap and release history.":"Explore o assistente, seu roadmap de desenvolvimento e o histórico de versões.","AI responses depend on service availability.":"As respostas da IA dependem da disponibilidade do serviço."});
Object.assign(dictionaries.es, {"TOOLS":"HERRAMIENTAS","CREATORS":"CREADORES","Back to main site":"Volver al sitio principal","Back to Tools":"Volver a herramientas","AI assistant":"Asistente de IA","Open OWL_AI chat":"Abrir chat de OWL_AI","Explore the assistant, its development roadmap and release history.":"Explora el asistente, su hoja de ruta de desarrollo y el historial de versiones.","AI responses depend on service availability.":"Las respuestas de IA dependen de la disponibilidad del servicio."});

Object.assign(dictionaries["pt-BR"], {"GRID BOMBER + IDLE":"BOMBER EM GRADE + IDLE","SNAKE + IDLE":"COBRA + IDLE","Send your Operators into the arena, break open chests and develop your team through idle progression. Relaunch in preparation.":"Envie seus Operadores para a arena, abra baús e evolua sua equipe com progressão idle. Relançamento em preparação.","Collect coins, grow your snake, challenge rivals and let an Auto-Bot play while you are away. Relaunch in preparation.":"Colete moedas, cresça, enfrente rivais e deixe um Auto-Bot jogar enquanto você estiver ausente. Relançamento em preparação.","IDLE GRID FARMING":"FARM IDLE EM GRADE","BROWSER GAME":"JOGO DE NAVEGADOR","SNAKE ARENA":"ARENA DE COBRAS","AUTO-BOT IDLE PLAY":"MODO IDLE AUTOMÁTICO"});
Object.assign(dictionaries.es, {"GRID BOMBER + IDLE":"BOMBER DE CUADRÍCULA + IDLE","SNAKE + IDLE":"SERPIENTE + IDLE","Send your Operators into the arena, break open chests and develop your team through idle progression. Relaunch in preparation.":"Envía a tus Operadores a la arena, abre cofres y mejora tu equipo mediante progresión idle. Relanzamiento en preparación.","Collect coins, grow your snake, challenge rivals and let an Auto-Bot play while you are away. Relaunch in preparation.":"Recoge monedas, crece, desafía a rivales y deja que un Auto-Bot juegue mientras estás ausente. Relanzamiento en preparación.","IDLE GRID FARMING":"FARM IDLE EN CUADRÍCULA","BROWSER GAME":"JUEGO DE NAVEGADOR","SNAKE ARENA":"ARENA DE SERPIENTES","AUTO-BOT IDLE PLAY":"MODO IDLE AUTOMÁTICO"});

Object.assign(dictionaries["pt-BR"], {"DISCOVER OUR GAMES AND EXPERIMENTAL WORLDS.":"DESCUBRA NOSSOS JOGOS E MUNDOS EXPERIMENTAIS.","Explore our game catalogue, from playable alpha builds to upcoming releases.":"Explore nosso catálogo de jogos, de versões alpha jogáveis a futuros lançamentos."});
Object.assign(dictionaries.es, {"DISCOVER OUR GAMES AND EXPERIMENTAL WORLDS.":"DESCUBRE NUESTROS JUEGOS Y MUNDOS EXPERIMENTALES.","Explore our game catalogue, from playable alpha builds to upcoming releases.":"Explora nuestro catálogo de juegos, desde versiones alfa jugables hasta próximos lanzamientos."});

Object.assign(dictionaries["pt-BR"], {"BLOCKCHAIN & CRYPTO":"BLOCKCHAIN E CRIPTO","EXPLORE BLOCKCHAIN":"EXPLORAR BLOCKCHAIN","EXPLORE OUR BLOCKCHAIN INITIATIVES AND COMMUNITY TOKEN PROJECT.":"EXPLORE NOSSAS INICIATIVAS BLOCKCHAIN E O PROJETO DE TOKEN DA COMUNIDADE.","Explore our blockchain initiatives and community token project.":"Explore nossas iniciativas blockchain e o projeto de token da comunidade.","Three gateways. Explore our games, creative technology and blockchain ecosystem.":"Três portais. Explore nossos jogos, tecnologia criativa e ecossistema blockchain.","EXPLORE TOOLS":"EXPLORAR FERRAMENTAS"});
Object.assign(dictionaries.es, {"BLOCKCHAIN & CRYPTO":"BLOCKCHAIN Y CRIPTO","EXPLORE BLOCKCHAIN":"EXPLORAR BLOCKCHAIN","EXPLORE OUR BLOCKCHAIN INITIATIVES AND COMMUNITY TOKEN PROJECT.":"EXPLORA NUESTRAS INICIATIVAS BLOCKCHAIN Y EL PROYECTO DE TOKEN COMUNITARIO.","Explore our blockchain initiatives and community token project.":"Explora nuestras iniciativas blockchain y el proyecto de token comunitario.","Three gateways. Explore our games, creative technology and blockchain ecosystem.":"Tres portales. Explora nuestros juegos, tecnología creativa y ecosistema blockchain.","EXPLORE TOOLS":"EXPLORAR HERRAMIENTAS"});

const originalText = new WeakMap<Text, { original: string; rendered: string }>();
const originalAttributes = new WeakMap<Element, Map<string, { original: string; rendered: string }>>();
let activeLanguage: SiteLanguage = "en";
let observer: MutationObserver | null = null;
const textAttributes = ["aria-label", "title", "placeholder", "alt"] as const;

function translateTree(root: ParentNode): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Text | null;
  while ((node = walker.nextNode() as Text | null)) {
    let state = originalText.get(node);
    if (!state) {
      const value = node.nodeValue ?? "";
      state = { original: value, rendered: value };
      originalText.set(node, state);
    } else if (node.nodeValue !== state.rendered) {
      // Another component updated this text node; adopt the new source before translating it.
      state.original = node.nodeValue ?? "";
    }
    const original = state.original;
    const trimmed = original.trim();
    const translated = activeLanguage === "en" ? trimmed : (dictionaries[activeLanguage][trimmed] ?? trimmed);
    const start = trimmed ? original.indexOf(trimmed) : -1;
    const target = start >= 0 ? original.slice(0, start) + translated + original.slice(start + trimmed.length) : original;
    if (node.nodeValue !== target) node.nodeValue = target;
    state.rendered = target;
  }
  if (root instanceof Element) {
    const elements = [root, ...root.querySelectorAll("*")];
    for (const el of elements) {
      let saved = originalAttributes.get(el);
      if (!saved) { saved = new Map(); originalAttributes.set(el, saved); }
      for (const attr of textAttributes) {
        const value = el.getAttribute(attr);
        if (value === null) continue;
        let state = saved.get(attr);
        if (!state) { state = { original: value, rendered: value }; saved.set(attr, state); }
        else if (value !== state.rendered) state.original = value;
        const translated = activeLanguage === "en" ? state.original : (dictionaries[activeLanguage][state.original] ?? state.original);
        if (translated !== value) el.setAttribute(attr, translated);
        state.rendered = translated;
      }
    }
  }
}

export function setSiteLanguage(language: SiteLanguage): void {
  activeLanguage = language;
  document.documentElement.lang = language === "pt-BR" ? "pt-BR" : language;
  try { if (language === "en") sessionStorage.removeItem("aiowl-language"); else sessionStorage.setItem("aiowl-language", language); } catch { /* storage may be disabled */ }
  translateTree(document.body);
  document.querySelectorAll<HTMLButtonElement>("[data-language]").forEach((button) => {
    const selected = button.dataset.language === language;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

export function initLanguageSwitcher(): void {
  let initial: SiteLanguage = "en";
  try {
    const saved = sessionStorage.getItem("aiowl-language");
    if (saved === "pt-BR" || saved === "es") initial = saved;
  } catch { /* fresh session falls back to English */ }
  document.querySelectorAll<HTMLButtonElement>("[data-language]").forEach((button) => {
    button.addEventListener("click", () => {
      const language = button.dataset.language;
      if (language === "pt-BR" || language === "es" || language === "en") setSiteLanguage(language);
    });
  });
  setSiteLanguage(initial);
  if (!observer) {
    observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "childList") record.addedNodes.forEach((n) => { if (n instanceof Element) translateTree(n); else if (n instanceof Text && n.parentElement) translateTree(n.parentElement); });
        else if (record.type === "characterData" && record.target instanceof Text) translateTree(record.target.parentElement ?? document.body);
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  }
}
