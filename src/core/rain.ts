// Scatter short, damped impacts across the window. Wrap their tails into the
// start of the buffer so the loop has no cut or silent seam.
export function windowRain(ctx: BaseAudioContext) {
  const rate = 24000
  const seconds = 24
  const rain = ctx.createBuffer(2, seconds * rate, rate)
  const left = rain.getChannelData(0)
  const right = rain.getChannelData(1)

  function layer(perSecond: number, level: number, pitch: number, decayMs: number) {
    // Mix a small bank of variations to keep startup cheap on phones.
    const drops = Array.from({ length: 32 }, (_, index) => {
      const size = (index + Math.random()) / 32
      const strength = level * (0.35 + size * size)
      const decay = Math.exp(-1000 / (rate * decayMs * (0.65 + size)))
      const angle = (2 * Math.PI * pitch * (1.45 - size)) / rate
      // A short, soft splash over a falling, hollow tap. Larger drops
      // resonate lower and take longer to fade.
      let envelope = 1,
        attack = 1,
        phase = 0,
        splash = 0
      const drop = new Float32Array(Math.ceil(Math.log(0.002) / Math.log(decay)))
      for (let i = 0; i < drop.length; i++) {
        splash += 0.42 * (Math.random() * 2 - 1 - splash)
        phase += angle * (0.8 + 0.4 * envelope)
        const tap = 0.32 * envelope * Math.sin(phase)
        drop[i] = strength * (1 - attack) * envelope * (splash + tap)
        attack *= 0.94
        envelope *= decay
      }
      return drop
    })
    for (let n = 0; n < perSecond * seconds; n++) {
      const drop = drops[Math.floor(Math.random() * drops.length)]
      const pan = (Math.random() - 0.5) * 0.65
      let j = Math.floor(Math.random() * left.length)
      for (let i = 0; i < drop.length; i++) {
        const sample = drop[i]
        left[j] += sample * (1 - pan)
        right[j] += sample * (1 + pan)
        if (++j === left.length) j = 0
      }
    }
  }
  layer(290, 0.032, 950, 19)
  layer(28, 0.11, 1550, 13)
  layer(4, 0.18, 740, 21)
  return rain
}
