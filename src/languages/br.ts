import type English from './en.ts'

export default {
  ping: {
    description:
      '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms\n**Reprodutor**: {playerPing}ms',
    descriptionNoPlayer: '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms',
    title: 'Informações de Ping'
  },
  commands: {
    '247': 'Ativa/desativa o modo 24/7',
    ping: 'Mostra o ping com o discord',
    language: 'Define o idioma do bot',
    play: 'Toca uma música por pesquisa ou URL.',
    'play-file': 'Toca um arquivo do seu computador.',
    pause: 'Pausa a música',
    resume: 'Retoma a música',
    stop: 'Para a música',
    skip: 'Pula a música atual',
    previous: 'Toca a música anterior',
    queue: 'Mostra a fila de músicas com controles',
    nowplaying: 'Mostra a música que está tocando',
    volume: 'Define o volume',
    clear: 'Limpa a fila de músicas',
    shuffle: 'Embaralha a fila',
    loop: 'Define o modo de repetição',
    autoplay: 'Ativa/desativa a reprodução automática',
    filters: 'Aplica filtros de áudio',
    jump: 'Pula para uma posição específica na fila',
    remove: 'Remove uma música da fila',
    grab: 'Pega a música atual e envia para suas DMs',
    lyrics: 'Obtém a letra da música atual',
    export: 'Exporta a fila',
    import: 'Importa uma fila de um arquivo',
    destroy: 'Destrói o reprodutor de música',
    changelog: 'Mostra o log de alterações do bot',
    help: 'Mostra os comandos disponíveis',
    invite: 'Obtém o link de convite do bot',
    search: 'Busca uma música nas plataformas de música',
    seek: 'Avança para uma posição específica na música',
    restart: 'Reinicia a música',
    status: 'Mostra o status do bot',
    tts: 'Gerar e enviar uma mensagem TTS',
    karaoke: 'Iniciar uma sessão de karaokê com letras sincronizadas',
    roulette: 'Tocar uma música aleatória da fila',
    sources: 'Listar fontes de música disponíveis',
    playlists: 'Gerenciar suas playlists'
  },
  player: {
    ends: 'Termina',
    noVoiceChannel:
      'Você precisa estar em um canal de voz para usar este comando.',
    noPlayer: 'Nenhum reprodutor de música encontrado.',
    noTrack: 'Nenhuma faixa está tocando no momento.',
    alreadyPaused: 'A música já está pausada.',
    alreadyResumed: 'A música já está tocando.',
    paused: 'Música pausada.',
    resumed: 'Música retomada.',
    stopped: 'Música parada.',
    destroyed: 'Reprodutor de música destruído.',
    cleanupFailed:
      'O reprodutor parou localmente, mas houve uma falha ao encerrar a sessão remota.',
    queueEmpty: 'A fila está vazia.',
    queueCleared: 'Fila limpa.',
    trackAdded: 'Adicionou **[{title}]({uri})** à fila.',
    playlistAdded:
      'Adicionou a playlist **[`{name}`]({uri})** ({count} faixas) à fila.',
    noTracksFound: 'Nenhuma faixa encontrada para a pesquisa fornecida.',
    invalidPosition: 'A posição deve ser entre 1 e {max}.',
    jumpedTo: 'Pulou para a música {position}.',
    jumpedToSong: 'Pulou para a música "{title}".',
    songNotFound: 'Não foi possível encontrar "{title}" na fila.',
    alreadyAtPosition: 'Já está na posição 1.',
    alreadyPlaying: '"{title}" já está tocando.',
    volumeSet: 'Volume definido para {volume}%.',
    autoplayEnabled: 'A reprodução automática foi **ativada**.',
    autoplayDisabled: 'A reprodução automática foi **desativada**.',
    loopEnabled: 'A repetição foi **ativada**.',
    loopDisabled: 'A repetição foi **desativada**.',
    filterApplied: 'Filtro **{filter}** aplicado.',
    filtersCleared: 'Todos os filtros foram removidos.',
    filterInvalid: 'Filtro inválido.',
    nowPlaying: 'Tocando Agora',
    requestedBy: 'Pedido por',
    duration: 'Duração',
    author: 'Autor',
    loop: 'Repetição',
    queueSize: 'Tamanho da Fila',
    none: 'Nenhum',
    track: 'Faixa',
    restarted: 'Música reiniciada',
    shuffled: 'Fila embaralhada',
    skipped: 'Música pulada',
    previousPlayed: 'Tocando anterior',
    previousAdded: 'Adicionado anterior',
    removedSong: 'Música removida',
    fileAdded: 'Adicionado à fila',
    noTrackFound: 'Nenhuma faixa encontrada',
    autoplay: 'autoplay'
  },
  seek: {
    time: 'Posição: 90, 1:30, 1h20m, +15, -30s ou 50%',
    invalid:
      'Informe uma posição antes de {end}, por exemplo: 0:00, +10s ou 50%.',
    unavailable: 'Não é possível mudar a posição nesta faixa.',
    changed: 'A faixa mudou. Use /seek novamente.',
    forward: 'Avançar {time}',
    back: 'Voltar {time}',
    skipped: 'Avançou {time}',
    rewound: 'Voltou {time}',
    failed: 'Não foi possível mudar a posição. Tente novamente.'
  },
  mode247: {
    title: 'Modo 24/7',
    enabled: 'O modo 24/7 foi ativado',
    disabled: 'O modo 24/7 foi desativado'
  },
  export: {
    success: 'Fila exportada com URLs para importação'
  },
  import: {
    emptyFile: 'O arquivo está vazio',
    noValidTracks: 'Nenhuma faixa válida encontrada no arquivo',
    importing: 'Importando {count} faixas...',
    complete: 'Importação Concluída',
    successfullyImported: 'Importado com sucesso: **{count}** faixas',
    failedToImport: 'Falha ao importar: **{count}** faixas',
    totalQueueSize: 'Tamanho total da fila: **{count}** faixas'
  },
  grab: {
    sentToDm: 'Enviei os detalhes da faixa para suas DMs.',
    dmError:
      'Não consegui te enviar uma DM. Por favor, verifique suas configurações de privacidade.'
  },
  help: {
    start: 'Início',
    playback: 'Reprodução',
    library: 'Biblioteca',
    tools: 'Ferramentas',
    system: 'Sistema',
    commands: 'Comandos',
    summary: {
      start: 'Encontre uma música e comece a ouvir.',
      playback: 'Controle a faixa atual e os efeitos de áudio.',
      queue: 'Veja as próximas faixas e altere a ordem.',
      library: 'Salve faixas e gerencie playlists.',
      tools: 'Busque músicas e consulte informações do bot.',
      system: 'Mude o idioma ou reinicie a reprodução.'
    }
  },
  lyrics: {
    title: 'Letra',
    error: 'Erro na Letra',
    noLyricsFound: 'Nenhuma letra encontrada',
    serviceUnavailable: 'Serviço de letras indisponível',
    syncedLyrics: 'Letra Sincronizada',
    textLyrics: 'Letra em Texto',
    noActivePlayer: 'Nenhum reprodutor ativo encontrado'
  },
  jump: {
    noSongsInQueue: 'Nenhuma música na fila',
    specifyPositionOrName:
      'Por favor, especifique um número de posição ou o nome da música'
  },
  filters: {
    '8d': '8D',
    equalizer: 'Equalizador',
    karaoke: 'Karaokê',
    timescale: 'Escala de Tempo',
    tremolo: 'Tremolo',
    vibrato: 'Vibrato',
    rotation: 'Rotação',
    distortion: 'Distorção',
    channelMix: 'Mixagem de Canais',
    lowPass: 'Filtro Passa-Baixa',
    bassboost: 'Reforço de Graves',
    slowmode: 'Modo Lento',
    nightcore: 'Nightcore',
    vaporwave: 'Vaporwave',
    clear: 'Limpar',
    invalidFilter: 'Filtro selecionado inválido.'
  },
  search: {
    noVoiceChannel: '🎵 Entre em um canal de voz primeiro!',
    noResults: '🔍 Nenhum resultado encontrado. Tente outra plataforma!',
    trackAdded: '✅ Adicionado à fila',
    searchError: '❌ Falha na busca. Por favor, tente novamente.',
    genericError: '❌ Ocorreu um erro. Por favor, tente novamente.',
    invalidQuery: '❌ Pesquisa muito curta ou com caracteres inválidos',
    failedToJoinVoice: '❌ Falha ao entrar no canal de voz.'
  },
  status: {
    intro:
      'Olá, sou o **{bot}**, um bot de música criado por {creator}. Este é o meu status atual:',
    uptime: 'Tempo ativo',
    players: 'Players',
    playing: 'Tocando',
    lavalinkNodes: 'Nós do Lavalink',
    ping: 'Ping',
    servers: 'Servidores',
    users: 'Usuários'
  },
  tts: {
    generated: 'Mensagem TTS gerada'
  },
  karaoke: {
    label: 'Karaokê',
    sessionEnded: 'Sessão de karaoke encerrada',
    noActivePlayer: 'Nenhum reprodutor ativo encontrado',
    sessionAlreadyActive:
      'Já tem um karaokê em andamento. Encerre a sessão atual antes de iniciar outra.',
    noLyricsAvailable:
      'Nenhuma letra sincronizada disponível. Tente uma música diferente.',
    stop: 'Parar',
    final: 'Último verso',
    changed: 'A faixa mudou',
    finished: 'A faixa terminou',
    stopped: 'Karaokê encerrado por {user}'
  },
  roulette: {
    playingRandom: '🎲 Tocando música aleatória: **{title}** por **{author}**',
    error: 'Ocorreu um erro ao tocar música aleatória!'
  },
  volume: {
    rangeError: 'Use um número entre `0 - 200`.'
  },
  invite: {
    description:
      'Cansado de bots que bloqueiam recursos atrás de paywalls ou requisitos de voto? O Kenium é diferente:\n\n- **Grátis para Sempre**: Todos os recursos, todas as plataformas (YouTube, Spotify, SoundCloud, Vimeo) – sem taxas, sem anúncios.\n- **Música 24/7**: Áudio de alta qualidade, respostas rápidas, zero tempo de inatividade.\n- **Fácil de Usar**: Apenas digite /tocar – fila instantânea, sem configuração complicada.\n- **Código Aberto**: Código transparente, sempre disponível para revisão.\n- **Recursos Ilimitados**: Playlists, filtros, reforço de graves – tudo gratuito.\n- **Desenvolvido com Aqualink**: Gerenciador de lavalink rápido, estável e confiável.\n\nSem caça-níqueis. Sem votação. Apenas aperte o play e divirta-se.\n\n**Quer mais?** Clique nos botões abaixo!\nNão quer mais? [`Clique aqui para me convidar`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)',
    supportServer: 'Servidor de Suporte',
    github: 'GitHub',
    website: 'Site'
  },
  queue: {
    title: 'Fila',
    page: 'Página {current} de {total}',
    nowPlaying: '🎵 Tocando Agora',
    comingUp: '📋 A Seguir',
    queueEmpty: 'Fila Vazia',
    noTracksInQueue:
      '🔭 **Nenhuma faixa na fila**\n\nUse `/tocar` para adicionar algumas músicas!',
    tip: '*Dica: Você pode pesquisar ou usar URLs*',
    pause: 'Pausar',
    resume: 'Retomar',
    loopOn: 'Repetir: Ativado',
    loopOff: 'Repetir: Desativado',
    refresh: 'Atualizar',
    clear: 'Limpar',
    noActivePlayerFound: '❌ Nenhum reprodutor ativo encontrado',
    errorDisplayingQueue: '❌ Ocorreu um erro ao exibir a fila',
    omitted: 'Ignoradas: {count}.'
  },
  errors: {
    general: 'Ocorreu um erro',
    notFound: 'Não encontrado',
    noPermission: 'Você não tem permissão para usar este comando',
    databaseError: 'Falha ao salvar as configurações',
    commandError: 'Ocorreu um erro ao executar o comando',
    unsupportedContentType: 'Tipo de conteúdo não suportado.',
    cooldown: 'Tente novamente {time}.',
    failed: 'Falha na reprodução',
    owner: 'Só o dono da playlist pode usar este controle.',
    sameVoice: 'Entre no mesmo canal de voz que o bot.',
    limit: 'O limite da fila é de 1.000 faixas.',
    cancelled: 'Carregamento cancelado.',
    serverOnly: 'Use em um servidor.',
    previous: 'Não há faixa anterior'
  },
  success: {
    languageSet: 'Idioma alterado com sucesso para **{lang}**!',
    settingAlreadySet: 'Já respondo em **{lang}** neste servidor.'
  },
  playlist: {
    create: {
      invalidName: 'Nome Inválido',
      nameTooLong:
        'O nome da playlist deve ter menos de {maxLength} caracteres.',
      limitReached: 'Limite de Playlists Atingido',
      maxPlaylists: 'Você pode ter no máximo {max} playlists.',
      exists: 'Playlist Existe',
      alreadyExists: 'Uma playlist chamada "{name}" já existe!',
      created: 'Playlist Criada',
      name: 'Nome',
      status: 'Status',
      readyForTracks: 'Pronto para músicas!',
      addTracks: 'Adicionar Músicas',
      viewPlaylist: 'Ver Playlist'
    },
    add: {
      nothingAdded: 'Nada Adicionado',
      nothingAddedDesc:
        'Nenhuma música nova foi adicionada. Elas podem já existir na playlist ou nenhuma correspondência foi encontrada.',
      tracksAdded: 'Músicas Adicionadas',
      trackAdded: 'Música Adicionada',
      track: 'Música',
      added: 'Adicionadas',
      total: 'Total',
      playNow: 'Tocar Agora',
      addFailed: 'Falha ao Adicionar',
      addFailedDesc: 'Não foi possível adicionar músicas: {error}'
    },
    view: {
      noPlaylists: 'Nenhuma Playlist',
      noPlaylistsDesc: 'Você ainda não criou nenhuma playlist!',
      gettingStarted: 'Primeiros Passos',
      gettingStartedDesc:
        'Use `/playlist create` para criar sua primeira playlist!',
      yourPlaylists: 'Suas Playlists',
      choosePlaylist: 'Escolha uma playlist para ver...',
      playlistTitle: 'Playlist: {name}',
      empty: 'Esta playlist está vazia',
      description: 'Descrição',
      noDescription: 'Sem descrição',
      info: 'Informações',
      plays: 'Reproduções',
      tracksPage: 'Músicas (Página {current}/{total})',
      play: 'Tocar',
      shuffle: 'Embaralhar'
    },
    delete: {
      deletePrompt: 'Excluir **{name}**?',
      deleteWarning: 'Isso exclui permanentemente a playlist e suas músicas.',
      exportFirst: 'Exportar primeiro',
      confirmDelete: 'Excluir',
      cancel: 'Cancelar',
      deleted: 'Playlist Deletada',
      deletedDesc: 'Playlist "{name}" deletada com sucesso'
    },
    play: {
      empty: 'Playlist Vazia',
      emptyDesc: 'Esta playlist não tem músicas para tocar!',
      noVoiceChannel: 'Sem Canal de Voz',
      noVoiceChannelDesc: 'Entre em um canal de voz para tocar uma playlist',
      loadFailed: 'Falha ao Carregar',
      loadFailedDesc: 'Não foi possível carregar nenhuma música desta playlist',
      shuffling: 'Embaralhando Playlist',
      playing: 'Tocando Playlist',
      playlist: 'Playlist',
      channel: 'Canal',
      mode: 'Modo',
      shuffled: 'Embaralhada',
      sequential: 'Sequencial',
      playingIn: 'Tocando em {channel}',
      viewQueue: 'Ver fila',
      playFailed: 'Falha ao Tocar',
      playFailedDesc:
        'Não foi possível tocar a playlist. Tente novamente mais tarde.'
    },
    remove: {
      invalidIndex: 'Índice Inválido',
      invalidIndexDesc: 'O índice da música deve estar entre 1 e {max}',
      removed: 'Música Removida',
      removedTrack: 'Removida',
      remaining: 'Restantes'
    },
    import: {
      invalidFile: 'Arquivo Inválido',
      invalidFileDesc:
        'O arquivo deve conter uma playlist válida com nome e array de músicas.',
      nameConflict: 'Conflito de Nome',
      imported: 'Playlist Importada',
      system: 'Sistema de Playlist',
      importFailed: 'Falha na Importação',
      importFailedDesc: 'Não foi possível importar a playlist: {error}',
      oversizedTrack: 'Faixa {number}: os metadados excedem {bytes} bytes.'
    },
    more: 'Mais faixas serão carregadas durante a reprodução.',
    modified: 'Modificada',
    notFound: 'Playlist Não Encontrada',
    notFoundDesc: 'Nenhuma playlist chamada "{name}" existe!',
    tracks: 'Músicas',
    artist: 'Artista',
    source: 'Fonte'
  },
  common: {
    unknown: 'Desconhecido',
    loading: 'Carregando...',
    page: 'Página',
    of: 'de',
    close: 'Fechar',
    previous: 'Anterior',
    next: 'Próximo'
  },
  playlistCommands: {
    add: 'Adicionar faixas à playlist',
    create: 'Criar playlist',
    delete: 'Excluir playlist',
    export: 'Exportar playlist',
    import: 'Importar playlist de um arquivo',
    play: 'Tocar playlist',
    remove: 'Remover faixa da playlist',
    view: 'Ver suas playlists ou uma playlist específica'
  },
  options: {
    language: 'Escolha o idioma das respostas do bot neste servidor.',
    query: 'Título ou URL da música',
    platform: 'Plataforma de busca',
    song: 'Título da música',
    filter: 'Filtro de áudio',
    file: 'Arquivo',
    text: 'Texto para ler em voz alta',
    playlist: 'Nome da playlist',
    tracks: 'Faixas ou URLs separadas por vírgulas ou linhas',
    number: 'Número da faixa',
    volume: 'Volume (0–200)'
  }
} satisfies typeof English
