<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'

import UiButton from '@/components/ui/UiButton.vue'
import type { BattlePhase } from '@/domain/battle/enums'
import { resolveSkillIcon } from '@/data/assets/skillIconAssets'
import type {
  Character,
  IssueCommandPayload,
  Skill,
  SkillId,
} from '@/domain/battle/types'

import type { CommandPanelUiConfig } from '../configs/battleUi.config'
import {
  buildSkillDisabledReasonMap,
} from '../composables/commandPanel/useCommandPanelAvailability'
import { executeCommandForSkill } from '../composables/commandPanel/useCommandExecution'
import { useCommandPanelSkillFx } from '../composables/commandPanel/useCommandPanelSkillFx'
import { buildSkillFolderSections } from '../composables/skillFoldering'
import { useI18n } from '../useI18n'
import type { RuntimeCommandValidator } from '../composables/skillAvailability'
import BattleTargetRangeControl from './BattleTargetRangeControl.vue'
import BattleSkillIcon from './BattleSkillIcon.vue'

const props = defineProps<{
  player: Character | null
  participants: Character[]
  phase: BattlePhase
  isPaused: boolean
  selectedSkillId: SkillId | null
  selectedTargetId: number | null
  targetRangeSliderId: string
  targetRange: number
  targetRangeMin: number
  targetRangeMax: number
  targetRangeStep: number
  isTargetRangeControlDisabled: boolean
  config: CommandPanelUiConfig
  activeFolderId: string
  validateCommand?: RuntimeCommandValidator
  showSkillIcons: boolean
}>()

const emit = defineEmits<{
  (event: 'update:selectedSkillId', skillId: SkillId | null): void
  (event: 'update:selectedTargetId', targetId: number | null): void
  (event: 'update:targetRange', value: number): void
  (event: 'issue-command', payload: IssueCommandPayload): void
  (event: 'update:activeFolderId', folderId: string): void
  (event: 'auto-target-fallback', payload: { message: string }): void
}>()

const { t } = useI18n()

const operationHint = ref<string | null>(null)

const availableSkills = computed(() => {
  if (!props.player) {
    return [] as Skill[]
  }

  const skills = [...props.player.skillList]

  if (props.config.skillOrder === 'name') {
    skills.sort((left, right) => left.name.localeCompare(right.name, 'zh-CN'))
  }

  return skills
})

const folderSections = computed(() => {
  return buildSkillFolderSections(availableSkills.value, props.config)
})

watch(
  [folderSections, () => props.activeFolderId],
  ([nextFolders, nextActiveFolderId]) => {
    if (nextFolders.length === 0) {
      if (nextActiveFolderId) {
        emit('update:activeFolderId', '')
      }
      return
    }

    const hasActive = nextFolders.some((folder) => folder.id === nextActiveFolderId)

    if (!hasActive) {
      emit('update:activeFolderId', nextFolders[0].id)
    }
  },
  {
    immediate: true,
  },
)

const activeFolder = computed(() => {
  return folderSections.value.find((folder) => folder.id === props.activeFolderId) ?? null
})

const activeFolderSkills = computed(() => {
  return activeFolder.value?.skills ?? []
})

const skillDisabledReasonMap = computed(() => {
  return buildSkillDisabledReasonMap(availableSkills.value, {
    player: props.player,
    participants: props.participants,
    phase: props.phase,
    isPaused: props.isPaused,
    allowIssueWhenNotReady: props.config.allowIssueWhenNotReady,
    validateCommand: props.validateCommand,
    t,
  })
})

const {
  hoveredDisabledReason,
  hoverReasonStyle,
  shakingSkillIds,
  handleSkillMouseEnter,
  handleSkillMouseMove,
  handleSkillMouseLeave,
  triggerSkillShake,
  cleanup: cleanupSkillFx,
} = useCommandPanelSkillFx({
  resolveDisabledReason(skillId) {
    return skillDisabledReasonMap.value.get(skillId) ?? null
  },
})

function formatSkillMeta(skill: Skill): string {
  const parts: string[] = []

  if (props.config.showSkillRange) {
    parts.push(`R:${skill.minRange}-${skill.maxRange}`)
  }

  if (props.config.showSkillCost) {
    parts.push(`MP:${skill.cost.mp ?? 0}`)
  }

  return parts.join(' | ')
}

function resolveSkillIconUrl(skill: Skill): string | null {
  if (!props.showSkillIcons) {
    return null
  }

  return resolveSkillIcon(skill.id, skill.iconId)
}

function resolveSkillFallbackText(skill: Skill): string {
  const normalizedSkillName = skill.name.trim()

  if (!normalizedSkillName) {
    return '?'
  }

  return normalizedSkillName.slice(0, 1).toUpperCase()
}

function handleSkillClick(skill: Skill): void {
  emit('update:selectedSkillId', skill.id)

  const executionResult = executeCommandForSkill(skill, {
    player: props.player,
    participants: props.participants,
    phase: props.phase,
    isPaused: props.isPaused,
    allowIssueWhenNotReady: props.config.allowIssueWhenNotReady,
    validateCommand: props.validateCommand,
    t,
  })

  emit('update:selectedTargetId', executionResult.selectedTargetId)

  if (!executionResult.success) {
    if (executionResult.disabledReason) {
      operationHint.value = executionResult.disabledReason
      triggerSkillShake(skill.id)
      return
    }

    operationHint.value = executionResult.hintMessage
    return
  }

  if (executionResult.fallbackMessage) {
    emit('auto-target-fallback', {
      message: executionResult.fallbackMessage,
    })
  }

  if (!executionResult.issuePayload) {
    operationHint.value = executionResult.hintMessage
    return
  }

  operationHint.value = null

  emit('issue-command', executionResult.issuePayload)
}

