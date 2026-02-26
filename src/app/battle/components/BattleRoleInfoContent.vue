<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  toRef,
  watch,
} from 'vue'

import { TRANSPARENT_AVATAR_PLACEHOLDER } from '@/data/assets/avatarAssets'
import type {
  Character,
  Skill,
} from '@/domain/battle/types'

import {
  useRoleInfoSkillAvailability,
} from '../composables/roleInfo/useRoleInfoSkillAvailability'
import { useRoleInfoSkillTooltip } from '../composables/roleInfo/useRoleInfoSkillTooltip'
import { useI18n } from '../useI18n'
import BattleSkillIcon from './BattleSkillIcon.vue'

const props = defineProps<{
  participant: Character | null
  enemyParticipant: Character | null
  showEnemySkillList: boolean
  showSkillIcons: boolean
}>()

const { t } = useI18n()

const portraitLoadFailed = ref(false)
const avatarLoadFailed = ref(false)

watch(
  () => props.participant?.id,
  () => {
    portraitLoadFailed.value = false
    avatarLoadFailed.value = false
  },
)

const portraitSource = computed(() => props.participant?.assets.portrait ?? null)
const avatarSource = computed(() => props.participant?.assets.avatar ?? null)

const profileImageSrc = computed(() => {
  if (portraitSource.value && !portraitLoadFailed.value) {
    return portraitSource.value
  }

  if (avatarSource.value && !avatarLoadFailed.value) {
    return avatarSource.value
  }

  return TRANSPARENT_AVATAR_PLACEHOLDER
})

const hasProfileImage = computed(() => {
  return profileImageSrc.value !== TRANSPARENT_AVATAR_PLACEHOLDER
})

const roleLabel = computed(() => {
  if (!props.participant) {
    return t('common.unknown')
  }

  return t(`role.${props.participant.role}`)
})

const flavorDescriptionText = computed(() => {
  const flavorText = props.participant?.flavorDescription?.trim()

  if (!flavorText) {
    return t('roleInfo.emptyFlavorDescription')
  }

  return flavorText
})

const baseStatItems = computed(() => {
  if (!props.participant) {
    return []
  }

  const stats = props.participant.baseStats

  return [
    { key: 'SPD', value: stats.SPD },
    { key: 'ATK', value: stats.ATK },
    { key: 'DEF', value: stats.DEF },
    { key: 'AGI', value: stats.AGI },
    { key: 'HIT', value: stats.HIT },
    { key: 'reach', value: stats.reach },
    { key: 'moveSpeed', value: stats.moveSpeed },
    { key: 'defenseEfficiency', value: stats.defenseEfficiency },
  ]
})

const {
  enemySkillItems,
} = useRoleInfoSkillAvailability({
  enemyParticipant: toRef(props, 'enemyParticipant'),
})

const {
  activeSkill,
  isTooltipVisible,
  tooltipStyle,
  handleSkillMouseEnter,
  handleSkillMouseMove,
  handleSkillMouseLeave,
  hideTooltip,
} = useRoleInfoSkillTooltip()

onBeforeUnmount(() => {
  hideTooltip()
})

watch(
  () => props.showEnemySkillList,
  (nextShowEnemySkillList) => {
    if (nextShowEnemySkillList) {
      return
    }

    hideTooltip()
  },
)

watch(enemySkillItems, (nextSkillItems) => {
  if (!activeSkill.value) {
    return
  }

  const hasActiveSkill = nextSkillItems.some((item) => item.skillId === activeSkill.value?.skillId)
  if (!hasActiveSkill) {
    hideTooltip()
  }
})

function handleProfileImageError(): void {
  if (portraitSource.value && !portraitLoadFailed.value) {
    portraitLoadFailed.value = true
    return
  }

  if (avatarSource.value && !avatarLoadFailed.value) {
    avatarLoadFailed.value = true
  }
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return '0'
  }

  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2)
}

function resolveTargetTypeLabel(skill: Skill): string {
  return t(`roleInfo.targetType.${skill.targetType}`)
}

