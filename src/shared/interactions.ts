import type { ButtonInteraction, StringSelectMenuInteraction } from 'seyfert'
import type {
  DeferReplyOptionsLike,
  MemberLike,
  VoiceStateLike
} from './helperTypes.ts'

export type ControlInteraction = ButtonInteraction | StringSelectMenuInteraction

export async function replyToControl(
  interaction: ControlInteraction,
  content: string,
  mode: 'edit' | 'followup' | 'privateFollowup' = 'edit'
) {
  try {
    if (mode === 'edit') {
      await interaction.editOrReply({ content })
    } else {
      await interaction.followup({
        content,
        ...(mode === 'privateFollowup' ? { flags: 64 } : {})
      })
    }
  } catch (error) {
    if (!isInteractionExpired(error)) {
      throw error
    }
  }
}

type DeferableContext = {
  deferReply:
    | ((ephemeral?: boolean) => Promise<unknown>)
    | ((flags?: number) => Promise<unknown>)
  deferred?: boolean
  interaction?: {
    replied?: boolean
  }
  replied?: boolean
}

type RawInteractionLike = DeferableContext & {
  deferReply: (flags?: number, withResponse?: boolean) => Promise<unknown>
  interaction?: undefined
}

type WrappedContextLike = DeferableContext & {
  deferReply: (ephemeral?: boolean, withResponse?: boolean) => Promise<unknown>
  interaction?: {
    replied?: boolean
  }
}

type VoiceContext = {
  member?: MemberLike | null | undefined
}

type InteractionError = {
  code?: unknown
  message?: unknown
  metadata?: { detail?: unknown }
}

function interactionError(error: unknown): InteractionError {
  return error !== null && typeof error === 'object'
    ? (error as InteractionError)
    : {}
}

export const getErrorCode = (error: unknown) => interactionError(error).code

function interactionStatus(error: unknown) {
  const { code, metadata, message } = interactionError(error)
  const detail = String(metadata?.detail || message || '')

  if (
    code === 40060 ||
    code === 'INTERACTION_ALREADY_REPLIED' ||
    detail.includes('Interaction already replied') ||
    detail.includes('already been acknowledged')
  ) {
    return 'handled'
  }

  if (
    code === 10062 ||
    code === 10015 ||
    detail.includes('Unknown interaction')
  ) {
    return 'expired'
  }

  return 'unknown'
}

export const isInteractionExpired = (error: unknown) =>
  interactionStatus(error) !== 'unknown'

const EPHEMERAL_FLAG = 64

const getDeferFlags = (option: DeferReplyOptionsLike): number | undefined => {
  if (typeof option === 'boolean') {
    return option ? EPHEMERAL_FLAG : undefined
  }

  if (typeof option === 'number') {
    return option || undefined
  }

  return option.flags || undefined
}

const getDeferEphemeral = (option: DeferReplyOptionsLike): boolean =>
  Boolean((getDeferFlags(option) ?? 0) & EPHEMERAL_FLAG)

export const safeDefer = async (
  ctx: DeferableContext,
  option: DeferReplyOptionsLike = false
): Promise<boolean> => {
  if (
    ctx.replied ||
    ctx.interaction?.replied ||
    (!ctx.interaction && ctx.deferred)
  ) {
    return true
  }

  try {
    if (ctx.interaction !== undefined) {
      await (ctx as WrappedContextLike).deferReply(getDeferEphemeral(option))
    } else {
      await (ctx as RawInteractionLike).deferReply(getDeferFlags(option))
    }

    return true
  } catch (error) {
    const status = interactionStatus(error)

    if (status === 'unknown') {
      throw error
    }

    return status === 'handled'
  }
}

export const getMemberVoiceState = async (
  ctx: VoiceContext
): Promise<VoiceStateLike | null> => {
  try {
    return (await ctx.member?.voice('flow')) ?? null
  } catch {
    return null
  }
}
