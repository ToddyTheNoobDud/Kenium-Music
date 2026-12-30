import type English from './en.ts'

export default {
  ping: {
    description:
      '**गेटवे**: {wsPing}ms\n**शार्ड**: {shardPing}ms\n**प्लेयर**: {playerPing}ms',
    descriptionNoPlayer: '**गेटवे**: {wsPing}ms\n**शार्ड**: {shardPing}ms',
    title: 'पिंग जानकारी'
  },
  commands: {
    '247': '24/7 मोड टॉगल करें',
    ping: 'डिस्कॉर्ड के साथ पिंग दिखाएं',
    language: 'बॉट की भाषा सेट करें',
    play: 'खोज या URL द्वारा गाना बजाएं।',
    'play-file': 'अपने कंप्यूटर से फाइल बजाएं।',
    pause: 'संगीत रोकें',
    resume: 'संगीत जारी रखें',
    stop: 'संगीत बंद करें',
    skip: 'वर्तमान गाना छोड़ें',
    previous: 'पिछला गाना बजाएं',
    queue: 'कंट्रोल के साथ संगीत कतार दिखाएं',
    nowplaying: 'वर्तमान में बजने वाला गाना दिखाएं',
    volume: 'आवाज़ सेट करें',
    clear: 'संगीत कतार साफ करें',
    shuffle: 'कतार को फेंटें',
    loop: 'लूप मोड सेट करें',
    autoplay: 'ऑटोप्ले टॉगल करें',
    filters: 'ऑडियो फिल्टर लागू करें',
    jump: 'कतार में विशिष्ट स्थान पर जाएं',
    remove: 'कतार से गाना हटाएं',
    grab: 'वर्तमान गाना लें और DM में भेजें',
    lyrics: 'वर्तमान गाने के बोल प्राप्त करें',
    export: 'कतार निर्यात करें',
    import: 'फाइल से कतार आयात करें',
    destroy: 'संगीत प्लेयर नष्ट करें',
    changelog: 'बॉट परिवर्तन लॉग दिखाएं',
    help: 'उपलब्ध कमांड दिखाएं',
    invite: 'बॉट आमंत्रण लिंक प्राप्त करें',
    search: 'संगीत प्लेटफॉर्म पर गाना खोजें',
    seek: 'गाने में विशिष्ट स्थिति पर जाएं',
    restart: 'संगीत पुनः आरंभ करें',
    status: 'बॉट स्थिति दिखाएं',
    tts: 'TTS संदेश जेनरेट करें और भेजें',
    karaoke: 'सिंक किए गए बोल के साथ कराओके सत्र शुरू करें',
    roulette: 'कतार से एक यादृच्छिक ट्रैक चलाएं',
    sources: 'संगीत स्रोत देखें',
    playlists: 'प्लेलिस्ट प्रबंधित करें'
  },
  player: {
    ends: 'समाप्ति:',
    noVoiceChannel: 'इस कमांड का उपयोग करने के लिए आपको वॉयस चैनल में होना चाहिए।',
    noPlayer: 'कोई संगीत प्लेयर नहीं मिला।',
    noTrack: 'वर्तमान में कोई ट्रैक नहीं बज रहा।',
    alreadyPaused: 'गाना पहले से ही रुका हुआ है।',
    alreadyResumed: 'गाना पहले से ही बज रहा है।',
    paused: 'गाना रोक दिया।',
    resumed: 'गाना जारी कर दिया।',
    stopped: 'संगीत बंद कर दिया।',
    destroyed: 'संगीत प्लेयर नष्ट कर दिया।',
    cleanupFailed: 'प्लेयर स्थानीय रूप से रुक गया, लेकिन रिमोट सत्र बंद नहीं हो सका।',
    queueEmpty: 'कतार खाली है।',
    queueCleared: 'कतार साफ कर दी।',
    trackAdded: '**[{title}]({uri})** को कतार में जोड़ा।',
    playlistAdded: '**[`{name}`]({uri})** प्लेलिस्ट ({count} ट्रैक) को कतार में जोड़ा।',
    noTracksFound: 'दिए गए प्रश्न के लिए कोई ट्रैक नहीं मिला।',
    invalidPosition: 'स्थिति 1 और {max} के बीच होनी चाहिए।',
    jumpedTo: 'गाना {position} पर गया।',
    jumpedToSong: 'गाना "{title}" पर गया।',
    songNotFound: 'कतार में "{title}" नहीं मिल सका।',
    alreadyAtPosition: 'पहले से ही स्थिति 1 पर है।',
    alreadyPlaying: '"{title}" पहले से ही बज रहा है।',
    volumeSet: 'आवाज़ {volume}% पर सेट की गई।',
    autoplayEnabled: 'ऑटोप्ले **सक्रिय** कर दिया गया।',
    autoplayDisabled: 'ऑटोप्ले **निष्क्रिय** कर दिया गया।',
    loopEnabled: 'लूप **सक्रिय** कर दिया गया।',
    loopDisabled: 'लूप **निष्क्रिय** कर दिया गया।',
    filterApplied: '**{filter}** फिल्टर लागू किया।',
    filtersCleared: 'सभी फिल्टर साफ कर दिए।',
    filterInvalid: 'अमान्य फिल्टर।',
    nowPlaying: 'अभी बज रहा',
    requestedBy: 'द्वारा मांगा गया',
    duration: 'अवधि',
    author: 'लेखक',
    loop: 'लूप',
    queueSize: 'कतार का आकार',
    none: 'कोई नहीं',
    track: 'ट्रैक',
    restarted: 'संगीत पुनः आरंभ किया',
    shuffled: 'कतार को फेंटा',
    skipped: 'गाना छोड़ा',
    previousPlayed: 'पिछला गाना बजाया',
    previousAdded: 'पिछला गाना जोड़ा',
    removedSong: 'गाना हटाया',
    fileAdded: 'कतार में जोड़ा',
    noTrackFound: 'कोई ट्रैक नहीं मिला',
    autoplay: 'ऑटोप्ले'
  },
  seek: {
    time: 'स्थिति: 90, 1:30, 1h20m, +15, -30s या 50%',
    invalid: '{end} से पहले की स्थिति दर्ज करें, जैसे 0:00, +10s या 50%।',
    unavailable: 'इस गाने में आप प्लेबैक की स्थिति नहीं बदल सकते।',
    changed: 'गाना बदल गया है। /seek फिर से चलाएँ।',
    forward: '{time} आगे',
    back: '{time} पीछे',
    skipped: '{time} आगे बढ़ाया',
    rewound: '{time} पीछे किया',
    failed: 'स्थिति नहीं बदली जा सकी। फिर से कोशिश करें।'
  },
  mode247: {
    title: '24/7 मोड',
    enabled: '24/7 मोड सक्रिय कर दिया गया',
    disabled: '24/7 मोड निष्क्रिय कर दिया गया'
  },
  export: {
    success: 'आयात के लिए URL के साथ कतार निर्यात की गई'
  },
  import: {
    emptyFile: 'फाइल खाली है',
    noValidTracks: 'फाइल में कोई मान्य ट्रैक नहीं मिला',
    importing: '{count} ट्रैक आयात कर रहे हैं...',
    complete: 'आयात पूरा',
    successfullyImported: 'सफलतापूर्वक आयात किया: **{count}** ट्रैक',
    failedToImport: 'आयात करने में विफल: **{count}** ट्रैक',
    totalQueueSize: 'कुल कतार का आकार: **{count}** ट्रैक'
  },
  grab: {
    sentToDm: 'मैंने आपको DM में ट्रैक विवरण भेजा है।',
    dmError: 'मैं आपको DM नहीं भेज सका। कृपया अपनी गोपनीयता सेटिंग्स जांचें।'
  },
  help: {
    start: 'शुरू',
    playback: 'प्लेबैक',
    library: 'लाइब्रेरी',
    tools: 'उपकरण',
    system: 'सिस्टम',
    commands: 'कमांड',
    summary: {
      start: 'गाना खोजें और सुनें।',
      playback: 'मौजूदा गाना और ऑडियो प्रभाव नियंत्रित करें।',
      queue: 'अगले गाने देखें और क्रम बदलें।',
      library: 'गाने सहेजें और प्लेलिस्ट प्रबंधित करें।',
      tools: 'संगीत खोजें और बॉट की जानकारी देखें।',
      system: 'भाषा बदलें या प्लेबैक फिर शुरू करें।'
    }
  },
  lyrics: {
    title: 'बोल',
    error: 'बोल त्रुटि',
    noLyricsFound: 'कोई बोल नहीं मिला',
    serviceUnavailable: 'बोल सेवा उपलब्ध नहीं',
    syncedLyrics: 'सिंक किए गए बोल',
    textLyrics: 'टेक्स्ट बोल',
    noActivePlayer: 'कोई सक्रिय प्लेयर नहीं मिला'
  },
  jump: {
    noSongsInQueue: 'कतार में कोई गाना नहीं',
    specifyPositionOrName: 'कृपया या तो स्थिति संख्या या गाने का नाम निर्दिष्ट करें'
  },
  filters: {
    '8d': '8D',
    equalizer: 'इक्वलाइज़र',
    karaoke: 'कराओके',
    timescale: 'टाइम स्केल',
    tremolo: 'ट्रेमोलो',
    vibrato: 'वाइब्रेटो',
    rotation: 'घूर्णन',
    distortion: 'विकृति',
    channelMix: 'चैनल मिक्स',
    lowPass: 'लो पास',
    bassboost: 'बास बूस्ट',
    slowmode: 'स्लो मोड',
    nightcore: 'नाइटकोर',
    vaporwave: 'वेपरवेव',
    clear: 'साफ करें',
    invalidFilter: 'अमान्य फिल्टर चुना गया।'
  },
  search: {
    noVoiceChannel: '🎵 पहले वॉयस चैनल में शामिल हों!',
    noResults: '🔍 कोई परिणाम नहीं मिला। दूसरे प्लेटफॉर्म की कोशिश करें!',
    trackAdded: '✅ कतार में जोड़ा',
    searchError: '❌ खोज विफल। कृपया पुनः प्रयास करें।',
    genericError: '❌ एक त्रुटि हुई। कृपया पुनः प्रयास करें।',
    invalidQuery: '❌ प्रश्न बहुत छोटा या अमान्य अक्षर',
    failedToJoinVoice: '❌ वॉयस चैनल में शामिल होने में विफल।'
  },
  status: {
    intro:
      'नमस्ते, मैं **{bot}** हूँ। मुझे {creator} ने संगीत चलाने के लिए बनाया है। मेरी मौजूदा स्थिति:',
    uptime: 'अपटाइम',
    players: 'प्लेयर',
    playing: 'सक्रिय',
    lavalinkNodes: 'Lavalink नोड्स',
    ping: 'पिंग',
    servers: 'सर्वर',
    users: 'उपयोगकर्ता'
  },
  tts: {
    generated: 'TTS संदेश जेनरेट किया'
  },
  karaoke: {
    label: 'कराओके',
    sessionEnded: 'कराओके सत्र समाप्त हुआ',
    noActivePlayer: 'कोई सक्रिय प्लेयर नहीं मिला',
    sessionAlreadyActive:
      'कराओके पहले से चल रहा है। नया सत्र शुरू करने से पहले मौजूदा सत्र बंद करें।',
    noLyricsAvailable: 'कोई सिंक किए गए बोल उपलब्ध नहीं हैं। एक अलग गाना आज़माएं।',
    stop: 'रोकें',
    final: 'अंतिम पंक्ति',
    changed: 'गाना बदल गया',
    finished: 'गाना समाप्त हुआ',
    stopped: '{user} ने कराओके बंद किया।'
  },
  roulette: {
    playingRandom: '🎲 यादृच्छिक ट्रैक बजा रहा है: **{title}** - **{author}**',
    error: 'यादृच्छिक ट्रैक बजाते समय एक त्रुटि हुई!'
  },
  volume: {
    rangeError: '`0 - 200` के बीच संख्या का उपयोग करें।'
  },
  invite: {
    description:
      'उन बॉट्स से थक गए हैं जो paywall या वोट आवश्यकताओं के पीछे सुविधाएं छुपाते हैं? Kenium अलग है:\n\n- **हमेशा के लिए मुफ्त**: सभी सुविधाएं, सभी प्लेटफॉर्म (YouTube, Spotify, SoundCloud, Vimeo) — कोई फीस नहीं, कोई विज्ञापन नहीं।\n- **24/7 संगीत**: उच्च गुणवत्ता वाला ऑडियो, तेज़ प्रतिक्रिया, शून्य डाउनटाइम।\n- **उपयोग में आसान**: बस /बजाएं टाइप करें — तुरंत कतार, कोई जटिल सेटअप नहीं।\n- **ओपन सोर्स**: पारदर्शी कोड, हमेशा समीक्षा के लिए उपलब्ध।\n- **असीमित सुविधाएं**: प्लेलिस्ट, फिल्टर, बास बूस्ट — सब मुफ्त।\n- **Aqualink द्वारा संचालित**: तेज़, स्थिर और विश्वसनीय lavalink हैंडलर\n\nकोई धन लूट नहीं। कोई वोटिंग नहीं। बस प्ले दबाएं और आनंद लें।\n\n**और चाहिए?** नीचे बटन पर क्लिक करें!\nऔर नहीं चाहिए? [`मुझे आमंत्रित करने के लिए यहाँ क्लिक करें`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)',
    supportServer: 'सपोर्ट सर्वर',
    github: 'GitHub',
    website: 'वेबसाइट'
  },
  queue: {
    title: 'कतार',
    page: 'पेज {current} में से {total}',
    nowPlaying: '🎵 अभी बज रहा',
    comingUp: '📋 आगे आने वाले',
    queueEmpty: 'कतार खाली',
    noTracksInQueue:
      '🔭 **कतार में कोई ट्रैक नहीं**\n\nकुछ संगीत जोड़ने के लिए `/बजाएं` का उपयोग करें!',
    tip: '*टिप: आप खोज सकते हैं या URL का उपयोग कर सकते हैं*',
    pause: 'रोकें',
    resume: 'जारी रखें',
    loopOn: 'लूप: चालू',
    loopOff: 'लूप: बंद',
    refresh: 'रीफ्रेश',
    clear: 'साफ करें',
    noActivePlayerFound: '❌ कोई सक्रिय प्लेयर नहीं मिला',
    errorDisplayingQueue: '❌ कतार दिखाने में त्रुटि हुई',
    omitted: 'छोड़े गए: {count}।'
  },
  errors: {
    general: 'एक त्रुटि हुई',
    notFound: 'नहीं मिला',
    noPermission: 'आपको इस कमांड का उपयोग करने की अनुमति नहीं है',
    databaseError: 'सेटिंग्स सेव करने में विफल',
    commandError: 'कमांड निष्पादित करते समय त्रुटि हुई',
    unsupportedContentType: 'असमर्थित सामग्री प्रकार।',
    cooldown: '{time} फिर कोशिश करें।',
    failed: 'प्लेबैक विफल',
    owner: 'केवल प्लेलिस्ट का मालिक यह बटन इस्तेमाल कर सकता है।',
    sameVoice: 'बॉट के वॉइस चैनल में शामिल हों।',
    limit: 'कतार की सीमा 1,000 गाने है।',
    cancelled: 'लोड करना रद्द हुआ।',
    serverOnly: 'इसे सर्वर में इस्तेमाल करें।',
    previous: 'पिछला गाना नहीं है'
  },
  success: {
    languageSet: 'भाषा सफलतापूर्वक **{lang}** में बदली गई!',
    settingAlreadySet: 'इस सर्वर पर मेरे जवाबों की भाषा पहले से **{lang}** है।'
  },
  playlist: {
    create: {
      invalidName: 'अमान्य नाम',
      nameTooLong: 'प्लेलिस्ट नाम {maxLength} अक्षरों से कम होना चाहिए।',
      limitReached: 'प्लेलिस्ट सीमा पहुंच गई',
      maxPlaylists: 'आप केवल अधिकतम {max} प्लेलिस्ट रख सकते हैं।',
      exists: 'प्लेलिस्ट मौजूद है',
      alreadyExists: '"{name}" नाम की प्लेलिस्ट पहले से मौजूद है!',
      created: 'प्लेलिस्ट बनाई गई',
      name: 'नाम',
      status: 'स्थिति',
      readyForTracks: 'ट्रैक के लिए तैयार!',
      addTracks: 'ट्रैक जोड़ें',
      viewPlaylist: 'प्लेलिस्ट देखें'
    },
    add: {
      nothingAdded: 'कुछ भी नहीं जोड़ा गया',
      nothingAddedDesc:
        'कोई नए ट्रैक नहीं जोड़े गए। वे पहले से ही प्लेलिस्ट में मौजूद हो सकते हैं या कोई मैच नहीं मिला।',
      tracksAdded: 'ट्रैक जोड़े गए',
      trackAdded: 'ट्रैक जोड़ा गया',
      track: 'ट्रैक',
      added: 'जोड़ा गया',
      total: 'कुल',
      playNow: 'अभी बजाएं',
      addFailed: 'जोड़ना विफल',
      addFailedDesc: 'ट्रैक नहीं जोड़ सके: {error}'
    },
    view: {
      noPlaylists: 'कोई प्लेलिस्ट नहीं',
      noPlaylistsDesc: 'आपने अभी तक कोई प्लेलिस्ट नहीं बनाई है!',
      gettingStarted: 'शुरुआत',
      gettingStartedDesc:
        'अपनी पहली प्लेलिस्ट बनाने के लिए `/playlist create` का उपयोग करें!',
      yourPlaylists: 'आपकी प्लेलिस्ट',
      choosePlaylist: 'देखने के लिए प्लेलिस्ट चुनें...',
      playlistTitle: 'प्लेलिस्ट: {name}',
      empty: 'यह प्लेलिस्ट खाली है',
      description: 'विवरण',
      noDescription: 'कोई विवरण नहीं',
      info: 'जानकारी',
      plays: 'प्ले',
      tracksPage: 'ट्रैक (पेज {current}/{total})',
      play: 'बजाएं',
      shuffle: 'फेंटें'
    },
    delete: {
      deletePrompt: '**{name}** हटाएँ?',
      deleteWarning: 'प्लेलिस्ट और उसके ट्रैक हमेशा के लिए हट जाएँगे।',
      exportFirst: 'पहले एक्सपोर्ट करें',
      confirmDelete: 'हटाएँ',
      cancel: 'रद्द करें',
      deleted: 'प्लेलिस्ट हटाई गई',
      deletedDesc: 'प्लेलिस्ट "{name}" सफलतापूर्वक हटाई गई'
    },
    play: {
      empty: 'खाली प्लेलिस्ट',
      emptyDesc: 'इस प्लेलिस्ट में बजाने के लिए कोई ट्रैक नहीं है!',
      noVoiceChannel: 'कोई वॉयस चैनल नहीं',
      noVoiceChannelDesc: 'प्लेलिस्ट बजाने के लिए वॉयस चैनल में शामिल हों',
      loadFailed: 'लोड विफल',
      loadFailedDesc: 'इस प्लेलिस्ट से कोई ट्रैक लोड नहीं कर सके',
      shuffling: 'प्लेलिस्ट फेंट रहे हैं',
      playing: 'प्लेलिस्ट बजा रहे हैं',
      playlist: 'प्लेलिस्ट',
      channel: 'चैनल',
      mode: 'मोड',
      shuffled: 'फेंटा गया',
      sequential: 'क्रमिक',
      playingIn: '{channel} में चल रहा है',
      viewQueue: 'कतार देखें',
      playFailed: 'बजाना विफल',
      playFailedDesc: 'प्लेलिस्ट नहीं बजा सके। कृपया बाद में पुनः प्रयास करें।'
    },
    remove: {
      invalidIndex: 'अमान्य इंडेक्स',
      invalidIndexDesc: 'ट्रैक इंडेक्स 1 और {max} के बीच होना चाहिए',
      removed: 'ट्रैक हटाया गया',
      removedTrack: 'हटाया गया',
      remaining: 'शेष'
    },
    import: {
      invalidFile: 'अमान्य फाइल',
      invalidFileDesc: 'फाइल में नाम और ट्रैक सरणी के साथ मान्य प्लेलिस्ट होनी चाहिए।',
      nameConflict: 'नाम संघर्ष',
      imported: 'प्लेलिस्ट आयात की गई',
      system: 'प्लेलिस्ट सिस्टम',
      importFailed: 'आयात विफल',
      importFailedDesc: 'प्लेलिस्ट आयात नहीं कर सके: {error}',
      oversizedTrack: 'गाना {number}: मेटाडेटा {bytes} बाइट से अधिक है।'
    },
    more: 'बाकी गाने प्लेबैक के दौरान लोड होंगे।',
    modified: 'बदलाव',
    notFound: 'प्लेलिस्ट नहीं मिली',
    notFoundDesc: '"{name}" नाम की कोई प्लेलिस्ट मौजूद नहीं है!',
    tracks: 'ट्रैक',
    artist: 'कलाकार',
    source: 'स्रोत'
  },
  common: {
    unknown: 'अज्ञात',
    loading: 'लोड हो रहा...',
    page: 'पेज',
    of: 'में से',
    close: 'बंद करें',
    previous: 'पिछला',
    next: 'अगला'
  },
  playlistCommands: {
    add: 'प्लेलिस्ट में गाने जोड़ें',
    create: 'प्लेलिस्ट बनाएं',
    delete: 'प्लेलिस्ट मिटाएं',
    export: 'प्लेलिस्ट निर्यात करें',
    import: 'फ़ाइल से प्लेलिस्ट आयात करें',
    play: 'प्लेलिस्ट चलाएं',
    remove: 'प्लेलिस्ट से गाना हटाएं',
    view: 'अपनी सभी या कोई एक प्लेलिस्ट देखें'
  },
  options: {
    language: 'इस सर्वर पर बॉट के जवाबों की भाषा चुनें।',
    query: 'गाने का नाम या URL',
    platform: 'खोज प्लेटफ़ॉर्म',
    song: 'गाने का नाम',
    filter: 'ऑडियो फ़िल्टर',
    file: 'फ़ाइल',
    text: 'बोलने के लिए पाठ',
    playlist: 'प्लेलिस्ट का नाम',
    tracks: 'नाम या URL को अल्पविराम या नई पंक्ति से अलग करें',
    number: 'गाने का क्रमांक',
    volume: 'आवाज़ (0–200)'
  }
} satisfies typeof English
