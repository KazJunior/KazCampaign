export interface ChangeDetail {
  highlight: string;
  description: string;
  type?: 'buff' | 'nerf' | 'new' | 'fix';
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  isLatest?: boolean;
  tag: string;
  changes: ChangeDetail[];
}

export const GAME_CHANGELOG: ChangelogEntry[] = [
  {
    version: 'v3.0',
    date: '11 de Dezembro de 2026',
    title: 'Grande Atualização 3.0: Redesign Completo de UI/UX, Guarda-Roupa 3D, Loja de Skins (116 Skins) & 7 Novas Linhagens',
    isLatest: true,
    tag: 'Grande Atualização 3.0',
    changes: [
      {
        highlight: 'Nova Loja de Skins Diária, Moedas Arco-Íris & 116 Skins Exclusivas',
        description: 'Inaugurada a Loja de Skins Diária com rotação automática à meia-noite (3 ofertas de Ouro + 2 ofertas Lendárias de Moedas Arco-Íris por dia) e preview 3D ao vivo. Foram adicionadas 116 novas skins exclusivas (4 por classe em todas as 29 classes), equipadas com paletas temáticas próprias, acabamento metálico premium e acessórios 3D exclusivos (coroas reais, halos rúnicos/solares, asas imperiais e dracônicas, lâminas orbitantes, brasões dorsais e auras duplas). Ganhe Moedas Arco-Íris na Fase Diária (+5/dia) e em Fases de Chefe (+2).',
        type: 'new',
      },
      {
        highlight: '7 Novas Linhagens Jogáveis & Missões de Desbloqueio (Total: 27 Linhagens)',
        description: 'Adicionadas 7 novas linhagens com visuais 3D, avatares 2D e missões exclusivas: Raiju (arco elétrico de 25% em 1 inimigo adjacente em ataques/skills de alvo único), Golem (-10% dano mágico recebido e Escudo inicial de 15% HP), Hidra (regenera 5% HP/turno sem aplicar Cura Excessiva), Felino (+15% dano em inimigos isolados), Corvídeo (-1T nos cooldowns ativos ao abater), Dríade (invocações recebem o buff Fortalecido no 1º turno: +20% dano e Escudo de 10% HP) e Kobold (+20% dano em ataques a 4+ casas de distância).',
        type: 'new',
      },
      {
        highlight: 'Novo Guarda-Roupa 3D Interativo em 360°',
        description: 'Nova tela de Guarda-Roupa 3D para inspecionar, girar e testar em tempo real todas as skins e linhagens desbloqueadas em cada herói, com pré-visualização imediata e refinamentos nos modelos 3D (.glb) das classes e skins.',
        type: 'new',
      },
      {
        highlight: 'Reformulação Completa de UI/UX & Bestiário 3D',
        description: 'Redesign visual completo do Hub da Campanha, Seleção de Equipe, Seleção de Linhagens, Telas de Level-Up, Configurações e Bestiário — agora equipado com palco 3D interativo para visualizar monstros e chefes em tempo real e nova identidade de cores.',
        type: 'new',
      },
    ],
  },
  {
    version: 'v2.8',
    date: '10 de Dezembro de 2026',
    title: 'Animações 3D em GLB, Mega Atualização de VFX, 15 Invocações 3D & Escalonamento Mágico do Invocador',
    isLatest: false,
    tag: 'Animações, VFX & Invocações',
    changes: [
      {
        highlight: 'Novo Sistema de Animações 3D Nativas (Rigging GLB)',
        description: 'Implementado o controlador de animações 3D (GlbAnimationController) integrado ao motor de combate, reproduzindo clipes nativos de repouso (idle), caminhada, ataque básico, conjuração de habilidades, impacto e derrota diretamente dos modelos rigados no Blender.',
        type: 'new',
      },
      {
        highlight: 'Mega Atualização de Efeitos Visuais (VFX) por Classe',
        description: 'Expandido amplamente o sequenciador de VFX com novos primitivos exclusivos por classe (selos rúnicos, cortes estilizados, feixes, projéteis e impactos temáticos), garantindo identidade visual dedicada para habilidades, ataques básicos e invocações.',
        type: 'new',
      },
      {
        highlight: '15 Modelos 3D Dedicados para Invocações & Pré-carregamento',
        description: 'Todas as invocações jogáveis agora contam com miniaturas .glb exclusivas e pré-carregamento automático na batalha: Lobo Astral, Guardião de Rocha, Espírito de Chamas, Coelho Lunar, Titã Behemoth, Totens do Xamã (Nascente, Trovão e Guardião), Construtos do Artífice (Torreta Balista, Bobina Voltaica e Drone Reparador), Esqueleto e os 3 tipos de Barris de Pólvora. As Versões Paralelas da Dançarina do Tempo agora também herdam a skin equipada.',
        type: 'new',
      },
      {
        highlight: 'Balanceamento do Invocador: Todas as Invocações Escalam com MAG',
        description: 'O Lobo Astral passou a herdar 80% do MAG do Invocador (em vez de 80% do ATK). Além disso, os ataques básicos e habilidades de todas as 5 invocações do Invocador (Lobo Astral, Guardião de Rocha, Espírito de Chamas, Coelho Lunar e Titã Behemoth — incluindo Mordida Astral e Esmagamento Sísmico) agora causam dano mágico escalando com 100% do MAG da criatura.',
        type: 'buff',
      },
    ],
  },
  {
    version: 'v2.7',
    date: '04 de Dezembro de 2026',
    title: 'Reformulação Visual 3D no Blender (.GLB), Visualizador 3D & Correção de Modelos',
    isLatest: false,
    tag: 'Reformulação Visual 3D',
    changes: [
      {
        highlight: 'Reformulação Completa dos Modelos 3D no Blender (.GLB)',
        description: 'Mais de 100 modelos 3D estilizados foram esculpidos e atualizados em .glb para heróis, skins, monstros, obstáculos de cenário e todos os grandes chefes da campanha e chefes secretos (incluindo Arauto dos Espectros, Vulcanus, Arquimago das Runas, Valgar, Quimera Ancestral e suas formas divididas, Fantasma do Tempo, Verme Cósmico, Kage Corrompido, Núcleo Null-0, Cavaleiro do Eclipse, Astaroth, Leviatã e Malakor).',
        type: 'new',
      },
      {
        highlight: 'Novo Visualizador de Modelos 3D',
        description: 'Adicionada interface dedicada de visualização 3D em 360° para inspecionar miniaturas de heróis, skins, monstros, chefes, invocações e elementos do tabuleiro em tempo real.',
        type: 'new',
      },
      {
        highlight: 'Correção de Modelos Invisíveis & Proteção no Carregador 3D',
        description: 'Corrigido erro de transparência (alpha zerado em máscara) que tornava 45 modelos .glb — incluindo Goblin Salteador, Bruxa dos Espinhos e diversas classes — invisíveis em batalha, com proteção defensiva adicionada ao carregador de modelos 3D.',
        type: 'fix',
      },
    ],
  },
  {
    version: 'v2.6',
    date: '02 de Dezembro de 2026',
    title: 'Dimensão Secreta da Ruptura do Código, Classe Oculta Shinobi da Ruptura & Rework das 4 Eras de Malakor',
    isLatest: false,
    tag: 'Conteúdo Secreto & Chefes',
    changes: [
      {
        highlight: 'Nova Dimensão Secreta: 10 Fases da Ruptura do Código (Glitch)',
        description: 'Adicionados 10 novos setores secretos (Setor 0x01 ao 0x10) ocultos além das fronteiras do mapa da campanha, habitados por anomalias digitais inéditas como Espectro de Pixel, Drone Corrompido, Sentinela Firewall, Assassino Binário, Tecelão de Erros, Golem de Estática e Dead Pixels.',
        type: 'new',
      },
      {
        highlight: 'Novos Chefes Secretos: Kage Corrompido & Núcleo Null-0 (Arquiteto da Falha)',
        description: 'Dois chefes inéditos comandam a Ruptura do Código: o mini-chefe Kage Corrompido (Eco 404) e o chefe final Núcleo Null-0 (6.000 HP), que distorce a batalha com Desync Espacial (troca de posições), Escudo Kernel com Rollback (Ctrl+Z), invocação de Dead Pixels explosivos, Stack Overflow em cone e formatação da arena (rm -rf /) aos 50% de vida.',
        type: 'new',
      },
      {
        highlight: 'Nova Classe Oculta: Shinobi da Ruptura & Medidor de Glitch (FPS)',
        description: 'Desbloqueada ao vencer os 10 setores da Ruptura do Código. Combate utilizando o Medidor de Glitch que derruba a taxa de quadros de 60 → 30 → 15 → 0 FPS (Modo Desperto / Overclock), potencializando todas as suas 13 habilidades (incluindo a suprema Tela Azul Fatal), com upgrades permanentes, skins e missões de classe próprias.',
        type: 'new',
      },
      {
        highlight: 'Rework Completo do Chefe Final: As 4 Eras de Malakor',
        description: 'O confronto final contra Malakor foi totalmente reformulado em 4 Eras progressivas que evocam ecos da campanha (Era I: Abismo & Forja, Era II: Sangue & Quimera, Era III: Vazio & Eclipse e Era IV: O Fim de Todas as Eras). Destruir os Orbes das Eras antes que Malakor os absorva causa 300 de Dano Verdadeiro fixo no chefe e concede recompensas táticas à equipe (cura, buff de ataque e redução de recargas).',
        type: 'new',
      },
      {
        highlight: 'Padronização Temática de Nomes (Cronos)',
        description: 'Uniformizadas todas as referências temporais da campanha, habilidades, bestiário e cultistas sob a identidade de Cronos.',
        type: 'fix',
      },
    ],
  },
  {
    version: 'v2.5',
    date: '27 de Novembro de 2026',
    title: 'Rework do Canhoneiro & Cavaleiro, Melhorias de Torres do Artífice & Ajustes do Alquimista',
    isLatest: false,
    tag: 'Reworks & Melhorias',
    changes: [
      {
        highlight: 'Rework do Canhoneiro: Barris de Pólvora & Reações em Cadeia',
        description: 'O Canhoneiro agora posiciona até 3 barris simultâneos no tabuleiro em 3 variantes táticas — Barril de Pólvora (explosão 3×3 que ignora 15% de armadura), Barril de Estilhaços (ignora escudos e reduz defesa em 20%) e Barril Gravitacional (puxa inimigos em raio 2 e aplica Silêncio) — podendo chutá-los e detoná-los em Reações em Cadeia com dano crescente (+10% até +30%).',
        type: 'new',
      },
      {
        highlight: 'Rework do Cavaleiro: Ímpeto de Galope, Canto & Atropelamento',
        description: 'Adicionadas mecânicas exclusivas de cavalaria: Ímpeto de Galope (+6% de dano por casa percorrida no turno, até +24%), Canto (permite mover novamente após atacar) e Atropelamento Real em linha reta atravessando formações inimigas.',
        type: 'new',
      },
      {
        highlight: 'Sistema de Melhoria de Construtos do Artífice',
        description: 'Implementadas 3 habilidades dedicadas de engenharia em campo (Manutenção de Campo, Calibração Modular e Sobrecarga do Núcleo) que evoluem, reparam e estendem a duração (até 6 turnos) da Torreta Balista, Bobina Voltaica e Drone Reparador com bônus exclusivos por tipo de torre.',
        type: 'new',
      },
      {
        highlight: 'Buff & Ajustes do Alquimista',
        description: 'As misturas cumulativas do Alquimista agora duram pelos próximos 2 Ataques Normais (em vez de apenas 1) e todas as suas habilidades tiveram a recarga reduzida em 1 turno, respeitando corretamente suas recargas próprias ao evoluir de nível.',
        type: 'buff',
      },
      {
        highlight: 'Correção de Sincronização de Ouro & Sistema de Cupons',
        description: 'Corrigida condição de corrida que podia reverter o saldo de ouro durante salvamentos simultâneos na nuvem e estabilizado o sistema de resgate de cupons promocionais.',
        type: 'fix',
      },
    ],
  },
  {
    version: 'v2.4',
    date: '26 de Novembro de 2026',
    title: '4 Novas Classes (Xamã, Artífice, Cavaleiro Montado e Canhoneiro), Desafios de Desbloqueio & Balanceamento',
    isLatest: false,
    tag: 'Novas Classes',
    changes: [
      {
        highlight: 'Nova Classe: Xamã (Totens Espirituais, Cura & Maldições)',
        description: 'Místico espiritual de alcance 3 com 10 habilidades aprendíveis e 2 habilidades exclusivas de Missão de Classe (Ascensão Espiritual e Tempestade dos Espíritos). Invoca 3 totens 3D inalvejáveis (2 turnos de duração, 5 turnos de recarga) — Totem da Nascente (cura aliada), Totem do Trovão (descarga elétrica) e Totem Guardião (escudo protetor) — além de contar com 5 níveis de upgrade, 3 skins e 3 missões de classe.',
        type: 'new',
      },
      {
        highlight: 'Nova Classe: Artífice (Torretas Mecânicas, Drones & Engenharia Arcana)',
        description: 'Engenheiro híbrido de alcance 3 com 10 habilidades aprendíveis e 2 habilidades de Missão de Classe (Canhão Tesla Portátil e Barreira Aegis Mecânica). Monta 3 construtos 3D táticos no tabuleiro — Torreta Balista, Bobina Tesla e Drone Médico — além de disparar lasers perfurantes, ganchos magnéticos, minas e granadas de choque, com 5 níveis de upgrade, 3 skins e 3 missões.',
        type: 'new',
      },
      {
        highlight: 'Nova Classe: Cavaleiro (Cavalaria Pesada Montada)',
        description: 'Guerreiro de elite montado em um corcel de guerra 3D blindado com alta mobilidade (MOV 4), 10 habilidades aprendíveis de carga, empurrão, salto montado e justa, mais 2 habilidades de Missão de Classe (Lança Real Imparável e Carga dos Campeões), 5 níveis de upgrade, 3 skins exclusivas (incluindo montarias temáticas) e 3 missões.',
        type: 'new',
      },
      {
        highlight: 'Nova Classe: Canhoneiro (Artilharia Pesada & Bombardeio)',
        description: 'Especialista em pólvora pesada de alcance 4 armado com um canhão portátil de alto calibre, 10 habilidades aprendíveis com explosões em área, quebra de armadura, recuo tático e queimaduras, além de 2 habilidades de Missão de Classe (Canhão Colossal e Chuva de Obuses Suprema), 5 níveis de upgrade, 3 skins e 3 missões.',
        type: 'new',
      },
      {
        highlight: 'Novos Desafios Táticos de Desbloqueio das 4 Classes',
        description: 'As 4 novas classes são desbloqueadas cumprindo desafios específicos de composição e linhagem: Cavaleiro (vencer a Fase 10 com um Guerreiro de linhagem Centauro na equipe), Xamã (vencer a Fase 15 com Necromante e Curandeiro no mesmo time), Canhoneiro (vencer a Fase 20 com Arqueiro e Sniper no time) e Artífice (vencer a Fase 20 com Invocador, Necromante e Mago Rúnico no mesmo time).',
        type: 'new',
      },
      {
        highlight: 'Balanceamento Geral das 4 Novas Classes & Invocações',
        description: 'Atributos base, crescimento por nível, upgrades permanentes, multiplicadores de habilidades, escudos e escalonamento dos totens do Xamã e construtos do Artífice foram calibrados frente às classes equivalentes do jogo, garantindo identidade tática única sem desequilibrar a campanha.',
        type: 'buff',
      },
    ],
  },
  {
    version: 'v2.3',
    date: '26 de Novembro de 2026',
    title: 'Rework do Omnimago (Reações Elementais), Novas Condições Congelando & Ventania e Upgrades',
    isLatest: false,
    tag: 'Rework & Sistema Elemental',
    changes: [
      {
        highlight: 'Rework Completo do Omnimago & Sistema de Reações Elementais',
        description: 'O Omnimago foi totalmente reformulado com 15 habilidades (incluindo 4 novas habilidades normais — Salto Prismático, Relâmpago Glacial, Ciclone Vulcânico e Harmonia dos Quatro Elementos — e 2 habilidades exclusivas de Missão de Classe: Feixe de Convergência Prismática e Singularidade dos Quatro Elementos). Atingir inimigos já afetados por efeitos elementais (Queimadura, Congelando, Eletrificado ou Ventania) ativa Reações Elementais como Choque Térmico, Supercondutor, Sobrecarga Explosiva, Tempestade Ígnea, Nevasca Paralisante, Estilhaço Glacial, Arco Ciclônico, Tempestade Estática, Catarse Térmica, Fusão Criovoltaica, Fúria Piroclástica e Colapso Criogênico, exibidas diretamente na prévia de ataque.',
        type: 'new',
      },
      {
        highlight: 'Suprema do Omnimago: Apocalipse Prismático com Animação 3D e Fala na Tela',
        description: 'A habilidade suprema Apocalipse Prismático agora possui animação 3D exclusiva com cúpula cósmica, convergência dos 4 orbes elementais, pilar prismático celeste, 4 ondas de choque coloridas, efeito visual prismático na tela e fala dramática com Mandala Tetra-Elemental animada. Além do dano em área massiva (raio 2), aplica todos os 4 efeitos elementais (Queimadura, Congelando, Eletrificado e Ventania) por 2 turnos nos inimigos atingidos e ganha +15% de dano por efeito elemental já ativo.',
        type: 'new',
      },
      {
        highlight: 'Nova Condição Elemental do Mago de Gelo: Congelando (-20% DEF/RES)',
        description: 'Todas as habilidades ofensivas do Mago de Gelo (além de inimigos empurrados pela Muralha de Gelo) agora aplicam a condição Congelando, que reduz em 20% tanto a Defesa Física quanto a Resistência Mágica do alvo por 1 turno, com indicador visual dedicado no painel e anel cristalino 3D.',
        type: 'buff',
      },
      {
        highlight: 'Nova Condição Elemental do Mago de Vento: Ventania (-1 Movimento)',
        description: 'As habilidades ofensivas e repulsoras do Mago de Vento agora aplicam, além do empurrão, a condição Ventania, reduzindo em 1 o alcance de movimento dos inimigos por 1 turno, com indicador próprio na interface e anel ciclônico 3D.',
        type: 'buff',
      },
      {
        highlight: 'Balanceamento do Omnimago & Padronização de Efeitos',
        description: 'Calibrados os multiplicadores de dano e recargas de todas as habilidades do Omnimago ao padrão do jogo, removidos os atordoamentos das reações elementais (substituídos por quebra de defesa, redução de dano de 1 turno e lentidão) e padronizado o escalonamento de Eletrificado para 1% da vida máxima por casa movida.',
        type: 'buff',
      },
      {
        highlight: 'Correção: Omnimago na Tela de Upgrades da Base',
        description: 'Adicionados os 5 níveis de aprimoramento permanente do Omnimago na Base de Operações (Centelha Prismática até Soberano dos Quatro Elementos), corrigindo sua ausência na aba de Upgrades de Classes.',
        type: 'fix',
      },
    ],
  },
  {
    version: 'v2.2',
    date: '29 de Outubro de 2026',
    title: '5 Novas Linhagens (Minotauro, Anjo, Demônio, Nefalim, Fênix) & Missões Variadas',
    isLatest: false,
    tag: 'Linhagens & Missões',
    changes: [
      {
        highlight: '5 Novas Linhagens Ancestrais (13 no Total)',
        description: 'Adicionadas as linhagens Minotauro (+30 HP, +6 ATK, +4 DEF e Fúria Indomável: até +35% de dano proporcional à Vida perdida), Anjo (+1 Mov, +25% Cura/Escudo, regenera 5% HP/turno, +15 HP, +6 MAG, +5 RES), Demônio (Ignora 20% DEF/RES inimiga, 10% Lifesteal, +7 ATK, +7 MAG), Nefalim (Híbrido de Anjo e Demônio: Ignora 15% DEF/RES, 10% Lifesteal, regenera 4% HP/turno, +15 HP, +5 ATK/MAG, +3 DEF/RES) e Fênix (Renasce das cinzas com 50% HP 1x por batalha ao sofrer dano fatal, ataques aplicam Queimadura, +20 HP, +6 MAG).',
        type: 'new',
      },
      {
        highlight: 'Desafios Táticos Hardcore de Desbloqueio de Linhagens',
        description: 'Cada uma das 10 linhagens especiais exige uma façanha tática hardcore: 200 Dracos Vulcânicos abatidos (Dragonoide), 15 Vitórias acima da Fase 10 em até 5 turnos (Orc), 15 Vitórias Consecutivas sem classes de cura/suporte (Vampiro), 25.000 de Vida restaurada (Celestial), 120 Efeitos de Status aplicados em inimigos (Feérico), 50 Abates com herói abaixo de 20% HP (Minotauro), 15 Chefes derrotados sem perder heróis (Anjo), 100 Golpes de 400+ de dano em um único inimigo (Demônio), 100 Vitórias combinando Luz e Trevas na equipe (Nefalim) e 10 Vitórias contra Chefes restando apenas 1 herói vivo (Fênix).',
        type: 'new',
      },
      {
        highlight: 'Linhagem Ancestral: Dragonoide',
        description: 'O Dragonoide assume exclusivamente o posto de linhagem ancestral. Concede +4 DEF, +4 RES, +15 HP e incinera inimigos com Queimadura por 2 turnos a cada ataque.',
        type: 'new',
      },
    ],
  },
  {
    version: 'v2.1',
    date: '29 de Outubro de 2026',
    title: 'Sistema de Linhagens Ancestrais: Escolha a Raça de Cada Herói',
    isLatest: false,
    tag: 'Novo Sistema Tático',
    changes: [
      {
        highlight: 'Novo Sistema de Linhagens Ancestrais',
        description: 'Antes de iniciar qualquer expedição, cada herói da sua equipe pode escolher sua linhagem ancestral: Humano, Elfo, Anão, Orc, Vampiro, Celestial, Draconato ou Feérico.',
        type: 'new',
      },
      {
        highlight: 'Bônus e Identidades Únicas por Linhagem',
        description: 'Cada linhagem concede atributos e um efeito exclusivo: Humanos (+1 Mov, +15 HP, +15% Ouro), Elfos (+1 Alcance, +8 MAG, +3 RES), Anões (+35 HP, +5 DEF, +4 RES), Orcs (+8 ATK, +20 HP, +2 DEF), Vampiros (15% Roubo de Vida/Lifesteal, +4 ATK, +4 MAG), Celestiais (Regenera 6% HP/turno, +20% Cura/Escudo, +5 RES), Draconatos (Ataques aplicam Queimadura, +4 DEF, +4 RES, +15 HP) e Feéricos (Escudo Protetor inicial de 25% HP, +1 Mov, +3 RES).',
        type: 'buff',
      },
      {
        highlight: 'Configuração Rápida & Visual no Menu de Equipe',
        description: 'Gerencie e alterne a linhagem de qualquer herói com um clique diretamente no modal de Seleção de Equipe e consulte os selos de linhagem nos cartões da expedição e na barra lateral de combate.',
        type: 'new',
      },
    ],
  },
  {
    version: 'v2.0',
    date: '29 de Outubro de 2026',
    title: 'Modo Fase Diária: Desafio Aleatório & Recompensa de 20 Mil de Ouro',
    isLatest: false,
    tag: 'Novo Modo de Jogo',
    changes: [
      {
        highlight: 'Novo Modo: Fase Diária (Desafio Diário)',
        description: 'Um novo modo de fase diária aleatória acessível diretamente pelo Centro de Expedição. A cada 24 horas, exatamente à meia-noite, um desafio inédito é gerado com equipe, habilidades sorteadas e monstros totalmente aleatórios.',
        type: 'new',
      },
      {
        highlight: 'Tentativas Ilimitadas & Sem Penalidades',
        description: 'O jogador pode realizar a fase diária quantas vezes quiser ao longo do dia até conseguir passar. Derrotas ou desistências não consomem a tentativa diária nem afetam o progresso da campanha principal.',
        type: 'buff',
      },
      {
        highlight: 'Recompensa Diária de 20.000 de Ouro',
        description: 'Ao passar a fase diária pela primeira vez no dia, o jogador é recompensado com exatamente 20.000 de ouro adicionados diretamente ao seu saldo de tesouro permanente.',
        type: 'buff',
      },
      {
        highlight: 'Reset Diário Sincronizado à Meia-Noite',
        description: 'O desafio só pode ser concluído 1 vez por dia e reseta automaticamente a cada 24 horas, exatamente às 00:00:00 com um cronômetro regressivo em tempo real no menu e modal do desafio.',
        type: 'new',
      },
    ],
  },
  {
    version: 'v1.9',
    date: '29 de Outubro de 2026',
    title: 'Nova Classe Oculta Omnimago & Grande Atualização de Balanceamento',
    isLatest: false,
    tag: 'Nova Classe & Balanceamento',
    changes: [
      {
        highlight: 'Nova Classe Oculta: Omnimago (Mestre dos 4 Elementos)',
        description: 'Desperte o poder tetra-elemental derrotando o chefe da Fase 25 com uma equipe composta estritamente por magos. O Omnimago comanda simultaneamente Fogo, Gelo, Vento e Raio com 9 habilidades arcanas devastadoras, miniatura 3D exclusiva, skins cósmicas e missões de classe.',
        type: 'new',
      },
      {
        highlight: 'Enigma dos Cristais Elementais na Fase 25',
        description: 'Quatro cristais ancestrais interativos (Fogo, Vento, Gelo e Raio) foram espalhados no mapa do Arquimago das Runas. Ao ativá-los, a heresia e traição do Mago Rúnico que roubou a magia em busca da imortalidade são reveladas em um enigma sagrado.',
        type: 'new',
      },
      {
        highlight: 'Privacidade e Anti-Spoiler no Menu de Missões',
        description: 'As classes secretas e ocultas (Samurai do Vazio e Omnimago) agora são mantidas em total sigilo no menu de Missões de Classe e Guarda-Roupa até que o jogador conclua seu respectivo enigma e as desbloqueie.',
        type: 'fix',
      },
      {
        highlight: 'Facilidade e Precisão na Seleção de Inimigos',
        description: 'Otimizada a seleção de alvos inimigos para ataques básicos e magias direcionadas, permitindo selecionar o alvo tanto através da sua miniatura 3D quanto pela casa correspondente no tabuleiro.',
        type: 'fix',
      },
      {
        highlight: 'Rework Completo do Cavaleiro Mágico',
        description: 'Conjunto de habilidades totalmente reformulado: Lâmina Radiante (dano mágico e escudo de 80% do dano causado); Corte Luminoso em cone (-20% de resistência mágica por 2 turnos); Bênção da Aurora (escudo mágico de 70% MAG para si e um aliado); Aura do Triunfo (+15% de dano por 3 turnos para si e um aliado); e Corte Perfurante em linha reta (ignora escudos e 20% de resistência).',
        type: 'buff',
      },
      {
        highlight: 'Reformulação e Dinamismo do Assassino',
        description: 'Eliminadas habilidades repetidas com a introdução de novos recursos táticos como Arremesso de Adagas e Bomba de Fumaça. O Golpe de Execução agora concede Invisibilidade ao abater o alvo (em vez de ação extra) e o silêncio de Corte Asfixiante foi balanceado para 1 turno.',
        type: 'buff',
      },
      {
        highlight: 'Balanceamento Global de Heróis & Magos',
        description: 'Ajustes finos em múltiplos heróis: Druida (Ira de Gaia ajustada para 160% de dano e Santuário das Feras com 5 turnos de recarga); Mago Rúnico (Glifo para 190% e Convergência para 180%); Berserker (Execução para 180% e Frenesi para 200%); Paladino (Escudo Sagrado agora concede escudo de 10% da vida máxima própria e escala com 80% de magia, sem provocação); Lanceiro (1ª habilidade reformulada para 180% que ignora escudos; Meteoro Estelar para 170% de dano e escudo de 70% do ataque); Bardo (buff de +20% de dano, escudo de 60% MAG e +1 MOV; Réquiem para 150%); Mago de Gelo (Cometa para 170% e Esfera Criogênica para 200% com 6 de recarga); Sniper (Projétil de Antimatéria para 230% e Disparo Orbital para 200%); Mago Elétrico (Arco Voltaico para 180% com Eletrificado; Ira de Thoris para 170% com escudo de 60% MAG e Eletrificado); e Mago de Vento (Vendaval para 170% e Tufão para 160%).',
        type: 'buff',
      },
    ],
  },
  {
    version: 'v1.8',
    date: '27 de Outubro de 2026',
    title: 'Novo Modo Treino & Bonecos de Prática 3D',
    isLatest: false,
    tag: 'Novo Modo de Jogo',
    changes: [
      {
        highlight: 'Novo Campo de Treinamento (Modo Treino)',
        description: 'Um modo livre dedicado onde os jogadores podem selecionar e testar qualquer uma das 17 classes da campanha livremente em equipes de 1 a 4 heróis, mantendo a classe secreta/oculta preservada.',
        type: 'new',
      },
      {
        highlight: 'Bonecos de Treino com Miniaturas 3D Dedicadas',
        description: 'Implementados bonecos de palha e madeira em 3D: Boneco de Treino Padrão (neutro), Boneco Blindado (70 de Defesa Física) e Boneco Rúnico (70 de Resistência Mágica). Os bonecos são estáticos e não atacam.',
        type: 'new',
      },
      {
        highlight: 'Ferramentas de Prática & Medidor de Dano (DPS)',
        description: 'Painel em combate com botões para Zerar Recargas instantaneamente, Curar Equipe, Reiniciar Bonecos e medidor em tempo real de Dano Total, Maior Golpe e Número de Ataques.',
        type: 'new',
      },
      {
        highlight: 'Configuração de Presets de Nível',
        description: 'Possibilidade de escolher o nível da equipe de treino (Nível 1, 5, 10 com 5 habilidades ou 20 supremo) e cenários de bonecos (Alvo Único, Trio Tático ou Batalhão AoE).',
        type: 'new',
      },
    ],
  },
  {
    version: 'v1.7',
    date: '26 de Outubro de 2026',
    title: 'Teto de Movimentação (Máx 4 Casas) & Mira em Área',
    isLatest: false,
    tag: 'Balanceamento & QoL',
    changes: [
      {
        highlight: 'Reformulação Completa das Habilidades de Vulcanus (Boss da Fase 20)',
        description: 'Vulcanus, Titã das Forjas, recebeu um conjunto de habilidades reformulado: 1° Golpe Esmaga-Escudo (230% de dano físico e rouba o escudo do alvo); 2° Baforada Vulcânica em cone (200% de dano físico, queima e -2 Movimento); 3° Bigorna Incandescente (+300 de escudo e reduz o dano de todos os heróis em 30% por 2 ataques/turnos); 4° Fissura Tectônica em cruz (200% de dano físico e arremessa os heróis para as bordas do mapa); 5° Investida Sísmica (salto até o inimigo mais distante, 210% de dano e atordoamento); e mantida a habilidade suprema Terremoto Primordial ativada com metade da vida.',
        type: 'buff',
      },
      {
        highlight: 'IA dos Monstros & Navegação de Obstáculos (Pathfinding Inteligente)',
        description: 'Corrigida a inteligência artificial dos monstros que ficavam presos atrás de pedras e pilares sem se mover ou atacar. A IA agora calcula rotas reais contornando obstáculos via busca em largura (BFS), permitindo que contornem rochas para alcançar os heróis.',
        type: 'fix',
      },
      {
        highlight: 'Espaçamento Tático dos Monstros nas Fases',
        description: 'Monstros redistribuídos nas fases para eliminar agrupamentos colados que facilitavam dano em área excessivo. Cada monstro agora mantém ao menos 2 casas de distância dos demais, posicionando tanques na linha de frente e suportes/arqueiros na retaguarda.',
        type: 'buff',
      },
      {
        highlight: 'Ajustes no Mini Boss da Fase 25 (Arquimago das Runas)',
        description: 'A vida do Arquimago das Runas foi aumentada para 55.000 HP, seu Vórtice do Vazio agora possui 250% de escalonamento, o Selo de Bloqueio Concussivo atordoa em formato de cruz (+) e o Raio Rúnico Perfurante ignora escudos. Além disso, dois Tecelões de Glifos foram posicionados nas pontas para acompanhá-lo no combate.',
        type: 'buff',
      },
      {
        highlight: 'Alcance de Movimentação dos Monstros (+1 MOV na Fase 10+)',
        description: 'A partir da Fase 10, todos os monstros e chefes tiveram seu alcance de movimentação aumentado em +1 casa (respeitando o teto global de 4 casas).',
        type: 'buff',
      },
      {
        highlight: 'Restauração de Bônus de Movimento com Teto Máximo (4 Casas)',
        description: 'Os bônus de movimento em itens e pets (incluindo o Voo Celestial da Águia de Cristal) foram restabelecidos, agora com uma trava global de equilíbrio: a movimentação de qualquer personagem não pode ultrapassar 4 casas no tabuleiro.',
        type: 'buff',
      },
      {
        highlight: 'Mira de Magias em Área em Slots com Aliados',
        description: 'Corrigido o bloqueio que impedia selecionar o slot onde um herói aliado está posicionado ao conjurar habilidades em área. Agora é possível mirar em qualquer casa válida dentro do alcance para atingir inimigos ou aliados ao redor do ponto escolhido.',
        type: 'fix',
      },
      {
        highlight: 'Buff no Assassino (Vida Base e Ataque Base)',
        description: 'A classe Assassino recebeu um aumento substancial em seus atributos base para melhorar sua durabilidade e letalidade: Vida base aumentada de 70 para 100 (+30 HP) e Ataque base aumentado de 29 para 32 (+3 ATK).',
        type: 'buff',
      },
      {
        highlight: 'Precisão na Seleção de Casas e Desvinculação da Barra de Vida',
        description: 'As barras de vida flutuantes e auras visuais foram tornadas 100% transparentes ao clique (não interceptam raycasts), desvinculando-as da seleção de unidades e permitindo selecionar, movimentar ou mirar livremente na casa imediatamente acima de qualquer personagem sem interferência.',
        type: 'fix',
      },
      {
        highlight: 'Buff no Curandeiro (+10% Poder Base de Cura Arredondado para Cima e +10% Vida Perdida)',
        description: 'Todas as habilidades de cura do Curandeiro tiveram seus valores base de cura aumentados e arredondados para cima (Cura Sagrada: 105% MAG, Círculo de Renovação: 95% MAG, Purificação: 85% MAG, Luz Restauradora: 140% MAG, Onda Vital: 120% MAG e Milagre Supremo: 155% MAG), além de curarem um adicional fixo de +10% da vida perdida do alvo.',
        type: 'buff',
      },
      {
        highlight: 'Atualização Dinâmica do Texto de Habilidades Evoluídas',
        description: 'Corrigido o problema em que o texto descritivo das habilidades permanecia com os valores iniciais (Nv. 1) após a evolução. Agora as porcentagens de dano, poder de cura, valores de escudo e penetração de armadura se atualizam dinamicamente em tempo real em todas as telas (modal de evolução, painel de habilidades e HUD de combate).',
        type: 'fix',
      },
    ],
  },
  {
    version: 'v1.6',
    date: '24 de Outubro de 2026',
    title: 'Recargas Táticas, Formatos de AoE de Chefes & Melhorias de QoL',
    isLatest: false,
    tag: 'Balanceamento & QoL',
    changes: [
      {
        highlight: 'Cooldown Mínimo de Stun, Cura e Taunt (4 Turnos)',
        description: 'Todas as habilidades de atordoamento (stun), cura/sustentação/roubo de vida e provocação (taunt) agora possuem tempo de recarga mínimo de 4 turnos para todas as classes, monstros e chefes.',
        type: 'nerf',
      },
      {
        highlight: 'Padrões Únicos de AoE para Chefes',
        description: 'Habilidades em área dos chefes foram redesenhadas com alcances e formatos táticos distintos: Cones direcionais, Cruzes ampliadas, Linhas de 5 casas e Clivagens (Cleave), aprofundando o posicionamento no tabuleiro.',
        type: 'new',
      },
      {
        highlight: 'Seleção Direta em Unidades Estunadas',
        description: 'Corrigida a trava de controle ao clicar em uma unidade atordoada, permitindo agora selecionar normalmente outros heróis ou casas livres do tabuleiro sem precisar apertar Esc.',
        type: 'fix',
      },
      {
        highlight: 'Checar Inventário na Escolha de Equipamento',
        description: 'Adicionado botão dedicado e atalho rápido (tecla I) na tela de escolha de recompensas de combate, permitindo abrir o inventário com sobreposição clara para comparar itens antes de escolher.',
        type: 'new',
      },
      {
        highlight: 'Dano de Habilidades de Inimigos Normais (+20% na Fase 10+)',
        description: 'Inimigos comuns a partir da Fase 10 agora têm o multiplicador de dano de suas habilidades aumentado em 20% (ex: 100% vai para 120%, 150% para 180%), com atualização dinâmica da descrição.',
        type: 'buff',
      },
      {
        highlight: 'Áreas de Efeito Táticas para Inimigos Normais',
        description: 'Inimigos normais com habilidades em área agora possuem formatos únicos de alcance tático como Cones, Cruzes de 5 casas, Linhas Perfurantes e Varreduras Frontais (Cleave).',
        type: 'new',
      },
      {
        highlight: 'Correção de Cura e Escudo Excessivos',
        description: 'Corrigido o debuff de cura excessiva e escudo excessivo que eram removidos prematuramente no fim do turno. Agora persistem devidamente para o turno consecutivo, reduzindo a cura e o escudo em 50% caso o mesmo aliado seja curado/protegido repetidamente.',
        type: 'fix',
      },
      {
        highlight: 'Ajuste de Preço dos Magos Elementais',
        description: 'Corrigido o valor de recrutamento do Mago Elétrico e do Mago de Vento para 100.000 de Ouro, padronizando o custo com o Mago de Gelo e as demais classes avançadas compráveis.',
        type: 'fix',
      },
    ],
  },
  {
    version: 'v1.5',
    date: '23 de Outubro de 2026',
    title: 'Santuário dos Pets: Ovos, Incubação & Companheiros de Batalha',
    tag: 'Grande Atualização',
    changes: [
      {
        highlight: 'Sistema de Pets & Ovos de Companheiro',
        description: 'Os jogadores agora podem obter ovos derrotando monstros (1% de chance em monstros comuns, 25% em Mini-Chefes e 100% garantido ao derrotar Chefes). Limite de até 20 ovos no ninho.',
        type: 'new',
      },
      {
        highlight: 'Raridades de Ovos & Chances',
        description: 'Ovos com raridades visuais distintas: Branco (Comum - 40%), Verde (Incomum - 30%), Azul (Raro - 20%), Roxo (Épico - 9%) e Dourado (Lendário - 1%).',
        type: 'new',
      },
      {
        highlight: 'Incubadora por Raridade & Chocar com Ouro',
        description: 'Tempo de incubação balanceado por raridade: Comum (1h), Incomum (2h), Raro (3h), Épico (5h) e Lendário (8h), ou chocado imediatamente por 10.000 de Ouro. Pets repetidos são convertidos em ouro.',
        type: 'new',
      },
      {
        highlight: 'Efeitos Bônus & Habilidades Ativas com Maior Status do Grupo',
        description: 'Equipe um pet antes das expedições! Suas habilidades ativas agora escalam diretamente com o maior status da equipe (maior Ataque, maior Magia ou maior Defesa entre os heróis vivos). Ativáveis a partir do Turno 3 (1 uso por batalha).',
        type: 'buff',
      },
      {
        highlight: 'Almanaque de Pets (41 Exemplares)',
        description: 'Catálogo completo no Santuário contendo 15 Comuns, 10 Incomuns, 8 Raros, 5 Épicos e 3 Lendários com detalhes, filtros de coleção e lore.',
        type: 'new',
      },
    ],
  },
  {
    version: 'v1.4',
    date: '23 de Outubro de 2026',
    title: 'Alcance de Provocação & Dano Mínimo em Chefes',
    tag: 'Balanceamento',
    changes: [
      {
        highlight: 'Provocação com Alcance (3 Casas)',
        description: 'O Grito de Provocação do Guerreiro agora possui alcance de 3 casas (aoeRadius: 3), afetando ameaças próximas com feedback visual imediato (Provocado!).',
        type: 'new',
      },
      {
        highlight: 'Duração da Provocação (1 Turno)',
        description: 'Efeitos de provocação foram reduzidos para 1 turno de duração e agora persistem estrategicamente durante toda a fase de ataque dos inimigos.',
        type: 'buff',
      },
      {
        highlight: 'Dano Mínimo contra Chefes no Ataque Básico',
        description: 'Ataques normais (sem habilidade) causam no mínimo 2% da vida do boss nos 2 primeiros chefes (até a Fase 10: Devorador e Astaroth) e 1% para todos os chefes subsequentes.',
        type: 'buff',
      },
    ],
  },
  {
    version: 'v1.3',
    date: '22 de Outubro de 2026',
    title: 'Modelos 3D dos Monstros & Correção de Escudos',
    tag: 'Visual & Balanceamento',
    changes: [
      {
        highlight: 'Modelos 3D Detalhados (Fases 11 a 50)',
        description: 'Novas miniaturas e modelos 3D exclusivos para todos os monstros normais dos Atos II a V.',
        type: 'new',
      },
      {
        highlight: 'Correção de Absorção de Escudo',
        description: 'Corrigido bug em que escudos impediam dano residual de atingir a vida da unidade após o rompimento da barreira.',
        type: 'fix',
      },
      {
        highlight: 'Ajuste de Habilidades do Mago e Druida',
        description: 'Tempos de recarga de cura e barreiras ajustados; remoção de escudos acumulativos em habilidades puras de agro.',
        type: 'buff',
      },
      {
        highlight: 'Nova Suprema do Paladino',
        description: 'Imposição da Justiça reformulada para golpe físico devastador de 180% com ativação imediata de provocação.',
        type: 'new',
      },
    ],
  },
  {
    version: 'v1.2',
    date: '20 de Outubro de 2026',
    title: 'Áreas de Efeito em Cone & Novos Bosses 3D',
    tag: 'Conteúdo & Bosses',
    changes: [
      {
        highlight: 'Expansão de Áreas de Efeito (Cone)',
        description: 'Habilidades em formato de cone agora cobrem 3 fileiras progressivas (1, 3 e 5 casas) com +1 casa de alcance.',
        type: 'buff',
      },
      {
        highlight: 'Miniaturas Exclusivas de Chefes',
        description: 'Designs visuais 3D únicos para todos os 10 chefes e mini-bosses da campanha com bases reforçadas.',
        type: 'new',
      },
      {
        highlight: 'Sincronização em Nuvem de Itens & Base',
        description: 'Upgrades da base, itens catalogados e inventário agora salvam e sincronizam com a conta em nuvem.',
        type: 'fix',
      },
    ],
  },
  {
    version: 'v1.1',
    date: '18 de Outubro de 2026',
    title: 'Otimização Mobile & Reformulação do Arqueiro',
    tag: 'Jogabilidade & Mobile',
    changes: [
      {
        highlight: 'Navegação Touch no Tabuleiro 3D',
        description: 'Suporte a gestos de arrastar o dedo para mover a câmera livremente no celular sem conflitos de mira.',
        type: 'new',
      },
      {
        highlight: 'Reformulação do Arqueiro',
        description: 'Arsenal reconstruído com foco em alcance superior (até 5 casas), perfuração de armadura e dano de longo alcance.',
        type: 'buff',
      },
      {
        highlight: 'Progressão por Nível dos Heróis',
        description: 'Escolha de novas habilidades ou evolução de feitiços a cada marco de nível e ganho de atributos distribuíveis.',
        type: 'new',
      },
    ],
  },
  {
    version: 'v1.0',
    date: '15 de Outubro de 2026',
    title: 'Lançamento Oficial — Campanha dos 50 Níveis',
    tag: 'Lançamento',
    changes: [
      {
        highlight: 'Modo Aventura Contínua (50 Fases)',
        description: 'Campanha completa em 5 Atos com 14 classes desbloqueáveis, sistema de morte permanente de run e ouro acumulativo.',
        type: 'new',
      },
      {
        highlight: 'Catálogo de Itens & Forja da Base',
        description: 'Mais de 60 itens de raridades Comum, Rara, Épica e Lendária com melhorias permanentes na Base.',
        type: 'new',
      },
      {
        highlight: 'Ranking Global & Modo Offline',
        description: 'Suporte a ranking mundial online de pontuação e modo convidado 100% offline no navegador.',
        type: 'new',
      },
    ],
  },
];
