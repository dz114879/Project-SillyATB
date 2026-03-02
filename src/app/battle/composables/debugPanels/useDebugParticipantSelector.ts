import { computed, type Ref } from 'vue'

import type { UiSelectOption } from '@/components/ui/UiSelect.vue'
import type { Character } from '@/domain/battle/types'

import type { UseI18nResult } from '../../useI18n'

export type DebugPanelParticipantModelValue = string | number | boolean | null

interface UseDebugParticipantSelectorOptions {
  participants: Ref<Character[]>
  selectedParticipantId: Ref<number | null>
  t: UseI18nResult['t']
}

function resolveFallbackParticipantId(participantOptions: UiSelectOption[]): number | null {
  const fallbackParticipantId = participantOptions[0]?.value
  return typeof fallbackParticipantId === 'number' ? fallbackParticipantId : null
}

export function useDebugParticipantSelector(options: UseDebugParticipantSelectorOptions) {
  const participantOptions = computed<UiSelectOption[]>(() => {
    return options.participants.value.map((participant) => ({
      value: participant.id,
      label: `${participant.name} (#${participant.id}) · ${options.t(`role.${participant.role}`)}`,
    }))
  })

  const selectedParticipantLabel = computed(() => {
    const option = participantOptions.value.find((item) => item.value === options.selectedParticipantId.value)
    return option?.label ?? options.t('common.none')
  })

  function ensureSelectedParticipant(): void {
    if (options.selectedParticipantId.value !== null) {
      const exists = participantOptions.value.some((option) => option.value === options.selectedParticipantId.value)

      if (exists) {
        return
      }
    }

    options.selectedParticipantId.value = resolveFallbackParticipantId(participantOptions.value)
  }

  function updateSelectedParticipantFromModelValue(nextValue: DebugPanelParticipantModelValue): boolean {
    if (typeof nextValue !== 'number') {
      return false
    }

    options.selectedParticipantId.value = nextValue
    return true
  }

  return {
    participantOptions,
    selectedParticipantLabel,
    ensureSelectedParticipant,
    updateSelectedParticipantFromModelValue,
  }
}
