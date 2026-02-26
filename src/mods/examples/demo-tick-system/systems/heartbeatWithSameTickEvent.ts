import type { Character } from '@/domain/battle/types'
import type { ModTickSystem } from '@/mods/runtime/registry/tickSystemRegistry'

export const DEMO_TICK_SYSTEM_ID = 'demo.heartbeat-with-same-tick-event'
export const DEMO_TICK_SYSTEM_TRIGGER_TAG = 'demo.tick-system.enable'

const HEARTBEAT_INTERVAL_TICK = 60
const SAME_TICK_EVENT_INTERVAL_TICK = 180

function findTaggedParticipant(participants: Character[]): Character | null {
  return participants.find((participant) => {
    return participant.statusEffects.some((statusEffect) => {
      return statusEffect.tags.includes(DEMO_TICK_SYSTEM_TRIGGER_TAG)
    })
  }) ?? null
}

export const demoHeartbeatWithSameTickEventSystem: ModTickSystem = (payload) => {
  const taggedParticipant = findTaggedParticipant(payload.participants)

  if (!taggedParticipant) {
    return
  }

  if (payload.currentTick % HEARTBEAT_INTERVAL_TICK === 0) {
    payload.appendSystemLog(
      `[demo-tick-system] tick=${payload.currentTick}，检测到标签 ${DEMO_TICK_SYSTEM_TRIGGER_TAG}，tick system 正常运行。`,
    )
  }

  if (payload.currentTick % SAME_TICK_EVENT_INTERVAL_TICK !== 0) {
    return
  }

  const event = payload.createEvent('MoveStep', taggedParticipant.id, [taggedParticipant.id], undefined, {
    source: 'demo.tick-system',
    note: 'sameTick enqueue demo event',
  })

  payload.enqueueEvent(event)
  payload.appendSystemLog(
    `[demo-tick-system] 已在 tick=${payload.currentTick} 入队 ${event.type}，将于 sameTick 被事件循环消费。`,
  )
}
