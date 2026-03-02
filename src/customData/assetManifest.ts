import type {
  CharacterId,
  FieldStateId,
  SkillId,
  SoundEffectKey,
  StatusEffectId,
} from '@/domain/battle/types'

export type CharacterAssetManifestKey = CharacterId | `${CharacterId}`

export type StatusEffectIconManifestKey = StatusEffectId | 'default_icon'
export type FieldEffectIconManifestKey = FieldStateId | 'default_icon'
export type SkillIconManifestKey = SkillId | 'default_icon'
export type ArenaBackgroundManifestKey = string

export interface AssetManifest {
  avatars: Partial<Record<CharacterAssetManifestKey, string>>
  portraits: Partial<Record<CharacterAssetManifestKey, string>>
  statusEffectIcons: Partial<Record<StatusEffectIconManifestKey, string>>
  fieldEffectIcons: Partial<Record<FieldEffectIconManifestKey, string>>
  skillIcons: Partial<Record<SkillIconManifestKey, string>>
  arenaBackgroundImages: Partial<Record<ArenaBackgroundManifestKey, string>>
  soundEffects: Partial<Record<SoundEffectKey, string>>
}

export const assetManifest: Readonly<AssetManifest> = Object.freeze({
  avatars: Object.freeze({
    1: 'https://s41.ax1x.com/2026/02/26/pZx0lX6.png',
    2: 'https://s41.ax1x.com/2026/02/26/pZx0Q6x.png',
  }),
  portraits: Object.freeze({}),
  statusEffectIcons: Object.freeze({}),
  fieldEffectIcons: Object.freeze({}),
  skillIcons: Object.freeze({
    demo_custom_apply_field_emerald: 'https://s41.ax1x.com/2026/02/25/pZxN2VJ.png',
    demo_custom_apply_field_crimson: 'https://s41.ax1x.com/2026/02/25/pZxNcb4.png',
  }),
  arenaBackgroundImages: Object.freeze({
    'test-1080p': 'https://s41.ax1x.com/2026/02/27/pZzFKPI.jpg',
  }),
  soundEffects: Object.freeze({
    castStart: 'https://files.catbox.moe/n0swo0.ogg',
    hit: 'https://files.catbox.moe/yr04u9.ogg',
    fullCharge: 'https://files.catbox.moe/5s0i9c.ogg',
  }),
})
