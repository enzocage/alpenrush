import * as T from 'three'
import { studioLight, studioMap } from './studio.js'
import { vehicle } from './vehicles.js'
import { roster, defaultCar, opponents } from './roster.js'
import portrait0 from './assets/cars/0.webp'
import portrait1 from './assets/cars/1.webp'
import portrait2 from './assets/cars/2.webp'
import portrait3 from './assets/cars/3.webp'
import portrait4 from './assets/cars/4.webp'
import portrait5 from './assets/cars/5.webp'
import portrait6 from './assets/cars/6.webp'
import portrait7 from './assets/cars/7.webp'
import portrait8 from './assets/cars/8.webp'
import portrait9 from './assets/cars/9.webp'
import portrait10 from './assets/cars/10.webp'
import portrait11 from './assets/cars/11.webp'
export const portraits = [
  portrait0,
  portrait1,
  portrait2,
  portrait3,
  portrait4,
  portrait5,
  portrait6,
  portrait7,
  portrait8,
  portrait9,
  portrait10,
  portrait11,
]
const $ = (s) => document.querySelector(s)
const number = (i) => String(i).padStart(2, '0')

// A shallow tinted glass turntable sits over a reflected copy of the vehicle.
// Keep the goniometer in world space so the lighting stays fixed as it turns.
function platform(scene, paint) {
  const wall = new T.Mesh(
    new T.SphereGeometry(45, 48, 20),
    new T.ShaderMaterial({
      uniforms: { paint },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
    varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
      fragmentShader: `
    varying vec3 dir;
    uniform vec3 paint;
    void main(){
      vec3 v=normalize(dir);
      float y=v.y+0.052;
      float ray=dot(v.xz,vec2(.6,-.8));
      vec3 c=vec3(.008,.015,.029)+vec3(.108,.204,.31)*exp(-9.*abs(y))*exp(-ray*ray*3.4);
      c+=paint*.12*exp(-abs(ray-.52)*5.-8.*abs(y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }
  `,
    }),
  )
  scene.add(wall)
  const floor = new T.Mesh(
    new T.PlaneGeometry(72, 72),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { paint },
      vertexShader: `
    varying vec2 uvp;
    void main(){uvp=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
      fragmentShader: `
    varying vec2 uvp;
    uniform vec3 paint;
    float stripe(float d,float w){float k=max(.0006,fwidth(d));return 1.-smoothstep(w-k*.5,w+k*.5,abs(d));}
    void main(){
      float r=length(uvp);
      float a=atan(uvp.y,uvp.x);
      float e=step(0.,cos(a*3.+1.8));
      vec2 m=abs(fract(uvp*.64+.5)-.5)/max(fwidth(uvp*.64),vec2(.0001));
      float lines=1.-min(1.,min(m.x,m.y));
      float h=smoothstep(2.81,2.84,r);
      vec3 c=mix(vec3(.051,.078,.115),vec3(.009,.015,.027),h);
      c+=vec3(.032,.077,.123)*exp(-abs(uvp.y-uvp.x)*.5)*exp(-r*.125);
      c+=vec3(.071,.115,.143)*exp(-abs(r-2.7)*2.);
      c+=vec3(.025,.038,.045)*lines*h*exp(-.15*r);
      c+=paint*.072*exp(-abs(2.71-r)*2.);
      float arc=stripe(r-2.786,.014)*e+stripe(r-2.825,.006)*.65+stripe(r-2.67,.004);
      float stepAngle=fract(a*38.1971863+.5);
      float marks=(1.-smoothstep(.056,.097,abs(stepAngle-.5)))*stripe(r-2.605,.041);
      c+=vec3(.39,.66,.91)*(marks*.71+arc);
      c+=vec3(.15,.28,.45)*exp(-abs(r-2.79)*17.)*e;
      float fade=1.-smoothstep(8.,34.,r);
      gl_FragColor=vec4(c,(.82+.18*smoothstep(1.9,2.75,r))*fade);
      #include <colorspace_fragment>
    }
  `,
    }),
  )
  floor.rotation.x = -Math.PI * 0.5
  floor.renderOrder = -2
  scene.add(floor)
}

export function createGarage(renderer, software, release) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.04, 80)
  const root = $('#garage'),
    pad = $('#turntable')
  const table = new T.Group(),
    map = studioMap(),
    paint = { value: new T.Color() }
  studioLight(scene)
  scene.add(table)
  platform(scene, paint)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let initial = 0,
    id = 0,
    model,
    select
  let angle = 0,
    pressed = null,
    spin = 0,
    last = 0,
    redraw = false,
    requested = 0
  function clear() {
    if (!model) return
    release(table)
    model = null
  }
  function frame(now) {
    requested = 0
    if (root.hidden) return
    const dt = Math.max(0, Math.min(0.075, (now - last) / 1000))
    last = now
    if (!pressed && Math.abs(spin) > 0.001) {
      angle += spin * dt
      spin *= Math.exp(-5.4 * dt)
      redraw = true
    }
    if (!software && !reduce.matches && !pressed && !document.hidden) {
      angle += dt * 0.15
      redraw = true
    }
    if (redraw && model) {
      const { left, top, width, height } = pad.getBoundingClientRect()
      const tall = [5, 10].includes(model.spec.id)
      const aim = tall ? 0.86 : model.spec.id === defaultCar ? 0.739 : 0.64
      camera.position.set(-5.71, tall ? 2.91 : 2.48, -5.76)
      camera.lookAt(0, aim, 0)
      const dist = Math.hypot(6.48, 4.88, camera.position.y - aim)
      const focal =
        Math.min(width / (model.spec.id === defaultCar ? 7.16 : 6.92), height / (tall ? 3.52 : 3.26)) *
        dist
      camera.fov = (2 * Math.atan(innerHeight / (2 * focal)) * 180) / Math.PI
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        (innerWidth - width) / 2 - left,
        (innerHeight - height) / 2 - top,
        innerWidth,
        innerHeight,
      )
      table.rotation.y = angle
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      redraw = false
    }
    if ((!software && !reduce.matches) || Math.abs(spin) > 0.001)
      requested = requestAnimationFrame(frame)
  }
  function render() {
    if (root.hidden) return
    redraw = true
    if (!requested) requested = requestAnimationFrame(frame)
  }
  const order = [roster[defaultCar], ...opponents(defaultCar)]
  const buttons = order.map((car, i) => {
    const b = document.createElement('button')
    const img = new Image()
    img.alt = ''
    img.src = portraits[car.id]
    img.draggable = false
    const name = document.createElement('span')
    name.textContent = car.name
    b.append(img, name)
    b.title = car.type + ' · ' + car.speed + ' km/h'
    b.dataset.car = car.id
    b.onclick = () => show(i)
    $('#lineup').append(b)
    return b
  })
  function show(index) {
    id = (index + roster.length) % roster.length
    const spec = order[id]
    $('#modelName h2').textContent = spec.name
    $('#modelNo').textContent = number(id + 1)
    $('#modelType').textContent = spec.type
    $('#garageHeader span').textContent = number(id + 1) + ' / ' + number(roster.length)
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === id)))
    const stats = [spec.speed, spec.power, spec.grip]
    document.querySelectorAll('#specs div').forEach((el, i) => {
      el.querySelector('b').textContent = stats[i]
      el.querySelector('i').style.setProperty(
        '--p',
        (i === 0 ? (stats[i] - 170) * 1.19 : stats[i] / 1.18) + '%',
      )
    })
    clear()
    paint.value.setHex(spec.paint)
    model = vehicle(table, spec.id, map)
    model.update(0, false)
    const reflected = model.group.clone()
    reflected.scale.y = -1
    reflected.traverse((o) => {
      if (o.material?.transparent) o.visible = false
    })
    table.add(reflected)
    spin = 0
    render()
  }
  function close(use = true) {
    if (root.hidden) return
    root.hidden = true
    document.body.classList.remove('showroom')
    if (requested) cancelAnimationFrame(requested)
    requested = 0
    pressed = null
    clear()
    select(use ? order[id].id : initial)
  }
  $('#takeCar').onclick = () => close()
  const rotate = (sign) => {
    angle += (sign * Math.PI) / 6
    spin = 0
    render()
  }
  $('#turnLeft').onclick = () => rotate(-1)
  $('#turnRight').onclick = () => rotate(1)
  pad.onpointerdown = (e) => {
    if (e.target !== pad || pressed) return
    pad.setPointerCapture(e.pointerId)
    pressed = { x: e.clientX, time: e.timeStamp, pid: e.pointerId }
    spin = 0
  }
  pad.onpointermove = (e) => {
    if (pressed?.pid !== e.pointerId) return
    const delta = ((e.clientX - pressed.x) * 6.8) / pad.offsetWidth
    angle += delta
    spin = T.MathUtils.clamp((delta * 1000) / Math.max(10, e.timeStamp - pressed.time), -5, 5)
    pressed.x = e.clientX
    pressed.time = e.timeStamp
    render()
  }
  pad.onpointercancel =
    pad.onlostpointercapture =
    pad.onpointerup =
      (e) => {
        if (pressed?.pid !== e.pointerId) return
        if (reduce.matches || e.timeStamp - pressed.time > 85) spin = 0
        pressed = null
        render()
      }
  window.addEventListener('resize', render)
  return {
    get active() {
      return !root.hidden
    },
    open(current, callback) {
      root.hidden = false
      document.body.classList.add('showroom')
      initial = current
      select = callback
      angle = 0
      last = performance.now()
      show(order.findIndex((c) => c.id === initial))
    },
    key(e) {
      if (e.code === 'Tab') return
      const cols = getComputedStyle($('#lineup')).gridTemplateColumns.split(' ').length
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols, KeyA: -1, KeyD: 1 }
      if (e.code in d) {
        e.preventDefault()
        if (!e.repeat) {
          show(id + d[e.code])
          buttons[id].focus({ preventScroll: true })
        }
      } else if (
        ['Enter', 'Space'].includes(e.code) &&
        (e.target.closest?.('#turntable button') ||
          (e.target.closest?.('#lineup button') && e.target !== buttons[id]))
      ) {
        return
      } else if (['Enter', 'Space', 'KeyG', 'KeyW', 'Escape'].includes(e.code)) {
        e.preventDefault()
        if (!e.repeat) close(e.code !== 'Escape')
      }
    },
  }
}
