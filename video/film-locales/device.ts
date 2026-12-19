// Source rectangles use CSS pixels. Camera coordinates use 1920 x 1080 output pixels.
type Box = { x: number, y: number, width: number, height: number }
type TextBox = { x: number, y: number, w: number, h: number, lines: number[][] }
type Plate = {
  src: string, bitmap: HTMLImageElement, width: number, height: number,
  image: Box, scroller: Box, send: Box, status: Box, header: Box, bubble: Box,
  text: TextBox, reply: TextBox
}
declare const scene: {
  dpr: number, frames: Record<'draft' | 'sent' | 'tablet' | 'reply' | 'work', Plate>
}

const fps = 30
const lengthFrames = 240
const transitionStart = 68
const transitionEnd = 160
const canvas = document.querySelector('canvas')!
const ctx = canvas.getContext('2d', { alpha: false })!
const { draft, sent, tablet, reply, work } = scene.frames
const centerX = (plate: Plate) => plate.text.x + plate.text.w / 2
const centerY = (plate: Plate) => plate.text.y + plate.text.h / 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const zoom = (a: number, b: number, t: number) => a * Math.pow(b / a, t)
function ease(n: number, from: number, to: number) {
  const t = Math.max(0, Math.min((n - from) / (to - from), 1))
  return t * t * t * (10 + t * (6 * t - 15))
}

async function loadFrames() {
  await Promise.all(Object.values(scene.frames).map(async plate => {
    plate.bitmap = new Image()
    plate.bitmap.src = plate.src
    await plate.bitmap.decode()
  }))
}



function round(x: number, y: number, w: number, h: number, radius: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
}

