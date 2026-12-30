import type English from './en.ts'

export default {
  ping: {
    description:
      '**Passerelle**: {wsPing}ms\n**Fragment**: {shardPing}ms\n**Lecteur**: {playerPing}ms',
    descriptionNoPlayer:
      '**Passerelle**: {wsPing}ms\n**Fragment**: {shardPing}ms',
    title: 'Informations de Ping'
  },
  commands: {
    '247': 'Basculer le mode 24/7',
    ping: 'Afficher le ping avec Discord',
    language: 'Définir la langue du bot',
    play: 'Jouer une chanson par recherche ou URL.',
    'play-file': 'Jouer un fichier depuis votre ordinateur.',
    pause: 'Mettre en pause la musique',
    resume: 'Reprendre la musique',
    stop: 'Arrêter la musique',
    skip: 'Passer la chanson actuelle',
    previous: 'Jouer la chanson précédente',
    queue: 'Afficher la file de musique avec contrôles',
    nowplaying: 'Afficher la chanson en cours de lecture',
    volume: 'Définir le volume',
    clear: 'Vider la file de musique',
    shuffle: 'Mélanger la file',
    loop: 'Définir le mode boucle',
    autoplay: 'Basculer la lecture automatique',
    filters: 'Appliquer des filtres audio',
    jump: 'Aller à une position spécifique dans la file',
    remove: 'Supprimer une chanson de la file',
    grab: 'Prendre la chanson actuelle et envoyer en MP',
    lyrics: 'Obtenir les paroles de la chanson actuelle',
    export: 'Exporter la file',
    import: 'Importer une file depuis un fichier',
    destroy: 'Détruire le lecteur de musique',
    changelog: 'Afficher le changelog du bot',
    help: 'Afficher les commandes disponibles',
    invite: "Obtenir le lien d'invitation du bot",
    search: 'Rechercher une chanson sur les plateformes musicales',
    seek: 'Aller à une position spécifique dans la chanson',
    restart: 'Redémarrer la musique',
    status: 'Afficher le statut du bot',
    tts: 'Générer et envoyer un message TTS',
    karaoke: 'Démarrer une session karaoké avec des paroles synchronisées',
    roulette: 'Jouer une piste aléatoire de la file',
    sources: 'Afficher les sources musicales disponibles',
    playlists: 'Gérer vos playlists'
  },
  player: {
    ends: 'Fin',
    noVoiceChannel:
      'Vous devez être dans un canal vocal pour utiliser cette commande.',
    noPlayer: 'Aucun lecteur de musique trouvé.',
    noTrack: "Aucune piste n'est actuellement en cours de lecture.",
    alreadyPaused: 'La chanson est déjà en pause.',
    alreadyResumed: 'La chanson est déjà en cours de lecture.',
    paused: 'Chanson mise en pause.',
    resumed: 'Chanson reprise.',
    stopped: 'Musique arrêtée.',
    destroyed: 'Lecteur de musique détruit.',
    cleanupFailed:
      'Le lecteur s’est arrêté localement, mais la fermeture de la session distante a échoué.',
    queueEmpty: 'La file est vide.',
    queueCleared: 'File vidée.',
    trackAdded: 'Ajouté **[{title}]({uri})** à la file.',
    playlistAdded:
      'Ajouté la playlist **[`{name}`]({uri})** ({count} pistes) à la file.',
    noTracksFound: 'Aucune piste trouvée pour la requête donnée.',
    invalidPosition: 'La position doit être entre 1 et {max}.',
    jumpedTo: 'Sauté à la chanson {position}.',
    jumpedToSong: 'Sauté à la chanson "{title}".',
    songNotFound: 'Impossible de trouver "{title}" dans la file.',
    alreadyAtPosition: 'Déjà à la position 1.',
    alreadyPlaying: '"{title}" est déjà en cours de lecture.',
    volumeSet: 'Volume défini à {volume}%.',
    autoplayEnabled: 'La lecture automatique a été **activée**.',
    autoplayDisabled: 'La lecture automatique a été **désactivée**.',
    loopEnabled: 'La boucle a été **activée**.',
    loopDisabled: 'La boucle a été **désactivée**.',
    filterApplied: 'Filtre **{filter}** appliqué.',
    filtersCleared: 'Tous les filtres ont été supprimés.',
    filterInvalid: 'Filtre invalide.',
    nowPlaying: 'En Cours de Lecture',
    requestedBy: 'Demandé par',
    duration: 'Durée',
    author: 'Auteur',
    loop: 'Boucle',
    queueSize: 'Taille de la File',
    none: 'Aucun',
    track: 'Piste',
    restarted: 'Musique redémarrée',
    shuffled: 'File mélangée',
    skipped: 'Chanson passée',
    previousPlayed: 'Lecture de la chanson précédente',
    previousAdded: 'Chanson précédente ajoutée',
    removedSong: 'Chanson supprimée',
    fileAdded: 'Ajouté à la file',
    noTrackFound: 'Aucune piste trouvée',
    autoplay: 'lectureauto'
  },
  seek: {
    time: 'Position : 90, 1:30, 1h20m, +15, -30s ou 50%',
    invalid:
      'Indiquez une position avant {end}, par exemple 0:00, +10s ou 50%.',
    unavailable: 'Vous ne pouvez pas changer la position dans ce morceau.',
    changed: 'Le morceau a changé. Relancez /seek.',
    forward: 'Avancer de {time}',
    back: 'Reculer de {time}',
    skipped: 'Avance de {time}',
    rewound: 'Retour de {time}',
    failed: 'Impossible de changer la position. Réessayez.'
  },
  mode247: {
    title: 'Mode 24/7',
    enabled: 'Le mode 24/7 a été activé',
    disabled: 'Le mode 24/7 a été désactivé'
  },
  export: {
    success: "File exportée avec URLs pour l'importation"
  },
  import: {
    emptyFile: 'Le fichier est vide',
    noValidTracks: 'Aucune piste valide trouvée dans le fichier',
    importing: 'Importation de {count} pistes...',
    complete: 'Importation Terminée',
    successfullyImported: 'Importé avec succès : **{count}** pistes',
    failedToImport: "Échec d'importation : **{count}** pistes",
    totalQueueSize: 'Taille totale de la file : **{count}** pistes'
  },
  grab: {
    sentToDm: 'Je vous ai envoyé les détails de la piste en MP.',
    dmError:
      "Je n'ai pas pu vous envoyer un MP. Veuillez vérifier vos paramètres de confidentialité."
  },
  help: {
    start: 'Début',
    playback: 'Lecture',
    library: 'Bibliothèque',
    tools: 'Outils',
    system: 'Système',
    commands: 'Commandes',
    summary: {
      start: 'Trouvez un titre et lancez la lecture.',
      playback: 'Contrôlez le titre en cours et les effets audio.',
      queue: 'Consultez les prochains titres et modifiez leur ordre.',
      library: 'Enregistrez des titres et gérez vos playlists.',
      tools: 'Recherchez de la musique et consultez les infos du bot.',
      system: 'Changez de langue ou relancez la lecture.'
    }
  },
  lyrics: {
    title: 'Paroles',
    error: 'Erreur de Paroles',
    noLyricsFound: 'Aucune parole trouvée',
    serviceUnavailable: 'Service de paroles indisponible',
    syncedLyrics: 'Paroles Synchronisées',
    textLyrics: 'Paroles Texte',
    noActivePlayer: 'Aucun lecteur actif trouvé'
  },
  jump: {
    noSongsInQueue: 'Aucune chanson dans la file',
    specifyPositionOrName:
      'Veuillez spécifier un numéro de position ou un nom de chanson'
  },
  filters: {
    '8d': '8D',
    equalizer: 'Égaliseur',
    karaoke: 'Karaoké',
    timescale: 'Échelle Temporelle',
    tremolo: 'Trémolo',
    vibrato: 'Vibrato',
    rotation: 'Rotation',
    distortion: 'Distorsion',
    channelMix: 'Mixage de Canaux',
    lowPass: 'Passe-Bas',
    bassboost: 'Amplification des Basses',
    slowmode: 'Mode Lent',
    nightcore: 'Nightcore',
    vaporwave: 'Vaporwave',
    clear: 'Effacer',
    invalidFilter: 'Filtre sélectionné invalide.'
  },
  search: {
    noVoiceChannel: "🎵 Rejoignez d'abord un canal vocal !",
    noResults: '🔍 Aucun résultat trouvé. Essayez une autre plateforme !',
    trackAdded: '✅ Ajouté à la file',
    searchError: '❌ Recherche échouée. Veuillez réessayer.',
    genericError: "❌ Une erreur s'est produite. Veuillez réessayer.",
    invalidQuery: '❌ Requête trop courte ou caractères invalides',
    failedToJoinVoice: '❌ Échec de connexion au canal vocal.'
  },
  status: {
    intro:
      'Bonjour, je suis **{bot}**, un bot musical créé par {creator}. Voici mon état actuel :',
    uptime: 'En ligne',
    players: 'Lecteurs',
    playing: 'Actifs',
    lavalinkNodes: 'Nœuds Lavalink',
    ping: 'Ping',
    servers: 'Serveurs',
    users: 'Utilisateurs'
  },
  tts: {
    generated: 'Message TTS généré'
  },
  karaoke: {
    label: 'Karaoké',
    sessionEnded: 'Session karaoke terminée',
    noActivePlayer: 'Aucun lecteur actif trouvé',
    sessionAlreadyActive:
      'Une session de karaoké est déjà en cours. Arrêtez-la avant d’en lancer une autre.',
    noLyricsAvailable:
      'Aucune parole synchronisée disponible. Essayez une chanson différente.',
    stop: 'Arrêter',
    final: 'Dernier vers',
    changed: 'Le morceau a changé',
    finished: 'Le morceau est terminé',
    stopped: '{user} a arrêté le karaoké.'
  },
  roulette: {
    playingRandom:
      "🎲 Lecture d'une piste aléatoire : **{title}** par **{author}**",
    error:
      "Une erreur s'est produite lors de la lecture de la piste aléatoire !"
  },
  volume: {
    rangeError: 'Utilisez un nombre entre `0 - 200`.'
  },
  invite: {
    description:
      "Marre des bots qui verrouillent les fonctionnalités derrière des paywalls ou des exigences de vote ? Kenium est différent :\n\n- **Gratuit Pour Toujours** : Toutes les fonctionnalités, toutes les plateformes (YouTube, Spotify, SoundCloud, Vimeo) — pas de frais, pas de publicités.\n- **Musique 24/7** : Audio haute qualité, réponses rapides, zéro temps d'arrêt.\n- **Facile à Utiliser** : Tapez simplement /jouer — file instantanée, pas de configuration compliquée.\n- **Open Source** : Code transparent, toujours disponible pour révision.\n- **Fonctionnalités Illimitées** : Playlists, filtres, amplification des basses — tout gratuit.\n- **Propulsé par Aqualink** : Gestionnaire lavalink rapide, stable et fiable\n\nPas d'arnaques. Pas de vote. Appuyez simplement sur play et profitez.\n\n**Vous en voulez plus ?** Cliquez sur les boutons ci-dessous !\nVous n'en voulez pas plus ? [`Cliquez ici pour m'inviter`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)",
    supportServer: 'Serveur de Support',
    github: 'GitHub',
    website: 'Site Web'
  },
  queue: {
    title: 'File',
    page: 'Page {current} sur {total}',
    nowPlaying: '🎵 En Cours de Lecture',
    comingUp: '📋 À Venir',
    queueEmpty: 'File Vide',
    noTracksInQueue:
      '🔭 **Aucune piste dans la file**\n\nUtilisez `/jouer` pour ajouter de la musique !',
    tip: '*Astuce : Vous pouvez rechercher ou utiliser des URLs*',
    pause: 'Pause',
    resume: 'Reprendre',
    loopOn: 'Boucle : Activée',
    loopOff: 'Boucle : Désactivée',
    refresh: 'Actualiser',
    clear: 'Vider',
    noActivePlayerFound: '❌ Aucun lecteur actif trouvé',
    errorDisplayingQueue:
      "❌ Une erreur s'est produite lors de l'affichage de la file",
    omitted: 'Titres ignorés : {count}.'
  },
  errors: {
    general: "Une erreur s'est produite",
    notFound: 'Non trouvé',
    noPermission: "Vous n'avez pas la permission d'utiliser cette commande",
    databaseError: 'Échec de sauvegarde des paramètres',
    commandError:
      "Une erreur s'est produite lors de l'exécution de la commande",
    unsupportedContentType: 'Type de contenu non supporté.',
    cooldown: 'Réessayez {time}.',
    failed: 'Échec de la lecture',
    owner: 'Seul le propriétaire de la playlist peut utiliser ce bouton.',
    sameVoice: 'Rejoignez le même salon vocal que le bot.',
    limit: 'La file est limitée à 1 000 titres.',
    cancelled: 'Chargement annulé.',
    serverOnly: 'À utiliser sur un serveur.',
    previous: 'Aucun titre précédent'
  },
  success: {
    languageSet: 'Langue changée avec succès pour **{lang}** !',
    settingAlreadySet: 'Je réponds déjà en **{lang}** sur ce serveur.'
  },
  playlist: {
    create: {
      invalidName: 'Nom Invalide',
      nameTooLong:
        'Le nom de la playlist doit faire moins de {maxLength} caractères.',
      limitReached: 'Limite de Playlist Atteinte',
      maxPlaylists: "Vous ne pouvez avoir qu'un maximum de {max} playlists.",
      exists: 'La Playlist Existe',
      alreadyExists: 'Une playlist nommée "{name}" existe déjà !',
      created: 'Playlist Créée',
      name: 'Nom',
      status: 'Statut',
      readyForTracks: 'Prêt pour les pistes !',
      addTracks: 'Ajouter des Pistes',
      viewPlaylist: 'Voir la Playlist'
    },
    add: {
      nothingAdded: 'Rien Ajouté',
      nothingAddedDesc:
        "Aucune nouvelle piste n'a été ajoutée. Elles peuvent déjà exister dans la playlist ou aucune correspondance n'a été trouvée.",
      tracksAdded: 'Pistes Ajoutées',
      trackAdded: 'Piste Ajoutée',
      track: 'Piste',
      added: 'Ajoutée',
      total: 'Total',
      playNow: 'Jouer Maintenant',
      addFailed: 'Ajout Échoué',
      addFailedDesc: "Impossible d'ajouter des pistes : {error}"
    },
    view: {
      noPlaylists: 'Aucune Playlist',
      noPlaylistsDesc: "Vous n'avez encore créé aucune playlist !",
      gettingStarted: 'Premiers Pas',
      gettingStartedDesc:
        'Utilisez `/playlist create` pour créer votre première playlist !',
      yourPlaylists: 'Vos Playlists',
      choosePlaylist: 'Choisissez une playlist à voir...',
      playlistTitle: 'Playlist : {name}',
      empty: 'Cette playlist est vide',
      description: 'Description',
      noDescription: 'Aucune description',
      info: 'Info',
      plays: 'Lectures',
      tracksPage: 'Pistes (Page {current}/{total})',
      play: 'Jouer',
      shuffle: 'Mélanger'
    },
    delete: {
      deletePrompt: 'Supprimer **{name}** ?',
      deleteWarning:
        'La playlist et ses pistes seront définitivement supprimées.',
      exportFirst: 'Exporter d’abord',
      confirmDelete: 'Supprimer',
      cancel: 'Annuler',
      deleted: 'Playlist Supprimée',
      deletedDesc: 'Playlist "{name}" supprimée avec succès'
    },
    play: {
      empty: 'Playlist Vide',
      emptyDesc: "Cette playlist n'a aucune piste à jouer !",
      noVoiceChannel: 'Aucun Canal Vocal',
      noVoiceChannelDesc: 'Rejoignez un canal vocal pour jouer une playlist',
      loadFailed: 'Chargement Échoué',
      loadFailedDesc: 'Impossible de charger des pistes de cette playlist',
      shuffling: 'Mélange de la Playlist',
      playing: 'Lecture de la Playlist',
      playlist: 'Playlist',
      channel: 'Canal',
      mode: 'Mode',
      shuffled: 'Mélangée',
      sequential: 'Séquentiel',
      playingIn: 'Lecture dans {channel}',
      viewQueue: 'Voir la file',
      playFailed: 'Lecture Échouée',
      playFailedDesc:
        'Impossible de jouer la playlist. Veuillez réessayer plus tard.'
    },
    remove: {
      invalidIndex: 'Index Invalide',
      invalidIndexDesc: "L'index de la piste doit être entre 1 et {max}",
      removed: 'Piste Supprimée',
      removedTrack: 'Supprimée',
      remaining: 'Restantes'
    },
    import: {
      invalidFile: 'Fichier Invalide',
      invalidFileDesc:
        'Le fichier doit contenir une playlist valide avec un nom et un tableau de pistes.',
      nameConflict: 'Conflit de Nom',
      imported: 'Playlist Importée',
      system: 'Système de Playlist',
      importFailed: 'Importation Échouée',
      importFailedDesc: "Impossible d'importer la playlist : {error}",
      oversizedTrack:
        'Titre {number} : les métadonnées dépassent {bytes} octets.'
    },
    more: 'Les autres titres seront chargés pendant la lecture.',
    modified: 'Modifiée',
    notFound: 'Playlist Non Trouvée',
    notFoundDesc: 'Aucune playlist nommée "{name}" n\'existe !',
    tracks: 'Pistes',
    artist: 'Artiste',
    source: 'Source'
  },
  common: {
    unknown: 'Inconnu',
    loading: 'Chargement...',
    page: 'Page',
    of: 'sur',
    close: 'Fermer',
    previous: 'Précédent',
    next: 'Suivant'
  },
  playlistCommands: {
    add: 'Ajouter des titres à une playlist',
    create: 'Créer une playlist',
    delete: 'Supprimer une playlist',
    export: 'Exporter une playlist',
    import: 'Importer une playlist depuis un fichier',
    play: 'Lire une playlist',
    remove: 'Retirer un titre de la playlist',
    view: 'Voir vos playlists ou une playlist précise'
  },
  options: {
    language: 'Choisissez la langue des réponses du bot sur ce serveur.',
    query: 'Titre ou URL du morceau',
    platform: 'Plateforme de recherche',
    song: 'Titre du morceau',
    filter: 'Filtre audio',
    file: 'Fichier',
    text: 'Texte à lire à voix haute',
    playlist: 'Nom de la playlist',
    tracks: 'Titres ou URL séparés par des virgules ou sauts de ligne',
    number: 'Numéro du titre',
    volume: 'Volume (0–200)'
  }
} satisfies typeof English
