export const rate = 48000
export const tau = 2 * Math.PI
export const hz = midi => 440 * 2 ** ((midi - 69) / 12)
export const ramp = t => Math.max(0, Math.min(1, t))
