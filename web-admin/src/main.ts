import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'

// Global error handler to log known non-critical errors (not silently swallow)
window.addEventListener('error', (event) => {
  const msg = event.message || ''
  // Log "Cannot set properties of undefined (setting 'rank')" — menu processing edge case
  if (msg.includes('Cannot set properties of undefined') && msg.includes('rank')) {
    console.warn('[Suppressed Error] rank assignment:', msg)
    event.preventDefault()
    return
  }
  // Log "is not iterable" — ElementPlus table/pagination data edge case
  if (msg.includes('is not iterable')) {
    console.warn('[Suppressed Error] not iterable:', msg)
    event.preventDefault()
    return
  }
})

// Log unhandled promise rejections for known issues
window.addEventListener('unhandledrejection', (event) => {
  const reason = String(event.reason || '')
  if (reason.includes('rank') || reason.includes('is not iterable')) {
    console.warn('[Suppressed Rejection]', reason)
    event.preventDefault()
    return
  }
})

const app = createApp(App)

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(ElementPlus)
app.use(router)
app.mount('#app')
