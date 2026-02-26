import type { Character } from '@/domain/battle/types'

import { createDefaultParticipants as createDefaultParticipantsFromRegistry } from '../registry'

export {
  BUILTIN_ALLY_CHARACTER_TEMPLATES,
  BUILTIN_ENEMY_CHARACTER_TEMPLATES,
} from './builtinCharacterTemplates'

export function createDefaultParticipants(): Character[] {
  return createDefaultParticipantsFromRegistry()
}
