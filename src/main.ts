import { avatar } from './avatar.ts'
import { radius, degrees } from './ring.ts'
import { portZ, fairwayStart } from './valley.ts'
import { population, neighbors } from './people.ts'
import './style.css'
import { display } from './render.ts'
import { buildWorld } from './world.ts'
import { drawChart, stopAt } from './map.ts'
import { Soundscape } from './sound.ts'
import { stops, Walker, clamp } from './walk.ts'

const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
const body = document.body
const canvas = el<HTMLCanvasElement>('view')
const dialog = document.querySelector('dialog')!
const start = el('start'),
  tape = el('tape')
const touch = matchMedia('(pointer:coarse)').matches
const audio = new Soundscape()
const player = new Walker()
if (innerWidth < innerHeight) player.yaw = 0
function setup() {
  try {
    return display(canvas)
  } catch (error) {
    el('loading').textContent =
      '3D 表示を開始できません。WebGL 2 とハードウェア アクセラレーションを有効にして再読み込みしてください。'
    throw error
  }
}
const game = setup()
const animate = buildWorld(game.scene, game.material)
const { camera } = game
const folk = population(game.scene, game.material, game.footprints, game.wakes)
const follow = avatar(game.scene, game.material)
let third = false
function changeView() {
  third = !third
  const button = el('viewMode')
  button.setAttribute('aria-pressed', String(third))
  button.title = third ? '一人称視点 (V)' : '三人称視点 (V)'
  notice(third ? '三人称視点' : '一人称視点')
}
el('viewMode').onclick = changeView
const eye = camera.position.clone()
let speaker = -1,
  lineIndex = 0
function endChat() {
  speaker = -1
  folk.speak(-1, time)
  el('speech').hidden = true
}
function say() {
  if (!walking || player.aboard || player.touring || player.climbing) return
  const index = folk.target
  if (index === -1) return
  const resident = neighbors[index]
  if (speaker !== index) {
    lineIndex = 0
    speaker = index
  } else if (++lineIndex >= 2) {
    endChat()
    return
  }
  folk.speak(index, time)
  audio.call(index)
  el('speaker').textContent = resident.name + '  ·  ' + resident.job
  el('line').textContent = mode === 2 && lineIndex === 0 ? resident.night : resident.lines[lineIndex]
  el('speech').hidden = false
  el('next').textContent = (touch ? '' : 'E   ') + (lineIndex === 0 ? '次へ  ▸' : 'またね')
  el('line').animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 240 })
}
el('speak').onclick = el('speech').onclick = say
function sail() {
  if (!player.aboard && !player.canBoard) return
  endChat()
  player.embark()
  play(false)
  if (player.aboard)
    notice(touch ? 'スティックの前後で進み、左右で舵を切る' : 'W S で前後進  ·  A D で舵を切る')
}
el('embark').onclick = sail
function cruise() {
  const boat = player.boat
  if (player.aboard && boat.pilot) {
    boat.speed = boat.pilot = 0
    notice('手動操船')
    return
  }
  if (player.aboard && boat.onCourse) {
    boat.start()
    player.yaw = boat.yaw
    player.pitch = 0.055
  } else player.sail(player.z < portZ / 2)
  if (!third) changeView()
  play(false)
  notice(
    boat.pilot > 0 ? '茜岬へ出航  ·  移動操作で手動操船へ' : '風渡りの桟橋へ  ·  移動操作で手動操船へ',
  )
}
el('launch').onclick = el('voyage').onclick = () => {
  if (dialog.open) dialog.close()
  cruise()
}
el('pilot').onclick = cruise
el('climb').onclick = () => {
  dialog.close()
  player.startAscent()
  play(false)
  notice('日輪岳  ·  移動操作で自由散策へ')
}
function contextual() {
  if (
    speaker >= 0 &&
    (!walking || speaker !== folk.target || player.aboard || player.climbing || player.touring)
  )
    endChat()
  const visible = walking && !player.touring && !player.climbing && speaker < 0
  const talk = el('speak'),
    boat = el('embark')
  talk.hidden = !visible || player.aboard || folk.target === -1
  if (!talk.hidden) {
    const text = neighbors[folk.target].name + 'と話す'
    const title = talk.querySelector('span')!
    if (title.textContent !== text) title.textContent = text
  }
  boat.hidden = !visible || (!player.canBoard && !player.aboard)
  if (!boat.hidden) {
    const title = boat.querySelector('span')!
    const text = player.aboard ? '舟を降りる' : '舟に乗る'
    if (text !== title.textContent) title.textContent = text
  }
  const vessel = player.boat
  const pilot = el('pilot')
  pilot.hidden = !visible || !player.aboard || !vessel.onCourse
  if (!pilot.hidden) {
    const text = vessel.pilot ? '手動操船' : vessel.atNorth ? '帰りの船旅' : '自動航行'
    const title = pilot.querySelector('span')!
    if (title.textContent !== text) title.textContent = text
  }
  const meter = el('altitude')
  if (player.aboard) {
    const north = vessel.pilot ? vessel.pilot > 0 : !vessel.homeward
    const remaining = Math.abs(player.z - (north ? portZ : fairwayStart))
    const text =
      (vessel.pilot ? '自動航行　' : '') +
      (north ? '茜岬' : '風渡り') +
      (remaining < 0.1 ? ' · 到着' : ' まで ' + Math.round(remaining) + ' m')
    if (text !== meter.textContent) meter.textContent = text
    meter.hidden = false
    return
  }
  meter.hidden = !(player.y > 15 || player.climbing || player.location === 8)
  if (!meter.hidden) {
    const text = '標高 ' + Math.round(player.y) + ' m　軸まで ' + Math.round(radius - player.y) + ' m'
    if (text !== meter.textContent) meter.textContent = text
  }
}
const fov = el<HTMLInputElement>('fov'),
  quality = el<HTMLInputElement>('quality')
