import meta from './catalogParts/battleSettings.catalog.meta.json'
import uiSettings from './catalogParts/battleSettings.catalog.ui.json'
import infoSettings from './catalogParts/battleSettings.catalog.info.json'
import gameplaySettings from './catalogParts/battleSettings.catalog.gameplay.json'
import hotkeySettings from './catalogParts/battleSettings.catalog.hotkey.json'
import debugSettings from './catalogParts/battleSettings.catalog.debug.json'
import { enabledModSettings } from '@/mods/enabledMods'

const rawCatalog = {
  version: meta.version,
  categories: meta.categories,
  settings: [
    ...uiSettings,
    ...infoSettings,
    ...gameplaySettings,
    ...hotkeySettings,
    ...debugSettings,
    ...enabledModSettings,
  ],
}

export default rawCatalog
