import { createEvent } from 'seyfert'
import { presenceState } from '../gateway/botReady.ts'

export default createEvent({
  data: { name: 'guildMemberAdd' },
  run: () => {
    presenceState.cachedUserCount++
  }
})
