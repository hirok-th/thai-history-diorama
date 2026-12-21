// Draw titles before the final fade. Draw captions once after all transforms and fades.
const path = require('node:path')
const fs = require('node:fs')
const {watermark: spec, typography: type} = require('../assets/global-tales.json')
const {subtitles: colors} = require('../assets/korea-v3.json')
const ready = new WeakSet()
let registered = false
function registerFonts(fonts = require('@napi-rs/canvas').GlobalFonts, fontDir = process.env.THAI_FONTS) {
  if (ready.has(fonts)) return
  for (const {file, alias} of [type.cover, type.subtitles]) {
    const src = path.join(__dirname, '..', 'assets', file)
    if (!fonts.registerFromPath(src, alias)) throw Error('Unable to load ' + src)
  }
  const {file, alias} = type.watermark
  const dirs = [fontDir, path.join(require('node:os').homedir(), 'AppData', 'Local', 'Microsoft', 'Windows', 'Fonts'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Windows', 'Fonts'),
    process.env.WINDIR && path.join(process.env.WINDIR, 'Fonts')].filter(Boolean)
  const mark = dirs.map(dir => path.join(dir, file)).find(f => fs.existsSync(f))
  if (!(fonts.has && fonts.has(alias)) && !(mark && fonts.registerFromPath(mark, alias))) {
    throw Error('Register ' + alias + ' for the watermark or set THAI_FONTS to the directory containing ' + file)
  }
  ready.add(fonts)
  registered = true
}
function coverTitle(ctx, text, {x, y, size, maxWidth, color = '#ffce63', outline = 3}) {
  if (!registered) registerFonts()
  if (!text || /[\r\n]/.test(text) || ![x,y,size,maxWidth].every(Number.isFinite) || size <= 0 || maxWidth <= 0)
    throw Error('Pass one headline line and positive sizes in output pixels')
  ctx.save()
  try {
    ctx.font = size + 'px "' + type.cover.alias + '"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    const ratio = Math.min(1, maxWidth / Math.max(ctx.measureText(text).width, 1))
    if (ratio < .72) throw Error('Rebreak cover title: ' + text)
    ctx.translate(x, y)
    ctx.scale(ratio, ratio)
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#20100ddd'
    ctx.lineWidth = Math.min(outline, 5, size * .069)
    ctx.shadowColor = '#190904bb'
    ctx.shadowOffsetY = size * .04
    ctx.shadowBlur = 5
    if (outline > 0) ctx.strokeText(text, 0, 0)
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = color
    ctx.fillText(text, 0, 0)
  } finally { ctx.restore() }
}
function captions(ctx, width, height, lines = [], character = false, font = type.subtitles.alias) {
  if (!registered) registerFonts()
  const preset = width > height ? spec.landscape : spec.portrait
  if (typeof lines === 'string') lines = lines ? lines.split('\n') : []
  if (lines.length > 2) throw Error('Split the spoken phrase into shorter timed cues')
  ctx.save()
  try {
    ctx.resetTransform()
    ctx.scale(width / preset.width, height / preset.height)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    ctx.shadowColor = 'transparent'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.lineJoin = 'round'
    const x = preset.width / 2
    const {subtitle_baseline: base, subtitle_size: size, subtitle_outline: outline,
      line_gap: gap, mark_baseline: y, mark_size: mark, max_text_width: limit} = preset
    const top = preset.gradient_top
    const g = ctx.createLinearGradient(0, top, 0, preset.height)
    g.addColorStop(0, '#0c0a0800')
    g.addColorStop(.48, '#0c0a089b')
    g.addColorStop(1, '#0c0a08a1')
    ctx.fillStyle = g
    ctx.fillRect(0, top, preset.width, preset.height - top)
    function label(text, yy, px, color, border, logo = false) {
      ctx.font = logo ? 'bold ' + px + 'px "' + type.watermark.alias + '"' : px + 'px "' + font + '"'
      let w = ctx.measureText(text).width
      if (w > limit * 1.29) throw Error('Rebreak subtitle: ' + text)
      if (w > limit) {
        ctx.font = Math.floor(px * limit / w) + 'px "' + font + '"'
        w = ctx.measureText(text).width
        if (w > limit) throw Error('Rebreak subtitle: ' + text)
      }
      ctx.lineWidth = border
      ctx.strokeStyle = '#150e0c'
      ctx.fillStyle = color
      ctx.strokeText(text, x, yy)
      ctx.fillText(text, x, yy)
      return w
    }
    lines.forEach((t,i) => label(t, base - (lines.length - 1 - i) * gap, size,
      character ? colors.character : colors.narrator, outline))
    const half = label(spec.text, y, mark, spec.color, 3, true) / 2
    ctx.fillStyle = '#f6cf8abf'
    for (const side of [-1,1]) ctx.fillRect(x + (half + 18) * side, y - mark * .35, side * 86, 2.5)
  } finally { ctx.restore() }
}
module.exports = {registerFonts, coverTitle, captions}
