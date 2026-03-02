import type { BattleEvent, Character } from '../../domain/battle/types'

export const BATTLE_HOOK_NAMES = [
  'beforeEvent',
  'afterEvent',
  'onCastStart',
  'onCastComplete',
  'onAttackLanded',
  'onAttackMiss',
  'onCritical',
  'onHitTaken',
  'onDistanceChanged',
  'onInterrupt',
  'onStatusApplied',
  'onStatusExpired',
  'onAllyActionGaugeFull',
  'onEnemyActionGaugeFull',
  'onBattleStart',
  'onBattleEnd',
] as const

export type BattleHookName = (typeof BATTLE_HOOK_NAMES)[number]

export interface BattleHookContext {
  event: BattleEvent
  participants: Character[]
  actor: Character | null
  targets: Character[]
  metadata?: Record<string, unknown>
}

export type BattleHookHandler = (context: BattleHookContext) => void

export interface HookBus {
  on(hookName: BattleHookName, handler: BattleHookHandler): () => void
  emit(hookName: BattleHookName, context: BattleHookContext): void
  clear(): void
}

function createEmptyHookMap(): Record<BattleHookName, Set<BattleHookHandler>> {
  return {
    beforeEvent: new Set<BattleHookHandler>(),
    afterEvent: new Set<BattleHookHandler>(),
    onCastStart: new Set<BattleHookHandler>(),
    onCastComplete: new Set<BattleHookHandler>(),
    onAttackLanded: new Set<BattleHookHandler>(),
    onAttackMiss: new Set<BattleHookHandler>(),
    onCritical: new Set<BattleHookHandler>(),
    onHitTaken: new Set<BattleHookHandler>(),
    onDistanceChanged: new Set<BattleHookHandler>(),
    onInterrupt: new Set<BattleHookHandler>(),
    onStatusApplied: new Set<BattleHookHandler>(),
    onStatusExpired: new Set<BattleHookHandler>(),
    onAllyActionGaugeFull: new Set<BattleHookHandler>(),
    onEnemyActionGaugeFull: new Set<BattleHookHandler>(),
    onBattleStart: new Set<BattleHookHandler>(),
    onBattleEnd: new Set<BattleHookHandler>(),
  }
}

export function createHookBus(): HookBus {
  const handlers = createEmptyHookMap()

  return {
    on(hookName: BattleHookName, handler: BattleHookHandler) {
      handlers[hookName].add(handler)

      return () => {
        handlers[hookName].delete(handler)
      }
    },
    emit(hookName: BattleHookName, context: BattleHookContext) {
      const hookHandlers = handlers[hookName]

      if (hookHandlers.size === 0) {
        return
      }

      for (const handler of hookHandlers) {
        try {
          handler(context)
        } catch {
          // Hook 扩展不应中断主流程
        }
      }
    },
    clear() {
      for (const hookName of BATTLE_HOOK_NAMES) {
        handlers[hookName].clear()
      }
    },
  }
}
