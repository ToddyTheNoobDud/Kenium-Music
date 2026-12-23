import { createEvent } from 'seyfert'
import { adjustPresenceCounts } from '../../shared/presence.ts'

export default createEvent({
  data: { name: 'guildDelete' },
  run: (guild) => {
    const users = 'memberCount' in guild ? (guild.memberCount ?? 0) : 0
    adjustPresenceCounts({ guilds: -1, users: -users })
  }
})
