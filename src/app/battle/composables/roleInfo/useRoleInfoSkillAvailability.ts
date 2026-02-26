import {
  computed,
  type Ref,
} from 'vue'

import type {
  Character,
  Skill,
  SkillId,
} from '@/domain/battle/types'

import { resolveSkillIcon } from '@/data/assets/skillIconAssets'

export interface RoleInfoSkillViewModel {
  skill: Skill
  skillId: SkillId
  cooldownRemainingTick: number
  metaText: string
  iconUrl: string | null
}

interface UseRoleInfoSkillAvailabilityOptions {
  enemyParticipant: Ref<Character | null>
}

function formatSkillMeta(skill: Skill): string {
  return `R:${skill.minRange}-${skill.maxRange} | MP:${skill.cost.mp ?? 0}`
}

export function useRoleInfoSkillAvailability(options: UseRoleInfoSkillAvailabilityOptions) {
  const enemySkillItems = computed<RoleInfoSkillViewModel[]>(() => {
    const enemy = options.enemyParticipant.value

    if (!enemy) {
      return []
    }

    return enemy.skillList.map((skill) => ({
      skill,
      skillId: skill.id,
      cooldownRemainingTick: enemy.cooldownMap[skill.id] ?? 0,
      metaText: formatSkillMeta(skill),
      iconUrl: resolveSkillIcon(skill.id, skill.iconId),
    }))
  })

  return {
    enemySkillItems,
  }
}