function resolveSkillFallbackText(skillName: string): string {
  const normalizedSkillName = skillName.trim()

  if (!normalizedSkillName) {
    return '?'
  }

  return normalizedSkillName.slice(0, 1).toUpperCase()
}
</script>

<template>
  <section class="grid h-full min-h-0 gap-3 [grid-template-columns:minmax(280px,0.48fr)_minmax(0,0.52fr)] max-[960px]:grid-cols-1 max-[960px]:overflow-y-auto">
    <section class="grid min-h-0 min-w-0 content-start gap-3 [grid-template-rows:minmax(0,0.74fr)_minmax(104px,0.26fr)] max-[960px]:grid-rows-none">
      <section class="relative min-h-[340px] overflow-hidden rounded-xl border border-atb-border bg-atb-panel">
        <template v-if="props.participant">
          <img
            :src="profileImageSrc"
            :alt="props.participant.name"
            class="h-full w-full bg-black/10 object-contain object-center"
            :class="{ 'opacity-0': !hasProfileImage }"
            @error="handleProfileImageError"
          >

          <div class="absolute inset-x-0 bottom-0 grid min-h-10 content-end bg-atb-gauge-avatar-name-bg px-2 py-1.5">
            <p class="m-0 text-sm font-semibold text-white [word-break:break-all]">{{ props.participant.name }}</p>
          </div>
        </template>

        <div v-else class="grid h-full place-items-center px-3 text-center text-sm text-atb-muted">
          {{ t('common.unknown') }}
        </div>
      </section>

      <section class="grid min-h-[104px] min-w-0 grid-rows-[auto_minmax(0,1fr)] content-start gap-2 rounded-xl border border-atb-border bg-atb-panel p-3">
        <h4 class="m-0 text-sm font-semibold">{{ t('roleInfo.sections.baseStats') }}</h4>

        <div v-if="baseStatItems.length > 0" class="grid min-h-0 content-start gap-1.5 overflow-y-auto [grid-template-columns:repeat(2,minmax(0,1fr))]">
          <div
            v-for="item in baseStatItems"
            :key="item.key"
            class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg border border-atb-border bg-black/10 px-2 py-1.5"
          >
            <span class="text-xs text-atb-muted">{{ item.key }}</span>
            <strong class="justify-self-end text-sm">{{ formatNumber(item.value) }}</strong>
          </div>
        </div>

        <p v-else class="m-0 text-xs text-atb-muted">{{ t('common.none') }}</p>
      </section>
    </section>

    <section class="grid min-h-0 min-w-0 gap-3 [grid-template-rows:minmax(0,1fr)_minmax(0,2fr)] max-[960px]:grid-rows-none">
      <section class="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] content-start gap-1.5 overflow-hidden rounded-xl border border-atb-border bg-atb-panel p-3">
        <header class="flex items-start justify-between gap-2">
          <h4 class="m-0 text-sm font-semibold">{{ t('roleInfo.sections.profile') }}</h4>
          <span class="rounded-md border border-atb-border px-2 py-0.5 text-[11px] text-atb-muted">{{ roleLabel }}</span>
        </header>

        <p class="m-0 min-h-0 overflow-y-auto rounded-lg border border-atb-border bg-black/10 p-2 whitespace-pre-line text-sm leading-relaxed [overflow-wrap:anywhere]">{{ flavorDescriptionText }}</p>
      </section>

      <section class="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] gap-2 overflow-hidden rounded-xl border border-atb-border bg-atb-panel p-3">
        <h4 class="m-0 text-sm font-semibold">{{ t('roleInfo.sections.enemySkills') }}</h4>

        <section
          v-if="!props.showEnemySkillList"
          class="grid min-h-0 place-items-center content-center gap-2 rounded-lg border border-dashed border-atb-border bg-black/10 p-3 text-center"
        >
          <svg
            class="h-14 w-14 text-atb-muted"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            :aria-label="t('roleInfo.unknownSkills.iconLabel')"
          >
            <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" opacity="0.45" />
            <path d="M17.5 18.2C17.8 14.8 20.5 12.5 24.1 12.5C27.7 12.5 30.4 14.8 30.4 18.1C30.4 20.5 29.1 22.2 26.8 23.6C24.5 25 24 25.9 24 28.2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
            <circle cx="24" cy="33.8" r="1.8" fill="currentColor" />
          </svg>
          <p class="m-0 text-sm font-semibold">{{ t('roleInfo.unknownSkills.title') }}</p>
          <p class="m-0 text-xs text-atb-muted">{{ t('roleInfo.unknownSkills.hint') }}</p>
        </section>

        <section
          v-else-if="enemySkillItems.length > 0"
          class="grid min-h-0 content-start gap-2 overflow-y-auto pr-1 [grid-template-columns:repeat(auto-fill,minmax(170px,1fr))]"
        >
          <button
            v-for="item in enemySkillItems"
            :key="item.skillId"
            type="button"
            class="grid rounded-lg border border-atb-border bg-black/10 px-2.5 py-2 text-left text-atb-text transition-[filter] duration-150 hover:brightness-110"
            :class="{ 'grid-cols-[30px_minmax(0,1fr)] items-start gap-2': props.showSkillIcons }"
            @mouseenter="handleSkillMouseEnter(item, $event)"
            @mousemove="handleSkillMouseMove($event)"
            @mouseleave="handleSkillMouseLeave"
          >
            <BattleSkillIcon
              v-if="props.showSkillIcons"
              class="h-[30px] w-[30px]"
              :icon-url="item.iconUrl"
              :fallback-text="resolveSkillFallbackText(item.skill.name)"
              :alt="item.skill.name"
            />

            <div class="grid min-w-0 content-start gap-1">
              <strong class="text-sm leading-[1.2] [overflow-wrap:anywhere]">{{ item.skill.name }}</strong>
              <small class="text-[11px] leading-[1.3] text-atb-muted">{{ item.metaText }}</small>
            </div>
          </button>
        </section>

        <p v-else class="m-0 grid min-h-0 place-items-center rounded-lg border border-dashed border-atb-border text-xs text-atb-muted">
          {{ t('common.none') }}
        </p>
      </section>
    </section>

    <Teleport to="body">
      <section
        v-if="isTooltipVisible && activeSkill"
        class="pointer-events-none fixed z-[3200] grid w-[min(360px,calc(100vw-16px))] gap-2 rounded-lg border border-atb-border bg-atb-panel p-3 text-xs shadow-[0_10px_24px_rgb(0_0_0_/_0.3)]"
        :style="tooltipStyle"
      >
        <header class="grid gap-1">
          <h5 class="m-0 text-sm font-semibold">{{ activeSkill.skill.name }}</h5>
          <p class="m-0 text-[11px] leading-relaxed text-atb-muted [overflow-wrap:anywhere]">{{ activeSkill.skill.description || t('roleInfo.tooltip.unknownReason') }}</p>
        </header>

        <dl class="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 text-[11px]">
          <dt class="text-atb-muted">{{ t('roleInfo.tooltip.labels.range') }}</dt>
          <dd class="m-0">{{ activeSkill.skill.minRange }} - {{ activeSkill.skill.maxRange }}</dd>

          <dt class="text-atb-muted">{{ t('roleInfo.tooltip.labels.mpCost') }}</dt>
          <dd class="m-0">{{ activeSkill.skill.cost.mp ?? 0 }}</dd>

          <dt class="text-atb-muted">{{ t('roleInfo.tooltip.labels.cooldown') }}</dt>
          <dd class="m-0">{{ activeSkill.cooldownRemainingTick }} / {{ activeSkill.skill.cooldownTick }}</dd>

          <dt class="text-atb-muted">{{ t('roleInfo.tooltip.labels.castTime') }}</dt>
          <dd class="m-0">{{ activeSkill.skill.castTimeTick }}</dd>

          <dt class="text-atb-muted">{{ t('roleInfo.tooltip.labels.recovery') }}</dt>
          <dd class="m-0">{{ activeSkill.skill.recoveryTick }}</dd>

          <dt class="text-atb-muted">{{ t('roleInfo.tooltip.labels.targetType') }}</dt>
          <dd class="m-0">{{ resolveTargetTypeLabel(activeSkill.skill) }}</dd>
        </dl>
      </section>
    </Teleport>
  </section>
</template>
