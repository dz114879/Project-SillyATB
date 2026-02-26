import {
  computed,
  ref,
  watch,
  type Ref,
} from 'vue'

import { TRANSPARENT_AVATAR_PLACEHOLDER } from '@/data/assets/avatarAssets'
import { resolveArenaBackgroundImage } from '@/data/assets/arenaBackgroundAssets'
import type { Character } from '@/domain/battle/types'

interface UseArenaAssetFallbacksOptions {
  allyParticipant: Ref<Character | null>
  enemyParticipant: Ref<Character | null>
  arenaBackgroundId: Ref<string>
}

function useResettableFailureFlag(source: Ref<string | null>): Ref<boolean> {
  const failed = ref(false)

  watch(source, () => {
    failed.value = false
  })

  return failed
}

export function useArenaAssetFallbacks(options: UseArenaAssetFallbacksOptions) {
  const allyPortraitSource = computed(() => options.allyParticipant.value?.assets.portrait ?? null)
  const enemyPortraitSource = computed(() => options.enemyParticipant.value?.assets.portrait ?? null)

  const allyAvatarSource = computed(() => options.allyParticipant.value?.assets.avatar ?? null)
  const enemyAvatarSource = computed(() => options.enemyParticipant.value?.assets.avatar ?? null)

  const allyPortraitLoadFailed = useResettableFailureFlag(allyPortraitSource)
  const enemyPortraitLoadFailed = useResettableFailureFlag(enemyPortraitSource)
  const allyAvatarLoadFailed = useResettableFailureFlag(allyAvatarSource)
  const enemyAvatarLoadFailed = useResettableFailureFlag(enemyAvatarSource)

  const arenaBackgroundLoadFailed = ref(false)
  watch(options.arenaBackgroundId, () => {
    arenaBackgroundLoadFailed.value = false
  })

  const failedStatusIconUrls = ref(new Set<string>())

  const arenaBackgroundSource = computed(() => {
    if (options.arenaBackgroundId.value === 'none') {
      return null
    }

    return resolveArenaBackgroundImage(options.arenaBackgroundId.value)
  })

  const allyPortrait = computed(() => {
    if (allyPortraitLoadFailed.value) {
      return null
    }

    return allyPortraitSource.value
  })

  const enemyPortrait = computed(() => {
    if (enemyPortraitLoadFailed.value) {
      return null
    }

    return enemyPortraitSource.value
  })

  const allyAvatar = computed(() => {
    if (allyAvatarLoadFailed.value || !allyAvatarSource.value) {
      return TRANSPARENT_AVATAR_PLACEHOLDER
    }

    return allyAvatarSource.value
  })

  const enemyAvatar = computed(() => {
    if (enemyAvatarLoadFailed.value || !enemyAvatarSource.value) {
      return TRANSPARENT_AVATAR_PLACEHOLDER
    }

    return enemyAvatarSource.value
  })

  const hasAllyAvatar = computed(() => {
    return Boolean(allyAvatarSource.value) && !allyAvatarLoadFailed.value
  })

  const hasEnemyAvatar = computed(() => {
    return Boolean(enemyAvatarSource.value) && !enemyAvatarLoadFailed.value
  })

  const arenaBackgroundSrc = computed(() => {
    if (!arenaBackgroundSource.value) {
      return null
    }

    if (arenaBackgroundLoadFailed.value) {
      return TRANSPARENT_AVATAR_PLACEHOLDER
    }

    return arenaBackgroundSource.value
  })

  function handlePortraitError(role: 'ally' | 'enemy'): void {
    if (role === 'ally') {
      allyPortraitLoadFailed.value = true
      return
    }

    enemyPortraitLoadFailed.value = true
  }

  function handleAvatarError(role: 'ally' | 'enemy'): void {
    if (role === 'ally') {
      allyAvatarLoadFailed.value = true
      return
    }

    enemyAvatarLoadFailed.value = true
  }

  function handleArenaBackgroundError(): void {
    arenaBackgroundLoadFailed.value = true
  }

  function handleStatusIconError(iconUrl: string | null): void {
    if (!iconUrl) {
      return
    }

    failedStatusIconUrls.value.add(iconUrl)
  }

  function isStatusIconUrlFailed(iconUrl: string): boolean {
    return failedStatusIconUrls.value.has(iconUrl)
  }

  return {
    allyPortrait,
    enemyPortrait,
    allyAvatar,
    enemyAvatar,
    hasAllyAvatar,
    hasEnemyAvatar,
    arenaBackgroundSrc,
    handlePortraitError,
    handleAvatarError,
    handleArenaBackgroundError,
    handleStatusIconError,
    isStatusIconUrlFailed,
  }
}
