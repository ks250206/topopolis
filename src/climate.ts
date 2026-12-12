import { smooth } from './valley.ts'
import { radius } from './ring.ts'

export const weatherNames = ['自動', '晴れ', '霧', '雨']
export const daySeconds = 720
// Rain bands move along the tube and around the wall independently of the observer.
export class Climate {
  hour = 10.5
  running = true
  weather = 0
  elapsed = 0
  rain = 0
  mist = 0
  dusk = 0
  night = 0
  get clock() {
    const m = Math.floor(this.hour * 60)
    return String(Math.floor(m / 60)).padStart(2, '0') + ' : ' + String(m % 60).padStart(2, '0')
  }
  get description() {
    return this.rain > 0.32 ? '雨' : this.mist > 0.41 ? '霧' : this.rain > 0.08 ? '小雨' : '晴れ'
  }
  advance(dt: number, x: number, z: number) {
    this.elapsed += dt
    if (this.running) this.hour = (this.hour + (dt * 24) / daySeconds) % 24
    const h = Math.abs(this.hour - 12)
    this.night = smooth((h - 6) / 1.69)
    this.dusk = smooth((h - 4) / 2) * (1 - this.night)
    const band =
      Math.sin(x / radius - 0.018 * this.elapsed + z * 0.005) +
      0.65 * Math.cos(z * 0.009 + this.elapsed * 0.041 + 2)
    const fog =
      smooth((0.8 - Math.abs(this.hour - 6.3)) / 0.8) * 0.65 +
      smooth(1 - Math.abs(z + 3200) / 650) * 0.74
    this.rain = this.weather === 0 ? smooth((band - 0.51) / 1.05) : this.weather === 3 ? 1 : 0
    this.mist =
      this.weather === 0
        ? Math.min(0.95, fog + this.rain * 0.38)
        : this.weather === 2
          ? 1
          : this.rain * 0.36
  }
}
