import * as T from 'three'

// A lens pass for thrust only. The centre follows the projected vanishing
// point and a second mask follows the car itself, including on tight turns.
export function speedLens(renderer, software) {
  const size = new T.Vector2()
  const texture = new T.WebGLRenderTarget(1, 1, { samples: software ? 0 : 2 })
  texture.texture.colorSpace = T.SRGBColorSpace
  const scene = new T.Scene(),
    lens = new T.Camera()
  const point = new T.Vector3(),
    hero = new T.Vector3()
  const uniforms = {
    screen: { value: texture.texture },
    focus: { value: new T.Vector2() },
    anchor: { value: new T.Vector2() },
    amount: { value: 0 },
    rocket: { value: 0 },
    elapsed: { value: 0 },
    ignition: { value: 0 },
    ratio: { value: 1 },
    guard: { value: 0.26 },
  }
  const filter = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      uniform sampler2D screen;
      uniform vec2 focus,anchor;
      uniform float amount,rocket,elapsed,ignition,ratio,guard;
      varying vec2 coord;
      float hash(float x){
        vec3 p=fract(vec3(x)*vec3(.1073,.1031,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      // Each tapered streak has its own travel time, colour, head and soft
      // outer glow. The layers race out at different depths.
      vec3 filament(float angle,float radius,float number,float rate,float width,float seed){
        float channel=angle*number+seed;
        float id=floor(channel);
        float a=hash(id+seed);
        float b=hash(id+28.113+seed);
        float phase=fract(elapsed*rate*(.76+.55*b)+a);
        float head=.23+1.58*phase*phase;
        float reach=(.22+.46*a)*(.51+phase);
        float t=clamp((head-radius)/reach,0.,1.);
        float tail=smoothstep(.0,.088,t)*(1.-smoothstep(.15,1.,t));
        float distanceFromLine=abs(fract(channel)-(.17+.66*b));
        float beam=distanceFromLine/(.009+width*(.28+.86*a)*(.46+.61*tail));
        float core=exp(-beam*beam*1.7);
        float halo=exp(-beam*.53);
        float strength=tail*(core*1.6+halo*.33)*(.46+1.14*a);
        vec3 cold=mix(vec3(.045,.35,1.),vec3(.61,.97,1.),a);
        vec3 fire=mix(vec3(1.,.165,.038),vec3(1.,.69,.16),a);
        return mix(cold,fire,step(.66,b)*rocket)*strength;
      }
      void main(){
        vec2 delta=coord-focus;
        vec2 p=delta*vec2(2.,2.);
        float r=length(p);
        float angle=atan(p.y,p.x)/6.28318530718+.5;
        float protect=smoothstep(.54,1.,length((coord-anchor)*vec2(ratio,1.33))/guard);
        float edge=smoothstep(.32,1.23,r)*protect;
        float rush=amount*edge;
        float flash=exp(-ignition*6.)*rocket;
        float wave=1.-smoothstep(.017,.13,abs(r-ignition*3.35));
        vec2 center=coord-delta*wave*.018*flash*protect;
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec2 blur=delta*rush*(.084+rocket*.086+flash*.18);
        vec3 base=texture2D(screen,center).rgb;
        if(rush>.002){
          vec3 sum=vec3(0.);
          for(int i=0;i<10;i++){
            float fade=(float(i)+jitter)*.1;
            sum+=texture2D(screen,center-blur*fade).rgb;
          }
          vec3 smeared=sum*.1;
          smeared.r=mix(smeared.r,texture2D(screen,center+.011*delta*rush).r,.26);
          smeared.b=mix(smeared.b,texture2D(screen,center-.012*delta*rush).b,.32);
          base=mix(base,smeared,min(1.,rush*3.25));
          vec3 rays=filament(angle,r,123.,1.45,.052,73.85);
          rays+=.53*filament(angle,r,279.,1.96,.067,838.1);
          rays+=.38*filament(angle,r,72.,1.02,.105,42.3);
          float scatter=pow(hash(floor(angle*437.)),5.)*.095;
          float shade=1.-.41*rush;
          base=base*shade + rush*(rays*.83+vec3(.024,.138,.37)*(.47+scatter*4.));
          base+=flash*wave*edge*vec3(.24,.78,1.1);
        }
        base+=vec3(.151,.238,.39)*flash*.64;
        gl_FragColor=vec4(base,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const panel = new T.Mesh(new T.PlaneGeometry(2, 2), filter)
  panel.frustumCulled = false
  scene.add(panel)
  return (world, camera, car, road, state, push, control) => {
    if (push < 0.017 || control === 0) {
      renderer.render(world, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    texture.setSize(size.x, size.y)
    renderer.setRenderTarget(texture)
    renderer.render(world, camera)
    renderer.setRenderTarget(null)
    point.copy(car.position).addScaledVector(road.tangent, 54).project(camera)
    hero.copy(car.position)
    hero.y += 0.63
    hero.project(camera)
    uniforms.focus.value.set(
      T.MathUtils.clamp(0.5 + 0.5 * point.x, 0.38, 0.62),
      T.MathUtils.clamp(0.5 + 0.5 * point.y, 0.48, 0.66),
    )
    uniforms.anchor.value.set(0.5 + 0.5 * hero.x, 0.5 + 0.5 * hero.y)
    uniforms.guard.value =
      hero.z > 1
        ? 0.01
        : Math.min(
            0.37,
            (1.38 * camera.projectionMatrix.elements[5]) /
              Math.max(1, camera.position.distanceTo(car.position)),
          )
    uniforms.ratio.value = camera.aspect
    uniforms.amount.value = control * Math.min(1, push * (state.rocket ? 1 : 0.5))
    uniforms.rocket.value = state.rocket ? 1 : 0
    uniforms.elapsed.value = state.elapsed
    uniforms.ignition.value = state.rocket ? 3.15 - state.rocket : 10
    renderer.render(scene, lens)
  }
}
