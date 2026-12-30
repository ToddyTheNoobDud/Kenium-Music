import type English from './en.ts'

export default {
  ping: {
    description:
      '**البوابة**: {wsPing}ms\n**الشريحة**: {shardPing}ms\n**المشغل**: {playerPing}ms',
    descriptionNoPlayer: '**البوابة**: {wsPing}ms\n**الشريحة**: {shardPing}ms',
    title: 'معلومات البينغ'
  },
  commands: {
    '247': 'تبديل وضع 24/7',
    ping: 'عرض البينغ مع ديسكورد',
    language: 'تعيين لغة البوت',
    play: 'تشغيل أغنية بالبحث أو الرابط.',
    'play-file': 'تشغيل ملف من جهازك.',
    pause: 'إيقاف الموسيقى مؤقتاً',
    resume: 'استكمال الموسيقى',
    stop: 'إيقاف الموسيقى',
    skip: 'تخطي الأغنية الحالية',
    previous: 'تشغيل الأغنية السابقة',
    queue: 'عرض قائمة الموسيقى مع عناصر التحكم',
    nowplaying: 'عرض الأغنية الحالية',
    volume: 'تعيين مستوى الصوت',
    clear: 'مسح قائمة الموسيقى',
    shuffle: 'خلط القائمة',
    loop: 'تعيين وضع التكرار',
    autoplay: 'تبديل التشغيل التلقائي',
    filters: 'تطبيق مرشحات الصوت',
    jump: 'الانتقال إلى موضع محدد في القائمة',
    remove: 'حذف أغنية من القائمة',
    grab: 'أخذ الأغنية الحالية وإرسالها في رسالة خاصة',
    lyrics: 'الحصول على كلمات الأغنية الحالية',
    export: 'تصدير القائمة',
    import: 'استيراد قائمة من ملف',
    destroy: 'تدمير مشغل الموسيقى',
    changelog: 'عرض سجل تغييرات البوت',
    help: 'عرض الأوامر المتاحة',
    invite: 'الحصول على رابط دعوة البوت',
    search: 'البحث عن أغنية في منصات الموسيقى',
    seek: 'الانتقال إلى موضع محدد في الأغنية',
    restart: 'إعادة تشغيل الموسيقى',
    status: 'عرض حالة البوت',
    tts: 'إنشاء وإرسال رسالة TTS',
    karaoke: 'بدء جلسة كاراوكي مع كلمات متزامنة',
    roulette: 'تشغيل مقطع عشوائي من قائمة الانتظار',
    sources: 'عرض مصادر الموسيقى المتاحة',
    playlists: 'إدارة قوائم التشغيل'
  },
  player: {
    ends: 'تنتهي',
    noVoiceChannel: 'يجب أن تكون في قناة صوتية لاستخدام هذا الأمر.',
    noPlayer: 'لم يتم العثور على مشغل الموسيقى.',
    noTrack: 'لا توجد مقطوعة قيد التشغيل حالياً.',
    alreadyPaused: 'الأغنية متوقفة مؤقتاً بالفعل.',
    alreadyResumed: 'الأغنية قيد التشغيل بالفعل.',
    paused: 'تم إيقاف الأغنية مؤقتاً.',
    resumed: 'تم استكمال الأغنية.',
    stopped: 'تم إيقاف الموسيقى.',
    destroyed: 'تم تدمير مشغل الموسيقى.',
    cleanupFailed: 'توقف المشغل محليًا، لكن تعذّر إنهاء الجلسة البعيدة.',
    queueEmpty: 'القائمة فارغة.',
    queueCleared: 'تم مسح القائمة.',
    trackAdded: 'تمت إضافة **[{title}]({uri})** إلى القائمة.',
    playlistAdded:
      'تمت إضافة قائمة التشغيل **[`{name}`]({uri})** ({count} مقطوعة) إلى القائمة.',
    noTracksFound: 'لم يتم العثور على مقطوعات للاستعلام المعطى.',
    invalidPosition: 'يجب أن يكون الموضع بين 1 و {max}.',
    jumpedTo: 'تم الانتقال إلى الأغنية {position}.',
    jumpedToSong: 'تم الانتقال إلى الأغنية "{title}".',
    songNotFound: 'لا يمكن العثور على "{title}" في القائمة.',
    alreadyAtPosition: 'في الموضع 1 بالفعل.',
    alreadyPlaying: '"{title}" قيد التشغيل بالفعل.',
    volumeSet: 'تم تعيين الصوت إلى {volume}%.',
    autoplayEnabled: 'تم **تشغيل** التشغيل التلقائي.',
    autoplayDisabled: 'تم **إيقاف** التشغيل التلقائي.',
    loopEnabled: 'تم **تشغيل** التكرار.',
    loopDisabled: 'تم **إيقاف** التكرار.',
    filterApplied: 'تم تطبيق المرشح **{filter}**.',
    filtersCleared: 'تم مسح جميع المرشحات.',
    filterInvalid: 'مرشح غير صالح.',
    nowPlaying: 'قيد التشغيل الآن',
    requestedBy: 'بطلب من',
    duration: 'المدة',
    author: 'المؤلف',
    loop: 'التكرار',
    queueSize: 'حجم القائمة',
    none: 'لا شيء',
    track: 'مقطوعة',
    restarted: 'تم إعادة تشغيل الموسيقى',
    shuffled: 'تم خلط القائمة',
    skipped: 'تم تخطي الأغنية',
    previousPlayed: 'تشغيل الأغنية السابقة',
    previousAdded: 'تمت إضافة الأغنية السابقة',
    removedSong: 'تم حذف الأغنية',
    fileAdded: 'تمت الإضافة إلى القائمة',
    noTrackFound: 'لم يتم العثور على مقطوعة',
    autoplay: 'تشغيل-تلقائي'
  },
  seek: {
    time: 'الموضع: 90 أو 1:30 أو 1h20m أو +15 أو -30s أو 50%',
    invalid: 'أدخل موضعًا قبل {end}، مثل 0:00 أو +10s أو 50%.',
    unavailable: 'لا يمكنك تغيير موضع التشغيل في هذا المقطع.',
    changed: 'تغيّر المقطع. استخدم /seek مرة أخرى.',
    forward: 'تقديم بمقدار {time}',
    back: 'ترجيع بمقدار {time}',
    skipped: 'تم التقديم بمقدار {time}',
    rewound: 'تم الترجيع بمقدار {time}',
    failed: 'تعذّر تغيير الموضع. حاول مرة أخرى.'
  },
  mode247: {
    title: 'وضع 24/7',
    enabled: 'تم تفعيل وضع 24/7',
    disabled: 'تم إلغاء تفعيل وضع 24/7'
  },
  export: {
    success: 'تم تصدير القائمة مع الروابط للاستيراد'
  },
  import: {
    emptyFile: 'الملف فارغ',
    noValidTracks: 'لم يتم العثور على مقطوعات صالحة في الملف',
    importing: 'استيراد {count} مقطوعة...',
    complete: 'اكتمل الاستيراد',
    successfullyImported: 'تم الاستيراد بنجاح: **{count}** مقطوعة',
    failedToImport: 'فشل في الاستيراد: **{count}** مقطوعة',
    totalQueueSize: 'إجمالي حجم القائمة: **{count}** مقطوعة'
  },
  grab: {
    sentToDm: 'أرسلت لك تفاصيل المقطوعة في رسالة خاصة.',
    dmError: 'لا يمكنني إرسال رسالة خاصة لك. يرجى التحقق من إعدادات الخصوصية.'
  },
  help: {
    start: 'البداية',
    playback: 'التشغيل',
    library: 'المكتبة',
    tools: 'الأدوات',
    system: 'النظام',
    commands: 'الأوامر',
    summary: {
      start: 'ابحث عن أغنية وابدأ الاستماع.',
      playback: 'تحكم في الأغنية الحالية والمؤثرات الصوتية.',
      queue: 'اعرض الأغاني التالية وغيّر ترتيبها.',
      library: 'احفظ الأغاني وأدر قوائم التشغيل.',
      tools: 'ابحث عن الموسيقى واعرض معلومات البوت.',
      system: 'غيّر اللغة أو أعد تشغيل الموسيقى.'
    }
  },
  lyrics: {
    title: 'الكلمات',
    error: 'خطأ في الكلمات',
    noLyricsFound: 'لم يتم العثور على كلمات',
    serviceUnavailable: 'خدمة الكلمات غير متاحة',
    syncedLyrics: 'كلمات متزامنة',
    textLyrics: 'كلمات نصية',
    noActivePlayer: 'لم يتم العثور على مشغل نشط'
  },
  jump: {
    noSongsInQueue: 'لا توجد أغاني في القائمة',
    specifyPositionOrName: 'يرجى تحديد رقم الموضع أو اسم الأغنية'
  },
  filters: {
    '8d': '8D',
    equalizer: 'المعادل',
    karaoke: 'كاريوكي',
    timescale: 'المقياس الزمني',
    tremolo: 'تريمولو',
    vibrato: 'فيبراتو',
    rotation: 'الدوران',
    distortion: 'التشويه',
    channelMix: 'خلط القنوات',
    lowPass: 'تمرير منخفض',
    bassboost: 'تعزيز الباس',
    slowmode: 'الوضع البطيء',
    nightcore: 'نايتكور',
    vaporwave: 'فيبورويف',
    clear: 'مسح',
    invalidFilter: 'تم اختيار مرشح غير صالح.'
  },
  search: {
    noVoiceChannel: '🎵 انضم إلى قناة صوتية أولاً!',
    noResults: '🔍 لم يتم العثور على نتائج. جرب منصة أخرى!',
    trackAdded: '✅ تمت الإضافة إلى القائمة',
    searchError: '❌ فشل البحث. يرجى المحاولة مرة أخرى.',
    genericError: '❌ حدث خطأ. يرجى المحاولة مرة أخرى.',
    invalidQuery: '❌ الاستعلام قصير جداً أو يحتوي على أحرف غير صالحة',
    failedToJoinVoice: '❌ فشل في الانضمام للقناة الصوتية.'
  },
  status: {
    intro: 'مرحبًا، أنا **{bot}**، بوت موسيقى أنشأه {creator}. هذه حالتي الآن:',
    uptime: 'مدة التشغيل',
    players: 'المشغلات',
    playing: 'النشطة',
    lavalinkNodes: 'عقد Lavalink',
    ping: 'البينغ',
    servers: 'الخوادم',
    users: 'المستخدمون'
  },
  tts: {
    generated: 'تم إنشاء رسالة TTS'
  },
  karaoke: {
    label: 'كاريوكي',
    sessionEnded: 'انتهت جلسة الكاراوكي',
    noActivePlayer: 'لم يتم العثور على مشغل نشط',
    sessionAlreadyActive: 'هناك جلسة كاريوكي جارية. أوقفها قبل بدء جلسة أخرى.',
    noLyricsAvailable: 'لا توجد كلمات متزامنة متاحة. جرب أغنية أخرى.',
    stop: 'إيقاف',
    final: 'السطر الأخير',
    changed: 'تغيرت الأغنية',
    finished: 'انتهت الأغنية',
    stopped: 'أوقف {user} جلسة الكاريوكي.'
  },
  roulette: {
    playingRandom: '🎲 تشغيل مقطع عشوائي: **{title}** بواسطة **{author}**',
    error: 'حدث خطأ أثناء تشغيل المقطع العشوائي!'
  },
  volume: {
    rangeError: 'استخدم رقماً بين `0 - 200`.'
  },
  invite: {
    description:
      'متعب من البوتات التي تحجب المميزات خلف أسوار مدفوعة أو متطلبات تصويت؟ Kenium مختلف:\n\n- **مجاني إلى الأبد**: جميع المميزات، جميع المنصات (YouTube, Spotify, SoundCloud, Vimeo) — لا رسوم، لا إعلانات.\n- **موسيقى 24/7**: صوت عالي الجودة، استجابات سريعة، انقطاع صفر.\n- **سهل الاستخدام**: فقط اكتب /تشغيل — قائمة فورية، لا إعداد معقد.\n- **مفتوح المصدر**: كود شفاف، متاح دائماً للمراجعة.\n- **مميزات غير محدودة**: قوائم التشغيل، المرشحات، تعزيز الباس — كل شيء مجاني.\n- **مدعوم بـ Aqualink**: معالج lavalink سريع ومستقر وموثوق\n\nلا استغلال مالي. لا تصويت. فقط اضغط تشغيل واستمتع.\n\n**تريد المزيد؟** انقر على الأزرار أدناه!\nلا تريد المزيد؟ [`انقر هنا لدعوتي`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)',
    supportServer: 'خادم الدعم',
    github: 'GitHub',
    website: 'الموقع الإلكتروني'
  },
  queue: {
    title: 'القائمة',
    page: 'الصفحة {current} من {total}',
    nowPlaying: '🎵 قيد التشغيل الآن',
    comingUp: '📋 قادم',
    queueEmpty: 'القائمة فارغة',
    noTracksInQueue:
      '🔭 **لا توجد مقطوعات في القائمة**\n\nاستخدم `/تشغيل` لإضافة بعض الموسيقى!',
    tip: '*نصيحة: يمكنك البحث أو استخدام الروابط*',
    pause: 'إيقاف مؤقت',
    resume: 'استكمال',
    loopOn: 'التكرار: مُفعّل',
    loopOff: 'التكرار: مُعطّل',
    refresh: 'تحديث',
    clear: 'مسح',
    noActivePlayerFound: '❌ لم يتم العثور على مشغل نشط',
    errorDisplayingQueue: '❌ حدث خطأ أثناء عرض القائمة',
    omitted: 'تم تخطي {count}.'
  },
  errors: {
    general: 'حدث خطأ',
    notFound: 'غير موجود',
    noPermission: 'ليس لديك صلاحية لاستخدام هذا الأمر',
    databaseError: 'فشل في حفظ الإعدادات',
    commandError: 'حدث خطأ أثناء تنفيذ الأمر',
    unsupportedContentType: 'نوع محتوى غير مدعوم.',
    cooldown: 'حاول مجددًا {time}.',
    failed: 'تعذر التشغيل',
    owner: 'هذا الزر متاح لمالك القائمة فقط.',
    sameVoice: 'انضم إلى القناة الصوتية للبوت.',
    limit: 'حد قائمة الانتظار 1000 أغنية.',
    cancelled: 'أُلغي التحميل.',
    serverOnly: 'استخدم هذا في خادم.',
    previous: 'لا توجد أغنية سابقة'
  },
  success: {
    languageSet: 'تم تغيير اللغة بنجاح إلى **{lang}**!',
    settingAlreadySet: 'لغة ردودي في هذا الخادم هي **{lang}** بالفعل.'
  },
  playlist: {
    create: {
      invalidName: 'اسم غير صالح',
      nameTooLong: 'يجب أن يكون اسم قائمة التشغيل أقل من {maxLength} حرف.',
      limitReached: 'تم الوصول لحد قوائم التشغيل',
      maxPlaylists: 'يمكنك الحصول على حد أقصى {max} قائمة تشغيل فقط.',
      exists: 'قائمة التشغيل موجودة',
      alreadyExists: 'قائمة تشغيل باسم "{name}" موجودة بالفعل!',
      created: 'تم إنشاء قائمة التشغيل',
      name: 'الاسم',
      status: 'الحالة',
      readyForTracks: 'جاهز للمقطوعات!',
      addTracks: 'إضافة مقطوعات',
      viewPlaylist: 'عرض قائمة التشغيل'
    },
    add: {
      nothingAdded: 'لم تتم إضافة شيء',
      nothingAddedDesc:
        'لم تتم إضافة مقطوعات جديدة. قد تكون موجودة بالفعل في قائمة التشغيل أو لم يتم العثور على تطابقات.',
      tracksAdded: 'تمت إضافة المقطوعات',
      trackAdded: 'تمت إضافة المقطوعة',
      track: 'مقطوعة',
      added: 'مُضاف',
      total: 'المجموع',
      playNow: 'تشغيل الآن',
      addFailed: 'فشل في الإضافة',
      addFailedDesc: 'لا يمكن إضافة المقطوعات: {error}'
    },
    view: {
      noPlaylists: 'لا توجد قوائم تشغيل',
      noPlaylistsDesc: 'لم تنشئ أي قوائم تشغيل بعد!',
      gettingStarted: 'البدء',
      gettingStartedDesc:
        'استخدم `/playlist create` لإنشاء قائمة التشغيل الأولى!',
      yourPlaylists: 'قوائم التشغيل الخاصة بك',
      choosePlaylist: 'اختر قائمة تشغيل للعرض...',
      playlistTitle: 'قائمة التشغيل: {name}',
      empty: 'قائمة التشغيل هذه فارغة',
      description: 'الوصف',
      noDescription: 'لا يوجد وصف',
      info: 'معلومات',
      plays: 'تشغيلات',
      tracksPage: 'المقطوعات (الصفحة {current}/{total})',
      play: 'تشغيل',
      shuffle: 'خلط'
    },
    delete: {
      deletePrompt: 'هل تريد حذف **{name}**؟',
      deleteWarning: 'سيؤدي هذا إلى حذف قائمة التشغيل ومقطوعاتها نهائيًا.',
      exportFirst: 'تصدير أولًا',
      confirmDelete: 'حذف',
      cancel: 'إلغاء',
      deleted: 'تم حذف قائمة التشغيل',
      deletedDesc: 'تم حذف قائمة التشغيل "{name}" بنجاح'
    },
    play: {
      empty: 'قائمة تشغيل فارغة',
      emptyDesc: 'قائمة التشغيل هذه لا تحتوي على مقطوعات للتشغيل!',
      noVoiceChannel: 'لا توجد قناة صوتية',
      noVoiceChannelDesc: 'انضم لقناة صوتية لتشغيل قائمة التشغيل',
      loadFailed: 'فشل التحميل',
      loadFailedDesc: 'لا يمكن تحميل أي مقطوعات من قائمة التشغيل هذه',
      shuffling: 'خلط قائمة التشغيل',
      playing: 'تشغيل قائمة التشغيل',
      playlist: 'قائمة التشغيل',
      channel: 'القناة',
      mode: 'الوضع',
      shuffled: 'مخلوطة',
      sequential: 'متتالية',
      playingIn: 'جارٍ التشغيل في {channel}',
      viewQueue: 'عرض قائمة الانتظار',
      playFailed: 'فشل التشغيل',
      playFailedDesc: 'لا يمكن تشغيل قائمة التشغيل. يرجى المحاولة لاحقاً.'
    },
    remove: {
      invalidIndex: 'فهرس غير صالح',
      invalidIndexDesc: 'يجب أن يكون فهرس المقطوعة بين 1 و {max}',
      removed: 'تم حذف المقطوعة',
      removedTrack: 'محذوف',
      remaining: 'متبقي'
    },
    import: {
      invalidFile: 'ملف غير صالح',
      invalidFileDesc:
        'يجب أن يحتوي الملف على قائمة تشغيل صالحة مع اسم ومصفوفة مقطوعات.',
      nameConflict: 'تعارض في الاسم',
      imported: 'تم استيراد قائمة التشغيل',
      system: 'نظام قائمة التشغيل',
      importFailed: 'فشل الاستيراد',
      importFailedDesc: 'لا يمكن استيراد قائمة التشغيل: {error}',
      oversizedTrack: 'الأغنية {number}: تجاوزت البيانات الوصفية {bytes} بايت.'
    },
    more: 'ستُحمّل بقية الأغاني أثناء التشغيل.',
    modified: 'آخر تعديل',
    notFound: 'قائمة التشغيل غير موجودة',
    notFoundDesc: 'لا توجد قائمة تشغيل باسم "{name}"!',
    tracks: 'مقطوعات',
    artist: 'الفنان',
    source: 'المصدر'
  },
  common: {
    unknown: 'غير معروف',
    loading: 'جاري التحميل...',
    page: 'صفحة',
    of: 'من',
    close: 'إغلاق',
    previous: 'السابق',
    next: 'التالي'
  },
  playlistCommands: {
    add: 'إضافة أغانٍ إلى القائمة',
    create: 'إنشاء قائمة تشغيل',
    delete: 'حذف قائمة تشغيل',
    export: 'تصدير قائمة تشغيل',
    import: 'استيراد قائمة من ملف',
    play: 'تشغيل قائمة',
    remove: 'إزالة أغنية من القائمة',
    view: 'عرض قوائمك أو قائمة محددة'
  },
  options: {
    language: 'اختر لغة ردود البوت في هذا الخادم.',
    query: 'اسم الأغنية أو الرابط',
    platform: 'منصة البحث',
    song: 'اسم الأغنية',
    filter: 'مرشح الصوت',
    file: 'ملف',
    text: 'النص المراد قراءته',
    playlist: 'اسم القائمة',
    tracks: 'أسماء أو روابط مفصولة بفواصل أو أسطر',
    number: 'رقم الأغنية',
    volume: 'الصوت (0–200)'
  }
} satisfies typeof English