const hours = [...el('hours').querySelectorAll('button')]
let walking = false,
  started = false,
  mode = 0,
  clean = false
let lookID = -1,
  stickID = -1,
  lastX = 0,
  lastY = 0
let messageTimer = 0
function notice(text: string) {
  const status = el('status')
  status.textContent = text
  status.classList.add('show')
  clearTimeout(messageTimer)
  messageTimer = window.setTimeout(() => status.classList.remove('show'), 1900)
}
function options() {
  game.resize(Number(quality.value) * 0.01, Number(fov.value))
}
function switchTime(k: number) {
  mode = k
  game.lighting(k)
  hours.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === mode)))
}
function sound() {
  audio.toggle()
  el('soundButton').setAttribute('aria-pressed', String(audio.enabled))
  notice(audio.enabled ? '環境音 オン' : '環境音 オフ')
}
function resetInput() {
  player.stop()
  stickID = lookID = -1
  el('stick').firstElementChild!.removeAttribute('style')
}
function pause() {
  walking = false
  clean = false
  resetInput()
  body.classList.remove('walking', 'clean')
  if (document.pointerLockElement) document.exitPointerLock()
}
function play(lock: boolean) {
  if (dialog.open) return
  walking = true
  if (!started) {
    started = true
    start.querySelector('span')!.textContent = touch ? 'タップで再開' : 'クリックで再開'
  }
  body.classList.add('walking')
  if (lock && !document.pointerLockElement) {
    const fallback = () => notice('ドラッグで見回す  ·  Esc で一時停止')
    try {
      if (canvas.requestPointerLock) canvas.requestPointerLock()?.catch(fallback)
      else fallback()
    } catch {
      fallback()
    }
  }
}
function show(id: string) {
  if (dialog.open && el(id).hidden === false) {
    dialog.close()
    return
  }
  pause()
  document.querySelectorAll('section').forEach((part) => (part.hidden = part.id !== id))
  if (id === 'map') mapMode(player.z < -60 || player.aboard ? 2 : 0)
  if (!dialog.open) dialog.showModal()
}
for (const key of ['map', 'help', 'settings']) el(key + 'Button').onclick = () => show(key)
el('close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
el('soundButton').onclick = sound
el('pause').onclick = pause
start.onclick = () => play(!touch)
if (touch) start.querySelector('span')!.textContent = 'タップで散策を開始'
let chartMode = 0
const chart = el<HTMLCanvasElement>('chart')
const tabs = [...el('mapMode').querySelectorAll('button')]
tabs.forEach((tab, i) => (tab.onclick = () => mapMode(i)))
function mapMode(index: number) {
  chartMode = index
  drawChart(chart, player, index)
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)))
  ;[...el('stops').children].forEach((btn, i) => {
    const visible = index === 0 ? i >= 4 && i < 10 : index === 1 ? i < 4 : i === 0 || i === 10
    ;(btn as HTMLElement).hidden = !visible
  })
  el('launch').textContent =
    player.aboard && player.boat.onCourse && player.z > portZ && player.z < fairwayStart
      ? '航行を再開'
      : player.z < portZ / 2
        ? '帰りの船旅'
        : '茜岬へ船旅'
}
function tour() {
  if (dialog.open) dialog.close()
  if (player.touring || player.climbing) {
    player.climbing = player.touring = false
    notice('自由散策')
    return
  }
  player.startTour()
  play(false)
  notice('自動歩行  ·  移動操作で自由散策へ')
}
el('tour').onclick = el('mapTour').onclick = el('endTour').onclick = tour

