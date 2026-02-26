import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import './styles/tailwind.css'
import './styles/themes/default.css'
import './styles/themes/dark.css'

const app = createApp(App)

app.use(createPinia())

app.mount('#app')
