import { useEffect, useRef } from 'react'

const width = 420, height = 176

// Draw at native pixel resolution. Only the signal lights, eyes and steam need
// repainting, so keep the skyline and desk in a single static layer.
function paint(ctx: CanvasRenderingContext2D) {
  let seed = 1759
  const random = (n: number) => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0
    return Math.floor((seed >>> 0) / 4294967296 * n)
  }
  const ink = '#111027', shade = '#292344', steel = '#595172', ice = '#81ffe0'
  function rect(c: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function box(c: string, x: number, y: number, w: number, h: number, r = 2) {
    rect(c, x + r, y, w - 2 * r, h)
    rect(c, x, y + r, w, h - 2 * r)
    if (r >= 3) rect(c, x + 2, y + 2, w - 4, h - 4)
  }
  function disk(c: string, x: number, y: number, r: number) {
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.round(Math.sqrt(r * r - dy * dy))
      rect(c, x - half, y + dy, 2 * half + 1, 1)
    }
  }
  function glow(x: number, y: number, r: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = light
    ctx.fillRect(x-r, y-r, 2*r, 2*r)
  }

  const sky = ctx.createLinearGradient(0, 0, 0, 128)
  for (const [i, c] of ['#242751','#614485','#c26189','#ff906c','#ffbf82','#f47976'].entries()) {
    sky.addColorStop(i / 5, c)
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  for (let i = 0; i < 74; i++) rect('#ffefca94', random(width), random(52), 1, 1)
  for (const [x, y] of [[184, 27], [352, 17], [260, 11], [302, 47], [112, 11]]) {
    rect('#ffe0bd', x-2, y, 5, 1)
    rect('#fffecd', x, y-2, 1, 5)
  }
  glow(219, 72, 94, '#ffa452c9')
  disk('#fff0ae', 219, 73, 33)
  for (let i = 0; i < 7; i++) rect('#ffa571', 185, 71+i*5, 68, 1 + Math.floor(i/3))
  for (let i = 0; i < 27; i++) {
    const x = random(440), y = 9 + random(78)
    const color = y < 39 ? '#48316577' : '#ffb58aab'
    for (let j = 0; j < 7; j++) rect(color, x-random(41), y-random(6), 12+random(35), 1+random(2))
  }
  // Staggered rooftops and window lights.
  for (const [i, color] of ['#ab5477', '#643e72', '#39305c', '#201f40'].entries()) {
    for (let x = -5; x < width;) {
      const w = 8 + random(10 + i*6)
      const y = 80+i*20-random(24+i*6) + (Math.abs(x-214)<36 ? 14 : 0)
      rect(color, x, y, w, height-y)
      rect(color, x+3, y-3, w-6, 3)
      if (random(3) === 0) {
        rect(color, x+3, y-12, 1, 10)
        rect('#ff8a73', x+3, y-13, 1, 1)
      }
      rect('#ff997566', x, y, w, 1)
      rect('#28123855', x+w-4, y+1, 4, height-y)
      for (let row = y+4; row < 151; row += 5) {
        for (let col = x+2; col < x+w-4; col += 4) {
          if (random(3)) rect(['#ffa275','#ffcf87','#94c8dd','#ff8572','#35234688'][random(5)], col, row, 2, 2)
        }
      }
      x += w + random(4)
    }
  }
  // Broadcast tower and a distant railway.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 55; i++) rect('#49305e', 158 + sign*Math.floor(i*i/255), 42+i, 2, 1)
  }
  rect('#47264f',159,19,1,34)
  for (const y of [37,45,57,71]) {
    rect('#4a2b52',153,y,13,4)
    rect('#ffad7a',154,y,10,1)
  }
  rect(ink, 0, 132, width, 4)
  for (let x = 0; x < width; x += 27) {
    rect(ink, x, 127, 2, 24)
    rect('#131129', x, 127, 27, 1)
  }
  for (const [x,w] of [[116,5],[268,5],[389,9]]) {
    rect(ink,x,0,w,150)
    rect('#85445b',x-1,0,1,140)
    rect('#413152',x+w,0,2,140)
  }
  for (let x = 265; x < width; x++) {
    const sag = Math.floor(16 - Math.pow((x-339)/18,2))
    rect(ink,x,sag-3,1,1)
    rect(ink,x,sag*0.65-2,1,1)
  }

  // Office chair, desk and terminal.
  box(ink,334,88,48,76,7)
  box('#403454',339,90,40,62,6)
  box('#221d3e',342,92,33,62,5)
  rect('#f88677',340,91,30,1)
  rect('#f79b71',92,147,328,3)
  rect('#965070',92,150,328,7)
  rect(ink,92,157,328,19)
  rect('#4c3151',92,159,328,2)
  for (let i=0;i<55;i++) rect('#dd725a66',105+random(311),149+random(8),5+random(17),1)
  rect(ink,206,127,12,25)
  box(ink,189,149,45,5,1)
  box(ink,166,84,95,55,3)
  box('#64537a',168,86,91,49)
  rect('#122238',171,89,85,43)
  rect('#f5ab85',170,85,86,1)
  rect('#15374c',171,89,85,6)
  for (const [i,c] of ['#ff936e','#ffda88',ice].entries()) rect(c,174+i*4,91,2,2)
  for (let i=0;i<8;i++) {
    const x=176+(i%4)*3, y=99+i*4
    rect(i%3 ? '#819dff' : '#eb8a96',x,y,9,2)
    rect(i%2 ? '#64d1c0':'#f9c181',x+11,y,8+random(15),2)
  }
  rect('#28506a',220,96,1,35)
  rect('#52dabb',232,111,10,2)
  rect('#52dabb',238,108,3,3)
  rect('#52dabb',241,105,3,3)
  rect('#52dabb',244,102,3,3)
  rect('#52dabb',232,108,3,3)
  rect('#518c91',229,120,18,2)
  rect(ice,250,136,4,1)
  glow(237,116,43,'#38e8dc23')
  // Jointed service bot. Warm rim from the window, cyan spill from the display.
  const ivory='#ffe1ae', white='#fff3cd', rose='#d48983', plum='#815678'
  rect(ink,308,108,25,24)
  rect(steel,312,108,14,22)
  box(ink,286,117,66,38,7)
  box(rose,289,119,60,31,6)
  box(ivory,289,119,45,29,5)
  rect(white,295,120,29,3)
  rect('#9ddad0',290,125,5,14)
  box(shade,298,129,22,14)
  rect(ice,302,133,7,2)
  rect('#7776ad',302,138,14,1)
  for(let i=0;i<3;i++) rect(plum,340,128+i*4,6,2)
  // Antenna and layered head casing.
  rect(ink,335,31,4,32)
  rect('#dc8e83',336,33,1,22)
  disk(ink,337,31,6)
  disk('#ff674d',337,31,4)
  rect('#ffe48c',335,29,3,2)
  box(ink,276,51,87,65,10)
  box(rose,279,54,81,59,9)
  box(ivory,279,54,70,54,8)
  box(white,282,54,58,43,7)
  rect('#fffadd',288,54,49,2)
  rect(plum,345,61,3,43)
  rect('#f3ac86',351,63,6,34)
  box('#5b4167',273,63,67,46,7)
  box(ink,274,65,63,40,7)
  box('#10243b',277,67,55,32,6)
  rect('#25506a',282,69,35,2)
  rect('#376077',279,72,3,6)
  rect('#2a4e65',318,69,5,2)
  for (const x of [283,315]) {
    rect('#ea9780',x,93,5,2)
    rect('#925975',x+6,93,2,2)
  }
  rect(ice,298,92,8,2)
  rect(ice,296,90,2,2)
  rect(ice,306,90,2,2)
  for(let i=0;i<3;i++) rect(plum,328+i*4,109,2,3)
  // Headset, ear cup and microphone.
  box(ink,291,44,64,28,9)
  box(steel,294,46,58,20,7)
  box(ink,294,49,55,19,6)
  box(white,295,54,43,9,3)
  rect(ivory,295,57,46,6)
  rect(ink,343,54,8,28)
  rect('#564868',345,52,3,20)
  box(ink,334,69,30,35,6)
  box('#594869',338,71,24,30,5)
  box('#ff875f',341,73,20,25,4)
  rect('#ffd393',344,74,12,3)
  box('#ae4d5f',345,79,12,14,2)
  rect('#ffb679',350,81,3,10)
  rect('#ffb679',348,83,7,6)
  rect(ink,346,99,3,10)
  rect(ink,327,107,21,3)
  box('#171630',317,105,12,7,2)
  rect('#94bbd4',319,106,6,1)
  // Keyboard, articulated arms and coffee.
  box(ink,230,148,76,10,2)
  for (let i=0;i<2;i++) for (let j=0;j<13;j++) rect(i ? steel : '#94a1c0',234+j*5,150+i*3,4,2)
  for (const [x,y] of [[273,133],[324,135]]) {
    box(ink,x,y,22,20,4)
    box(rose,x+2,y+2,18,15,3)
    box(ivory,x+3,y+2,14,10,3)
    box(ink,x-17,y+7,30,13,4)
    box(ivory,x-15,y+8,26,9,3)
    rect(white,x-12,y+8,17,2)
    rect(rose,x-10,y+13,2,4)
    rect(rose,x-5,y+13,2,4)
  }
  box(ink,378,131,16,14,2)
  box('#cc7b68',379,133,13,10,2)
  rect(shade,381,135,8,6)
  box(ink,362,127,23,26,2)
  rect('#de6458',364,130,19,19)
  rect('#ffb571',364,130,4,18)
  rect('#a24a5d',380,130,3,19)
  rect(white,363,128,21,2)
  rect(white,373,135,3,8)
  rect(white,370,137,9,4)
  for (const [x,y] of [[137,139],[145,128],[132,122],[155,137],[141,118]]) {
    rect('#132236',x,y,3,147-y)
    box('#163345',x-2,y-1,7,13,2)
    rect('#31616a',x-2,y+1,2,6)
  }
  box(ink,129,139,28,15)
  rect('#596080',130,140,26,2)
  rect('#e58464',146,140,9,2)
  return (t: number) => {
    for (const x of [286,311]) {
      const blink = t % 43 >= 41
      box(ice,x,blink ? 85 : 78,7,blink ? 3 : 12,1)
      glow(x+3,84,11,'#31fcd949')
    }
    if (t % 18 < 10) {
      rect('#ffbb89',158,17,3,3)
      glow(159,18,8,'#ff574ec9')
      glow(337,31,14,'#ff4a41a8')
      rect(ice,185,127,4,2)
    }
    for(let i=0;i<15;i++) {
      const y=(t+i*3)%22
      rect('#ffebd080',373+Math.sin(y/4)*3,125-y,2,2)
    }
  }
}

export function NightShift({ still }: { still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const target = ref.current?.getContext('2d')
    if (!target) return
    const animate = paint(target)
    const scene = target.getImageData(0, 0, width, height)
    let t = 0
    const frame = () => {
      target.putImageData(scene, 0, 0)
      animate(t++)
    }
    frame()
    if (still || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(frame, 115)
    return () => window.clearInterval(timer)
  }, [still])
  return <canvas className="shift-art" aria-hidden="true" ref={ref} width={width} height={height} />
}