chart.onmousemove = (event) =>
  (chart.style.cursor = stopAt(chart, event, chartMode) >= 0 ? 'pointer' : 'default')
chart.onclick = (event) => {
  const i = stopAt(chart, event, chartMode)
  if (i >= 0) {
    player.travel(i)
    dialog.close()
  }
}
for (const [i, stop] of stops.entries()) {
  const button = document.createElement('button')
  button.innerHTML = '<span>' + String(i + 1).padStart(2, '0') + '</span>' + stop.name
  button.onclick = () => {
    player.travel(i)
    dialog.close()
  }
  el('stops').appendChild(button)
}
hours.forEach((button, i) => (button.onclick = () => switchTime(i)))
for (const id of ['speed', 'fov', 'quality']) {
  const input = el<HTMLInputElement>(id)
  const update = () => {
    input.previousElementSibling!.querySelector('output')!.value =
      input.value + { speed: ' ×', fov: '°', quality: '%' }[id]
    if (id === 'speed') player.sensitivity = Number(input.value)
    else options()
  }
  input.oninput = update
  update()
}
el<HTMLInputElement>('sway').onchange = (e) => (player.sway = (e.target as HTMLInputElement).checked)
addEventListener('resize', options)
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement) pause()
})
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
canvas.addEventListener('pointerdown', (e) => {
  if (document.pointerLockElement && speaker !== -1) {
    say()
    return
  }
  if (!walking || (e.pointerType === 'mouse' && !document.pointerLockElement))
    play(e.pointerType === 'mouse')
  if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.43 && e.clientY > innerHeight * 0.48) {
    stickID = e.pointerId
    moveStick(e)
  } else {
    lookID = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
  }
  canvas.setPointerCapture(e.pointerId)
})
function moveStick(e: PointerEvent) {
  const rect = el('stick').getBoundingClientRect()
  const x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2
  const r = Math.max(43, Math.hypot(x, y))
  player.stickX = x / r
  player.stickY = y / r
  ;(el('stick').firstElementChild as HTMLElement).style.transform =
    'translate(' + (33 * x) / r + 'px,' + (33 * y) / r + 'px)'
}
addEventListener('pointermove', (e) => {
  if (!walking || document.pointerLockElement) return
  if (e.pointerId === stickID) moveStick(e)
  if (e.pointerId === lookID) {
    const scale = e.pointerType === 'touch' ? 2.16 : 1.4
    player.look((e.clientX - lastX) * scale, (e.clientY - lastY) * scale)
    lastX = e.clientX
    lastY = e.clientY
  }
})
document.addEventListener('mousemove', (e) => {
  if (walking && document.pointerLockElement) player.look(e.movementX, e.movementY)
})
function release(e: PointerEvent) {
  if (lookID === e.pointerId) lookID = -1
  if (stickID === e.pointerId) {
    stickID = -1
    player.stickX = player.stickY = 0
    el('stick').firstElementChild!.removeAttribute('style')
  }
}
addEventListener('pointerup', release)
addEventListener('pointercancel', release)
addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
  if (dialog.open) {
    if (['KeyH', 'KeyM', 'KeyP'].includes(e.code)) dialog.close()
    return
  }
  if (e.code === 'Escape') {
    pause()
    return
  }
  if (e.code === 'KeyV') changeView()
  if (e.code === 'KeyE') say()
  if (e.code === 'KeyR') sail()
  if (e.code === 'KeyK' && player.aboard && player.boat.onCourse) cruise()
  if (e.code === 'KeyG') tour()
  if (e.code === 'KeyQ') player.keys.add('KeyQ')
  if (e.code === 'KeyH') show('help')
  if (e.code === 'KeyM') show('map')
  if (e.code === 'KeyP') show('settings')
  if (e.code === 'KeyT') switchTime((mode + 1) % 3)
  if (e.code === 'KeyB') sound()
  if (e.code === 'KeyC') photo()
  if (e.code === 'KeyF') {
    clean = !clean
    body.classList.toggle('clean', clean)
  }
  if (
    [
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowRight',
      'ArrowLeft',
      'ShiftLeft',
      'ShiftRight',
      'Space',
    ].includes(e.code)
  ) {
    if (e.code === 'Space' && !walking && document.activeElement instanceof HTMLButtonElement) return
    e.preventDefault()
    if (!walking) play(false)
    if (e.code === 'Space') player.leap()
    player.keys.add(e.code)
  }
})
addEventListener('keyup', (e) => player.keys.delete(e.code))