// Keep the display orthogonal. The chamfer, sidewall and sliding reflection carry the depth.
// The origin is the top left of the app, not the glass. The status bar and
// gesture inset are outside the app so no title, button or message is occluded.
function device(w:number,h:number,t:number,glint:number,kind='auto',lit=1){
  const fold=kind==='fold', lock=kind==='lock'
  const top=fold?34:mix(44,24,t), bottom=fold?22:mix(27,18,t)
  const rim=fold?9:mix(10,21,t), edge=rim+3.3, radius=fold?24:mix(42,17,t)
  const outerH=h+top+bottom+2*edge
  const light=glint>1e-5?Math.min(glint,1):0
  const metal=ctx.createLinearGradient(-edge,-top-edge,w+edge,h+bottom+edge)
  for(const [stop,color] of [
    [0,'#657891'],[.095,'#ffffff'],[.22,'#9aaac4'],[.39,'#dce5f4'],
    [.58,'#697991'],[.87,'#e9f1ff'],[1,'#566582']
  ] as const)metal.addColorStop(stop,color)
  const outer=()=>round(-edge,-top-edge,w+edge*2,outerH,radius+edge)
  ctx.save()
  ctx.shadowColor=dark?'#0000008c':'#16161640';ctx.shadowBlur=40;ctx.shadowOffsetY=26
  ctx.fillStyle='#1c2537';ctx.translate(0,3.5);outer();ctx.fill();ctx.restore()
  ctx.save()
  outer();ctx.clip()
  ctx.fillStyle=metal;ctx.fillRect(-edge,-top-edge,w+edge*2,outerH)
  if(light>0){
    const y=(1-light)*h
    const grad=ctx.createLinearGradient(0,y-155,0,y+155)
    grad.addColorStop(0,'#ffffff00');grad.addColorStop(.5,'#ffffff');grad.addColorStop(1,'#ffffff00')
    ctx.save()
    ctx.globalAlpha*=light;ctx.fillStyle=grad
    ctx.fillRect(w+rim-1,-top-edge,edge-rim+1,outerH)
    ctx.restore()
  }
  round(-rim,-top-rim,w+rim*2,h+top+bottom+rim*2,radius+rim)
  ctx.fillStyle='#090b10';ctx.fill()
  round(0,-top,w,h+top+bottom,radius)
  ctx.clip()
  ctx.fillStyle=lock?lockOff:appSurface
  ctx.fillRect(0,-top,w,h+top+bottom)
  if(lock){
    ctx.save();ctx.globalAlpha*=lit
    ctx.fillStyle=lockLit;ctx.fillRect(0,-top,w,top)
    ctx.fillStyle=lockLit;ctx.fillRect(0,h,w,bottom);ctx.restore()
  }
  const y=-top/2
  const fg=lock||dark?'#fff':'#151922'
  ctx.save()
  ctx.globalAlpha*=lit
  ctx.fillStyle=fg;ctx.font='650 14px FilmGeist, sans-serif'
  ctx.textBaseline='middle';ctx.textAlign='left'
  if(!lock)ctx.fillText('10:24',mix(38,23,t),y+1)
  const x=w-mix(99,91,t)
  for(let i=0;i<4;i++){
    const r=4+i*2.35
    round(x+i*4.6,y+5-r,3.4,r,.9);ctx.fill()
  }
  ctx.strokeStyle=fg;ctx.lineWidth=1.8;ctx.lineCap='round'
  for(const r of [2,5.5,9]){
    ctx.beginPath();ctx.arc(x+30,y+4,r,Math.PI*1.26,Math.PI*1.74);ctx.stroke()
  }
  ctx.lineWidth=1
  round(x+43,y-5.2,20,10.4,2.4);ctx.stroke()
  round(x+44.7,y-3.5,15,7,1.1);ctx.fill()
  round(x+64,y-2,1.5,4,.7);ctx.fill()
  round(w/2-62,h+bottom*.45,124,4.5,2.25);ctx.fill()
  ctx.restore()
  ctx.restore()
  // A single lens follows the top edge onto the tablet bezel.
  const cx=fold?Math.min(w/2+12,w-120):w/2
  const cy=fold?y:mix(y,-top-rim/2,t)
  const bar=fold?12:mix(89,9,t)
  const bh=fold?12:mix(25,9,t)
  round(cx-bar/2,cy-bh/2,bar,bh,bh/2)
  ctx.fillStyle='#06070b';ctx.fill()
  ctx.beginPath();ctx.arc(cx+(bar-bh)*.92/2,cy,3.25,0,Math.PI*2)
  ctx.fillStyle='#202c44';ctx.fill()
  round(0,-top,w,h+top+bottom,radius)
  ctx.clip()
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
  if(!lock){ctx.fillStyle=appSurface;ctx.fillRect(0,0,w,h)}
}

function crop(plate: Plate, source: Box, x = source.x, y = source.y,
              w = source.width, h = source.height) {
  const d = scene.dpr
  ctx.drawImage(plate.bitmap, source.x * d, source.y * d, source.width * d,
    source.height * d, x, y, w, h)
}

function screen(plate: Plate) {
  paint(plate)
}


function phone(n: number) {
  const approach = ease(n, 0, 36)
  const focus = ease(n, 57, 87)
  const scale = zoom(zoom(1.93, 2.36, approach), 3.58, focus)
  const x = mix(draft.width / 2, centerX(sent), focus)
  const y = mix(mix(draft.height / 2 - 8.5, draft.height - 220, approach), centerY(sent), focus)
  ctx.translate(960, 540 + 40 * focus)
  ctx.scale(scale, scale)
  ctx.translate(-x, -y)
  device(draft.width, draft.height, 0, 0)
  if (n < 53) {
    screen(draft)
    const press = ease(n, 46, 53)
    if (press > 0) {
      const { x, y, width, height } = draft.send
      ctx.beginPath()
      ctx.arc(x + width / 2, y + height / 2, 16 + 21 * press, 0, Math.PI * 2)
      ctx.lineWidth = 3
      ctx.strokeStyle = (dark?'rgba(140,183,255,':'rgba(42,97,232,') + (1 - press) + ')'
      ctx.stroke()
    }
    return
  }
  if (n >= 67) {
    screen(sent)
    return
  }
  // The app clears the composer and reflows the previous reply on submission.
  screen(sent)
  const offset = draft.image.y - sent.image.y
  const scroll = ease(n, 53, 66)
  const bottom = draft.image.y + draft.image.height + 6
  const top = draft.scroller.y + 1
  ctx.beginPath()
  ctx.rect(0, top, draft.width, sent.scroller.height - 2)
  ctx.clip()
  ctx.fillStyle=appSurface
  ctx.fillRect(0, top, draft.width, sent.scroller.height)
  crop(draft, { x: 0, y: top, width: draft.width, height: bottom - top }, 0, top - offset * scroll)
  ctx.globalAlpha = ease(n, 54, 62)
  const messageY = sent.header.y - 4
  crop(sent, { x: 0, y: messageY, width: sent.width, height: 192 },
    0, messageY + (1 - scroll) * (offset + 24))
}

