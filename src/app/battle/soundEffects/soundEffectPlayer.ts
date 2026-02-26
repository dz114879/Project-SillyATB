import { resolveSoundEffect } from '@/data/assets/soundEffectAssets'
import {
  SOUND_EFFECT_KEYS,
  type SoundEffectKey,
} from '@/domain/battle/types'

export interface PlaySoundEffectOptions {
  volume?: number
  playbackRate?: number
}

const MIN_PLAYBACK_RATE = 0.25
const MAX_PLAYBACK_RATE = 4

const soundEffectBuffers = new Map<SoundEffectKey, AudioBuffer>()
const soundEffectBufferPromises = new Map<SoundEffectKey, Promise<AudioBuffer | null>>()
const activeSoundNodes = new Map<AudioBufferSourceNode, GainNode>()

let sharedAudioContext: AudioContext | null = null
let hasWarnedAudioContextUnavailable = false

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function warnMissingSoundEffect(key: SoundEffectKey): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[soundEffectPlayer] 未找到音效资源 key="${key}"，已跳过播放。`)
}

function warnSoundEffectPlayFailed(key: SoundEffectKey, error: unknown): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[soundEffectPlayer] 音效播放失败 key="${key}"。`, error)
}

function warnAudioContextUnavailable(): void {
  if (hasWarnedAudioContextUnavailable || !import.meta.env.DEV) {
    return
  }

  hasWarnedAudioContextUnavailable = true
  console.warn('[soundEffectPlayer] 当前环境不支持 AudioContext，已跳过音效播放。')
}

function resolveAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null
  }

  if (typeof AudioContext !== 'undefined') {
    return AudioContext
  }

  const extendedWindow = window as Window & {
    webkitAudioContext?: typeof AudioContext
  }

  return extendedWindow.webkitAudioContext ?? null
}

function getAudioContext(): AudioContext | null {
  if (sharedAudioContext?.state === 'closed') {
    sharedAudioContext = null
  }

  if (sharedAudioContext) {
    return sharedAudioContext
  }

  const AudioContextConstructor = resolveAudioContextConstructor()

  if (!AudioContextConstructor) {
    warnAudioContextUnavailable()
    return null
  }

  sharedAudioContext = new AudioContextConstructor()

  return sharedAudioContext
}

async function ensureAudioContextRunning(context: AudioContext): Promise<void> {
  if (context.state === 'suspended') {
    await context.resume()
  }
}

async function loadSoundEffectBuffer(key: SoundEffectKey): Promise<AudioBuffer | null> {
  const cachedBuffer = soundEffectBuffers.get(key)

  if (cachedBuffer) {
    return cachedBuffer
  }

  const existingPromise = soundEffectBufferPromises.get(key)

  if (existingPromise) {
    return existingPromise
  }

  const loader = (async () => {
    const assetUrl = resolveSoundEffect(key)

    if (!assetUrl) {
      warnMissingSoundEffect(key)
      return null
    }

    const context = getAudioContext()

    if (!context) {
      return null
    }

    try {
      const response = await fetch(assetUrl)

      if (!response.ok) {
        throw new Error(`fetch_failed_${response.status}`)
      }

      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await context.decodeAudioData(arrayBuffer.slice(0))

      soundEffectBuffers.set(key, audioBuffer)

      return audioBuffer
    }
    catch (error) {
      warnSoundEffectPlayFailed(key, error)
      return null
    }
  })()

  soundEffectBufferPromises.set(key, loader)

  loader.finally(() => {
    if (soundEffectBufferPromises.get(key) === loader) {
      soundEffectBufferPromises.delete(key)
    }
  })

  return loader
}

export function preloadSoundEffects(keys: readonly SoundEffectKey[] = SOUND_EFFECT_KEYS): void {
  if (!getAudioContext()) {
    return
  }

  keys.forEach((key) => {
    void loadSoundEffectBuffer(key)
  })
}

export function playSoundEffect(key: SoundEffectKey, options: PlaySoundEffectOptions = {}): void {
  const context = getAudioContext()

  if (!context) {
    return
  }

  void (async () => {
    const buffer = await loadSoundEffectBuffer(key)

    if (!buffer) {
      return
    }

    try {
      await ensureAudioContextRunning(context)
    }
    catch (error) {
      warnSoundEffectPlayFailed(key, error)
      return
    }

    const source = context.createBufferSource()
    const gain = context.createGain()
    const volume = Number.isFinite(options.volume) ? clamp(options.volume as number, 0, 1) : 1
    const playbackRate = Number.isFinite(options.playbackRate)
      ? clamp(options.playbackRate as number, MIN_PLAYBACK_RATE, MAX_PLAYBACK_RATE)
      : 1

    source.buffer = buffer
    source.playbackRate.value = playbackRate
    gain.gain.value = volume

    source.connect(gain)
    gain.connect(context.destination)

    const cleanup = () => {
      activeSoundNodes.delete(source)

      try {
        source.disconnect()
      }
      catch {
        // ignore disconnect errors
      }

      try {
        gain.disconnect()
      }
      catch {
        // ignore disconnect errors
      }
    }

    source.onended = cleanup
    activeSoundNodes.set(source, gain)

    try {
      source.start(0)
    }
    catch (error) {
      warnSoundEffectPlayFailed(key, error)
      cleanup()
    }
  })()
}

export function stopAllActiveSoundEffects(): void {
  activeSoundNodes.forEach((gain, source) => {
    try {
      source.onended = null
    }
    catch {
      // ignore cleanup errors
    }

    try {
      source.stop(0)
    }
    catch {
      // ignore stop errors
    }

    try {
      source.disconnect()
    }
    catch {
      // ignore disconnect errors
    }

    try {
      gain.disconnect()
    }
    catch {
      // ignore disconnect errors
    }
  })

  activeSoundNodes.clear()
}
