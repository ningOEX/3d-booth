import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './styles/global.css'

// ————————————————————————————————————————————————————
// Console Banner — 3D Booth 标志性输出
// ————————————————————————————————————————————————————
const banner = [
  '%c ____  _____   ____  _____  _____  _____  ____',
  '%c|  _ \\|_   _| |  _ \\| ____|| ____||_   _||  _ \\',
  '%c| |_) | | |   | |_) |  _|  |  _|    | |  | |_) |',
  '%c|  _ <  | |   |  _ <| |___ | |___   | |  |  _ <',
  '%c|_| \\_\\ |_|   |_| \\_\\_____||_____|  |_|  |_| \\_\\',
  '',
  '%c  Real-world 3D Showcase · Powered by Vue 3 + Three.js',
  '',
]
banner.forEach((line, i) => {
  if (i < 5) {
    console.log(line, 'color:#22d3ee;font-weight:600;letter-spacing:2px;')
  } else if (i === 6) {
    console.log(line, 'color:#38bdf8;font-size:12px;letter-spacing:1px;')
  } else {
    console.log(line)
  }
})

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
