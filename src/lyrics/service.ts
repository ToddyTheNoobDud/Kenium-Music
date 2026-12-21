import { Lrclib } from './providers/lrclib.ts'
import type {
  LyricsFindOptions,
  LyricsResult,
  LyricsSearchHints
} from './query.ts'

const lrclib = new Lrclib()

export const findLyrics = async (
  query: string,
  hints?: LyricsSearchHints,
  opts?: LyricsFindOptions
): Promise<LyricsResult | null> => {
  return lrclib.findLyrics(query, hints, opts).catch(() => null)
}
