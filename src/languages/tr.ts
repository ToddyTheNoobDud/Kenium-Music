import type English from './en.ts'

export default {
  ping: {
    description:
      '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms\n**Oynatıcı**: {playerPing}ms',
    descriptionNoPlayer: '**Gateway**: {wsPing}ms\n**Shard**: {shardPing}ms',
    title: 'Ping Bilgileri'
  },
  commands: {
    '247': '24/7 modunu aç/kapat',
    ping: "Discord ile ping'i göster",
    language: 'Botun dilini ayarla',
    play: 'Arama sorgusu veya URL ile müzik çal.',
    'play-file': 'Bilgisayarından bir dosya çal.',
    pause: 'Müziği duraklat',
    resume: 'Müziği devam ettir',
    stop: 'Müziği durdur',
    skip: 'Şu anki şarkıyı atla',
    previous: 'Önceki şarkıyı çal',
    queue: 'Müzik kuyruğunu kontroller ile göster',
    nowplaying: 'Şu an çalan şarkıyı göster',
    volume: 'Ses seviyesini ayarla',
    clear: 'Müzik kuyruğunu temizle',
    shuffle: 'Kuyruğu karıştır',
    loop: 'Döngü modunu ayarla',
    autoplay: 'Otomatik çalmayı aç/kapat',
    filters: 'Ses filtreleri uygula',
    jump: 'Kuyrukta belirli bir konuma atla',
    remove: 'Kuyruktan bir şarkı kaldır',
    grab: "Şu anki şarkıyı al ve DM'e gönder",
    lyrics: 'Şu anki şarkının sözlerini al',
    export: 'Kuyruğu dışa aktar',
    import: 'Bir dosyadan kuyruk içe aktar',
    destroy: 'Müzik oynatıcısını yok et',
    changelog: 'Bot değişiklik günlüğünü göster',
    help: 'Mevcut komutları göster',
    invite: 'Bot davet linkini al',
    search: 'Müzik platformlarında şarkı ara',
    seek: 'Şarkıda belirli bir konuma ilerle',
    restart: 'Müziği yeniden başlat',
    status: 'Bot durumunu göster',
    tts: 'TTS mesajı oluştur ve gönder',
    karaoke: 'Senkronize şarkı sözleri ile karaoke oturumu başlat',
    roulette: 'Kuyruktan rastgele bir parça çal',
    sources: 'Müzik kaynaklarını göster',
    playlists: 'Çalma listelerini yönet'
  },
  player: {
    ends: 'Bitiş:',
    noVoiceChannel: 'Bu komutu kullanmak için bir ses kanalında olmalısın.',
    noPlayer: 'Müzik oynatıcısı bulunamadı.',
    noTrack: 'Şu anda hiçbir parça çalmıyor.',
    alreadyPaused: 'Şarkı zaten duraklatılmış.',
    alreadyResumed: 'Şarkı zaten çalıyor.',
    paused: 'Şarkı duraklatıldı.',
    resumed: 'Şarkı devam ettirildi.',
    stopped: 'Müzik durduruldu.',
    destroyed: 'Müzik oynatıcısı yok edildi.',
    cleanupFailed:
      'Oynatıcı yerel olarak durdu ancak uzak oturum kapatılamadı.',
    queueEmpty: 'Kuyruk boş.',
    queueCleared: 'Kuyruk temizlendi.',
    trackAdded: '**[{title}]({uri})** kuyruğa eklendi.',
    playlistAdded:
      '**[`{name}`]({uri})** oynatma listesi ({count} parça) kuyruğa eklendi.',
    noTracksFound: 'Verilen sorgu için parça bulunamadı.',
    invalidPosition: 'Konum 1 ile {max} arasında olmalı.',
    jumpedTo: 'Şarkı {position} konumuna atlandı.',
    jumpedToSong: '"{title}" şarkısına atlandı.',
    songNotFound: 'Kuyrukta "{title}" bulunamadı.',
    alreadyAtPosition: 'Zaten 1. konumda.',
    alreadyPlaying: '"{title}" zaten çalıyor.',
    volumeSet: 'Ses seviyesi %{volume} olarak ayarlandı.',
    autoplayEnabled: 'Otomatik çalma **etkinleştirildi**.',
    autoplayDisabled: 'Otomatik çalma **devre dışı bırakıldı**.',
    loopEnabled: 'Döngü **etkinleştirildi**.',
    loopDisabled: 'Döngü **devre dışı bırakıldı**.',
    filterApplied: '**{filter}** filtresi uygulandı.',
    filtersCleared: 'Tüm filtreler temizlendi.',
    filterInvalid: 'Geçersiz filtre.',
    nowPlaying: 'Şu An Çalan',
    requestedBy: 'İsteyen',
    duration: 'Süre',
    author: 'Sanatçı',
    loop: 'Döngü',
    queueSize: 'Kuyruk Boyutu',
    none: 'Yok',
    track: 'Parça',
    restarted: 'Müzik yeniden başlatıldı',
    shuffled: 'Kuyruk karıştırıldı',
    skipped: 'Şarkı atlandı',
    previousPlayed: 'Önceki şarkı çalıyor',
    previousAdded: 'Önceki şarkı kuyruğa eklendi',
    removedSong: 'Şarkı kaldırıldı',
    fileAdded: 'Kuyruğa eklendi',
    noTrackFound: 'Parça bulunamadı',
    autoplay: 'otomatikçal'
  },
  seek: {
    time: 'Konum: 90, 1:30, 1h20m, +15, -30s veya 50%',
    invalid: '{end} öncesinde bir konum girin. Örneğin: 0:00, +10s veya 50%.',
    unavailable: 'Bu parçada konumu değiştiremezsiniz.',
    changed: 'Parça değişti. /seek komutunu tekrar çalıştırın.',
    forward: '{time} ileri',
    back: '{time} geri',
    skipped: '{time} ileri alındı',
    rewound: '{time} geri alındı',
    failed: 'Konum değiştirilemedi. Tekrar deneyin.'
  },
  mode247: {
    title: '24/7 Modu',
    enabled: '24/7 modu etkinleştirildi',
    disabled: '24/7 modu devre dışı bırakıldı'
  },
  export: {
    success: "Kuyruk içe aktarma için URL'lerle dışa aktarıldı"
  },
  import: {
    emptyFile: 'Dosya boş',
    noValidTracks: 'Dosyada geçerli parça bulunamadı',
    importing: '{count} parça içe aktarılıyor...',
    complete: 'İçe Aktarma Tamamlandı',
    successfullyImported: 'Başarıyla içe aktarıldı: **{count}** parça',
    failedToImport: 'İçe aktarılamadı: **{count}** parça',
    totalQueueSize: 'Toplam kuyruk boyutu: **{count}** parça'
  },
  grab: {
    sentToDm: "Parça detaylarını DM'inde gönderdim.",
    dmError:
      'Size DM gönderemiyorum. Lütfen gizlilik ayarlarınızı kontrol edin.'
  },
  help: {
    start: 'Başlangıç',
    playback: 'Oynatma',
    library: 'Kitaplık',
    tools: 'Araçlar',
    system: 'Sistem',
    commands: 'Komutlar',
    summary: {
      start: 'Bir şarkı bul ve dinlemeye başla.',
      playback: 'Çalan parçayı ve ses efektlerini kontrol et.',
      queue: 'Sıradaki parçaları gör ve sıralamayı değiştir.',
      library: 'Parçaları kaydet ve listelerini yönet.',
      tools: 'Müzik ara ve bot bilgilerini görüntüle.',
      system: 'Dili değiştir veya oynatmayı yeniden başlat.'
    }
  },
  lyrics: {
    title: 'Şarkı Sözü',
    error: 'Şarkı Sözü Hatası',
    noLyricsFound: 'Şarkı sözü bulunamadı',
    serviceUnavailable: 'Şarkı sözü servisi kullanılamıyor',
    syncedLyrics: 'Senkronize Şarkı Sözü',
    textLyrics: 'Metin Şarkı Sözü',
    noActivePlayer: 'Aktif oynatıcı bulunamadı'
  },
  jump: {
    noSongsInQueue: 'Kuyrukta şarkı yok',
    specifyPositionOrName: 'Lütfen bir konum numarası veya şarkı adı belirtin'
  },
  filters: {
    '8d': '8D',
    equalizer: 'Ekolayzer',
    karaoke: 'Karaoke',
    timescale: 'Zaman Ölçeği',
    tremolo: 'Tremolo',
    vibrato: 'Vibrato',
    rotation: 'Döndürme',
    distortion: 'Distorsiyon',
    channelMix: 'Kanal Karıştırma',
    lowPass: 'Düşük Geçiren',
    bassboost: 'Bas Güçlendirme',
    slowmode: 'Yavaş Mod',
    nightcore: 'Nightcore',
    vaporwave: 'Vaporwave',
    clear: 'Temizle',
    invalidFilter: 'Geçersiz filtre seçildi.'
  },
  search: {
    noVoiceChannel: '🎵 Önce bir ses kanalına katıl!',
    noResults: '🔍 Sonuç bulunamadı. Başka bir platform dene!',
    trackAdded: '✅ Kuyruğa eklendi',
    searchError: '❌ Arama başarısız. Lütfen tekrar dene.',
    genericError: '❌ Bir hata oluştu. Lütfen tekrar dene.',
    invalidQuery: '❌ Sorgu çok kısa veya geçersiz karakterler içeriyor',
    failedToJoinVoice: '❌ Ses kanalına katılma başarısız.'
  },
  status: {
    intro:
      'Merhaba, ben **{bot}**. {creator} tarafından geliştirilen bir müzik botuyum. İşte şu anki durumum:',
    uptime: 'Çalışma süresi',
    players: 'Oynatıcı',
    playing: 'Aktif',
    lavalinkNodes: 'Lavalink Düğümleri',
    ping: 'Ping',
    servers: 'Sunucular',
    users: 'Kullanıcılar'
  },
  tts: {
    generated: 'TTS mesajı oluşturuldu'
  },
  karaoke: {
    label: 'Karaoke',
    sessionEnded: 'Karaoke oturumu sona erdi',
    noActivePlayer: 'Aktif oynatıcı bulunamadı',
    sessionAlreadyActive:
      'Karaoke zaten devam ediyor. Yeni bir oturum başlatmadan önce mevcut oturumu durdurun.',
    noLyricsAvailable:
      'Senkronize şarkı sözü mevcut değil. Farklı bir şarkı deneyin.',
    stop: 'Durdur',
    final: 'Son satır',
    changed: 'Parça değişti',
    finished: 'Parça bitti',
    stopped: '{user} karaokeyi durdurdu.'
  },
  roulette: {
    playingRandom: '🎲 Rastgele parça oynatılıyor: **{title}** - **{author}**',
    error: 'Rastgele parça oynatılırken bir hata oluştu!'
  },
  volume: {
    rangeError: '`0 - 200` arası bir sayı kullan.'
  },
  invite: {
    description:
      'Özellikleri ücretli duvarlar veya oy verme gereksinimleri arkasında kilitleyen botlardan bıktınız mı? Kenium farklı:\n\n- **Sonsuza Kadar Ücretsiz**: Tüm özellikler, tüm platformlar (YouTube, Spotify, SoundCloud, Vimeo) – ücret yok, reklam yok.\n- **24/7 Müzik**: Yüksek kaliteli ses, hızlı yanıtlar, sıfır kesinti.\n- **Kullanımı Kolay**: Sadece /çal yazın – anında kuyruk, karmaşık kurulum yok.\n- **Açık Kaynak**: Şeffaf kod, her zaman inceleme için mevcut.\n- **Sınırsız Özellikler**: Oynatma listeleri, filtreler, bas güçlendirme – hepsi ücretsiz.\n- **Aqualink ile Güçlendirilmiş**: Hızlı, kararlı ve güvenilir lavalink işleyicisi\n\nPara tuzağı yok. Oy verme yok. Sadece çal tuşuna bas ve keyfini çıkar.\n\n**Daha fazlasını mı istiyorsun?** Aşağıdaki butonlara tıkla!\nDaha fazlasını istemiyor musun? [`Beni davet etmek için buraya tıkla`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)',
    supportServer: 'Destek Sunucusu',
    github: 'GitHub',
    website: 'Web Sitesi'
  },
  queue: {
    title: 'Kuyruk',
    page: 'Sayfa {current} / {total}',
    nowPlaying: '🎵 Şu An Çalan',
    comingUp: '📋 Sırada',
    queueEmpty: 'Kuyruk Boş',
    noTracksInQueue:
      '🔭 **Kuyrukta parça yok**\n\nBiraz müzik eklemek için `/çal` kullan!',
    tip: '*İpucu: Arayabilir veya URL kullanabilirsin*',
    pause: 'Duraklat',
    resume: 'Devam Et',
    loopOn: 'Döngü: Açık',
    loopOff: 'Döngü: Kapalı',
    refresh: 'Yenile',
    clear: 'Temizle',
    noActivePlayerFound: '❌ Aktif oynatıcı bulunamadı',
    errorDisplayingQueue: '❌ Kuyruk görüntülenirken hata oluştu',
    omitted: 'Atlanan: {count}.'
  },
  errors: {
    general: 'Bir hata oluştu',
    notFound: 'Bulunamadı',
    noPermission: 'Bu komutu kullanma yetkiniz yok',
    databaseError: 'Ayarları kaydetme başarısız',
    commandError: 'Komut çalıştırılırken hata oluştu',
    unsupportedContentType: 'Desteklenmeyen içerik türü.',
    cooldown: '{time} tekrar dene.',
    failed: 'Oynatma başarısız',
    owner: 'Bu düğmeyi yalnızca listenin sahibi kullanabilir.',
    sameVoice: 'Botla aynı ses kanalına katıl.',
    limit: 'Kuyruk sınırı 1.000 parçadır.',
    cancelled: 'Yükleme iptal edildi.',
    serverOnly: 'Bir sunucuda kullan.',
    previous: 'Önceki parça yok'
  },
  success: {
    languageSet: 'Dil başarıyla **{lang}** olarak değiştirildi!',
    settingAlreadySet: 'Bu sunucudaki yanıt dili zaten **{lang}**.'
  },
  playlist: {
    create: {
      invalidName: 'Geçersiz İsim',
      nameTooLong: 'Oynatma listesi adı {maxLength} karakterden az olmalı.',
      limitReached: 'Oynatma Listesi Sınırına Ulaşıldı',
      maxPlaylists: 'En fazla {max} oynatma listeniz olabilir.',
      exists: 'Oynatma Listesi Mevcut',
      alreadyExists: '"{name}" adında bir oynatma listesi zaten var!',
      created: 'Oynatma Listesi Oluşturuldu',
      name: 'İsim',
      status: 'Durum',
      readyForTracks: 'Parçalar için hazır!',
      addTracks: 'Parça Ekle',
      viewPlaylist: 'Oynatma Listesini Görüntüle'
    },
    add: {
      nothingAdded: 'Hiçbir Şey Eklenmedi',
      nothingAddedDesc:
        'Yeni parça eklenmedi. Oynatma listesinde zaten var olabilirler veya eşleşme bulunamadı.',
      tracksAdded: 'Parçalar Eklendi',
      trackAdded: 'Parça Eklendi',
      track: 'Parça',
      added: 'Eklendi',
      total: 'Toplam',
      playNow: 'Şimdi Çal',
      addFailed: 'Ekleme Başarısız',
      addFailedDesc: 'Parçalar eklenemedi: {error}'
    },
    view: {
      noPlaylists: 'Oynatma Listesi Yok',
      noPlaylistsDesc: 'Henüz hiç oynatma listesi oluşturmadın!',
      gettingStarted: 'Başlangıç',
      gettingStartedDesc:
        'İlk oynatma listeni oluşturmak için `/playlist create` kullan!',
      yourPlaylists: 'Oynatma Listeleriniz',
      choosePlaylist: 'Görüntülemek için bir oynatma listesi seç...',
      playlistTitle: 'Oynatma Listesi: {name}',
      empty: 'Bu oynatma listesi boş',
      description: 'Açıklama',
      noDescription: 'Açıklama yok',
      info: 'Bilgi',
      plays: 'Çalmalar',
      tracksPage: 'Parçalar (Sayfa {current}/{total})',
      play: 'Çal',
      shuffle: 'Karıştır'
    },
    delete: {
      deletePrompt: '**{name}** silinsin mi?',
      deleteWarning:
        'Oynatma listesi ve içindeki parçalar kalıcı olarak silinecek.',
      exportFirst: 'Önce dışa aktar',
      confirmDelete: 'Sil',
      cancel: 'İptal',
      deleted: 'Oynatma Listesi Silindi',
      deletedDesc: '"{name}" oynatma listesi başarıyla silindi'
    },
    play: {
      empty: 'Boş Oynatma Listesi',
      emptyDesc: 'Bu oynatma listesinde çalınacak parça yok!',
      noVoiceChannel: 'Ses Kanalı Yok',
      noVoiceChannelDesc: 'Oynatma listesi çalmak için bir ses kanalına katıl',
      loadFailed: 'Yükleme Başarısız',
      loadFailedDesc: 'Bu oynatma listesinden hiçbir parça yüklenemedi',
      shuffling: 'Oynatma Listesi Karıştırılıyor',
      playing: 'Oynatma Listesi Çalınıyor',
      playlist: 'Oynatma Listesi',
      channel: 'Kanal',
      mode: 'Mod',
      shuffled: 'Karıştırılmış',
      sequential: 'Sıralı',
      playingIn: '{channel} kanalında çalıyor',
      viewQueue: 'Sırayı göster',
      playFailed: 'Çalma Başarısız',
      playFailedDesc:
        'Oynatma listesi çalınamadı. Lütfen daha sonra tekrar dene.'
    },
    remove: {
      invalidIndex: 'Geçersiz İndeks',
      invalidIndexDesc: 'Parça indeksi 1 ile {max} arasında olmalı',
      removed: 'Parça Kaldırıldı',
      removedTrack: 'Kaldırıldı',
      remaining: 'Kalan'
    },
    import: {
      invalidFile: 'Geçersiz Dosya',
      invalidFileDesc:
        'Dosya, isim ve parçalar dizisi içeren geçerli bir oynatma listesi içermeli.',
      nameConflict: 'İsim Çakışması',
      imported: 'Oynatma Listesi İçe Aktarıldı',
      system: 'Oynatma Listesi Sistemi',
      importFailed: 'İçe Aktarma Başarısız',
      importFailedDesc: 'Oynatma listesi içe aktarılamadı: {error}',
      oversizedTrack: 'Parça {number}: üst veriler {bytes} baytı aşıyor.'
    },
    more: 'Diğer parçalar çalarken yüklenecek.',
    modified: 'Değiştirildi',
    notFound: 'Oynatma Listesi Bulunamadı',
    notFoundDesc: '"{name}" adında oynatma listesi yok!',
    tracks: 'Parçalar',
    artist: 'Sanatçı',
    source: 'Kaynak'
  },
  common: {
    unknown: 'Bilinmeyen',
    loading: 'Yükleniyor...',
    page: 'Sayfa',
    of: '/',
    close: 'Kapat',
    previous: 'Önceki',
    next: 'Sonraki'
  },
  playlistCommands: {
    add: 'Listeye parça ekle',
    create: 'Çalma listesi oluştur',
    delete: 'Çalma listesini sil',
    export: 'Listeyi dışa aktar',
    import: 'Dosyadan liste aktar',
    play: 'Listeyi çal',
    remove: 'Listeden parça kaldır',
    view: 'Listelerini veya belirli bir listeyi gör'
  },
  options: {
    language: 'Bu sunucuda botun yanıt vereceği dili seç.',
    query: 'Şarkı adı veya URL',
    platform: 'Arama platformu',
    song: 'Şarkı adı',
    filter: 'Ses filtresi',
    file: 'Dosya',
    text: 'Okunacak metin',
    playlist: 'Liste adı',
    tracks: 'Virgül veya satırla ayrılan adlar veya URL’ler',
    number: 'Parça numarası',
    volume: 'Ses (0–200)'
  }
} satisfies typeof English
