import type English from './en.ts'

export default {
  ping: {
    description:
      '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms\n**Reproductor**: {playerPing}ms',
    descriptionNoPlayer: '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms',
    title: 'Información de Ping'
  },
  commands: {
    '247': 'Activar/desactivar modo 24/7',
    ping: 'Mostrar el ping con discord',
    language: 'Establecer el idioma del bot',
    play: 'Reproducir una canción por búsqueda o URL.',
    'play-file': 'Reproducir un archivo de tu computadora.',
    pause: 'Pausar la música',
    resume: 'Reanudar la música',
    stop: 'Detener la música',
    skip: 'Saltar la canción actual',
    previous: 'Reproducir la canción anterior',
    queue: 'Mostrar la cola de música con controles',
    nowplaying: 'Mostrar la canción que se está reproduciendo',
    volume: 'Establecer el volumen',
    clear: 'Limpiar la cola de música',
    shuffle: 'Mezclar la cola',
    loop: 'Establecer modo de bucle',
    autoplay: 'Activar/desactivar reproducción automática',
    filters: 'Aplicar filtros de audio',
    jump: 'Saltar a una posición específica en la cola',
    remove: 'Eliminar una canción de la cola',
    grab: 'Tomar la canción actual y enviar a DM',
    lyrics: 'Obtener la letra de la canción actual',
    export: 'Exportar la cola',
    import: 'Importar una cola desde un archivo',
    destroy: 'Destruir el reproductor de música',
    changelog: 'Mostrar el changelog del bot',
    help: 'Mostrar comandos disponibles',
    invite: 'Obtener enlace de invitación del bot',
    search: 'Buscar una canción en plataformas de música',
    seek: 'Buscar una posición específica en la canción',
    restart: 'Reiniciar la música',
    status: 'Mostrar estado del bot',
    tts: 'Generar y enviar un mensaje TTS',
    karaoke: 'Iniciar una sesión de karaoke con letras sincronizadas',
    roulette: 'Reproducir una pista aleatoria de la cola',
    sources: 'Ver fuentes de música disponibles',
    playlists: 'Gestiona tus listas'
  },
  player: {
    ends: 'Termina',
    noVoiceChannel: 'Debes estar en un canal de voz para usar este comando.',
    noPlayer: 'No se encontró reproductor de música.',
    noTrack: 'No se está reproduciendo ninguna pista actualmente.',
    alreadyPaused: 'La canción ya está pausada.',
    alreadyResumed: 'La canción ya se está reproduciendo.',
    paused: 'Canción pausada.',
    resumed: 'Canción reanudada.',
    stopped: 'Música detenida.',
    destroyed: 'Reproductor de música destruido.',
    cleanupFailed:
      'El reproductor se detuvo localmente, pero no se pudo cerrar la sesión remota.',
    queueEmpty: 'La cola está vacía.',
    queueCleared: 'Cola limpiada.',
    trackAdded: 'Añadido **[{title}]({uri})** a la cola.',
    playlistAdded:
      'Añadida la playlist **[`{name}`]({uri})** ({count} pistas) a la cola.',
    noTracksFound: 'No se encontraron pistas para la consulta dada.',
    invalidPosition: 'La posición debe estar entre 1 y {max}.',
    jumpedTo: 'Saltó a la canción {position}.',
    jumpedToSong: 'Saltó a la canción "{title}".',
    songNotFound: 'No se pudo encontrar "{title}" en la cola.',
    alreadyAtPosition: 'Ya está en la posición 1.',
    alreadyPlaying: '"{title}" ya se está reproduciendo.',
    volumeSet: 'Volumen establecido a {volume}%.',
    autoplayEnabled: 'La reproducción automática ha sido **activada**.',
    autoplayDisabled: 'La reproducción automática ha sido **desactivada**.',
    loopEnabled: 'El bucle ha sido **activado**.',
    loopDisabled: 'El bucle ha sido **desactivado**.',
    filterApplied: 'Filtro **{filter}** aplicado.',
    filtersCleared: 'Todos los filtros han sido eliminados.',
    filterInvalid: 'Filtro inválido.',
    nowPlaying: 'Reproduciendo Ahora',
    requestedBy: 'Solicitado por',
    duration: 'Duración',
    author: 'Autor',
    loop: 'Bucle',
    queueSize: 'Tamaño de Cola',
    none: 'Ninguno',
    track: 'Pista',
    restarted: 'Música reiniciada',
    shuffled: 'Cola mezclada',
    skipped: 'Canción saltada',
    previousPlayed: 'Reproduciendo canción anterior',
    previousAdded: 'Canción anterior añadida',
    removedSong: 'Canción eliminada',
    fileAdded: 'Añadido a la cola',
    noTrackFound: 'No se encontró pista',
    autoplay: 'autoreproducir'
  },
  seek: {
    time: 'Posición: 90, 1:30, 1h20m, +15, -30s o 50%',
    invalid:
      'Introduce una posición anterior a {end}, por ejemplo: 0:00, +10s o 50%.',
    unavailable: 'No puedes cambiar la posición en esta pista.',
    changed: 'La pista ha cambiado. Vuelve a usar /seek.',
    forward: 'Avanzar {time}',
    back: 'Retroceder {time}',
    skipped: 'Avanzó {time}',
    rewound: 'Retrocedió {time}',
    failed: 'No se pudo cambiar la posición. Inténtalo de nuevo.'
  },
  mode247: {
    title: 'Modo 24/7',
    enabled: 'El modo 24/7 ha sido activado',
    disabled: 'El modo 24/7 ha sido desactivado'
  },
  export: {
    success: 'Cola exportada con URLs para importación'
  },
  import: {
    emptyFile: 'El archivo está vacío',
    noValidTracks: 'No se encontraron pistas válidas en el archivo',
    importing: 'Importando {count} pistas...',
    complete: 'Importación Completa',
    successfullyImported: 'Importado exitosamente: **{count}** pistas',
    failedToImport: 'Falló al importar: **{count}** pistas',
    totalQueueSize: 'Tamaño total de la cola: **{count}** pistas'
  },
  grab: {
    sentToDm: 'Te he enviado los detalles de la pista por DM.',
    dmError:
      'No pude enviarte un DM. Por favor verifica tu configuración de privacidad.'
  },
  help: {
    start: 'Inicio',
    playback: 'Reproducción',
    library: 'Biblioteca',
    tools: 'Herramientas',
    system: 'Sistema',
    commands: 'Comandos',
    summary: {
      start: 'Busca una canción y empieza a escuchar.',
      playback: 'Controla la canción actual y los efectos de audio.',
      queue: 'Consulta las próximas canciones y cambia el orden.',
      library: 'Guarda canciones y gestiona listas.',
      tools: 'Busca música y consulta información del bot.',
      system: 'Cambia el idioma o reinicia la reproducción.'
    }
  },
  lyrics: {
    title: 'Letra',
    error: 'Error de Letra',
    noLyricsFound: 'No se encontró letra',
    serviceUnavailable: 'Servicio de letras no disponible',
    syncedLyrics: 'Letra Sincronizada',
    textLyrics: 'Letra de Texto',
    noActivePlayer: 'No se encontró reproductor activo'
  },
  jump: {
    noSongsInQueue: 'No hay canciones en la cola',
    specifyPositionOrName:
      'Por favor especifica un número de posición o nombre de canción'
  },
  filters: {
    '8d': '8D',
    equalizer: 'Ecualizador',
    karaoke: 'Karaoke',
    timescale: 'Escala de Tiempo',
    tremolo: 'Trémolo',
    vibrato: 'Vibrato',
    rotation: 'Rotación',
    distortion: 'Distorsión',
    channelMix: 'Mezcla de Canales',
    lowPass: 'Paso Bajo',
    bassboost: 'Refuerzo de Graves',
    slowmode: 'Modo Lento',
    nightcore: 'Nightcore',
    vaporwave: 'Vaporwave',
    clear: 'Limpiar',
    invalidFilter: 'Filtro seleccionado inválido.'
  },
  search: {
    noVoiceChannel: '🎵 ¡Únete a un canal de voz primero!',
    noResults: '🔍 No se encontraron resultados. ¡Prueba otra plataforma!',
    trackAdded: '✅ Añadido a la cola',
    searchError: '❌ La búsqueda falló. Por favor intenta de nuevo.',
    genericError: '❌ Ocurrió un error. Por favor intenta de nuevo.',
    invalidQuery: '❌ Consulta muy corta o caracteres inválidos',
    failedToJoinVoice: '❌ Falló al unirse al canal de voz.'
  },
  status: {
    intro:
      'Hola, soy **{bot}**, un bot de música creado por {creator}. Este es mi estado actual:',
    uptime: 'Tiempo activo',
    players: 'Reproductores',
    playing: 'Activos',
    lavalinkNodes: 'Nodos de Lavalink',
    ping: 'Ping',
    servers: 'Servidores',
    users: 'Usuarios'
  },
  tts: {
    generated: 'Mensaje TTS generado'
  },
  karaoke: {
    label: 'Karaoke',
    sessionEnded: 'Sesión de karaoke terminada',
    noActivePlayer: 'No se encontró reproductor activo',
    sessionAlreadyActive:
      'Ya hay una sesión de karaoke en curso. Termínala antes de iniciar otra.',
    noLyricsAvailable:
      'No hay letras sincronizadas disponibles. Prueba con una canción diferente.',
    stop: 'Detener',
    final: 'Último verso',
    changed: 'Cambió la canción',
    finished: 'Terminó la canción',
    stopped: '{user} detuvo el karaoke.'
  },
  roulette: {
    playingRandom:
      '🎲 Reproduciendo pista aleatoria: **{title}** por **{author}**',
    error: '¡Ocurrió un error al reproducir pista aleatoria!'
  },
  volume: {
    rangeError: 'Usa un número entre `0 - 200`.'
  },
  invite: {
    description:
      '¿Cansado de bots que bloquean características detrás de paywalls o requisitos de voto? Kenium es diferente:\n\n- **Gratis Para Siempre**: Todas las características, todas las plataformas (YouTube, Spotify, SoundCloud, Vimeo) — sin tarifas, sin anuncios.\n- **Música 24/7**: Audio de alta calidad, respuestas rápidas, cero tiempo de inactividad.\n- **Fácil de Usar**: Solo escribe /reproducir — cola instantánea, sin configuración complicada.\n- **Código Abierto**: Código transparente, siempre disponible para revisión.\n- **Características Ilimitadas**: Playlists, filtros, refuerzo de graves — todo gratis.\n- **Impulsado por Aqualink**: Manejador de lavalink rápido, estable y confiable\n\nSin estafas. Sin votación. Solo presiona reproducir y disfruta.\n\n**¿Quieres más?** ¡Haz clic en los botones de abajo!\n¿No quieres más? [`Haz clic aquí para invitarme`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)',
    supportServer: 'Servidor de Soporte',
    github: 'GitHub',
    website: 'Sitio Web'
  },
  queue: {
    title: 'Cola',
    page: 'Página {current} de {total}',
    nowPlaying: '🎵 Reproduciendo Ahora',
    comingUp: '📋 Próximas',
    queueEmpty: 'Cola Vacía',
    noTracksInQueue:
      '🔭 **No hay pistas en la cola**\n\n¡Usa `/reproducir` para añadir música!',
    tip: '*Consejo: Puedes buscar o usar URLs*',
    pause: 'Pausar',
    resume: 'Reanudar',
    loopOn: 'Bucle: Activado',
    loopOff: 'Bucle: Desactivado',
    refresh: 'Actualizar',
    clear: 'Limpiar',
    noActivePlayerFound: '❌ No se encontró reproductor activo',
    errorDisplayingQueue: '❌ Ocurrió un error al mostrar la cola',
    omitted: 'Omitidas: {count}.'
  },
  errors: {
    general: 'Ocurrió un error',
    notFound: 'No encontrado',
    noPermission: 'No tienes permiso para usar este comando',
    databaseError: 'Falló al guardar configuraciones',
    commandError: 'Ocurrió un error al ejecutar el comando',
    unsupportedContentType: 'Tipo de contenido no soportado.',
    cooldown: 'Inténtalo de nuevo {time}.',
    failed: 'Error de reproducción',
    owner: 'Solo el dueño de la lista puede usar este control.',
    sameVoice: 'Entra en el mismo canal de voz que el bot.',
    limit: 'La cola admite 1000 canciones.',
    cancelled: 'Carga cancelada.',
    serverOnly: 'Usa esto en un servidor.',
    previous: 'No hay canción anterior'
  },
  success: {
    languageSet: '¡Idioma cambiado exitosamente a **{lang}**!',
    settingAlreadySet: 'Ya respondo en **{lang}** en este servidor.'
  },
  playlist: {
    create: {
      invalidName: 'Nombre Inválido',
      nameTooLong:
        'El nombre de la playlist debe tener menos de {maxLength} caracteres.',
      limitReached: 'Límite de Playlist Alcanzado',
      maxPlaylists: 'Solo puedes tener un máximo de {max} playlists.',
      exists: 'La Playlist Existe',
      alreadyExists: '¡Una playlist llamada "{name}" ya existe!',
      created: 'Playlist Creada',
      name: 'Nombre',
      status: 'Estado',
      readyForTracks: '¡Lista para pistas!',
      addTracks: 'Añadir Pistas',
      viewPlaylist: 'Ver Playlist'
    },
    add: {
      nothingAdded: 'Nada Añadido',
      nothingAddedDesc:
        'No se añadieron pistas nuevas. Pueden ya existir en la playlist o no se encontraron coincidencias.',
      tracksAdded: 'Pistas Añadidas',
      trackAdded: 'Pista Añadida',
      track: 'Pista',
      added: 'Añadida',
      total: 'Total',
      playNow: 'Reproducir Ahora',
      addFailed: 'Falló al Añadir',
      addFailedDesc: 'No se pudieron añadir pistas: {error}'
    },
    view: {
      noPlaylists: 'Sin Playlists',
      noPlaylistsDesc: '¡Aún no has creado ninguna playlist!',
      gettingStarted: 'Empezando',
      gettingStartedDesc:
        '¡Usa `/playlist create` para hacer tu primera playlist!',
      yourPlaylists: 'Tus Playlists',
      choosePlaylist: 'Elige una playlist para ver...',
      playlistTitle: 'Playlist: {name}',
      empty: 'Esta playlist está vacía',
      description: 'Descripción',
      noDescription: 'Sin descripción',
      info: 'Info',
      plays: 'Reproducciones',
      tracksPage: 'Pistas (Página {current}/{total})',
      play: 'Reproducir',
      shuffle: 'Mezclar'
    },
    delete: {
      deletePrompt: '¿Eliminar **{name}**?',
      deleteWarning: 'Se eliminarán permanentemente la playlist y sus pistas.',
      exportFirst: 'Exportar primero',
      confirmDelete: 'Eliminar',
      cancel: 'Cancelar',
      deleted: 'Playlist Eliminada',
      deletedDesc: 'Playlist "{name}" eliminada exitosamente'
    },
    play: {
      empty: 'Playlist Vacía',
      emptyDesc: '¡Esta playlist no tiene pistas para reproducir!',
      noVoiceChannel: 'Sin Canal de Voz',
      noVoiceChannelDesc:
        'Únete a un canal de voz para reproducir una playlist',
      loadFailed: 'Falló la Carga',
      loadFailedDesc: 'No se pudieron cargar pistas de esta playlist',
      shuffling: 'Mezclando Playlist',
      playing: 'Reproduciendo Playlist',
      playlist: 'Playlist',
      channel: 'Canal',
      mode: 'Modo',
      shuffled: 'Mezclada',
      sequential: 'Secuencial',
      playingIn: 'Reproduciendo en {channel}',
      viewQueue: 'Ver cola',
      playFailed: 'Falló la Reproducción',
      playFailedDesc:
        'No se pudo reproducir la playlist. Por favor intenta más tarde.'
    },
    remove: {
      invalidIndex: 'Índice Inválido',
      invalidIndexDesc: 'El índice de la pista debe estar entre 1 y {max}',
      removed: 'Pista Eliminada',
      removedTrack: 'Eliminada',
      remaining: 'Restantes'
    },
    import: {
      invalidFile: 'Archivo Inválido',
      invalidFileDesc:
        'El archivo debe contener una playlist válida con nombre y array de pistas.',
      nameConflict: 'Conflicto de Nombre',
      imported: 'Playlist Importada',
      system: 'Sistema de Playlist',
      importFailed: 'Falló la Importación',
      importFailedDesc: 'No se pudo importar la playlist: {error}',
      oversizedTrack:
        'Canción {number}: los metadatos superan los {bytes} bytes.'
    },
    more: 'Se cargarán más canciones durante la reproducción.',
    modified: 'Modificada',
    notFound: 'Playlist No Encontrada',
    notFoundDesc: '¡No existe una playlist llamada "{name}"!',
    tracks: 'Pistas',
    artist: 'Artista',
    source: 'Fuente'
  },
  common: {
    unknown: 'Desconocido',
    loading: 'Cargando...',
    page: 'Página',
    of: 'de',
    close: 'Cerrar',
    previous: 'Anterior',
    next: 'Siguiente'
  },
  playlistCommands: {
    add: 'Añadir canciones a una lista',
    create: 'Crear una lista',
    delete: 'Eliminar una lista',
    export: 'Exportar una lista',
    import: 'Importar una lista desde un archivo',
    play: 'Reproducir una lista',
    remove: 'Quitar una canción de la lista',
    view: 'Ver tus listas o una en concreto'
  },
  options: {
    language: 'Elige el idioma de las respuestas del bot en este servidor.',
    query: 'Título o URL de la canción',
    platform: 'Plataforma de búsqueda',
    song: 'Título de canción',
    filter: 'Filtro de audio',
    file: 'Archivo',
    text: 'Texto para leer en voz alta',
    playlist: 'Nombre de la lista',
    tracks: 'Títulos o URL separados por comas o líneas',
    number: 'Número de canción',
    volume: 'Volumen (0–200)'
  }
} satisfies typeof English