onBeforeUnmount(() => {
  cleanupSkillFx()
})

function handleTargetRangeChange(nextValue: number): void {
  emit('update:targetRange', nextValue)
}
</script>

<template>
  <section class="grid min-h-full grid-rows-[auto_minmax(0,1fr)_auto] gap-[10px] rounded-xl border border-atb-border bg-atb-panel p-3">
    <BattleTargetRangeControl
      :slider-id="targetRangeSliderId"
      :min="targetRangeMin"
      :max="targetRangeMax"
      :step="targetRangeStep"
      :value="targetRange"
      :disabled="isTargetRangeControlDisabled"
      layout="panel"
      @update:value="handleTargetRangeChange"
    />

    <div class="grid min-h-0 grid-cols-[108px_minmax(0,1fr)] gap-2 max-[900px]:grid-cols-[88px_minmax(0,1fr)]">
      <aside class="grid min-h-0 content-start gap-1.5 overflow-y-auto">
        <button
          v-for="folder in folderSections"
          :key="folder.id"
          type="button"
          class="min-h-8 cursor-pointer rounded-lg border border-atb-border bg-atb-panel px-2 text-left text-xs text-atb-text"
          :class="{ 'border-atb-focus shadow-[inset_0_0_0_1px_var(--atb-focus-color)]': folder.id === activeFolderId }"
          @click="emit('update:activeFolderId', folder.id)"
        >
          {{ t(folder.labelKey) }}
        </button>
      </aside>

      <section class="grid min-h-0 content-start gap-2.5 overflow-y-auto pr-0.5 [grid-template-columns:repeat(auto-fill,minmax(188px,1fr))] max-[900px]:gap-2 max-[900px]:[grid-template-columns:repeat(auto-fill,minmax(138px,1fr))] min-[1400px]:[grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
        <template v-if="activeFolderSkills.length > 0">
          <div
            v-for="skill in activeFolderSkills"
            :key="skill.id"
            class="grid"
            @mouseenter="handleSkillMouseEnter(skill, $event)"
            @mousemove="handleSkillMouseMove(skill, $event)"
            @mouseleave="handleSkillMouseLeave(skill)"
          >
            <UiButton
              :variant="selectedSkillId === skill.id ? 'secondary' : 'ghost'"
              :aria-disabled="Boolean(skillDisabledReasonMap.get(skill.id))"
              block
              class="min-h-[62px] px-[14px] py-3 max-[900px]:min-h-[52px] max-[900px]:px-3 max-[900px]:py-[10px]"
              :class="{
                'cursor-pointer opacity-[0.56] hover:opacity-[0.72]': Boolean(skillDisabledReasonMap.get(skill.id)),
                'command-panel__skill-button--shaking': shakingSkillIds.has(skill.id),
              }"
              @click="handleSkillClick(skill)"
            >
              <div class="grid w-full min-w-0 items-center gap-2" :class="props.showSkillIcons ? 'grid-cols-[48px_minmax(0,1fr)]' : 'grid-cols-1'">
                <BattleSkillIcon
                  v-if="props.showSkillIcons"
                  class="h-12 w-12"
                  :icon-url="resolveSkillIconUrl(skill)"
                  :fallback-text="resolveSkillFallbackText(skill)"
                  :alt="skill.name"
                />

                <div class="grid min-w-0 justify-items-start gap-1">
                  <strong class="text-[15px] leading-[1.2] [overflow-wrap:anywhere] max-[900px]:text-sm">{{ skill.name }}</strong>
                  <small class="text-xs leading-[1.2] opacity-90 max-[900px]:text-[11px]">{{ formatSkillMeta(skill) }}</small>
                </div>
              </div>
            </UiButton>
          </div>
        </template>

        <p v-else class="m-0 grid min-h-20 place-items-center rounded-[10px] border border-dashed border-atb-border text-xs text-atb-muted">
          {{ t('command.emptyFolder') }}
        </p>
      </section>
    </div>

    <footer class="flex min-h-[18px] items-center">
      <span class="text-xs text-atb-muted">{{ operationHint ?? '' }}</span>
    </footer>

    <Teleport to="body">
      <div
        v-if="hoveredDisabledReason"
        class="command-panel__hover-reason"
        :style="hoverReasonStyle"
      >
        {{ hoveredDisabledReason }}
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.command-panel__skill-button--shaking {
  animation: command-panel-skill-shake 0.32s ease;
}

@keyframes command-panel-skill-shake {
  0% {
    transform: translateX(0);
  }
  20% {
    transform: translateX(-4px);
  }
  40% {
    transform: translateX(4px);
  }
  60% {
    transform: translateX(-3px);
  }
  80% {
    transform: translateX(3px);
  }
  100% {
    transform: translateX(0);
  }
}

.command-panel__hover-reason {
  position: fixed;
  z-index: 3000;
  max-width: min(280px, calc(100vw - 16px));
  padding: 6px 10px;
  border: 1px solid var(--atb-border-color);
  border-radius: 8px;
  background: color-mix(in oklab, var(--atb-panel-bg) 92%, black 8%);
  color: var(--atb-text-color);
  font-size: 12px;
  line-height: 1.4;
  white-space: normal;
  box-shadow: 0 8px 18px rgb(0 0 0 / 25%);
  pointer-events: none;
}
</style>
