import type English from './en.ts'

export default {
  ping: {
    description:
      '**ゲートウェイ**: {wsPing}ms\n**シャード**: {shardPing}ms\n**プレイヤー**: {playerPing}ms',
    descriptionNoPlayer:
      '**ゲートウェイ**: {wsPing}ms\n**シャード**: {shardPing}ms',
    title: 'Ping情報'
  },
  commands: {
    '247': '24/7モードを切り替え',
    ping: 'Discordとのpingを表示',
    language: 'ボットの言語を設定',
    play: '検索またはURLで曲を再生します。',
    'play-file': 'コンピュータからファイルを再生します。',
    pause: '音楽を一時停止',
    resume: '音楽を再開',
    stop: '音楽を停止',
    skip: '現在の曲をスキップ',
    previous: '前の曲を再生',
    queue: 'コントロール付きの音楽キューを表示',
    nowplaying: '現在再生中の曲を表示',
    volume: '音量を設定',
    clear: '音楽キューをクリア',
    shuffle: 'キューをシャッフル',
    loop: 'ループモードを設定',
    autoplay: '自動再生を切り替え',
    filters: 'オーディオフィルターを適用',
    jump: 'キューの特定の位置にジャンプ',
    remove: 'キューから曲を削除',
    grab: '現在の曲を取得してDMに送信',
    lyrics: '現在の曲の歌詞を取得',
    export: 'キューをエクスポート',
    import: 'ファイルからキューをインポート',
    destroy: '音楽プレイヤーを破棄',
    changelog: 'ボットの変更履歴を表示',
    help: '利用可能なコマンドを表示',
    invite: 'ボット招待リンクを取得',
    search: '音楽プラットフォームで曲を検索',
    seek: '曲の特定の位置にシーク',
    restart: '音楽を再起動',
    status: 'ボットのステータスを表示',
    tts: 'TTSメッセージを生成して送信',
    karaoke: '同期された歌詞でカラオケセッションを開始',
    roulette: 'キューからランダムなトラックを再生',
    sources: '利用可能な音楽ソースを表示',
    playlists: 'プレイリストを管理'
  },
  player: {
    ends: '終了:',
    noVoiceChannel:
      'このコマンドを使用するにはボイスチャンネルにいる必要があります。',
    noPlayer: '音楽プレイヤーが見つかりません。',
    noTrack: '現在再生中のトラックがありません。',
    alreadyPaused: '曲は既に一時停止中です。',
    alreadyResumed: '曲は既に再生中です。',
    paused: '曲を一時停止しました。',
    resumed: '曲を再開しました。',
    stopped: '音楽を停止しました。',
    destroyed: '音楽プレイヤーを破棄しました。',
    cleanupFailed:
      'ローカルのプレイヤーは停止しましたが、リモートセッションを終了できませんでした。',
    queueEmpty: 'キューが空です。',
    queueCleared: 'キューをクリアしました。',
    trackAdded: '**[{title}]({uri})** をキューに追加しました。',
    playlistAdded:
      'プレイリスト **[`{name}`]({uri})** ({count} トラック) をキューに追加しました。',
    noTracksFound: '指定されたクエリのトラックが見つかりません。',
    invalidPosition: '位置は1から{max}の間である必要があります。',
    jumpedTo: '曲{position}にジャンプしました。',
    jumpedToSong: '曲 "{title}" にジャンプしました。',
    songNotFound: 'キューで "{title}" を見つけることができませんでした。',
    alreadyAtPosition: '既に位置1にあります。',
    alreadyPlaying: '"{title}" は既に再生中です。',
    volumeSet: '音量を{volume}%に設定しました。',
    autoplayEnabled: '自動再生が**有効**になりました。',
    autoplayDisabled: '自動再生が**無効**になりました。',
    loopEnabled: 'ループが**有効**になりました。',
    loopDisabled: 'ループが**無効**になりました。',
    filterApplied: '**{filter}** フィルターを適用しました。',
    filtersCleared: 'すべてのフィルターをクリアしました。',
    filterInvalid: '無効なフィルターです。',
    nowPlaying: '現在再生中',
    requestedBy: 'リクエスト者',
    duration: '再生時間',
    author: '作成者',
    loop: 'ループ',
    queueSize: 'キューサイズ',
    none: 'なし',
    track: 'トラック',
    restarted: '音楽を再起動しました',
    shuffled: 'キューをシャッフルしました',
    skipped: '曲をスキップしました',
    previousPlayed: '前の曲を再生中',
    previousAdded: '前の曲を追加しました',
    removedSong: '曲を削除しました',
    fileAdded: 'キューに追加しました',
    noTrackFound: 'トラックが見つかりません',
    autoplay: '自動再生'
  },
  seek: {
    time: '再生位置：90、1:30、1h20m、+15、-30s または 50%',
    invalid: '{end} より前の位置を入力してください。例：0:00、+10s、50%',
    unavailable: 'この曲では再生位置を変更できません。',
    changed: '曲が変わりました。もう一度 /seek を実行してください。',
    forward: '{time}進む',
    back: '{time}戻る',
    skipped: '{time}進めました',
    rewound: '{time}戻しました',
    failed: '再生位置を変更できませんでした。もう一度お試しください。'
  },
  mode247: {
    title: '24/7モード',
    enabled: '24/7モードが有効になりました',
    disabled: '24/7モードが無効になりました'
  },
  export: {
    success: 'インポート用URLでキューをエクスポートしました'
  },
  import: {
    emptyFile: 'ファイルが空です',
    noValidTracks: 'ファイルに有効なトラックが見つかりません',
    importing: '{count} トラックをインポート中...',
    complete: 'インポート完了',
    successfullyImported: '正常にインポートされました: **{count}** トラック',
    failedToImport: 'インポートに失敗しました: **{count}** トラック',
    totalQueueSize: '総キューサイズ: **{count}** トラック'
  },
  grab: {
    sentToDm: 'トラックの詳細をDMに送信しました。',
    dmError: 'DMを送信できませんでした。プライバシー設定を確認してください。'
  },
  help: {
    start: 'はじめに',
    playback: '再生',
    library: 'ライブラリ',
    tools: 'ツール',
    system: 'システム',
    commands: 'コマンド',
    summary: {
      start: '曲を検索して再生します。',
      playback: '再生中の曲や音響効果を操作します。',
      queue: '次の曲を確認し、順序を変更します。',
      library: '曲を保存し、プレイリストを管理します。',
      tools: '音楽を検索し、ボットの情報を確認します。',
      system: '言語を変更したり、再生をやり直したりします。'
    }
  },
  lyrics: {
    title: '歌詞',
    error: '歌詞エラー',
    noLyricsFound: '歌詞が見つかりません',
    serviceUnavailable: '歌詞サービスが利用できません',
    syncedLyrics: '同期歌詞',
    textLyrics: 'テキスト歌詞',
    noActivePlayer: 'アクティブなプレイヤーが見つかりません'
  },
  jump: {
    noSongsInQueue: 'キューに曲がありません',
    specifyPositionOrName: '位置番号または曲名を指定してください'
  },
  filters: {
    '8d': '8D',
    equalizer: 'イコライザー',
    karaoke: 'カラオケ',
    timescale: 'タイムスケール',
    tremolo: 'トレモロ',
    vibrato: 'ビブラート',
    rotation: 'ローテーション',
    distortion: 'ディストーション',
    channelMix: 'チャンネルミックス',
    lowPass: 'ローパス',
    bassboost: 'ベースブースト',
    slowmode: 'スローモード',
    nightcore: 'ナイトコア',
    vaporwave: 'ベイパーウェーブ',
    clear: 'クリア',
    invalidFilter: '無効なフィルターが選択されました。'
  },
  search: {
    noVoiceChannel: '🎵 まずボイスチャンネルに参加してください！',
    noResults:
      '🔍 結果が見つかりません。他のプラットフォームを試してください！',
    trackAdded: '✅ キューに追加しました',
    searchError: '❌ 検索に失敗しました。もう一度お試しください。',
    genericError: '❌ エラーが発生しました。もう一度お試しください。',
    invalidQuery: '❌ クエリが短すぎるか無効な文字が含まれています',
    failedToJoinVoice: '❌ ボイスチャンネルへの参加に失敗しました。'
  },
  status: {
    intro:
      'こんにちは、{creator} が作成した音楽ボット **{bot}** です。現在の状態はこちらです。',
    uptime: '稼働時間',
    players: 'プレイヤー',
    playing: '再生中',
    lavalinkNodes: 'Lavalinkノード',
    ping: 'Ping',
    servers: 'サーバー',
    users: 'ユーザー'
  },
  tts: {
    generated: 'TTSメッセージを生成しました'
  },
  karaoke: {
    label: 'カラオケ',
    sessionEnded: 'カラオケセッションが終了しました',
    noActivePlayer: 'アクティブなプレイヤーが見つかりません',
    sessionAlreadyActive:
      'カラオケはすでに進行中です。新しく始める前に現在のセッションを終了してください。',
    noLyricsAvailable:
      '同期された歌詞が利用できません。別の曲を試してください。',
    stop: '停止',
    final: '最後の行',
    changed: '曲が変わりました',
    finished: '曲が終了しました',
    stopped: '{user} がカラオケを終了しました。'
  },
  roulette: {
    playingRandom: '🎲 ランダムなトラックを再生中: **{title}** - **{author}**',
    error: 'ランダムなトラックの再生中にエラーが発生しました!'
  },
  volume: {
    rangeError: '`0 - 200`の間の数字を使用してください。'
  },
  invite: {
    description:
      'ペイウォールや投票要件の背後に機能をロックするボットにうんざりしていませんか？Keniumは違います：\n\n- **永遠に無料**: すべての機能、すべてのプラットフォーム（YouTube、Spotify、SoundCloud、Vimeo）— 料金なし、広告なし。\n- **24/7音楽**: 高品質オーディオ、高速レスポンス、ダウンタイムゼロ。\n- **使いやすい**: /再生と入力するだけ — 即座のキュー、複雑な設定なし。\n- **オープンソース**: 透明なコード、常にレビュー可能。\n- **無制限の機能**: プレイリスト、フィルター、ベースブースト — すべて無料。\n- **Aqualinkで動作**: 高速、安定、信頼性の高いlavalink handler\n\n現金稼ぎなし。投票なし。再生ボタンを押して楽しむだけ。\n\n**もっと欲しいですか？** 下のボタンをクリックしてください！\nもう要らない？ [`私を招待するにはここをクリック`](https://discord.com/oauth2/authorize?client_id=1202232935311495209)',
    supportServer: 'サポートサーバー',
    github: 'GitHub',
    website: 'ウェブサイト'
  },
  queue: {
    title: 'キュー',
    page: 'ページ {current} / {total}',
    nowPlaying: '🎵 現在再生中',
    comingUp: '📋 次の曲',
    queueEmpty: 'キューが空です',
    noTracksInQueue:
      '🔭 **キューにトラックがありません**\n\n音楽を追加するには `/再生` を使用してください！',
    tip: '*ヒント: 検索やURLを使用できます*',
    pause: '一時停止',
    resume: '再開',
    loopOn: 'ループ: オン',
    loopOff: 'ループ: オフ',
    refresh: '更新',
    clear: 'クリア',
    noActivePlayerFound: '❌ アクティブなプレイヤーが見つかりません',
    errorDisplayingQueue: '❌ キューの表示中にエラーが発生しました',
    omitted: '除外した曲数：{count}。'
  },
  errors: {
    general: 'エラーが発生しました',
    notFound: '見つかりません',
    noPermission: 'このコマンドを使用する権限がありません',
    databaseError: '設定の保存に失敗しました',
    commandError: 'コマンドの実行中にエラーが発生しました',
    unsupportedContentType: 'サポートされていないコンテンツタイプです。',
    cooldown: '{time}に再試行してください。',
    failed: '再生に失敗しました',
    owner: 'プレイリストの所有者のみ操作できます。',
    sameVoice: 'ボットと同じボイスチャンネルに参加してください。',
    limit: 'キューの上限は1,000曲です。',
    cancelled: '読み込みを中止しました。',
    serverOnly: 'サーバーで使用してください。',
    previous: '前の曲がありません'
  },
  success: {
    languageSet: '言語が正常に**{lang}**に変更されました！',
    settingAlreadySet: 'このサーバーの応答言語はすでに **{lang}** です。'
  },
  playlist: {
    create: {
      invalidName: '無効な名前',
      nameTooLong: 'プレイリスト名は{maxLength}文字未満である必要があります。',
      limitReached: 'プレイリスト制限に達しました',
      maxPlaylists: '最大{max}個のプレイリストしか作成できません。',
      exists: 'プレイリストが存在します',
      alreadyExists: '"{name}"という名前のプレイリストが既に存在します！',
      created: 'プレイリストが作成されました',
      name: '名前',
      status: 'ステータス',
      readyForTracks: 'トラックの準備完了！',
      addTracks: 'トラックを追加',
      viewPlaylist: 'プレイリストを表示'
    },
    add: {
      nothingAdded: '何も追加されませんでした',
      nothingAddedDesc:
        '新しいトラックは追加されませんでした。プレイリストに既に存在するか、一致するものが見つかりませんでした。',
      tracksAdded: 'トラックが追加されました',
      trackAdded: 'トラックが追加されました',
      track: 'トラック',
      added: '追加済み',
      total: '合計',
      playNow: '今すぐ再生',
      addFailed: '追加に失敗しました',
      addFailedDesc: 'トラックを追加できませんでした: {error}'
    },
    view: {
      noPlaylists: 'プレイリストがありません',
      noPlaylistsDesc: 'まだプレイリストを作成していません！',
      gettingStarted: 'はじめに',
      gettingStartedDesc:
        '最初のプレイリストを作成するには `/playlist create` を使用してください！',
      yourPlaylists: 'あなたのプレイリスト',
      choosePlaylist: '表示するプレイリストを選択してください...',
      playlistTitle: 'プレイリスト: {name}',
      empty: 'このプレイリストは空です',
      description: '説明',
      noDescription: '説明なし',
      info: '情報',
      plays: '再生回数',
      tracksPage: 'トラック (ページ {current}/{total})',
      play: '再生',
      shuffle: 'シャッフル'
    },
    delete: {
      deletePrompt: '**{name}** を削除しますか？',
      deleteWarning: 'プレイリストとその中の曲が完全に削除されます。',
      exportFirst: '先にエクスポート',
      confirmDelete: '削除',
      cancel: 'キャンセル',
      deleted: 'プレイリストが削除されました',
      deletedDesc: 'プレイリスト "{name}" が正常に削除されました'
    },
    play: {
      empty: '空のプレイリスト',
      emptyDesc: 'このプレイリストには再生するトラックがありません！',
      noVoiceChannel: 'ボイスチャンネルがありません',
      noVoiceChannelDesc:
        'プレイリストを再生するにはボイスチャンネルに参加してください',
      loadFailed: '読み込みに失敗しました',
      loadFailedDesc: 'このプレイリストからトラックを読み込めませんでした',
      shuffling: 'プレイリストをシャッフル中',
      playing: 'プレイリストを再生中',
      playlist: 'プレイリスト',
      channel: 'チャンネル',
      mode: 'モード',
      shuffled: 'シャッフル済み',
      sequential: '順序',
      playingIn: '{channel} で再生中',
      viewQueue: 'キューを表示',
      playFailed: '再生に失敗しました',
      playFailedDesc:
        'プレイリストを再生できませんでした。後でもう一度お試しください。'
    },
    remove: {
      invalidIndex: '無効なインデックス',
      invalidIndexDesc:
        'トラックインデックスは1から{max}の間である必要があります',
      removed: 'トラックが削除されました',
      removedTrack: '削除済み',
      remaining: '残り'
    },
    import: {
      invalidFile: '無効なファイル',
      invalidFileDesc:
        'ファイルには名前とトラック配列を含む有効なプレイリストが含まれている必要があります。',
      nameConflict: '名前の競合',
      imported: 'プレイリストがインポートされました',
      system: 'プレイリストシステム',
      importFailed: 'インポートに失敗しました',
      importFailedDesc: 'プレイリストをインポートできませんでした: {error}',
      oversizedTrack:
        '曲 {number} のメタデータが {bytes} バイトを超えています。'
    },
    more: '残りの曲は再生中に読み込まれます。',
    modified: '最終更新',
    notFound: 'プレイリストが見つかりません',
    notFoundDesc: '"{name}"という名前のプレイリストは存在しません！',
    tracks: 'トラック',
    artist: 'アーティスト',
    source: 'ソース'
  },
  common: {
    unknown: '不明',
    loading: '読み込み中...',
    page: 'ページ',
    of: '/',
    close: '閉じる',
    previous: '前へ',
    next: '次へ'
  },
  playlistCommands: {
    add: '曲を追加',
    create: 'プレイリストを作成',
    delete: 'プレイリストを削除',
    export: 'プレイリストを書き出す',
    import: 'ファイルからプレイリストを読み込む',
    play: 'プレイリストを再生',
    remove: '曲を削除',
    view: '一覧または指定したプレイリストを表示'
  },
  options: {
    language: 'このサーバーでボットが応答する言語を選択します。',
    query: '曲名またはURL',
    platform: '検索先',
    song: '曲名',
    filter: '音声フィルター',
    file: 'ファイル',
    text: '読み上げるテキスト',
    playlist: 'プレイリスト名',
    tracks: '曲名またはURL（カンマか改行で区切る）',
    number: '曲番号',
    volume: '音量 (0–200)'
  }
} satisfies typeof English
