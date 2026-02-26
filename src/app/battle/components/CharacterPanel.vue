<script setup lang="ts">
import { computed } from 'vue'

import type { Character } from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import { readBooleanSetting } from '../configs/battleSettingsCatalog'
import { useI18n } from '../useI18n'

const props = defineProps<{
  participant: Character
  settingsValues: BattleSettingsValueMap
}>()

const { t } = useI18n()

const rolePrefix = computed(() => `info.${props.participant.role}`)

function isInfoEnabled(field: string): boolean {
  return readBooleanSetting(
    props.settingsValues,
    `${rolePrefix.value}.${field}`,
    true,
  )
}

const showAtkDef = computed(() => isInfoEnabled('atkDef'))
const showAnimState = computed(() => isInfoEnabled('animState'))
const showCurrentCommand = computed(() => isInfoEnabled('currentCommand'))
const showRecovery = computed(() => isInfoEnabled('recovery'))
const showStatusEffects = computed(() => isInfoEnabled('statusEffects'))
const showCooldown = computed(() => isInfoEnabled('cooldown'))
const showIsMoving = computed(() => isInfoEnabled('isMoving'))
const showChargeState = computed(() => isInfoEnabled('chargeState'))
const showTargetPosition = computed(() => isInfoEnabled('targetPosition'))

const visibleStatusEffects = computed(() => {
  return props.participant.statusEffects.filter((statusEffect) => statusEffect.visible)
})

function formatStatusDurationSuffix(durationType: Character['statusEffects'][number]['durationType']): string {
  if (durationType === 'tick') {
    return 'T'
  }

  if (durationType === 'action') {
    return 'A'
  }

  return 'E'
}

const statusText = computed(() => {
  if (visibleStatusEffects.value.length === 0) {
    return t('common.none')
  }

  return visibleStatusEffects.value
    .map((status) => {
      const stackText = typeof status.stacks === 'number' && status.stacks > 1 ? `x${Math.floor(status.stacks)}` : ''
      return `${status.name}${stackText}[${status.duration}${formatStatusDurationSuffix(status.durationType)}]`
    })
    .join(' / ')
})

const cooldownText = computed(() => {
  const entries = Object.entries(props.participant.cooldownMap)

  if (entries.length === 0) {
    return t('common.none')
  }

  return entries.map(([skillId, remain]) => `${skillId}:${remain}`).join(', ')
})

const movingText = computed(() => {
  return props.participant.isMoving ? t('common.yes') : t('common.no')
})
</script>

<template>
  <article
    class="rounded-xl border bg-atb-panel p-3"
    :class="participant.role === 'ally' ? 'border-atb-ally-border' : 'border-atb-enemy-border'"
  >
    <header class="mb-[10px] flex min-w-0 items-center justify-between gap-2">
      <h3 class="m-0 min-w-0 [overflow-wrap:anywhere]">{{ participant.name }}</h3>
      <span class="shrink-0">{{ t(`role.${participant.role}`) }}</span>
    </header>

    <dl class="m-0 grid grid-cols-[minmax(0,1fr)] gap-2 text-xs">
      <div v-if="showTargetPosition" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.position') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ participant.position.toFixed(0) }}</dd>
      </div>

      <div v-if="showTargetPosition" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.targetRange') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ participant.targetRange.toFixed(0) }}</dd>
      </div>

      <div v-if="showAtkDef" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.atkDef') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ participant.computedStats.ATK.toFixed(0) }} / {{ participant.computedStats.DEF.toFixed(0) }}</dd>
      </div>

      <div v-if="showChargeState" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.state') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ t(`chargeState.${participant.chargeState}`) }}</dd>
      </div>

      <div v-if="showAnimState" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.animState') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ t(`animState.${participant.animState}`) }}</dd>
      </div>

      <div v-if="showIsMoving" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.isMoving') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ movingText }}</dd>
      </div>

      <div v-if="showRecovery" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.recovery') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ participant.recoveryRemainingTick }} tick</dd>
      </div>

      <div v-if="showCurrentCommand" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.currentCommand') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ participant.currentCommand?.skillId ?? t('common.none') }}</dd>
      </div>

      <div v-if="showStatusEffects" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.statusEffects') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ statusText }}</dd>
      </div>

      <div v-if="showCooldown" class="grid gap-0.5">
        <dt class="text-atb-muted">{{ t('labels.cooldown') }}</dt>
        <dd class="m-0 leading-[1.35] [overflow-wrap:anywhere]">{{ cooldownText }}</dd>
      </div>
    </dl>
  </article>
</template>
