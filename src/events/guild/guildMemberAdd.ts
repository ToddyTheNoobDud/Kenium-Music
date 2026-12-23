import { createEvent } from 'seyfert'
import { adjustPresenceCounts } from '../../shared/presence.ts'

export default createEvent({
  data: { name: 'guildMemberAdd' },
  run: () => {
    adjustPresenceCounts({ users: 1 })
  }
})