for (let i = -18; i <= 90; i++) {
  const tick = document.createElement('span')
  tick.style.left = i * 13 + 'px'
  tick.textContent = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(i / 9 + 8) % 8] ?? ''
  tape.appendChild(tick)
}
let previous = -1,
  laps = 0,
  lastDegree = -1,
  touring = false
function hud() {
  tape.style.transform =
    'translateX(' + -(((((player.yaw * 180) / Math.PI) % 360) + 360) % 360) * 2.6 + 'px)'
  const deg = Math.floor(degrees(player.x))
  if (lastDegree !== deg) {
    el('angle').textContent = deg + '°'
    el('marker').style.transform = 'rotate(' + -deg + 'deg)'
    if (deg === 180 && player.touring) notice('半周  ·  天球儀の丘')
    lastDegree = deg
  }
  if (touring !== (player.touring || player.climbing)) {
    touring = player.touring || player.climbing
    body.classList.toggle('touring', touring)
  }
  if (laps !== player.laps) {
    laps = player.laps
    notice('一周達成  ·  800 m')
  }
  if (previous === player.location) return
  previous = player.location
  const here =
    stops[previous] ||
    [
      { name: '鏡の水路', en: 'Mirror Channel' },
      { name: '針葉樹の瀬', en: 'Pine Reach' },
      { name: '双滝峡', en: 'Twin Falls' },
      { name: '睡蓮の湖', en: 'Lilywater' },
      { name: '紅葉の入江', en: 'Maple Sound' },
    ][previous - stops.length]
  el('place').textContent = here.name
  el('english').textContent = here.en.toUpperCase()
  el('location').animate(
    [
      { opacity: 0, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 450 },
  )
}
let time = 0,
  last = performance.now()
function frame(now: number) {
  const dt = clamp((now - last) / 1000, 0.001, 0.1)
  last = now
  time += dt
  const climbing = player.climbing,
    pilot = player.boat.pilot
  if (walking) player.move(dt, audio)
  if (climbing && !player.climbing && player.ascent === 1) notice('日輪岳 登頂  ·  標高 78 m')
  if (
    pilot &&
    !player.boat.pilot &&
    player.boat.landing !== null &&
    Math.abs(player.z - (pilot > 0 ? portZ : fairwayStart)) < 0.01
  ) {
    notice(touch ? '到着  ·  舟を降りて桟橋へ' : '到着  ·  R で桟橋へ')
    audio.call(2)
  }
  const cascade = Math.max(0, 1 - Math.min(Math.abs(player.z + 494), Math.abs(player.z + 638)) / 46)
  audio.update(player.near, mode === 2, cascade, Math.abs(player.boat.speed))
  eye.set(player.x, player.y + 1.64 + player.jump + player.bob, player.z)
  folk.update(time, dt, eye, player.yaw, player.pitch)

  const zoom = 1 + Math.max(player.zoom, Number(player.keys.has('KeyQ'))) * 2.65
  if (zoom !== camera.zoom) {
    camera.zoom = zoom
    camera.updateProjectionMatrix()
  }
  follow(player, camera, time, dt, third, game.footprints[7], game.wakes)
  contextual()
  hud()
  if (!game.busy()) {
    animate(time, camera.position)
    game.render(time)
  }
  requestAnimationFrame(frame)
}
function photo() {
  if (dialog.open) dialog.close()
  animate(time, camera.position)
  game.render(time)
  canvas.toBlob((blob) => {
    if (!blob) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'Topopolis-' + Date.now() + '.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  })
}
el('photo').onclick = photo
switchTime(0)
frame(performance.now())
body.classList.add('ready')
