import { createEvent } from 'seyfert'
import { adjustPresenceCounts } from '../../shared/presence.ts'

export default createEvent({
  data: { name: 'guildCreate' },
  run: (guild) => {
    adjustPresenceCounts({ guilds: 1, users: guild.memberCount })
  }
})
