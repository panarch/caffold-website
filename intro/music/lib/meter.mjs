import { rate } from './studio.mjs'

// BS.1770 K weighting at 48 kHz. Use 400 ms blocks with 75% overlap,
// absolute gate at -70 LUFS, then a second gate 10 LU below the first pass.
function biquad([b0, b1, b2, a1, a2]) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return x => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

export function integrated(channels) {
  const stride = rate / 10
  const sums = new Float64Array(Math.floor(channels[0].length / stride))
  for (const channel of channels) {
    const shelf = biquad([1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585])
    const rolloff = biquad([1, -2, 1, -1.99004745483398, .99007225036621])
    for (let i = 0; i < sums.length * stride; i++) {
      sums[Math.floor(i / stride)] += rolloff(shelf(channel[i])) ** 2
    }
  }
  const loudness = mean => -.691 + 10 * Math.log10(mean)
  const energy = []
  for (let i = 0; i + 3 < sums.length; i++) {
    const x = (sums[i] + sums[i + 1] + sums[i + 2] + sums[i + 3]) / (stride * 4)
    if (loudness(x) > -70) energy.push(x)
  }
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length
  const gate = mean(energy) * .1
  return loudness(mean(energy.filter(x => x > gate)))
}

// Windowed-sinc interpolation. The 4x peak is an estimate, separate
// from the largest stored sample.
function sinc(x) {
  return x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)
}

export function peak4x(channels) {
  let peak = 0
  for (const phase of [.25, .5, .75]) {
    const weights = Array.from({ length: 24 }, (_, k) => sinc(k - 11 - phase) * sinc((k - 11 - phase) / 12))
    for (const data of channels) {
      for (let i = 11; i < data.length - 12; i++) {
        let value = 0
        for (let k = 0; k < weights.length; k++) value += weights[k] * data[i + k - 11]
        peak = Math.max(peak, Math.abs(data[i]), Math.abs(value))
      }
    }
  }
  return peak
}

export function inspect([left, right]) {
  const mono = new Float32Array(left.length)
  let ll = 0, rr = 0, lr = 0, peak = 0, clips = 0
  for (let i = 0; i < left.length; i++) {
    const l = left[i], r = right[i]
    mono[i] = (l + r) * .5
    ll += l * l
    rr += r * r
    lr += l * r
    peak = Math.max(peak, Math.abs(l), Math.abs(r))
    if (Math.max(Math.abs(l), Math.abs(r)) >= 32767 / 32768) clips++
  }
  return {
    lufs: integrated([left, right]),
    dualMono: integrated([mono, mono]),
    correlation: lr / Math.sqrt(ll * rr),
    samplePeak: 20 * Math.log10(peak),
    peak4x: 20 * Math.log10(peak4x([left, right])),
    clips,
  }
}
