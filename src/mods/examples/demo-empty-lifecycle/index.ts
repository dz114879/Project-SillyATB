import {
  MOD_RUNTIME_API_VERSION,
  type AtbMod,
} from '@/mods/runtime/types'

const demoEmptyLifecycleMod: AtbMod = {
  manifest: {
    id: 'demo.empty-lifecycle',
    version: '0.1.0',
    apiVersion: MOD_RUNTIME_API_VERSION,
    order: 0,
  },
  setup(context) {
    context.log('info', 'setup called')

    return () => {
      context.log('info', 'teardown called')
    }
  },
}

export default demoEmptyLifecycleMod
