import { type Client, PresenceUpdateStatus } from 'seyfert'
import { APP_VERSION } from './constants.ts'

const ROTATION_MS = 60_000
const RECOUNT_MS = 300_000
const STREAM_URL = 'https://www.youtube.com/watch?v=tSFp2ESLxyU'

let timer: ReturnType<typeof setInterval> | undefined
let lastRecount = 0
let guildCount = 0
let userCount = 0

export function adjustPresenceCounts({ guilds = 0, users = 0 }) {
  guildCount = Math.max(0, guildCount + guilds)
  userCount = Math.max(0, userCount + users)
}

function countUsers(client: Client<true>) {
  const guilds = client.cache.guilds?.values() ?? []

  return guilds.reduce((total, guild) => total + (guild.memberCount ?? 0), 0)
}

export function getUserCount(client: Client<true>) {
  return userCount || countUsers(client)
}

function refreshCounts(client: Client<true>, now: number) {
  if (now - lastRecount <= RECOUNT_MS) {
    return
  }

  guildCount = client.cache.guilds?.count() ?? 0
  userCount = countUsers(client)
  lastRecount = now
}

function activities() {
  return [
    `⚡ Kenium ${APP_VERSION} ⚡`,
    `${userCount} users`,
    `${guildCount} servers`
  ] as const
}

export function stopPresence() {
  clearInterval(timer)
  timer = undefined
}

export function startPresence(client: Client<true>) {
  stopPresence()
  let index = 0

  timer = setInterval(() => {
    if (!client.me?.id) {
      return
    }

    const now = Date.now()
    refreshCounts(client, now)
    const names = activities()
    const name = names[index] ?? names[0]
    index = (index + 1) % names.length

    client.gateway.setPresence({
      activities: [{ name, type: 1, url: STREAM_URL }],
      status: PresenceUpdateStatus.Idle,
      since: now,
      afk: true
    })
  }, ROTATION_MS)
  timer.unref()
}
