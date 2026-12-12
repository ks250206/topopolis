// Generate wind, lapping water, short calls and footsteps locally.
export class Soundscape {
  private ctx?: AudioContext
  private master?: BiquadFilterNode
  private nextMachinery = 0
  private nextRain = 0
  private buffer?: AudioBuffer
  private river?: BiquadFilterNode
  private nextCall = 0
  private nextWave = 0
  enabled = false
  toggle() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      this.master = ctx.createBiquadFilter()
      this.master.type = 'lowpass'
      this.master.connect(ctx.destination)
      const len = ctx.sampleRate * 5
      this.buffer = ctx.createBuffer(1, len, ctx.sampleRate)
      const noise = this.buffer.getChannelData(0)
      for (let i = 0; i < len; i++) noise[i] = Math.random() * 2 - 1
      this.river = this.noise(840, 0.033)
      this.noise(255, 0.19)
    }
    this.enabled = !this.enabled
    if (this.enabled) void this.ctx.resume()
    else void this.ctx.suspend()
  }
  private noise(hz: number, level: number, life = 0) {
    const c = this.ctx!,
      src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain()
    src.buffer = this.buffer!
    src.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = hz
    src.connect(filter).connect(gain).connect(this.master!)
    const t = c.currentTime
    gain.gain.value = level
    if (life) {
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(level, t + life * 0.11)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + life)
    }
    src.start(t, Math.random() * 4)
    if (life) src.stop(t + life)
    return filter
  }
  call(voice: number) {
    if (!this.enabled) return
    const f = 510 + (voice % 5) * 64
    this.tone(f * 0.82, f * 1.28, 0.047, 0, 0.21)
    this.tone(f * 1.5, f * 1.12, 0.035, 0.125, 0.26)
    this.tone(f * 2, f * 1.7, 0.012, 0.17, 0.18)
  }
  step(wood: boolean, wet: boolean) {
    if (!this.enabled) return
    this.noise(wet ? 2300 : wood ? 410 : 1130, wet ? 0.17 : wood ? 0.355 : 0.139, wet ? 0.47 : 0.258)
    this.noise(168, 0.41, 0.175)
    if (wood) this.tone(147, 83, 0.06, 0, 0.128)
  }
  private tone(hz: number, end: number, level: number, delay: number, duration: number) {
    const ctx = this.ctx!,
      src = ctx.createOscillator(),
      g = ctx.createGain()
    src.connect(g).connect(this.master!)
    const t = ctx.currentTime + delay
    src.frequency.setValueAtTime(hz, t)
    src.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(level, t + 0.019)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.start(t)
    src.stop(t + duration)
  }
  update(
    near: number,
    night: boolean,
    cascade: number,
    speed: number,
    rain = 0,
    depth = 0,
    zone = 0,
    trainSpeed = 0,
  ) {
    if (!this.enabled) return
    const t = this.ctx!.currentTime
    if (zone) {
      this.master!.frequency.setTargetAtTime(zone === 3 ? 110 : zone === 2 ? 1150 : 2400, t, 0.15)
      this.river!.frequency.setTargetAtTime(124, t, 0.1)
      if (t > this.nextMachinery) {
        const base = zone === 1 ? 67 + trainSpeed * 1.32 : zone === 2 ? 65 : 49
        this.tone(base, base, 0.034, 0, 1.55)
        this.tone(base * 1.51, base * 1.5, 0.014, 0, 1.55)
        if (zone === 1) this.noise(220 + trainSpeed * 8, 0.07, 1.2)
        this.nextMachinery = t + 0.53
      }
      return
    }
    this.master!.frequency.setTargetAtTime(depth ? 420 : 18500, t, 0.085)
    if (t > this.nextRain && (rain > 0.04 || depth)) {
      if (depth) this.tone(173, 410, 0.036, 0, 0.15)
      else this.noise(6500, rain * 0.083, 1.3)
      this.nextRain = t + (depth ? 0.48 : 0.19)
    }
    this.river!.frequency.setTargetAtTime(
      430 + cascade * 4400 + speed * 72 + near * (720 + 276 * Math.sin(t * 0.92)),
      t,
      0.2,
    )
    if (t > this.nextWave) {
      this.noise(1700, 0.042 * near + 0.004 + cascade * 0.19 + speed * 0.007, 1.6)
      this.nextWave = t + (1 + Math.random() * 1.3) / (1 + speed * 0.16 + cascade * 1.4)
    }
    if (t > this.nextCall && !depth) {
      const f = night ? 3450 : 1750 + Math.random() * 860
      for (let i = 0; i < (night ? 6 : 3); i++)
        this.tone(
          f,
          night ? 3550 : i === 1 ? f * 0.83 : f * 1.47,
          0.014,
          i * (night ? 0.092 : 0.21),
          night ? 0.078 : 0.229,
        )
      this.nextCall = t + 2 + Math.random() * (night ? 2 : 7)
    }
  }
}
