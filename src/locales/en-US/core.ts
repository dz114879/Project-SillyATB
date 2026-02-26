import type { LocaleMessageBundle } from '../_shared/types'

export const enUSCore = {
  app: {
    title: 'ATB Battle Prototype',
    subtitle: 'Configurable UI / Copy / Theme',
  },
  loading: {
    title: 'Preparing battle resources',
    subtitle: 'The battle screen will appear after loading completes',
    progress: '{done} / {total} tasks completed',
    totalDuration: 'Total duration: {ms}ms',
    durationPending: 'Pending',
    durationMs: 'Duration: {ms}ms',
    enterBattleHint: 'Loading is complete. Click the button below to enter the battle screen.',
    enterBattleButton: 'Enter Battle',
    resourceSummary: 'Resources {success}/{total} (timeout {timeout}, failed {failure})',
    warningDetail: 'Warning: {message}',
    fatalErrorHint: 'Critical resource loading failed. Please check console output and refresh.',
    status: {
      pending: 'Pending',
      running: 'Loading',
      success: 'Done',
      warning: 'Warning',
      error: 'Failed',
    },
    tasks: {
      localImages: 'Local image resources',
      remoteImages: 'Remote image resources (manifest)',
      soundEffects: 'Sound effects (local + remote)',
      reservedHint: 'Reserved hint',
      reservedHintDetail: 'Reserved card: hook announcements, events, or onboarding tips here in future iterations.',
    },
  },
  common: {
    yes: 'Yes',
    no: 'No',
    none: 'None',
    unknown: 'Unknown',
  },
} satisfies LocaleMessageBundle
