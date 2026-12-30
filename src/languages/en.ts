export default {
  ping: {
    description:
      '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms\n**Player**: {playerPing}ms',
    descriptionNoPlayer: '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms',
    title: 'Ping Information'
  },
  commands: {
    '247': 'Keep the bot connected and prevent the player from timing out.',
    ping: 'Show the ping with discord',
    language: "Set the bot's language",
    play: 'Play a song by search query or URL.',
    'play-file': 'Play a file from your computer.',
    pause: 'Pause the music',
    resume: 'Resume the music',
    stop: 'Stop the music',
    skip: 'Skip the current song',
    previous: 'Play the previous song',
    queue: 'Show the music queue with controls',
    nowplaying: 'Show currently playing song',
    volume: 'Set the volume',
    clear: 'Clear the music queue',
    shuffle: 'Shuffle the queue',
    loop: 'Set loop mode',
    autoplay: 'Toggle autoplay',
    filters: 'Apply an audio filter to the current track.',
    jump: 'Jump to a specific position in the queue',
    remove: 'Remove a song from the queue',
    grab: 'Grab current song and send to DMs',
    lyrics: 'Get lyrics for the current song',
    export: 'Export the queue',
    import: 'Import a queue from a file',
    destroy: 'Destroy the music player',
    changelog: 'Show bot changelog',
    help: 'Browse the available commands.',
    invite: 'Get bot invite link',
    search: 'Search for a song on music platforms',
    seek: 'Seek to a specific position in the song',
    restart: 'Restart the music',
    status: 'View the current bot and player status.',
    tts: 'Generate and send a TTS message',
    karaoke: 'Start a karaoke session with synced lyrics',
    roulette: 'Play a random track from the queue',
    sources: 'List available music sources',
    playlists: 'Manage your playlists'
  },
  player: {
    ends: 'Ends',
    noVoiceChannel: 'You must be in a voice channel to use this command.',
    noPlayer: 'No music player found.',
    noTrack: 'No track is currently playing.',
    alreadyPaused: 'The song is already paused.',
    alreadyResumed: 'The song is already playing.',
    paused: 'Paused the song.',
    resumed: 'Resumed the song.',
    stopped: 'Stopped the music.',
    destroyed: 'Destroyed the music player.',
    cleanupFailed: 'The player stopped locally, but remote cleanup failed.',
    queueEmpty: 'The queue is empty.',
    queueCleared: 'Cleared the queue.',
    trackAdded: 'Added **[{title}]({uri})** to the queue.',
    playlistAdded:
      'Added **[`{name}`]({uri})** playlist ({count} tracks) to the queue.',
    noTracksFound: 'No tracks found for the given query.',
    invalidPosition: 'Position must be between 1 and {max}.',
    jumpedTo: 'Jumped to song {position}.',
    jumpedToSong: 'Jumped to song "{title}".',
    songNotFound: 'Couldn\'t find "{title}" in the queue.',
    alreadyAtPosition: 'Already at position 1.',
    alreadyPlaying: '"{title}" is already playing.',
    volumeSet: 'Volume set to {volume}%.',
    autoplayEnabled: 'Autoplay has been **enabled**.',
    autoplayDisabled: 'Autoplay has been **disabled**.',
    loopEnabled: 'Loop has been **enabled**.',
    loopDisabled: 'Loop has been **disabled**.',
    filterApplied: 'Applied **{filter}** filter.',
    filtersCleared: 'Cleared all filters.',
    filterInvalid: 'Invalid filter.',
    nowPlaying: 'Now Playing',
    requestedBy: 'Requested by',
    duration: 'Duration',
    author: 'Author',
    loop: 'Loop',
    queueSize: 'Queue Size',
    none: 'None',
    track: 'Track',
    restarted: 'Restarted the music',
    shuffled: 'Shuffled the queue',
    skipped: 'Skipped the song',
    previousPlayed: 'Playing the previous song',
    previousAdded: 'Added the previous song to the queue',
    removedSong: 'Removed the song',
    fileAdded: 'Added to queue',
    noTrackFound: 'No track found',
    autoplay: 'autoplay'
  },
  seek: {
    time: 'Position: 90, 1:30, 1h20m, +15, -30s or 50%',
    invalid: 'Enter a position before {end}, e.g. 0:00, +10s or 50%.',
    unavailable: 'You can’t seek in this track.',
    changed: 'The track changed. Run /seek again.',
    forward: 'Forward {time}',
    back: 'Back {time}',
    skipped: 'Skipped ahead {time}',
    rewound: 'Rewound {time}',
    failed: 'Could not change the position. Try again.'
  },
  mode247: {
    title: '24/7 Mode',
    enabled:
      '24/7 mode is enabled. I will stay in your voice channel and keep the player alive when idle.',
    disabled:
      '24/7 mode is disabled. I can disconnect again after the idle timeout.'
  },
  export: {
    success: 'Exported the queue with URLs for import'
  },
  import: {
    emptyFile: 'The file is empty',
    noValidTracks: 'No valid tracks found in the file',
    importing: 'Importing {count} tracks...',
    complete: 'Import Complete',
    successfullyImported: 'Successfully imported: **{count}** tracks',
    failedToImport: 'Failed to import: **{count}** tracks',
    totalQueueSize: 'Total queue size: **{count}** tracks'
  },
  grab: {
    sentToDm: "I've sent you the track details in your DMs.",
    dmError: "I couldn't send you a DM. Please check your privacy settings."
  },
  help: {
    start: 'Start',
    playback: 'Playback',
    library: 'Library',
    tools: 'Tools',
    system: 'System',
    commands: 'Commands',
    summary: {
      start: 'Find a song and start listening.',
      playback: 'Control the current track and audio effects.',
      queue: 'See what’s next and change the order.',
      library: 'Save tracks and manage playlists.',
      tools: 'Search for music and check bot information.',
      system: 'Change the language or reset playback.'
    }
  },
  lyrics: {
    title: 'Lyrics',
    error: 'Lyrics Error',
    noLyricsFound: 'No lyrics found',
    serviceUnavailable: 'Lyrics service unavailable',
    syncedLyrics: 'Synced Lyrics',
    textLyrics: 'Text Lyrics',
    noActivePlayer: 'No active player found'
  },
  jump: {
    noSongsInQueue: 'No songs in queue',
    specifyPositionOrName:
      'Please specify either a position number or song name'
  },
  filters: {
    '8d': '8D',
    equalizer: 'Equalizer',
    karaoke: 'Karaoke',
    timescale: 'Timescale',
    tremolo: 'Tremolo',
    vibrato: 'Vibrato',
    rotation: 'Rotation',
    distortion: 'Distortion',
    channelMix: 'Channel Mix',
    lowPass: 'Low Pass',
    bassboost: 'Bassboost',
    slowmode: 'Slowmode',
    nightcore: 'Nightcore',
    vaporwave: 'Vaporwave',
    clear: 'Clear',
    invalidFilter: 'Invalid filter selected.'
  },
  search: {
    noVoiceChannel: '🎵 Join a voice channel first!',
    noResults: '🔍 No results found. Try another platform!',
    trackAdded: '✅ Added to queue',
    searchError: '❌ Search failed. Please try again.',
    genericError: '❌ An error occurred. Please try again.',
    invalidQuery: '❌ Query too short or invalid characters',
    failedToJoinVoice: '❌ Failed to join voice channel.'
  },
  status: {
    intro:
      'Hello, I am **{bot}**, a music bot created by {creator}. Here is my current status:',
    uptime: 'Uptime',
    players: 'Players',
    playing: 'Playing',
    lavalinkNodes: 'Lavalink Nodes',
    ping: 'Ping',
    servers: 'Guilds',
    users: 'Users'
  },
  tts: {
    generated: 'Generated TTS message'
  },
  karaoke: {
    label: 'Karaoke',
    sessionEnded: 'Karaoke session ended',
    noActivePlayer: 'No active player found',
    sessionAlreadyActive:
      'Karaoke is already running. Use Stop on the current session before starting another.',
    noLyricsAvailable: 'No synced lyrics available. Try a different song.',
    stop: 'Stop',
    final: 'Final line',
    changed: 'Track changed.',
    finished: 'Track finished.',
    stopped: 'Stopped by {user}'
  },
  roulette: {
    playingRandom: '🎲 Playing random track: **{title}** by **{author}**',
    error: 'An error occurred while playing random track!'
  },
  volume: {
    rangeError: 'Use a number between `0 - 200`.'
  },
  invite: {
    description:
      "Tired of bots locking features behind paywalls or vote requirements? Kenium is different:\n\n- **Free Forever**: All features, all platforms (YouTube, Spotify, SoundCloud, Vimeo) – no fees, no ads.\n- **24/7 Music**: High-quality audio, fast responses, zero downtime.\n- **Easy to Use**: Just type /play – instant queue, no complicated setup.\n- **Open Source**: Transparent code, always available for review.\n- **Unlimited Features**: Playlists, filters, bass boost – all free.\n- **Powered by Aqualink**: Fast, stable, and reliable lavalink handler\n\nNo cash grabs. No voting. Just press play and enjoy.\n\n**Want more?** Click on the buttons below!\nDon't want more? [`Click here to invite me`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)",
    supportServer: 'Support Server',
    github: 'GitHub',
    website: 'Website'
  },
  queue: {
    title: 'Queue',
    page: 'Page {current} of {total}',
    nowPlaying: '🎵 Now Playing',
    comingUp: '📋 Coming Up',
    queueEmpty: 'Queue Empty',
    noTracksInQueue:
      '🔭 **No tracks in queue**\n\nUse `/play` to add some music!',
    tip: '*Tip: You can search or use URLs*',
    pause: 'Pause',
    resume: 'Resume',
    loopOn: 'Loop: On',
    loopOff: 'Loop: Off',
    refresh: 'Refresh',
    clear: 'Clear',
    noActivePlayerFound: '❌ No active player found',
    errorDisplayingQueue: '❌ An error occurred while displaying the queue',
    omitted: 'Omitted: {count}.'
  },
  errors: {
    general: 'An error occurred',
    notFound: 'Not found',
    noPermission: "You don't have permission to use this command",
    databaseError: 'Failed to save settings',
    commandError: 'An error occurred while executing the command',
    unsupportedContentType: 'Unsupported content type.',
    cooldown: 'Try again {time}.',
    failed: 'Playback failed',
    owner: 'Only the playlist owner can use this control.',
    sameVoice: 'You must be in the same voice channel as the player.',
    limit: 'The queue limit is 1,000 tracks.',
    cancelled: 'Loading cancelled.',
    serverOnly: 'This control requires a server.',
    previous: 'No previous track available'
  },
  success: {
    languageSet: 'Language successfully changed to **{lang}**!',
    settingAlreadySet:
      'Bot replies in this server are already set to **{lang}**.'
  },
  playlist: {
    create: {
      invalidName: 'Invalid Name',
      nameTooLong: 'Playlist name must be less than {maxLength} characters.',
      limitReached: 'Playlist Limit Reached',
      maxPlaylists: 'You can only have a maximum of {max} playlists.',
      exists: 'Playlist Exists',
      alreadyExists: 'A playlist named "{name}" already exists!',
      created: 'Playlist Created',
      name: 'Name',
      status: 'Status',
      readyForTracks: 'Ready for tracks!',
      addTracks: 'Add Tracks',
      viewPlaylist: 'View Playlist'
    },
    add: {
      nothingAdded: 'Nothing Added',
      nothingAddedDesc:
        'No new tracks were added. They may already exist in the playlist or no matches were found.',
      tracksAdded: 'Tracks Added',
      trackAdded: 'Track Added',
      track: 'Track',
      added: 'Added',
      total: 'Total',
      playNow: 'Play Now',
      addFailed: 'Add Failed',
      addFailedDesc: 'Could not add tracks: {error}'
    },
    view: {
      noPlaylists: 'No Playlists',
      noPlaylistsDesc: "You haven't created any playlists yet!",
      gettingStarted: 'Getting Started',
      gettingStartedDesc:
        'Use `/playlists create` to make your first playlist!',
      yourPlaylists: 'Your Playlists',
      choosePlaylist: 'Choose a playlist to view...',
      playlistTitle: 'Playlist: {name}',
      empty: 'This playlist is empty',
      description: 'Description',
      noDescription: 'No description',
      info: 'Info',
      plays: 'Plays',
      tracksPage: 'Tracks (Page {current}/{total})',
      play: 'Play',
      shuffle: 'Shuffle'
    },
    delete: {
      deletePrompt: 'Delete **{name}**?',
      deleteWarning: 'This permanently removes the playlist and its tracks.',
      exportFirst: 'Export first',
      confirmDelete: 'Delete',
      cancel: 'Cancel',
      deleted: 'Playlist Deleted',
      deletedDesc: 'Successfully deleted playlist "{name}"'
    },
    play: {
      empty: 'Empty Playlist',
      emptyDesc: 'This playlist has no tracks to play!',
      noVoiceChannel: 'No Voice Channel',
      noVoiceChannelDesc: 'Join a voice channel to play a playlist',
      loadFailed: 'Load Failed',
      loadFailedDesc: 'Could not load any tracks from this playlist',
      shuffling: 'Shuffling Playlist',
      playing: 'Playing Playlist',
      playlist: 'Playlist',
      channel: 'Channel',
      mode: 'Mode',
      shuffled: 'Shuffled',
      sequential: 'Sequential',
      playingIn: 'Playing in {channel}',
      viewQueue: 'View Queue',
      playFailed: 'Play Failed',
      playFailedDesc: 'Could not play playlist. Please try again later.'
    },
    remove: {
      invalidIndex: 'Invalid Index',
      invalidIndexDesc: 'Track index must be between 1 and {max}',
      removed: 'Track Removed',
      removedTrack: 'Removed',
      remaining: 'Remaining'
    },
    import: {
      invalidFile: 'Invalid File',
      invalidFileDesc:
        'The file must contain a valid playlist with name and tracks array.',
      nameConflict: 'Name Conflict',
      imported: 'Playlist Imported',
      system: 'Playlist System',
      importFailed: 'Import Failed',
      importFailedDesc: 'Could not import playlist: {error}',
      oversizedTrack: 'Track {number}: metadata exceeds {bytes} bytes.'
    },
    more: 'More tracks will load during playback.',
    modified: 'Modified',
    notFound: 'Playlist Not Found',
    notFoundDesc: 'No playlist named "{name}" exists!',
    tracks: 'Tracks',
    artist: 'Artist',
    source: 'Source'
  },
  common: {
    unknown: 'Unknown',
    loading: 'Loading...',
    page: 'Page',
    of: 'of',
    close: 'Close',
    previous: 'Previous',
    next: 'Next'
  },
  playlistCommands: {
    add: 'Add tracks to a playlist',
    create: 'Create a playlist',
    delete: 'Delete a playlist',
    export: 'Export a playlist',
    import: 'Import a playlist from a file',
    play: 'Play a playlist',
    remove: 'Remove a track from a playlist',
    view: 'View your playlists or a specific playlist'
  },
  options: {
    language: 'Choose the language for bot replies in this server.',
    query: 'Song title or URL',
    platform: 'Search platform',
    song: 'Song title',
    filter: 'Audio filter',
    file: 'File',
    text: 'Text to read aloud',
    playlist: 'Playlist name',
    tracks: 'Track names or URLs separated by commas or newlines',
    number: 'Track number',
    volume: 'Volume (0–200)'
  }
}
