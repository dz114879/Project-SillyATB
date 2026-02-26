import { defineAsyncComponent } from 'vue'

type BattleViewModule = typeof import('@/app/battle/BattleView.vue')

let battleViewImportPromise: Promise<BattleViewModule> | null = null

function loadBattleViewModule(): Promise<BattleViewModule> {
  if (battleViewImportPromise) {
    return battleViewImportPromise
  }

  battleViewImportPromise = import('@/app/battle/BattleView.vue')

  return battleViewImportPromise
}

export const BattleViewAsyncComponent = defineAsyncComponent({
  loader: loadBattleViewModule,
  suspensible: true,
})

export function preloadBattleViewComponent(): Promise<BattleViewModule> {
  return loadBattleViewModule()
}
