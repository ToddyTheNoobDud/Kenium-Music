import { createEvent } from 'seyfert'
import { adjustPresenceCounts } from '../../shared/presence.ts'

export default createEvent({
  data: { name: 'guildMemberRemove' },
  run: () => {
    adjustPresenceCounts({ users: -1 })
  }
})
