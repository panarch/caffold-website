import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {inspect} from '../lib/meter.mjs'
import {count, spf, quiet, phone, restart, marks, rows} from './cues.mjs'
import {steps} from './motion.mjs'
import {actions} from './sound.mjs'

const args = process.argv.slice(2)
assert(args.length === 0 || (args.length === 1 && args[0] === '--aac'),
  'Usage: node verify.mjs [--aac]')
const read = file => readFileSync(new URL(file, import.meta.url))

// Pin the master and timing without requiring any earlier renders.
const reference = {
  'flow.m4a': '68f3d68848d7f569eb76f70e83002f08ff59fb40cb08d404365d60742b36ec9e',
  'renders/flow.wav': 'e164c63b9dee354859d907a706ae131cd047da5f465ff0e3bd6c3dab4b1f5aaf',
  'renders/events.csv': '0901084e347063b57e660a5817d1abd912ac51721df8a00de6f6cc91cf71eddf',
  'renders/alert.wav': '0403d24e8c4ded4e41fe04df24b8a3883eb254d66e9c07c9d90fb1a2e52919f2',
}
for (const [file, expected] of Object.entries(reference)) {
  assert.equal(createHash('sha256').update(read(file)).digest('hex'), expected, file)
}

function load(file) {
  const b = read(file)
  const p = b.indexOf('fmt ') + 8
  const d = b.indexOf('data') + 8
  assert.equal(b.readUInt32LE(p + 4), 48000)
  assert.equal(b.readUInt16LE(p + 2), 2)
  assert.equal(b.readUInt16LE(p + 14), 16)
  assert.equal(b.readUInt32LE(d - 4), count * 4)
  return [0, 1].map(ch => Float32Array.from({length: count},
    (_, i) => b.readInt16LE(d + 4 * i + 2 * ch) / 32768))
}

function peak(pair, start, end) {
  let value = 0
  for (const side of pair) {
    for (let i = start * spf; i < end * spf; i++) value = Math.max(value, Math.abs(side[i]))
  }
  return value
}

assert.deepEqual([count, quiet, phone, restart, marks.length], [5616000, 2040, 2091, 2130, 66])
const [master, bed, line, turn, fx, alert] =
  ['flow', 'bed', 'motion', 'transitions', 'actions', 'alert'].map(name => load('renders/' + name + '.wav'))

for (const {sample} of steps) {
  const origin = sample >= restart * spf ? restart * spf : 0
  assert.equal((sample - origin) % 11250, 0)
}
for (const f of [552, 1080, 1776, 2319, 2742, 3086]) assert(peak(turn, f - 2, f + 14) > .01)
// Compare at stem level so the tolerance stays in pre-gain PCM units.
const masterGain = 10 ** (9 / 20)
// At most four stems overlap (the alert plays alone). Each stem and
// the independently rounded master can contribute half a PCM step.
const roundingError = (4 * .5 + .5 / masterGain) / 32768
for (const ch of [0, 1]) {
  for (let i = 0; i < count; i++) {
    const sum = bed[ch][i] + fx[ch][i] + alert[ch][i] + line[ch][i] + turn[ch][i]
    assert(Math.abs(sum - master[ch][i] / masterGain) <= roundingError)
  }
}
for (const part of [bed, fx, line, turn]) assert.equal(peak(part, quiet, restart), 0)
assert.equal(peak(alert, 0, phone), 0)
assert.equal(peak(alert, phone + 30, 3510), 0)
assert.equal(peak(master, quiet, phone), 0)
assert.equal(peak(master, phone + 30, restart), 0)
assert.equal(peak(master, 3509, 3510), 0)
assert(peak(master, restart, restart + 1) > .005)

for (const row of rows) {
  if (['type', 'key', 'question', 'answer', 'push'].includes(row.kind)) {
    assert(marks.some(m => m.f === row.f), 'Missing cue at ' + row.f)
  }
}
for (const f of [8, 151, 158, 165, 172, 179, 186, 193, 465, 909, 1532, 1653, 1970, 2091, 2247, 2962, 3267, 3348]) {
  assert(peak(f === phone ? alert : fx, f, f + 1) > .007, 'Missing onset at ' + f)
}
for (const mark of marks) {
  const bus = mark.kind === 'notify' ? alert : actions([mark], true)
  assert(peak(bus, mark.f, Math.max(mark.f + 6, mark.end)) > .001, 'Missing ' + mark.kind + ' at ' + mark.f)
}

// Six picture frames give each action a 200 ms measurement window.
const leads = marks.filter(m => ['seat', 'print', 'select', 'row', 'key'].includes(m.kind))
assert.equal(leads.length, 47)
for (const {f} of leads) {
  let action = 0, backing = 0
  for (const ch of [0, 1]) {
    for (let i = f * spf; i < (f + 6) * spf; i++) {
      action += fx[ch][i] ** 2
      backing += (bed[ch][i] + line[ch][i] + turn[ch][i]) ** 2
    }
  }
  assert(action > backing, 'Action masked at frame ' + f)
}

function measure(name, pair) {
  const result = inspect(pair)
  console.log(name, result)
  assert(!result.clips && result.peak4x < -1)
  assert(Math.abs(result.lufs - (-19.96)) < .1, name + ' loudness changed')
  assert(Math.abs(result.lufs - result.dualMono) < 1.5)
  assert.equal(peak(pair, quiet + 1, phone - 1), 0)
}
measure('PCM', master)
if (args.includes('--aac')) measure('AAC', load('.cache/decoded.wav'))
console.log('verified', marks.length, 'gestures', count, 'frames/channel')
