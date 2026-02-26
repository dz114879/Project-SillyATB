import type { ModCommandRule } from '@/mods/runtime/registry/commandRuleRegistry'

export const DEMO_COMMAND_RULE_ID = 'demo.block-cast-when-tagged'
export const DEMO_COMMAND_RULE_BLOCK_TAG = 'demo.command-rule.block-cast'

export const demoBlockCastWhenTaggedRule: ModCommandRule = ({ caster, skill }) => {
  if (!caster || !skill) {
    return true
  }

  const hasBlockingTag = caster.statusEffects.some((statusEffect) => {
    return statusEffect.tags.includes(DEMO_COMMAND_RULE_BLOCK_TAG)
  })

  if (!hasBlockingTag) {
    return true
  }

  return {
    blocked: true,
    reason: `[demo-command-rule] ${caster.name} 带有标签 ${DEMO_COMMAND_RULE_BLOCK_TAG}，禁止施放 ${skill.name}。`,
  }
}
