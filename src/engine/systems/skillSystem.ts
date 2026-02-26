import type { Character, Skill } from '../../domain/battle/types'
import { evaluateFormula } from './formula'

export function readNumericPayload(
  payload: Record<string, unknown> | undefined,
  key: string,
  fallback: number,
): number {
  const value = payload?.[key]

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }

  return value
}

export function readStringPayload(
  payload: Record<string, unknown> | undefined,
  key: string,
): string | null {
  const value = payload?.[key]

  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

interface FormulaResolutionResult {
  multiplier: number
  fallback: boolean
  error?: string
}

export interface DamageCalculationInput {
  attacker: Character
  defender: Character
  basePower: number
  scalingFormula?: string
  outgoingMultiplier: number
  incomingMultiplier: number
}

export interface HealCalculationInput {
  healer: Character
  target: Character
  basePower: number
  scalingFormula?: string
  outgoingMultiplier: number
  incomingMultiplier: number
}

export interface StagedCalculationResult {
  base: number
  m1: number
  m2: number
  red: number
  m4: number
  v1: number
  v2: number
  v3: number
  v4: number
  final: number
  formulaFallback: boolean
  formulaError?: string
}

function readCharacterFormulaValue(character: Character, stat: string): number | undefined {
  if (stat === 'HP' || stat === 'MP') {
    return character[stat]
  }

  const computedStats = character.computedStats as unknown as Record<string, unknown>

  if (Object.prototype.hasOwnProperty.call(computedStats, stat)) {
    const value = computedStats[stat]

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value
    }
  }

  return undefined
}

function resolveFormulaMultiplier(
  scalingFormula: string | undefined,
  caster: Character,
  target: Character,
): FormulaResolutionResult {
  if (!scalingFormula || scalingFormula.trim().length === 0) {
    return {
      multiplier: 1,
      fallback: false,
    }
  }

  try {
    const multiplier = evaluateFormula(scalingFormula, (name) => {
      const [scope, stat, ...extra] = name.split('.')

      if (extra.length > 0 || !stat) {
        return undefined
      }

      if (scope === 'caster') {
        return readCharacterFormulaValue(caster, stat)
      }

      if (scope === 'target') {
        return readCharacterFormulaValue(target, stat)
      }

      return undefined
    })

    if (!Number.isFinite(multiplier)) {
      throw new Error('公式结果不是有限数值。')
    }

    return {
      multiplier,
      fallback: false,
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : '未知错误'

    return {
      multiplier: 1,
      fallback: true,
      error: detail,
    }
  }
}

function sanitizeMultiplier(value: number): number {
  if (!Number.isFinite(value)) {
    return 1
  }

  return value
}

export function calcDamageV2(input: DamageCalculationInput): StagedCalculationResult {
  const base = Math.max(0, input.basePower)
  const formulaResolution = resolveFormulaMultiplier(input.scalingFormula, input.attacker, input.defender)
  const m1 = formulaResolution.multiplier
  const m2 = sanitizeMultiplier(input.outgoingMultiplier)
  const defenseEfficiency = Math.max(0, input.defender.computedStats.defenseEfficiency)
  const red = Math.max(0, input.defender.computedStats.DEF * defenseEfficiency)
  const m4 = sanitizeMultiplier(input.incomingMultiplier)

  const v1 = base * m1
  const v2 = v1 * m2
  const v3 = Math.max(0, v2 - red)
  const v4 = v3 * m4
  const final = Math.max(0, Math.round(v4))

  return {
    base,
    m1,
    m2,
    red,
    m4,
    v1,
    v2,
    v3,
    v4,
    final,
    formulaFallback: formulaResolution.fallback,
    formulaError: formulaResolution.error,
  }
}

export function calcHealV2(input: HealCalculationInput): StagedCalculationResult {
  const base = Math.max(0, input.basePower)
  const formulaResolution = resolveFormulaMultiplier(input.scalingFormula, input.healer, input.target)
  const m1 = formulaResolution.multiplier
  const m2 = sanitizeMultiplier(input.outgoingMultiplier)
  const m4 = sanitizeMultiplier(input.incomingMultiplier)

  const v1 = base * m1
  const v2 = v1 * m2
  const v3 = v2
  const v4 = v3 * m4
  const final = Math.max(0, Math.round(v4))

  return {
    base,
    m1,
    m2,
    red: 0,
    m4,
    v1,
    v2,
    v3,
    v4,
    final,
    formulaFallback: formulaResolution.fallback,
    formulaError: formulaResolution.error,
  }
}

export function calcDamage(attacker: Character, defender: Character, power: number): number {
  return calcDamageV2({
    attacker,
    defender,
    basePower: power,
    outgoingMultiplier: 1,
    incomingMultiplier: 1,
  }).final
}

export function applyRecoveryAndCooldown(caster: Character, skill: Skill): void {
  if (skill.cooldownTick > 0) {
    caster.cooldownMap[skill.id] = skill.cooldownTick
  } else {
    delete caster.cooldownMap[skill.id]
  }

  caster.actionGauge = 0
  caster.castGauge = 0

  if (skill.recoveryTick > 0) {
    caster.chargeState = 'executing'
    caster.recoveryRemainingTick = skill.recoveryTick
    return
  }

  caster.chargeState = 'charging'
  caster.recoveryRemainingTick = 0
  caster.currentCommand = null
}

export function resolveDefaultTargetIds(participants: Character[], caster: Character, skill: Skill): number[] {
  if (skill.targetType === 'none') {
    return []
  }

  if (skill.targetType === 'self') {
    return [caster.id]
  }

  if (skill.targetType === 'singleEnemy') {
    const enemy = participants.find((participant) => participant.role !== caster.role && !participant.isDefeated)
    return enemy ? [enemy.id] : []
  }

  if (skill.targetType === 'singleAlly') {
    const ally = participants.find((participant) => participant.role === caster.role && !participant.isDefeated)
    return ally ? [ally.id] : []
  }

  if (skill.targetType === 'allEnemies') {
    return participants
      .filter((participant) => participant.role !== caster.role && !participant.isDefeated)
      .map((participant) => participant.id)
  }

  if (skill.targetType === 'allAllies') {
    return participants
      .filter((participant) => participant.role === caster.role && !participant.isDefeated)
      .map((participant) => participant.id)
  }

  return []
}
