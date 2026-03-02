import {
  computed,
  onBeforeUnmount,
  reactive,
  watch,
  type Ref,
} from 'vue'

import {
  getSettingDefinition,
  readBooleanSetting,
  readNumberSetting,
} from '@/app/battle/configs/battleSettingsCatalog'
import { getSkillById } from '@/data/registry'
import type { BattlePhase } from '@/domain/battle/enums'
import type {
  Character,
  CharacterDialogueBubbleConfig,
} from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'
import type { BattleEngine } from '@/engine/battleEngine'
import type { BattleHookContext } from '@/engine/hooks/hookBus'

import {
  DIALOGUE_BUBBLE_DEFAULTS,
  DIALOGUE_BUBBLE_SETTING_IDS,
  DIALOGUE_BUBBLE_TRIGGER_THROTTLE_MS,
} from './dialogueBubble/constants'
import {
  createDialogueLinePickerState,
  pickLine,
} from './dialogueBubble/linePicker'
import { resolveTriggeredLinesBySkill } from './dialogueBubble/matcher'
import { createRandomScheduler } from './dialogueBubble/randomScheduler'
import type {
  ArenaDialogueBubbleViewModel,
  DialogueBubbleRole,
} from './dialogueBubble/types'

const warnedCharacterIds = new Set<number>()

interface UseArenaDialogueBubblesOptions {
  allyParticipant: Ref<Character | null>
  enemyParticipant: Ref<Character | null>
  engine: Ref<BattleEngine | null>
  settingsValues: Ref<BattleSettingsValueMap>
  phase: Ref<BattlePhase>
  isPaused: Ref<boolean>
}

type TriggerSource = 'random' | 'nonRandom'
type DialogueTriggerType = 'battleStart' | 'random' | 'onCastStart' | 'onHitTaken'

function createBubbleViewModel(): ArenaDialogueBubbleViewModel {
  return {
    text: '',
    visible: false,
    renderKey: 0,
  }
}

function normalizeSkillId(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0
    ? value
    : null
}

function normalizeTargetId(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : null
}

function resolveTargetId(context: BattleHookContext): number | null {
  const metadataTargetId = normalizeTargetId(context.metadata?.targetId)

  if (metadataTargetId !== null) {
    return metadataTargetId
  }

  return normalizeTargetId(context.event.targetIds?.[0])
}

function normalizeTriggerChance(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 1
  }

  return Math.min(1, Math.max(0, value))
}

function isChanceHit(chance: number): boolean {
  if (chance >= 1) {
    return true
  }

  if (chance <= 0) {
    return false
  }

  return Math.random() < chance
}

