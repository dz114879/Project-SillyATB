import {
  MOD_RUNTIME_API_VERSION,
  type AtbMod,
} from '@/mods/runtime/types'
import type { AttackOutcomeRule } from '@/mods/runtime/registry/attackOutcomeRuleRegistry'

import { DODGE_AND_CRIT_SETTING_IDS } from './settings'

const DODGE_AND_CRIT_RULE_ID = 'dodgeAndCrit.hit-agi'

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max)
}

const resolveBooleanSetting = (value: unknown, fallback: boolean): boolean => {
  return typeof value === 'boolean' ? value : fallback
}

const resolveNumberSetting = (value: unknown, fallback: number): number => {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

const attackOutcomeRule: AttackOutcomeRule = (payload) => {
  const {
    event,
    skill,
    effect,
    attacker,
    target,
    hitRateBonus,
    forceHit,
    getSettingValue,
  } = payload

  if (!event.skillId || !skill || !effect || effect.type !== 'damage') {
    return null
  }

  if (event.payload?.isReflected === true) {
    return null
  }

  if (event.targetIds.length !== 1) {
    return null
  }

  if (skill.targetType !== 'singleEnemy') {
    return null
  }

  const allowCritical = resolveBooleanSetting(
    getSettingValue(DODGE_AND_CRIT_SETTING_IDS.allowCritical),
    true,
  )
  const allowEvade = resolveBooleanSetting(
    getSettingValue(DODGE_AND_CRIT_SETTING_IDS.allowEvade),
    true,
  )
  const criticalDamageMultiplier = clamp(
    resolveNumberSetting(
      getSettingValue(DODGE_AND_CRIT_SETTING_IDS.criticalDamageMultiplier),
      2,
    ),
    1,
    5,
  )
  const attackerHit = Number.isFinite(attacker.computedStats.HIT)
    ? attacker.computedStats.HIT
    : 0
  const targetAgi = Number.isFinite(target.computedStats.AGI)
    ? target.computedStats.AGI
    : 0
  const safeHitRateBonus = typeof hitRateBonus === 'number' && Number.isFinite(hitRateBonus)
    ? hitRateBonus
    : 0
  const diff = attackerHit + safeHitRateBonus - targetAgi
  const criticalChance = diff > 0 ? clamp(diff / 100, 0, 1) : 0
  const evadeChance = diff < 0 ? clamp(-diff / 100, 0, 1) : 0

  const metadataBase = {
    diff,
    hitRateBonus: safeHitRateBonus,
    attackerHit,
    targetAgi,
    criticalChance,
    evadeChance,
    allowCritical,
    allowEvade,
    criticalDamageMultiplier,
  }

  if (forceHit === true) {
    return {
      metadata: {
        ...metadataBase,
        forceHit: true,
      },
    }
  }

  if (diff < 0 && allowEvade) {
    const roll = Math.random()

    if (roll < evadeChance) {
      return {
        evaded: true,
        metadata: {
          ...metadataBase,
          roll,
        },
      }
    }
  }

  if (diff > 0 && allowCritical) {
    const roll = Math.random()

    if (roll < criticalChance) {
      return {
        critical: true,
        outgoingMultiplier: criticalDamageMultiplier,
        metadata: {
          ...metadataBase,
          roll,
        },
      }
    }
  }

  return {
    metadata: metadataBase,
  }
}

const dodgeAndCritMod: AtbMod = {
  manifest: {
    id: 'mod.dodgeAndCrit',
    version: '0.1.0',
    apiVersion: MOD_RUNTIME_API_VERSION,
    order: 50,
    name: '闪避与暴击系统（HIT/AGI）',
    description: '根据 HIT/AGI 差值为单体伤害判定暴击或闪避。',
  },
  setup(context) {
    context.registerAttackOutcomeRule(DODGE_AND_CRIT_RULE_ID, attackOutcomeRule)
    context.log('info', `已注册 attack outcome rule: ${DODGE_AND_CRIT_RULE_ID}`)

    return () => {
      context.log('info', `已卸载 attack outcome rule: ${DODGE_AND_CRIT_RULE_ID}`)
    }
  },
}

export default dodgeAndCritMod
