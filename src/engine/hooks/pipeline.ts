import type { HookTiming } from '../../domain/battle/enums'
import type { BattleEvent, Character, FieldState } from '../../domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'
import {
  applyStatusEventModifierToEvent,
  collectMatchedStatusEventModifiers,
} from '../systems/status/statusEventModifiers'

export interface ModifierContext {
  timing: HookTiming
  event: BattleEvent
  participants: Character[]
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export interface ModifierResult {
  event?: BattleEvent
  cancelled?: boolean
  reason?: string
}

export interface ModifierPipelineRunResult {
  event: BattleEvent
  modified: boolean
  cancelled: boolean
  reason?: string
}

export type EventModifier = (context: ModifierContext) => ModifierResult | void

export interface ModifierPipeline {
  use(modifier: EventModifier): () => void
  run(context: ModifierContext): ModifierPipelineRunResult
}

function cloneEvent(event: BattleEvent): BattleEvent {
  return {
    ...event,
    targetIds: [...event.targetIds],
    payload: event.payload ? { ...event.payload } : undefined,
  }
}

function createStatusEventModifier(): EventModifier {
  return (context) => {
    const matchedEventModifiers = collectMatchedStatusEventModifiers(context)

    if (matchedEventModifiers.length === 0) {
      return
    }

    let nextEvent = cloneEvent(context.event)

    for (const matchedEventModifier of matchedEventModifiers) {
      nextEvent = applyStatusEventModifierToEvent(nextEvent, matchedEventModifier)
    }

    return {
      event: nextEvent,
    }
  }
}

export function createModifierPipeline(): ModifierPipeline {
  const modifiers = new Set<EventModifier>([createStatusEventModifier()])

  return {
    use(modifier: EventModifier) {
      modifiers.add(modifier)

      return () => {
        modifiers.delete(modifier)
      }
    },
    run(context: ModifierContext): ModifierPipelineRunResult {
      let nextEvent = context.event
      let modified = false

      for (const modifier of modifiers) {
        const result = modifier({
          ...context,
          event: nextEvent,
        })

        if (!result) {
          continue
        }

        if (result.event) {
          nextEvent = result.event
          modified = true
        }

        if (result.cancelled) {
          return {
            event: nextEvent,
            modified,
            cancelled: true,
            reason: result.reason,
          }
        }
      }

      return {
        event: nextEvent,
        modified,
        cancelled: false,
      }
    },
  }
}
