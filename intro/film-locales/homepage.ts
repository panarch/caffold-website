declare const artFont: string
declare const words: Record<string,string>
declare const darkArt:boolean
declare const brand: HTMLImageElement
// The fictional website is shared by the chat attachments and the resizing viewport.
// All coordinates are in CSS pixels. The film never opens a real website.
function homepage(c: CanvasRenderingContext2D, w: number, variant = 'original', slide?: number) {
  const ink = darkArt?'#ededed':'#141931'
  const rtl=document.documentElement.lang==='ar'
  const englishLight=document.documentElement.lang==='en'&&!darkArt
  c.direction=rtl?'rtl':'ltr'
  const tiny = variant !== 'original'
  const compact = w < 650
  const left = compact ? 25 : 54
  const center = w / 2
  const width = w - 2 * left
  c.save()
  c.fillStyle = darkArt?'#1b1b1b':'#fff'
  c.fillRect(0, 0, w, 1000)
  c.fillStyle = ink
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  c.font = 'bold 21px ' + artFont
  c.fillText('Caffold', left + 31, 33)
  c.drawImage(brand,left-4,14,34,34)
  c.fillStyle = ink
  if (compact) {
    for (let i = 0; i < 2; i++) c.fillRect(w - left - 22, 29 + i * 7, 22, 2)
  } else {
    c.font = '16px ' + artFont
    c.textAlign = 'right'
    c.fillText(words.Docs+'        '+words['Release notes']+'        GitHub', w - left, 33)
  }
  c.textAlign = 'center'
  let y = tiny ? 71 : 85
  function paragraph(text: string, size: number, step: number, bold: boolean) {
    c.fillStyle = bold ? ink : darkArt?'#bdbdbd':'#49536f'
    c.font = (bold ? 'bold ' : '') + size + 'px ' + artFont
    let line = ''
    const joiner=/^zh|^ja/.test(document.documentElement.lang)?'':' '
    for (const word of text.split(joiner)) {
      if (line && c.measureText(line + joiner + word).width > width) {
        c.fillText(line, center, y + step / 2,width)
        line = ''
        y += step
      }
      line = line ? line + joiner + word : word
    }
    c.fillText(line, center, y + step / 2,width)
    y += step
  }
  const compactTitle = englishLight ? 39 : 34
  paragraph(words['A home for your agents.'], tiny ? compactTitle : 48, tiny ? 42 : 52, true)
  y += tiny ? 12 : 16
  const intro = words.introCopy
  if (variant !== 'B') {
    paragraph(variant === 'A' ? words['Work together from anywhere.'] : intro, tiny ? 21 : 25, tiny ? 28 : 33, false)
    y += tiny ? 14 : 24
  }
  const videoWidth = Math.min(width, 730)
  const videoHeight = tiny ? 187 : 260
  const top = slide ?? y
  const play = tiny ? 34 : 42
  c.save()
  c.translate(center, top + videoHeight / 2)
  c.beginPath()
  c.roundRect(-videoWidth/2, -videoHeight/2, videoWidth, videoHeight, 18)
  c.clip()
  const night = c.createLinearGradient(-200,-110,130,150)
  night.addColorStop(0,'#121360')
  night.addColorStop(.5,'#544cf2')
  night.addColorStop(1,'#ff947d')
  c.fillStyle = night
  c.fillRect(-380,-150,760,300)
  // A fan of luminous folds, anchored to the play triangle at every width.
  for (let side = 0; side < 2; side++) {
    c.save()
    c.rotate(Math.PI * side)
    for (let i = 0; i < 13; i++) {
      c.rotate(.057)
      const gradient = c.createLinearGradient(5, -95, 130, 175)
      gradient.addColorStop(0,side ? '#faa0ae' : '#81edff')
      gradient.addColorStop(.24,side ? '#e8508f' : '#4585fe')
      gradient.addColorStop(.79,side ? '#4925a6' : '#2138cb')
      gradient.addColorStop(1,'#130c57')
      c.fillStyle = gradient
      c.beginPath()
      c.moveTo(-235,230)
      c.bezierCurveTo(65, 195 - i * 8, 35 + 7*i, -275, 443, -225 + 13*i)
      c.lineTo(480,330)
      c.closePath()
      c.fill()
    }
    c.restore()
  }
  c.fillStyle = 'white'
  c.shadowColor = '#1b145a66'
  c.shadowBlur = 16
  c.beginPath()
  c.arc(0, 0, play, 0, Math.PI * 2)
  c.fill()
  c.shadowBlur = 0
  c.fillStyle = '#141931'
  c.beginPath()
  c.moveTo(-.23 * play, -.4 * play)
  c.lineTo(.43 * play, 0)
  c.lineTo(-.23 * play, .4 * play)
  c.fill()
  c.restore()
  if (variant === 'B') {
    y = top + videoHeight + 18
    paragraph(intro, englishLight ? 21 : 19, englishLight ? 28 : 26, false)
  }
  c.restore()
  return { top, playY: top + videoHeight / 2, radius: play, end: y }
}

function layouts(c: CanvasRenderingContext2D) {
  c.fillStyle = darkArt?'#323232':'#e5ebfb'
  c.fillRect(0,0,720,355)
  for (const [i,letter] of ['A','B'].entries()) {
    c.save()
    c.translate(42 + i * 338, 17)
    c.fillStyle = darkArt?'#f1f1f1':'#223469'
    c.font = 'bold 31px ' + artFont
    c.textAlign = 'left'
    c.fillText(letter,0,34)
    c.translate(44,0)
    c.scale(.56,.56)
    c.beginPath()
    c.roundRect(0,0,390,575,18)
    c.clip()
    homepage(c,390,letter)
    c.restore()
  }
}
