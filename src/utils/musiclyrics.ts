import { LyricsCache } from './lyrics/cache.ts'
import {
  durationScore,
  norm,
  normalizeArtist,
  normalizeComparable,
  normalizeTitle,
  safeNumber,
  safeText,
  similarity,
  stripCollaboratorSuffix,
  uniqueBy
} from './lyrics/matching.ts'
import {
  buildSearchTarget,
  type LyricsFindOptions,
  type LyricsResult,
  type LyricsSearchHints,
  type LyricsTrack,
  parseQuery,
  type SearchTarget
} from './lyrics/query.ts'
import { parseSubtitles } from './lyrics/timestamps.ts'

export type {
  LyricsFindOptions,
  LyricsLine,
  LyricsResult,
  LyricsSearchHints
} from './lyrics/query.ts'

import { readFile, unlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

class HttpError extends Error {
  constructor(status: number) {
    super(`HTTP ${status}`)
    this.name = 'HttpError'
  }
}

class MxmApiError extends Error {
  code: number
  hint?: string

  constructor(code: number, hint?: string) {
    super(hint || `Musixmatch API error ${code}`)
    this.name = 'MxmApiError'
    this.code = code
    if (hint !== undefined) {
      this.hint = hint
    }
  }
}

const APP_ID = 'android-player-v1.0'
const REQUEST_TIMEOUT_MS = 8000

const TOKEN_FILE = path.join(os.tmpdir(), 'mxm_token.json')
const MANUAL_TOKEN_FILE = path.join(process.cwd(), 'musixmatch_token.txt')
const TOKEN_TTL = 21_600_000
const TOKEN_PERSIST_INTERVAL = 300_000
const MAX_SEARCH_RESULTS = 8
const MAX_RESOLVED_CANDIDATES = 4

const ENDPOINTS = Object.freeze({
  TOKEN: 'https://apic.musixmatch.com/ws/1.1/token.get',
  SEARCH: 'https://apic.musixmatch.com/ws/1.1/track.search',
  SUBTITLE: 'https://apic.musixmatch.com/ws/1.1/track.subtitle.get',
  TRACK_LYRICS: 'https://apic.musixmatch.com/ws/1.1/track.lyrics.get',
  MACRO: 'https://apic.musixmatch.com/ws/1.1/macro.subtitles.get'
})

const TIMESTAMP_REGEX = /\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g

const FOOTER_LINE_PATTERNS = [
  /^\*{2,}.*this lyrics is not for commercial use.*$/i,
  /^\(\d+\)$/,
  /^writers?:/i,
  /^lyrics powered by /i
] as const
const VERSION_MARKERS = [
  'live',
  'remix',
  'sped up',
  'slowed',
  'acoustic',
  'instrumental',
  'karaoke',
  'remaster',
  'remastered',
  'mono',
  'stereo',
  'edit',
  'version'
] as const

const DEFAULT_HEADERS: Record<string, string> = Object.freeze({
  accept: 'application/json',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  cookie:
    'AWSELB=unknown; x-mxm-user-id=undefined; x-mxm-token-guid=undefined; mxm-encrypted-token='
})

const isAuthError = (err: unknown): err is MxmApiError =>
  err instanceof MxmApiError && (err.code === 401 || err.code === 403)

const normalizeArtwork = (value: string | undefined) => {
  if (!value) {
    return ''
  }

  try {
    const url = new URL(value)

    return `${url.hostname}${url.pathname}`
      .toLowerCase()
      .replace(/\/(?:100x100|350x350|800x800)(?=\/)/g, '')
      .replace(/\?.*$/, '')
  } catch {
    return value.toLowerCase().replace(/\?.*$/, '')
  }
}

const takeLastPathBits = (value: string) => {
  const pieces = value.split('/').filter(Boolean)

  return pieces.slice(-2).join('/')
}

const env = process.env as NodeJS.ProcessEnv & {
  MUSIXMATCH_TOKEN?: string
}

interface SearchTrack {
  track_id?: number
  track_name?: string
  artist_name?: string
  album_coverart_800x800?: string
  album_coverart_350x350?: string
  album_coverart_100x100?: string
  track_length?: number | string
  track_isrc?: string
  has_subtitles?: number | string
  has_lyrics?: number | string
}

interface MacroSubtitleEntry {
  subtitle?: {
    subtitle_body?: string
  }
}

interface MacroCallEntry {
  message?: {
    body?: {
      lyrics?: {
        lyrics_body?: string
      }
      track?: SearchTrack
      subtitle_list?: MacroSubtitleEntry[]
    }
  }
}

interface ApiEnvelope<TBody = unknown> {
  message?: {
    header?: {
      status_code?: number
      hint?: string
    }
    body?: TBody
  }
}

interface TokenResponseBody {
  user_token?: string
}

interface SearchResponseBody {
  track_list?: Array<{
    track?: SearchTrack
  }>
}

interface SubtitleResponseBody {
  subtitle?: {
    subtitle_body?: string
  }
}

interface LyricsResponseBody {
  lyrics?: {
    lyrics_body?: string
  }
}

const extractMacroCalls = (body: unknown) => {
  const macroBody = (
    body as { macro_calls?: Record<string, MacroCallEntry | undefined> }
  )?.macro_calls

  return {
    lyrics: macroBody?.['track.lyrics.get']?.message?.body?.lyrics
      ?.lyrics_body as string | undefined,
    track: macroBody?.['matcher.track.get']?.message?.body?.track as
      | SearchTrack
      | undefined,
    subtitles: macroBody?.['track.subtitles.get']?.message?.body
      ?.subtitle_list?.[0]?.subtitle?.subtitle_body as string | undefined
  }
}

interface TokenData {
  value: string
  expires: number
}

interface CandidateTrack {
  raw: SearchTrack
  score: number
}

interface MatchableTrack {
  title: string
  artist: string
  albumArt?: string | undefined
  durationMs?: number | undefined
  isrc?: string | undefined
  hasSubtitles?: boolean | undefined
  hasLyrics?: boolean | undefined
}

export class Musixmatch {
  private tokenData: TokenData | null = null
  private tokenPromise: Promise<string> | null = null
  private lastTokenPersist = 0
  private readonly cache = new LyricsCache()

  buildUrl(base: string, params: Record<string, string | undefined>): string {
    const url = new URL(base)

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, value)
      }
    }

    return url.toString()
  }

  async readManualToken(): Promise<string | null> {
    const envToken = env.MUSIXMATCH_TOKEN?.trim()
    if (envToken) {
      return envToken
    }

    try {
      const value = (await readFile(MANUAL_TOKEN_FILE, 'utf-8')).trim()

      return value || null
    } catch {
      return null
    }
  }

  async readTokenFromFile(): Promise<TokenData | null> {
    try {
      const data = await readFile(TOKEN_FILE, 'utf-8')
      const parsed = JSON.parse(data) as TokenData | undefined

      if (
        parsed?.value &&
        typeof parsed.expires === 'number' &&
        parsed.expires > Date.now()
      ) {
        return parsed
      }
    } catch {}

    return null
  }

  async saveTokenToFile(token: string, expires: number): Promise<void> {
    try {
      await writeFile(
        TOKEN_FILE,
        JSON.stringify({ value: token, expires }),
        'utf-8'
      )
    } catch {}
  }

  async apiGet<TBody = unknown>(
    url: string,
    externalSignal?: AbortSignal
  ): Promise<TBody> {
    externalSignal?.throwIfAborted?.()

    const controller = new AbortController()
    const onExternalAbort = () => controller.abort()
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true })

    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    ;(timeoutId as NodeJS.Timeout).unref?.()

    try {
      const response = await fetch(url, {
        headers: DEFAULT_HEADERS,
        signal: controller.signal
      })

      if (!response.ok) {
        throw new HttpError(response.status)
      }

      const data = (await response.json()) as ApiEnvelope<TBody>
      const header = data.message?.header

      if (header?.status_code !== 200) {
        throw new MxmApiError(header?.status_code ?? 0, header?.hint)
      }

      return data.message?.body as TBody
    } finally {
      clearTimeout(timeoutId)
      externalSignal?.removeEventListener('abort', onExternalAbort)
    }
  }

  async fetchToken(): Promise<string> {
    const manualToken = await this.readManualToken()
    if (manualToken) {
      return manualToken
    }

    const url = this.buildUrl(ENDPOINTS.TOKEN, { app_id: APP_ID })
    const body = await this.apiGet<TokenResponseBody>(url)
    const token = safeText(body.user_token)
    if (!token) {
      throw new MxmApiError(0, 'Missing user token')
    }

    return token
  }

  async resetToken(hard = false): Promise<void> {
    this.tokenData = null
    this.tokenPromise = null

    if (!hard) {
      return
    }

    try {
      await unlink(TOKEN_FILE)
    } catch {}
  }

  private async storeToken(token: string): Promise<string> {
    const expires = Date.now() + TOKEN_TTL
    this.tokenData = { value: token, expires }
    this.saveTokenToFile(token, expires).catch(() => {})

    return token
  }

  async getToken(force = false): Promise<string> {
    const now = Date.now()

    if (!force && this.tokenData && now < this.tokenData.expires) {
      this.tokenData.expires = now + TOKEN_TTL

      if (now - this.lastTokenPersist > TOKEN_PERSIST_INTERVAL) {
        this.lastTokenPersist = now
        this.saveTokenToFile(
          this.tokenData.value,
          this.tokenData.expires
        ).catch(() => {})
      }

      return this.tokenData.value
    }

    if (!this.tokenData && !force) {
      this.tokenData = await this.readTokenFromFile()
      if (this.tokenData && now < this.tokenData.expires) {
        return this.tokenData.value
      }
    }

    if (this.tokenPromise) {
      return this.tokenPromise
    }

    this.tokenPromise = this.acquireNewToken()

    try {
      return await this.tokenPromise
    } finally {
      this.tokenPromise = null
    }
  }

  async acquireNewToken(): Promise<string> {
    try {
      return await this.storeToken(await this.fetchToken())
    } catch (error) {
      if (isAuthError(error)) {
        await this.resetToken(true)

        return await this.storeToken(await this.fetchToken())
      }

      throw error
    }
  }

  async callMxm(
    endpoint: string,
    params: Record<string, string | undefined>,
    signal?: AbortSignal
  ): Promise<unknown> {
    try {
      const token = await this.getToken()
      const url = this.buildUrl(endpoint, {
        ...params,
        app_id: APP_ID,
        usertoken: token
      })

      return await this.apiGet(url, signal)
    } catch (error) {
      if (!isAuthError(error)) {
        throw error
      }

      if (signal?.aborted) {
        throw error
      }

      await this.resetToken(error.hint?.toLowerCase().includes('captcha'))
      const newToken = await this.getToken(true)
      const url = this.buildUrl(endpoint, {
        ...params,
        app_id: APP_ID,
        usertoken: newToken
      })

      return await this.apiGet(url, signal)
    }
  }

  private deStylize(value: string): string {
    return value
      .replace(/\$/g, 's')
      .replace(/@/g, 'a')
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/3/g, 'e')
      .replace(/!/g, 'i')
  }

  private buildTitleVariants(title: string): string[] {
    const direct = norm(title)
    const withoutGuests = norm(stripCollaboratorSuffix(title))
    const destylized = norm(this.deStylize(title))
    const alnumOnly = norm(
      this.deStylize(title).replace(/[^\p{L}\p{N}\s]/gu, ' ')
    )

    return uniqueBy(
      [direct, withoutGuests, destylized, alnumOnly].filter(Boolean),
      (value) => normalizeTitle(value)
    )
  }

  private hasVersionMarker(value: string): boolean {
    const normalized = normalizeComparable(value)

    return VERSION_MARKERS.some((marker) => normalized.includes(marker))
  }

  private versionPenalty(targetTitle: string, candidateTitle: string): number {
    const targetHasMarker = this.hasVersionMarker(targetTitle)
    const candidateHasMarker = this.hasVersionMarker(candidateTitle)

    if (targetHasMarker === candidateHasMarker) {
      return 0
    }

    return candidateHasMarker ? 12 : 4
  }

  private artworkScore(
    targetArtwork: string | undefined,
    candidateArtwork: string | undefined
  ) {
    if (!targetArtwork || !candidateArtwork) {
      return 0
    }

    const target = normalizeArtwork(targetArtwork)
    const candidate = normalizeArtwork(candidateArtwork)
    if (!target || !candidate) {
      return 0
    }

    if (target === candidate) {
      return 1
    }

    const targetTail = takeLastPathBits(target)
    const candidateTail = takeLastPathBits(candidate)

    return targetTail && candidateTail && targetTail === candidateTail
      ? 0.75
      : 0
  }

  private isrcScore(
    targetIsrc: string | undefined,
    candidateIsrc: string | undefined
  ) {
    if (!targetIsrc || !candidateIsrc) {
      return 0
    }

    return normalizeComparable(targetIsrc) ===
      normalizeComparable(candidateIsrc)
      ? 1
      : 0
  }

  private trackAlbumArt(
    track: SearchTrack | LyricsTrack | undefined
  ): string | undefined {
    if (!track) {
      return undefined
    }

    if ('albumArt' in track && track.albumArt) {
      return track.albumArt
    }

    const searchTrack = track as SearchTrack

    return (
      searchTrack.album_coverart_800x800 ||
      searchTrack.album_coverart_350x350 ||
      searchTrack.album_coverart_100x100
    )
  }

  private toMatchableTrack(track: SearchTrack): MatchableTrack {
    const seconds = safeNumber(track.track_length)

    return {
      title: safeText(track.track_name),
      artist: safeText(track.artist_name),
      albumArt: this.trackAlbumArt(track),
      durationMs:
        seconds !== undefined ? Math.round(seconds * 1000) : undefined,
      isrc: safeText(track.track_isrc) || undefined,
      hasSubtitles: safeNumber(track.has_subtitles) === 1,
      hasLyrics: safeNumber(track.has_lyrics) === 1
    }
  }

  private scoreMatchableTrack(
    track: MatchableTrack,
    target: SearchTarget
  ): number {
    const titleScore = similarity(track.title, target.title)
    const artistScore = target.artist
      ? similarity(track.artist, target.artist)
      : 0

    let score = titleScore * 60

    if (target.artist) {
      score += artistScore * 28
      if (artistScore < 0.25) {
        score -= 12
      }
    }

    if (titleScore < 0.35) {
      score -= 18
    }

    if (titleScore === 1) {
      score += 12
    }

    if (target.artist && artistScore === 1) {
      score += 6
    }

    score += this.artworkScore(target.albumArt, track.albumArt) * 16
    score += durationScore(target.durationMs, track.durationMs) * 10
    score += this.isrcScore(target.isrc, track.isrc) * 80
    score += track.hasSubtitles ? 8 : 0
    score += track.hasLyrics ? 4 : 0
    score -= this.versionPenalty(target.title, track.title)

    return score
  }

  private scoreResolvedResult(
    result: LyricsResult,
    target: SearchTarget
  ): number {
    const base = this.scoreMatchableTrack(
      {
        title: result.track.title,
        artist: result.track.author,
        albumArt: result.track.albumArt,
        durationMs: result.track.durationMs,
        isrc: result.track.isrc,
        hasSubtitles: Boolean(result.lines?.length),
        hasLyrics: Boolean(result.text)
      },
      target
    )

    return base + (result.lines?.length ? 10 : 0) + (result.text ? 5 : 0)
  }

  private searchCacheKey(target: SearchTarget) {
    return [
      target.normalizedArtist ?? '',
      target.normalizedTitle,
      target.isrc ?? ''
    ].join('|')
  }

  cleanLyrics(lyrics: string): string {
    const cleanedLines: string[] = []
    let sawGap = false

    for (const rawLine of lyrics.replace(TIMESTAMP_REGEX, '').split(/\r?\n/)) {
      const line = rawLine.trim()

      if (!line) {
        if (cleanedLines.length) {
          sawGap = true
        }
        continue
      }

      if (FOOTER_LINE_PATTERNS.some((pattern) => pattern.test(line))) {
        continue
      }

      if (sawGap && cleanedLines.length) {
        cleanedLines.push('')
      }
      cleanedLines.push(line)
      sawGap = false
    }

    return cleanedLines.join('\n').trim()
  }

  parseSubtitles(body: string) {
    return parseSubtitles(body)
  }

  parseQuery(query: string) {
    return parseQuery(query)
  }

  getCached(key: string) {
    return this.cache.get(key)
  }

  setCached(key: string, value: LyricsResult | null) {
    this.cache.set(key, value)
  }

  formatResult(
    subtitles: string | null,
    lyrics: string | null,
    track: SearchTrack | LyricsTrack
  ): LyricsResult {
    const lines = subtitles ? this.parseSubtitles(subtitles) : null
    const text = lyrics
      ? this.cleanLyrics(lyrics)
      : (lines?.map((line) => line.line).join('\n') ?? null)

    let trackData: LyricsTrack
    if ('track_id' in track) {
      const seconds = safeNumber(track.track_length)
      trackData = {
        id: track.track_id,
        title: safeText(track.track_name) || '',
        author: safeText(track.artist_name) || '',
        albumArt: this.trackAlbumArt(track),
        durationMs:
          seconds !== undefined ? Math.round(seconds * 1000) : undefined,
        isrc: safeText(track.track_isrc) || undefined
      }
    } else {
      const lyricsTrack = track as LyricsTrack
      trackData = {
        id: lyricsTrack.id,
        title: lyricsTrack.title || '',
        author: lyricsTrack.author || '',
        albumArt: lyricsTrack.albumArt,
        durationMs: lyricsTrack.durationMs,
        isrc: lyricsTrack.isrc
      }
    }

    return {
      text: text || null,
      lines,
      track: trackData,
      source: 'Musixmatch'
    }
  }

  private async safeMxmCall<T>(
    factory: () => Promise<T>,
    signal?: AbortSignal
  ): Promise<T | null> {
    try {
      return await factory()
    } catch (error) {
      if (signal?.aborted) {
        throw error
      }

      return null
    }
  }

  private async searchTracks(
    target: SearchTarget,
    signal?: AbortSignal
  ): Promise<CandidateTrack[]> {
    const body = (await this.callMxm(
      ENDPOINTS.SEARCH,
      {
        page_size: String(MAX_SEARCH_RESULTS),
        page: '1',
        s_track_rating: 'desc',
        q_track: target.title,
        q_artist: target.artist,
        q_track_artist: target.artist
          ? `${target.artist} ${target.title}`
          : target.rawQuery || target.title
      },
      signal
    )) as SearchResponseBody

    const trackList = body.track_list
    if (!Array.isArray(trackList) || !trackList.length) {
      return []
    }

    const ranked = trackList
      .map((item) => item?.track as SearchTrack | undefined)
      .filter((track): track is SearchTrack => Boolean(track?.track_id))
      .map((track) => ({
        raw: track,
        score: this.scoreMatchableTrack(this.toMatchableTrack(track), target)
      }))
      .sort((left, right) => right.score - left.score)

    return ranked.filter(
      ({ score }, index) => index < 3 || score >= (target.artist ? 28 : 18)
    )
  }

  private buildSearchVariants(target: SearchTarget): SearchTarget[] {
    return uniqueBy(
      this.buildTitleVariants(target.title).map((title) => ({
        ...target,
        title,
        normalizedTitle: normalizeTitle(title)
      })),
      (variant) =>
        `${variant.normalizedArtist ?? ''}|${variant.normalizedTitle}`
    )
  }

  private async fetchTrackPayload(
    trackId: number,
    signal?: AbortSignal
  ): Promise<{ subtitles: string | null; lyrics: string | null } | null> {
    const [subtitleBody, lyricsBody] = await Promise.all([
      this.safeMxmCall(
        () =>
          this.callMxm(
            ENDPOINTS.SUBTITLE,
            { subtitle_format: 'mxm', track_id: String(trackId) },
            signal
          ),
        signal
      ),
      this.safeMxmCall(
        () =>
          this.callMxm(
            ENDPOINTS.TRACK_LYRICS,
            { track_id: String(trackId) },
            signal
          ),
        signal
      )
    ])

    const subtitles =
      (subtitleBody as SubtitleResponseBody | null)?.subtitle?.subtitle_body ??
      null
    const lyrics =
      (lyricsBody as LyricsResponseBody | null)?.lyrics?.lyrics_body ?? null

    return subtitles || lyrics ? { subtitles, lyrics } : null
  }

  private formatMacroResult(body: unknown): LyricsResult | null {
    const { lyrics, track, subtitles } = extractMacroCalls(body)
    if (!track || (!lyrics && !subtitles)) {
      return null
    }

    return this.formatResult(subtitles ?? null, lyrics ?? null, track)
  }

  private async fetchExactMacroMatch(
    title: string,
    artist: string | undefined,
    signal?: AbortSignal
  ): Promise<LyricsResult | null> {
    const body = await this.safeMxmCall(
      () =>
        this.callMxm(
          ENDPOINTS.MACRO,
          {
            format: 'json',
            namespace: 'lyrics_richsynched',
            subtitle_format: 'mxm',
            q_track: title,
            q_artist: artist
          },
          signal
        ),
      signal
    )

    return body ? this.formatMacroResult(body) : null
  }

  private async resolveCandidate(
    candidate: CandidateTrack,
    target: SearchTarget,
    signal?: AbortSignal
  ): Promise<{ result: LyricsResult; score: number } | null> {
    const trackId = candidate.raw.track_id
    if (!trackId) {
      return null
    }

    const payload = await this.fetchTrackPayload(trackId, signal)
    if (payload) {
      const result = this.formatResult(
        payload.subtitles,
        payload.lyrics,
        candidate.raw
      )

      return { result, score: this.scoreResolvedResult(result, target) }
    }

    const fallback = await this.fetchExactMacroMatch(
      safeText(candidate.raw.track_name),
      safeText(candidate.raw.artist_name) || undefined,
      signal
    )

    if (!fallback) {
      return null
    }

    return {
      result: fallback,
      score: this.scoreResolvedResult(fallback, target)
    }
  }

  private buildFallbackTargets(target: SearchTarget) {
    return uniqueBy(
      [
        ...this.buildTitleVariants(target.title).flatMap((title) => [
          { title, artist: target.artist },
          { title }
        ]),
        target.rawQuery ? { title: target.rawQuery } : null
      ].filter((value): value is { title: string; artist?: string } =>
        Boolean(value?.title)
      ),
      (value) =>
        `${normalizeArtist(value.artist ?? '')}|${normalizeTitle(value.title)}`
    )
  }

  async findLyrics(
    query: string,
    hints?: LyricsSearchHints,
    opts?: LyricsFindOptions
  ): Promise<LyricsResult | null> {
    const target = buildSearchTarget(query, hints, 'musixmatch')
    if (!target) {
      return null
    }

    const cacheKey = this.searchCacheKey(target)
    const cached = this.getCached(cacheKey)
    if (cached !== undefined) {
      return cached
    }

    let bestMatch: { result: LyricsResult; score: number } | null = null
    let bestSynced: { result: LyricsResult; score: number } | null = null

    try {
      const rankedCandidates = uniqueBy(
        (
          await Promise.all(
            this.buildSearchVariants(target).map((variant) =>
              this.searchTracks(variant)
            )
          )
        )
          .flat()
          .sort((left, right) => right.score - left.score),
        (candidate) => String(candidate.raw.track_id ?? '')
      )

      const resolved = await Promise.all(
        rankedCandidates
          .slice(0, MAX_RESOLVED_CANDIDATES)
          .map((candidate) => this.resolveCandidate(candidate, target))
      )

      for (const candidate of resolved) {
        if (!candidate) {
          continue
        }

        if (!bestMatch || candidate.score > bestMatch.score) {
          bestMatch = candidate
        }

        if (
          candidate.result.lines?.length &&
          (!bestSynced || candidate.score > bestSynced.score)
        ) {
          bestSynced = candidate
        }
      }

      if (!bestMatch) {
        for (const fallbackTarget of this.buildFallbackTargets(target)) {
          const fallback = await this.fetchExactMacroMatch(
            fallbackTarget.title,
            fallbackTarget.artist
          )

          if (!fallback) {
            continue
          }

          const score = this.scoreResolvedResult(fallback, target)
          if (!bestMatch || score > bestMatch.score) {
            bestMatch = { result: fallback, score }
          }

          if (
            fallback.lines?.length &&
            (!bestSynced || score > bestSynced.score)
          ) {
            bestSynced = { result: fallback, score }
          }
        }
      }
    } catch {
      bestMatch = null
      bestSynced = null
    }

    const picked = opts?.requireSynced ? bestSynced : bestMatch
    const minimumScore = target.artist ? 36 : 24
    const result = picked && picked.score >= minimumScore ? picked.result : null

    this.setCached(cacheKey, result)

    return result
  }
}