export function useArenaDialogueBubbles(options: UseArenaDialogueBubblesOptions) {
  const linePickerState = createDialogueLinePickerState()

  const allyBubbleVM = reactive(createBubbleViewModel())
  const enemyBubbleVM = reactive(createBubbleViewModel())

  const hideTimerIds: Record<DialogueBubbleRole, number | null> = {
    ally: null,
    enemy: null,
  }

  const randomSchedulers = {
    ally: createRandomScheduler(),
    enemy: createRandomScheduler(),
  }

  const isDialogueBubbleModRegistered = getSettingDefinition(DIALOGUE_BUBBLE_SETTING_IDS.enabled) !== null

  const isDialogueBubbleEnabled = computed(() => {
    if (!isDialogueBubbleModRegistered) {
      return false
    }

    return readBooleanSetting(
      options.settingsValues.value,
      DIALOGUE_BUBBLE_SETTING_IDS.enabled,
      DIALOGUE_BUBBLE_DEFAULTS.enabled,
    )
  })

  const resolveVisibleDurationMs = (): number => {
    return readNumberSetting(
      options.settingsValues.value,
      DIALOGUE_BUBBLE_SETTING_IDS.visibleDurationMs,
      DIALOGUE_BUBBLE_DEFAULTS.visibleDurationMs,
    )
  }

  const resolveRandomMinIntervalMs = (): number => {
    return readNumberSetting(
      options.settingsValues.value,
      DIALOGUE_BUBBLE_SETTING_IDS.randomMinIntervalMs,
      DIALOGUE_BUBBLE_DEFAULTS.randomMinIntervalMs,
    )
  }

  const resolveRandomMaxIntervalMs = (): number => {
    return readNumberSetting(
      options.settingsValues.value,
      DIALOGUE_BUBBLE_SETTING_IDS.randomMaxIntervalMs,
      DIALOGUE_BUBBLE_DEFAULTS.randomMaxIntervalMs,
    )
  }

  const resolveRandomCooldownAfterNonRandomMs = (): number => {
    return readNumberSetting(
      options.settingsValues.value,
      DIALOGUE_BUBBLE_SETTING_IDS.randomCooldownAfterNonRandomMs,
      DIALOGUE_BUBBLE_DEFAULTS.randomCooldownAfterNonRandomMs,
    )
  }

  const resolveParticipantByRole = (role: DialogueBubbleRole): Character | null => {
    return role === 'ally'
      ? options.allyParticipant.value
      : options.enemyParticipant.value
  }

  const resolveBubbleVmByRole = (role: DialogueBubbleRole): ArenaDialogueBubbleViewModel => {
    return role === 'ally'
      ? allyBubbleVM
      : enemyBubbleVM
  }

  const resolveRoleByParticipantId = (participantId: number | null): DialogueBubbleRole | null => {
    if (participantId === null) {
      return null
    }

    if (options.allyParticipant.value?.id === participantId) {
      return 'ally'
    }

    if (options.enemyParticipant.value?.id === participantId) {
      return 'enemy'
    }

    return null
  }

  const clearHideTimer = (role: DialogueBubbleRole): void => {
    if (typeof window === 'undefined') {
      hideTimerIds[role] = null
      return
    }

    if (hideTimerIds[role] !== null) {
      window.clearTimeout(hideTimerIds[role])
      hideTimerIds[role] = null
    }
  }

  const hideBubble = (role: DialogueBubbleRole): void => {
    const bubbleVm = resolveBubbleVmByRole(role)
    bubbleVm.visible = false
  }

  const hideAllBubbles = (): void => {
    hideBubble('ally')
    hideBubble('enemy')
  }

  const showBubble = (role: DialogueBubbleRole, text: string): void => {
    const trimmedText = text.trim()

    if (!trimmedText) {
      return
    }

    const bubbleVm = resolveBubbleVmByRole(role)
    const visibleDurationMs = Math.max(0, Math.round(resolveVisibleDurationMs()))

    clearHideTimer(role)

    bubbleVm.text = trimmedText
    bubbleVm.visible = false
    bubbleVm.renderKey += 1

    if (typeof window === 'undefined') {
      bubbleVm.visible = true
      return
    }

    window.requestAnimationFrame(() => {
      bubbleVm.visible = true
    })

    hideTimerIds[role] = window.setTimeout(() => {
      bubbleVm.visible = false
      hideTimerIds[role] = null
    }, visibleDurationMs)
  }

  const resolveSkillTags = (
    skillId: string | null,
    caster: Character | null,
  ): string[] => {
    if (!skillId) {
      return []
    }

    const participantSkill = caster?.skillList.find((skill) => skill.id === skillId)

    if (participantSkill) {
      return participantSkill.tags
    }

    const globalSkill = getSkillById(skillId)

    return globalSkill?.tags ?? []
  }

  const pickDialogueLine = (
    role: DialogueBubbleRole,
    bucketKey: string,
    lines: string[],
  ): string | null => {
    return pickLine(
      `${role}:${bucketKey}`,
      lines,
      linePickerState,
    )
  }

  const blockRandomForNonRandomTrigger = (role: DialogueBubbleRole): void => {
    randomSchedulers[role].blockRandomFor(resolveRandomCooldownAfterNonRandomMs())
  }

  const resolveTriggerChance = (
    dialogueConfig: CharacterDialogueBubbleConfig | undefined,
    triggerType: DialogueTriggerType,
  ): number => {
    return normalizeTriggerChance(dialogueConfig?.triggerChance?.[triggerType])
  }

  const triggerDialogue = (
    role: DialogueBubbleRole,
    bucketKey: string,
    lines: string[],
    source: TriggerSource,
    triggerChance: number,
  ): boolean => {
    if (!isDialogueBubbleEnabled.value) {
      return false
    }

    if (!isChanceHit(triggerChance)) {
      return false
    }

    const now = Date.now()
    const randomScheduler = randomSchedulers[role]

    if (now < randomScheduler.state.randomBlockedUntil && source !== 'random') {
      randomScheduler.state.randomBlockedUntil = Math.max(
        randomScheduler.state.randomBlockedUntil,
        now + DIALOGUE_BUBBLE_TRIGGER_THROTTLE_MS,
      )
    }

    const line = pickDialogueLine(role, bucketKey, lines)

    if (!line) {
      return false
    }

    showBubble(role, line)

    if (source === 'nonRandom') {
      blockRandomForNonRandomTrigger(role)
    }

    return true
  }

  const canRunRandomForRole = (role: DialogueBubbleRole): boolean => {
    const participant = resolveParticipantByRole(role)

    if (!participant?.dialogueBubble?.random?.length) {
      return false
    }

    return isDialogueBubbleEnabled.value
      && options.phase.value === 'running'
      && !options.isPaused.value
      && options.engine.value !== null
  }

  const scheduleRoleRandom = (role: DialogueBubbleRole): void => {
    const participant = resolveParticipantByRole(role)

    if (!participant?.dialogueBubble?.random?.length || !canRunRandomForRole(role)) {
      randomSchedulers[role].cancelAllTimers()
      return
    }

    const randomLines = participant.dialogueBubble.random

    randomSchedulers[role].scheduleNextRandom(
      resolveRandomMinIntervalMs(),
      resolveRandomMaxIntervalMs(),
      () => {
        if (!canRunRandomForRole(role)) {
          return
        }

        triggerDialogue(
          role,
          'random',
          randomLines,
          'random',
          resolveTriggerChance(participant.dialogueBubble, 'random'),
        )
        scheduleRoleRandom(role)
      },
    )
  }

  const scheduleRandomForAllRoles = (): void => {
    scheduleRoleRandom('ally')
    scheduleRoleRandom('enemy')
  }

  const cancelRandomTimersForAllRoles = (): void => {
    randomSchedulers.ally.cancelAllTimers()
    randomSchedulers.enemy.cancelAllTimers()
  }

  const resetRoleRuntimeState = (role: DialogueBubbleRole): void => {
    randomSchedulers[role].reset()
    clearHideTimer(role)
    hideBubble(role)
  }

  const resetAllRuntimeState = (): void => {
    resetRoleRuntimeState('ally')
    resetRoleRuntimeState('enemy')
  }

  const tryTriggerBattleStartDialogue = (): void => {
    const allyBattleStartLines = options.allyParticipant.value?.dialogueBubble?.battleStart ?? []
    const allyTriggerChance = resolveTriggerChance(
      options.allyParticipant.value?.dialogueBubble,
      'battleStart',
    )

    const enemyBattleStartLines = options.enemyParticipant.value?.dialogueBubble?.battleStart ?? []
    const enemyTriggerChance = resolveTriggerChance(
      options.enemyParticipant.value?.dialogueBubble,
      'battleStart',
    )

    triggerDialogue('ally', 'battleStart', allyBattleStartLines, 'nonRandom', allyTriggerChance)
    triggerDialogue('enemy', 'battleStart', enemyBattleStartLines, 'nonRandom', enemyTriggerChance)
  }

  const tryTriggerCastStartDialogue = (context: BattleHookContext): void => {
    const caster = context.actor

    if (!caster || (caster.role !== 'ally' && caster.role !== 'enemy')) {
      return
    }

    const role = caster.role
    const roleParticipant = resolveParticipantByRole(role)
    const roleDialogueConfig = roleParticipant?.dialogueBubble ?? caster.dialogueBubble

    if (!roleDialogueConfig?.onCastStart?.length) {
      return
    }

    const skillId = normalizeSkillId(context.metadata?.skillId) ?? normalizeSkillId(context.event.skillId)
    const skillTags = resolveSkillTags(skillId, caster)
    const matchedLines = resolveTriggeredLinesBySkill(roleDialogueConfig.onCastStart, skillId, skillTags)

    triggerDialogue(
      role,
      `onCastStart:${skillId ?? 'none'}`,
      matchedLines,
      'nonRandom',
      resolveTriggerChance(roleDialogueConfig, 'onCastStart'),
    )
  }

  const tryTriggerHitTakenDialogue = (context: BattleHookContext): void => {
    const targetId = resolveTargetId(context)
    const targetRole = resolveRoleByParticipantId(targetId)

    if (!targetRole) {
      return
    }

    const target = resolveParticipantByRole(targetRole)

    if (!target?.dialogueBubble?.onHitTaken?.length) {
      return
    }

    const skillId = normalizeSkillId(context.metadata?.skillId) ?? normalizeSkillId(context.event.skillId)
    const skillTags = resolveSkillTags(skillId, context.actor)
    const matchedLines = resolveTriggeredLinesBySkill(target.dialogueBubble.onHitTaken, skillId, skillTags)

    triggerDialogue(
      targetRole,
      `onHitTaken:${skillId ?? 'none'}`,
      matchedLines,
      'nonRandom',
      resolveTriggerChance(target.dialogueBubble, 'onHitTaken'),
    )
  }

  const warnWhenDialogueConfiguredButModMissing = (): void => {
    if (isDialogueBubbleModRegistered) {
      return
    }

    const participants = [
      options.allyParticipant.value,
      options.enemyParticipant.value,
    ]

    for (const participant of participants) {
      if (!participant?.dialogueBubble || warnedCharacterIds.has(participant.id)) {
        continue
      }

      warnedCharacterIds.add(participant.id)
      console.warn(
        `[dialogueBubble] 角色 ${participant.name}(${participant.id}) 配置了 dialogueBubble，但未启用 mod.dialogueBubble（设置定义不存在）。`,
      )
    }
  }

  let unbindHooks: Array<() => void> = []

  const releaseHooks = () => {
    for (const unbind of unbindHooks) {
      unbind()
    }

    unbindHooks = []
  }

  const stopEngineWatch = watch(
    () => options.engine.value,
    (engine) => {
      releaseHooks()
      cancelRandomTimersForAllRoles()

      if (!engine) {
        return
      }

      unbindHooks = [
        engine.onHook('onBattleStart', () => {
          tryTriggerBattleStartDialogue()

          if (!options.isPaused.value) {
            scheduleRandomForAllRoles()
          }
        }),
        engine.onHook('onCastStart', (context) => {
          tryTriggerCastStartDialogue(context)
        }),
        engine.onHook('onHitTaken', (context) => {
          tryTriggerHitTakenDialogue(context)
        }),
        engine.onHook('onBattleEnd', () => {
          resetAllRuntimeState()
        }),
      ]
    },
    {
      immediate: true,
    },
  )

  const randomScheduleWatchKey = computed(() => {
    return [
      options.engine.value ? 'engine:on' : 'engine:off',
      options.phase.value,
      options.isPaused.value ? 'paused' : 'running',
      isDialogueBubbleEnabled.value ? 'enabled' : 'disabled',
      options.allyParticipant.value?.id ?? 'ally:none',
      options.enemyParticipant.value?.id ?? 'enemy:none',
      resolveRandomMinIntervalMs(),
      resolveRandomMaxIntervalMs(),
    ].join('|')
  })

  watch(
    randomScheduleWatchKey,
    () => {
      if (
        !options.engine.value
        || options.phase.value !== 'running'
        || options.isPaused.value
        || !isDialogueBubbleEnabled.value
      ) {
        cancelRandomTimersForAllRoles()
        return
      }

      scheduleRandomForAllRoles()
    },
    {
      immediate: true,
    },
  )

  watch(
    [
      () => options.allyParticipant.value?.id ?? null,
      () => options.enemyParticipant.value?.id ?? null,
    ],
    () => {
      warnWhenDialogueConfiguredButModMissing()
    },
    {
      immediate: true,
    },
  )

  onBeforeUnmount(() => {
    stopEngineWatch()
    releaseHooks()
    resetAllRuntimeState()
    hideAllBubbles()
  })

  return {
    allyBubbleVM,
    enemyBubbleVM,
  }
}
