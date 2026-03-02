import { customAllies } from '@/customData/allies'
import { customEnemies } from '@/customData/enemies'
import type {
  AllyCharacterTemplate,
  Character,
  CharacterAssets,
  CharacterTemplateBase,
  EnemyCharacterTemplate,
  SkillId,
} from '@/domain/battle/types'

import { normalizeEnemyCastAiConfig } from '@/engine/ai/policy'

import { resolveAvatarByCharacterId } from '../assets/avatarAssets'
import { resolvePortraitByCharacterId } from '../assets/portraitAssets'
import {
  BUILTIN_ALLY_CHARACTER_TEMPLATES,
  BUILTIN_ENEMY_CHARACTER_TEMPLATES,
} from '@/data/presets/builtinCharacterTemplates'
import {
  createSkillLoadout,
  getSkillById,
} from './skillRegistry'
import {
  assertUniqueIds,
  assertUniqueStrings,
  cloneValue,
  DEFAULT_MISSING_DISPLAY_NAME,
  mergeBuiltinWithCustom,
  normalizeDisplayName,
  normalizeCustomDataBlock,
} from './validators'

function createDefaultCharacterAssets(characterId: number): CharacterAssets {
  const avatar = resolveAvatarByCharacterId(characterId)
  const portrait = resolvePortraitByCharacterId(characterId)

  return {
    ...(avatar ? { avatar } : {}),
    ...(portrait ? { portrait } : {}),
  }
}

function validateTemplateSkills(template: CharacterTemplateBase): void {
  assertUniqueStrings(template.skillIds, `角色 ${template.id} 的 skillIds`)

  if (!template.entryAutoCastSkillIds) {
    return
  }

  assertUniqueStrings(template.entryAutoCastSkillIds, `角色 ${template.id} 的 entryAutoCastSkillIds`)

  for (const skillId of template.entryAutoCastSkillIds) {
    if (!getSkillById(skillId)) {
      console.warn(`[registry] 角色 ${template.id} 的 entryAutoCastSkillIds 引用了不存在的技能: ${skillId}。`)
    }
  }
}

function createCharacterFromTemplate(template: CharacterTemplateBase): Character {
  const assets = template.assets
    ? { ...template.assets }
    : createDefaultCharacterAssets(template.id)

  const normalizedAi = template.role === 'enemy'
    ? normalizeEnemyCastAiConfig((template as EnemyCharacterTemplate).ai)
    : null

  return {
    id: template.id,
    name: normalizeDisplayName(
      template.name,
      `角色 ${template.id}（${template.role}）`,
      DEFAULT_MISSING_DISPLAY_NAME,
    ),
    role: template.role,
    assets,
    flavorDescription: template.flavorDescription ?? '',
    baseStats: { ...template.baseStats },
    computedStats: { ...template.baseStats },
    HP: template.baseStats.maxHP,
    MP: template.baseStats.maxMP,
    actionGauge: 0,
    moveGauge: 0,
    moveGaugeReadySinceTick: null,
    castGauge: 0,
    chargeState: 'charging',
    size: template.size,
    position: template.position,
    targetRange: template.targetRange,
    isMoving: false,
    animState: 'stand',
    isDefeated: false,
    isInterrupted: false,
    isInvincible: false,
    cooldownMap: {},
    recoveryRemainingTick: 0,
    skillList: createSkillLoadout(template.skillIds as SkillId[], `角色 ${template.id}`),
    entryAutoCastSkillIds: [...(template.entryAutoCastSkillIds ?? [])],
    currentCommand: null,
    dialogueBubble: template.dialogueBubble ? cloneValue(template.dialogueBubble) : undefined,
    castSessionId: null,
    statusEffects: [],
    ai: normalizedAi,
  }
}

function buildCharacterTemplates(): {
  allies: AllyCharacterTemplate[]
  enemies: EnemyCharacterTemplate[]
} {
  const normalizedAlliesBlock = normalizeCustomDataBlock(customAllies, 'src/customData/allies.ts')
  const normalizedEnemiesBlock = normalizeCustomDataBlock(customEnemies, 'src/customData/enemies.ts')

  const allies = mergeBuiltinWithCustom(
    BUILTIN_ALLY_CHARACTER_TEMPLATES,
    normalizedAlliesBlock,
  )
  const enemies = mergeBuiltinWithCustom(
    BUILTIN_ENEMY_CHARACTER_TEMPLATES,
    normalizedEnemiesBlock,
  )

  if (allies.length === 0) {
    throw new Error('[registry] ally 阵营至少需要 1 名角色（src/customData/allies.ts）。')
  }

  if (enemies.length === 0) {
    throw new Error('[registry] enemy 阵营至少需要 1 名角色（src/customData/enemies.ts）。')
  }

  assertUniqueIds(allies, 'ally 角色模板')
  assertUniqueIds(enemies, 'enemy 角色模板')
  assertUniqueIds([...allies, ...enemies], '全体角色模板')

  for (const allyTemplate of allies) {
    validateTemplateSkills(allyTemplate)
  }

  for (const enemyTemplate of enemies) {
    if (!enemyTemplate.ai) {
      throw new Error(`[registry] enemy 角色 ${enemyTemplate.id} 缺少 ai 配置。`)
    }

    validateTemplateSkills(enemyTemplate)
    normalizeEnemyCastAiConfig(enemyTemplate.ai)
  }

  return {
    allies,
    enemies,
  }
}

let cachedCharacterTemplates: {
  allies: AllyCharacterTemplate[]
  enemies: EnemyCharacterTemplate[]
} | null = null
let cachedDefaultParticipants: Character[] | null = null

function getCharacterTemplates(): {
  allies: AllyCharacterTemplate[]
  enemies: EnemyCharacterTemplate[]
} {
  if (!cachedCharacterTemplates) {
    cachedCharacterTemplates = buildCharacterTemplates()
  }

  return cachedCharacterTemplates
}

function getDefaultParticipants(): Character[] {
  if (!cachedDefaultParticipants) {
    const characterTemplates = getCharacterTemplates()
    cachedDefaultParticipants = [
      ...characterTemplates.allies.map((template) => createCharacterFromTemplate(template)),
      ...characterTemplates.enemies.map((template) => createCharacterFromTemplate(template)),
    ]
  }

  return cachedDefaultParticipants
}

export function createDefaultParticipants(): Character[] {
  return cloneValue(getDefaultParticipants())
}
