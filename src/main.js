import { mount } from 'svelte'
import '@fontsource-variable/archivo/wght.css'
import 'leaflet/dist/leaflet.css'
import './app.css'
import App from './App.svelte'

const app = mount(App, {
  target: document.getElementById('app'),
})

// PWA updates: the service worker installs a new version in the background
// and takes over (skipWaiting + clientsClaim), but the page that is already
// open keeps running the old code until the next launch — on a phone's home
// screen that meant seeing a stale app for a whole extra open/close cycle.
// Reload as soon as a new worker takes control (waiting while a dialog is
// open, so an unsaved form is never wiped), and look for updates every time
// the app returns to the foreground.
if ('serviceWorker' in navigator) {
  // On the very first install the worker also "takes control" — not an update.
  const hadController = !!navigator.serviceWorker.controller
  let reloading = false

  const reloadWhenIdle = () => {
    if (document.querySelector('[role="dialog"]')) {
      setTimeout(reloadWhenIdle, 1500)
      return
    }
    location.reload()
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return
    reloading = true
    reloadWhenIdle()
  })

  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return
    const registration = await navigator.serviceWorker.getRegistration()
    registration?.update().catch(() => {})
  })
}

export default app
