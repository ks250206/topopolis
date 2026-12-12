import { channel, courseX, portZ, fairwayStart, ports, cuts, stopIndex } from './valley.ts'
import { degrees, circumference, river, trail, wrap } from './ring.ts'
import { stops, Walker } from './walk.ts'
import { height, path } from './land.ts'
import { blocks, onDock } from './harbor.ts'
const s = 4.7
export function stopAt(canvas: HTMLCanvasElement, event: MouseEvent, mode: number) {
  const rect = canvas.getBoundingClientRect()
  if (mode !== 1) {
    const u = ((event.clientX - rect.left) * canvas.width) / rect.width
    const v = ((event.clientY - rect.top) * canvas.height) / rect.height
    if (mode === 3) {
      const n = ports.findIndex((p, i) => Math.hypot(u - portU(p.z), v - (i % 2 ? 212 : 30)) < 38)
      return n < 0 ? -1 : stopIndex(n)
    }
    if (mode === 2) {
      for (const i of [0, 10]) {
        const p = stops[i]
        const [x, y] = routePos(p.x, p.z)
        if (Math.hypot(u - x, v - y) < 35) return i
      }
      return -1
    }
    return stops.findIndex(
      (stop, i) =>
        i >= 4 &&
        i < 10 &&
        Math.hypot(u - ringPos(stop.x, stop.z)[0], v - ringPos(stop.x, stop.z)[1]) < 28,
    )
  }
  const x = (((event.clientX - rect.left) * canvas.width) / rect.width - 384) / s
  const z = (((event.clientY - rect.top) * canvas.height) / rect.height - 262) / s
  return stops.slice(0, 4).findIndex((stop) => Math.hypot(stop.x - x, stop.z - z) < 6)
}
export function drawChart(canvas: HTMLCanvasElement, walker: Walker, mode: number) {
  if (mode === 3) return atlas(canvas, walker)
  if (mode === 2) return drawRoute(canvas, walker)
  if (mode === 0) return drawRing(canvas, walker)
  const c = canvas.getContext('2d')!
  c.save()
  c.translate(384, 262)
  c.fillStyle = '#2d6371'
  c.fillRect(-384, -262, 680, 500)
  for (let i = -82; i < 63; i += 0.5)
    for (let j = -56; j < 51; j += 0.5) {
      const h = height(i, j)
      if (h < -0.5 && !onDock(i, j)) continue
      c.fillStyle = onDock(i, j)
        ? '#dab586'
        : h <= 0
          ? '#5c9290'
          : h < 0.7 || path(i, j) < 1
            ? '#d6c48d'
            : h < 2
              ? '#799563'
              : h < 4
                ? '#658959'
                : h < 7
                  ? '#507654'
                  : '#385e4b'
      c.fillRect((i - 0.25) * s, (j - 0.25) * s, s * 0.5 + 0.4, s * 0.5 + 0.4)
    }
  c.lineWidth = 1.5
  c.strokeStyle = '#fff3d625'
  for (let i = -8; i < 7; i++) {
    c.beginPath()
    c.moveTo(i * 50, -262)
    c.lineTo(i * 50, 238)
    c.stroke()
    c.beginPath()
    c.moveTo(-384, i * 50)
    c.lineTo(296, i * 50)
    c.stroke()
  }
  for (const { x, z, r } of blocks) {
    if (r < 2) continue
    c.fillStyle = '#704737'
    c.strokeStyle = '#ffdc8b'
    c.lineWidth = 1.5
    c.beginPath()
    c.arc(x * s, z * s, r * s, 0, Math.PI * 2)
    c.fill()
    c.stroke()
  }
  c.fillStyle = '#fff3d6'
  c.font = '600 20px system-ui'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('N', 250, -212)
  c.beginPath()
  c.moveTo(250, -194)
  c.lineTo(242, -168)
  c.lineTo(250, -173)
  c.lineTo(258, -168)
  c.fill()
  for (const [i, p] of stops.slice(0, 4).entries()) {
    const x = p.x * s,
      y = p.z * s
    c.fillStyle = '#112930'
    c.strokeStyle = '#ffda90'
    c.lineWidth = 2
    c.beginPath()
    c.arc(x, y, 22, 0, 2 * Math.PI)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffda90'
    c.fillText('0' + (i + 1), x, y)
  }
  if (Math.abs(walker.x) > 58) {
    c.restore()
    return
  }
  c.translate(walker.x * s, walker.z * s)
  c.rotate(walker.yaw)
  c.fillStyle = 'white'
  c.strokeStyle = '#112930'
  c.beginPath()
  c.moveTo(0, -39)
  c.lineTo(-10, -15)
  c.lineTo(0, -19)
  c.lineTo(10, -15)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}

