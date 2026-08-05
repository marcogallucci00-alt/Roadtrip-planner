import { mount } from 'svelte'
import '@fontsource-variable/archivo/wght.css'
import 'leaflet/dist/leaflet.css'
import './app.css'
import App from './App.svelte'

const app = mount(App, {
  target: document.getElementById('app'),
})

export default app
