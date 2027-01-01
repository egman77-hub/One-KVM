import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import i18n from './i18n'
import { setSessionExpiredHandler } from './api/request'
import { handleSessionExpired } from './lib/sessionExpired'
import './style.css'
import './styles/console.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(i18n)

// Any API call that reports a dead session sends the user to the login page.
setSessionExpiredHandler(() => handleSessionExpired())

app.mount('#app')