function ringPos(x: number, z: number): [number, number] {
  const a = (x * Math.PI * 2) / circumference,
    r = 175 + Math.max(-65, z) * 0.93 + (x === 330 && z > 0 ? 11 : 0)
  return [340 + r * Math.sin(a), 250 + r * Math.cos(a)]
}
function drawRing(canvas: HTMLCanvasElement, p: Walker) {
  const c = canvas.getContext('2d')!
  c.save()
  c.fillStyle = '#0b202a'
  c.fillRect(0, 0, 680, 500)
  const line = (x1: number, z1: number, x2: number, z2: number) => {
    c.beginPath()
    c.moveTo(...ringPos(x1, z1))
    c.lineTo(...ringPos(x2, z2))
    c.stroke()
  }
  c.lineWidth = 3.9
  for (let x = 0; x < circumference; x += 1.5) {
    for (let z = -52; z < 49; z += 3) {
      const h = height(wrap(x), z)
      c.strokeStyle =
        h > 50
          ? '#f5f8ff'
          : h > 23
            ? '#97898b'
            : h < 0
              ? '#3a95ae'
              : h < 1
                ? '#d5c78f'
                : h < 4
                  ? '#889957'
                  : h < 7
                    ? '#5c8057'
                    : '#3e6049'
      line(x, z, x, z + 3)
    }
  }
  c.lineWidth = 2
  c.strokeStyle = '#ffefbe'
  c.beginPath()
  c.arc(340, 250, 175 + trail * 0.93, 0, Math.PI * 2)
  c.stroke()
  for (let i = 0; i < 4; i++) {
    const { center, flow } = river(i, 12)
    c.lineWidth = 3.6
    c.strokeStyle = '#e9fcff'
    line(center, 12 - flow * 14, center, 12 + flow * 14)
    for (const d of [-1, 1]) line(center, 12 + flow * 14, center + 5 * d, 12 + flow * 5)
  }
  for (let i = 4; i < 10; i++) {
    const [u, v] = ringPos(stops[i].x, stops[i].z)
    c.fillStyle = '#112930'
    c.strokeStyle = '#ffda90'
    c.lineWidth = 2
    c.beginPath()
    c.arc(u, v, 22, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffda90'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 20px system-ui'
    c.fillText(String(i + 1).padStart(2, '0'), u, v)
  }
  c.fillStyle = '#fff6df'
  c.font = '500 38px system-ui'
  c.fillText(Math.floor(degrees(p.x)) + '°', 340, 238)
  c.font = '500 16px system-ui'
  c.fillStyle = '#c6dfdf'
  c.fillText('一周  ' + circumference + ' m', 340, 277)
  if (p.z < -65) {
    c.restore()
    return
  }
  c.beginPath()
  c.arc(...ringPos(p.x, p.z), 9, 0, Math.PI * 2)
  c.fillStyle = 'white'
  c.strokeStyle = '#162e3c'
  c.lineWidth = 4
  c.fill()
  c.stroke()
  c.restore()
}

function routePos(x: number, z: number): [number, number] {
  return [64 + ((fairwayStart - z) * 552) / (fairwayStart - portZ), 247 + (x - 25) * 1.86]
}
function drawRoute(canvas: HTMLCanvasElement, p: Walker) {
  const c = canvas.getContext('2d')!
  c.save()
  c.fillStyle = '#284d41'
  c.fillRect(0, 0, 680, 500)
  for (let z = 148; z >= -1340; z -= 4) {
    for (let x = -118; x < 172; x += 2) {
      const h = height(x, z)
      c.fillStyle =
        h < 0
          ? '#286985'
          : h < 1
            ? '#d5b97a'
            : h < 4
              ? '#799959'
              : h < 9
                ? '#598157'
                : h < 17
                  ? '#39654f'
                  : '#565754'
      c.fillRect(...routePos(x, z), 2.5, 4)
    }
  }
  c.fillStyle = '#102631c9'
  c.fillRect(0, 0, 680, 116)
  c.fillRect(0, 380, 680, 120)
  c.textAlign = 'center'
  c.fillStyle = '#ffdc99'
  c.font = '600 24px system-ui'
  c.fillText('風渡りの桟橋', 114, 62)
  c.fillText('茜岬の港', 573, 62)
  c.font = '500 19px system-ui'
  c.fillText('南  ·  1.2 km  ·  北', 340, 61)
  c.lineWidth = 3
  c.strokeStyle = '#ffe0a4'
  c.beginPath()
  for (let z = fairwayStart; z >= portZ; z -= 2) c.lineTo(...routePos(courseX(z), z))
  c.setLineDash([8, 6])
  c.stroke()
  c.setLineDash([])
  for (const [z, name] of [
    [-210, '針葉樹の瀬'],
    [-555, '双滝峡'],
    [-862, '睡蓮の湖'],
    [-1080, '紅葉の入江'],
  ] as const) {
    const [x, y] = routePos(channel(z).center, z)
    c.fillStyle = '#ffedc7'
    c.fillText(name, x, 431)
    c.strokeStyle = '#fff6'
    c.lineWidth = 1.8
    c.beginPath()
    c.moveTo(x, y + 9)
    c.lineTo(x, 394)
    c.stroke()
  }
  for (const i of [0, 10]) {
    const { x, z } = stops[i]
    const [u, v] = routePos(x, z)
    c.fillStyle = '#102631'
    c.strokeStyle = '#ffda90'
    c.lineWidth = 3
    c.beginPath()
    c.arc(u, v, 24, 0, 2 * Math.PI)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffdc99'
    c.fillText(i ? '11' : '01', u, v + 7)
  }
  c.fillStyle = '#fff'
  c.strokeStyle = '#152339'
  c.beginPath()
  const [u, v] = routePos(p.x > 600 ? p.x - 800 : p.x, p.z)
  c.arc(u, v + (p.z < -1140 || p.z > -57 ? 30 : 0), 9, 0, 2 * Math.PI)
  c.fill()
  c.stroke()
  c.restore()
}

// Expand the first two legs on the diagram to keep neighbouring towns legible.
function portU(z: number) {
  const i = ports.findIndex((p) => p.z <= z)
  if (i < 0) return 629
  if (i === 0) return 51
  const t = (ports[i - 1].z - z) / (ports[i - 1].z - ports[i].z)
  return 51 + ((i - 1 + t) * 578) / 6
}
function atlas(canvas: HTMLCanvasElement, p: Walker) {
  const c = canvas.getContext('2d')!
  c.save()
  c.fillStyle = '#112e39'
  c.fillRect(0, 0, 680, 244)
  const pos = (x: number) => 67 + ((x + 70 + 800) % 800) * 0.146
  c.fillStyle = '#344f43'
  c.fillRect(0, 56, 680, 137)
  c.lineWidth = 4
  c.strokeStyle = '#58a5bc'
  for (const z of cuts) {
    c.beginPath()
    c.moveTo(portU(z), 67)
    c.lineTo(portU(z), 185)
    c.stroke()
  }
  for (let k = 0; k < 4; k++) {
    c.lineWidth = k ? 6 : 9
    c.strokeStyle = k ? '#5396a6' : '#efbd67'
    c.beginPath()
    for (let z = 0; z >= -24000; z -= 28) c.lineTo(portU(z), pos(river(k, z).center))
    c.stroke()
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '500 21px system-ui'
  for (const [i, port] of ports.entries()) {
    const x = portU(port.z),
      y = i % 2 ? 214 : 29
    c.fillStyle = '#ffdf9b'
    c.fillText(port.name, x, y)
    c.strokeStyle = '#ffdc94'
    c.lineWidth = 1.8
    c.beginPath()
    c.moveTo(x, y + (i % 2 ? -17 : 17))
    c.lineTo(x, 80)
    c.stroke()
    c.beginPath()
    c.arc(x, 80, 6, 0, 2 * Math.PI)
    c.fill()
  }
  c.fillStyle = 'white'
  c.strokeStyle = '#193342'
  c.lineWidth = 3
  c.beginPath()
  c.arc(portU(p.z), pos(p.x), 9, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  c.restore()
}