function handoff(n: number) {
  const t = ease(n, 94, 121)
  const x = mix(centerX(sent), centerX(tablet), t)
  const y = mix(centerY(sent), centerY(tablet), t)
  ctx.translate(960, 580)
  ctx.scale(3.58, 3.58)
  ctx.translate(-x, -y)
  device(mix(sent.width, tablet.width, t), mix(sent.height, tablet.height, t),
    t, Math.sin(Math.PI * t))
  // Resize the common layout image outwards from its trailing edge.
  const art = sent.image
  crop(tablet, tablet.image, mix(art.x, tablet.image.x, t), mix(art.y, tablet.image.y, t),
    mix(art.width, tablet.image.width, t), mix(art.height, tablet.image.height, t))
  const status = t < .85 ? sent : tablet
  crop(status, status.status, mix(sent.status.x, tablet.status.x, t),
    mix(sent.status.y, tablet.status.y, t))
  // One source for every frame of the hold. Its transform never changes.
  ctx.setTransform(3.58, 0, 0, 3.58, 960 - centerX(sent) * 3.58, 580 - centerY(sent) * 3.58)
  const top = sent.header.y - 4
  crop(sent, { x: 0, y: top, width: sent.width - 6, height: sent.status.y - top - 4 })
}

function tabletScene(n: number) {
  const reveal = ease(n, 124, 162)
  const answer = ease(n, 155, 167)
  const action = ease(n, 192, 204)
  // Keep the tablet still as the conversation scrolls and the command starts.
  const scale = zoom(3.58, 1.07, reveal)
  const x = mix(centerX(tablet), tablet.width / 2, reveal)
  const y = mix(centerY(tablet), tablet.height / 2, reveal)
  ctx.translate(mix(960,1267,reveal), mix(580, 540, reveal))
  ctx.scale(scale, scale)
  ctx.translate(-x, -y)
  device(tablet.width, tablet.height, 1, 0)
  if (n <= 155 || n >= 204) {
    screen(n <= 155 ? tablet : work)
    return
  }
  const state = action > 0 ? work : reply
  screen(state)
  const list = tablet.scroller
  const dy = (centerY(reply) - centerY(tablet)) * answer + (centerY(work) - centerY(reply)) * action
  ctx.beginPath()
  ctx.rect(list.x + 6, list.y + 1, list.width - 6, tablet.status.y - list.y - 2)
  ctx.clip()
  ctx.fillStyle=appSurface
  ctx.fillRect(list.x, list.y, list.width, list.height)
  const oldEnd = tablet.bubble.y + tablet.bubble.height + 4
  crop(tablet, { ...list, height: oldEnd - list.y }, list.x, list.y + dy)
  const nextY = oldEnd + centerY(work) - centerY(tablet)
  const replyEnd = work.reply.y + work.reply.h + 5
  ctx.globalAlpha = answer
  crop(work, { x: list.x, y: nextY, width: list.width, height: replyEnd - nextY },
    list.x, oldEnd + dy)
  ctx.globalAlpha = action
  crop(work, { x: list.x, y: replyEnd, width: list.width, height: work.status.y - replyEnd },
    list.x, replyEnd + (1 - action) * 22)
}
