import { degrees, circumference, river, trail, wrap } from './ring.ts'
import { stops, Walker } from './walk.ts'
import { height, path } from './land.ts'
import { blocks, onDock } from './harbor.ts'
const s = 4.7
export function stopAt(canvas: HTMLCanvasElement, event: MouseEvent, ring: boolean) {
  const rect = canvas.getBoundingClientRect()
  if (ring) {
    const u = ((event.clientX - rect.left) * canvas.width) / rect.width
    const v = ((event.clientY - rect.top) * canvas.height) / rect.height
    return stops.findIndex(
      (stop, i) =>
        i >= 4 && Math.hypot(u - ringPos(stop.x, trail)[0], v - ringPos(stop.x, trail)[1]) < 36,
    )
  }
  const x = (((event.clientX - rect.left) * canvas.width) / rect.width - 384) / s
  const z = (((event.clientY - rect.top) * canvas.height) / rect.height - 262) / s
  return stops.findIndex((stop) => Math.hypot(stop.x - x, stop.z - z) < 6)
}
export function drawChart(canvas: HTMLCanvasElement, walker: Walker, ring: boolean) {
  if (ring) return drawRing(canvas, walker)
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
    r = 175 + z * 0.93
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
        h < 0 ? '#3a95ae' : h < 1 ? '#d5c78f' : h < 4 ? '#889957' : h < 7 ? '#5c8057' : '#3e6049'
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
    const [u, v] = ringPos(stops[i + 4].x, trail)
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
    c.fillText('0' + (i + 5), u, v)
  }
  c.fillStyle = '#fff6df'
  c.font = '500 38px system-ui'
  c.fillText(Math.floor(degrees(p.x)) + '°', 340, 238)
  c.font = '500 16px system-ui'
  c.fillStyle = '#c6dfdf'
  c.fillText('一周  ' + circumference + ' m', 340, 277)
  c.beginPath()
  c.arc(...ringPos(p.x, p.z), 9, 0, Math.PI * 2)
  c.fillStyle = 'white'
  c.strokeStyle = '#162e3c'
  c.lineWidth = 4
  c.fill()
  c.stroke()
  c.restore()
}
