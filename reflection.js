import * as T from 'three'

// A mirrored view projected onto the flat city / ice track. Lighting is
// reflected before the main colour pass so mist and paint stay independent.
export function reflections(surface, night) {
  const view = new T.PerspectiveCamera()
  const direction = new T.Vector3(),
    size = new T.Vector2()
  const clip = [new T.Plane(new T.Vector3(0, 1, 0), -0.023)]
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: true })
  const active = { value: 0 }
  const material = surface.material
  const roadShader = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    roadShader(shader)
    shader.uniforms.mirror = { value: target.texture }
    shader.uniforms.wetness = active
    shader.vertexShader =
      'varying vec4 screenPoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nscreenPoint=gl_Position;',
      )
    shader.fragmentShader =
      'varying vec4 screenPoint; uniform sampler2D mirror; uniform float wetness;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if(wetness>0.){
          vec2 uv=screenPoint.xy/screenPoint.w*vec2(.5,-.5)+.5;
          float wrinkle=texture2D(map,st*vec2(1.,.76)).r-rough;
          float ripple=wrinkle*(neon>.5 ? .68 : .11);
          vec2 shift=vec2(ripple*.26,ripple);
          vec3 reflected=texture2D(mirror,uv+shift).rgb*.5;
          reflected+=texture2D(mirror,uv+shift*.46+vec2(.001,.0035)).rgb*.25;
          reflected+=texture2D(mirror,uv+shift*1.27-vec2(.001,.005)).rgb*.25;
          float strength=wetness*(.48+.38*sheen+.14*stripe)*(1.-.86*scatter);
          outgoingLight=mix(outgoingLight,reflected,clamp(strength,0.,.62));
        }
        #include <opaque_fragment>
      `,
      )
  }
  return {
    render(renderer, scene, camera, enabled) {
      active.value = 0
      if (!enabled) return
      renderer.getDrawingBufferSize(size)
      const ratio = Math.min(1, 940 / size.x, 630 / size.y)
      target.setSize(Math.max(1, Math.floor(size.x * ratio)), Math.max(1, Math.floor(size.y * ratio)))
      view.position.copy(camera.position)
      view.position.y *= -1
      camera.getWorldDirection(direction)
      direction.y *= -1
      view.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      view.up.x *= -1
      view.up.z *= -1
      view.lookAt(direction.add(view.position))
      view.projectionMatrix.copy(camera.projectionMatrix)
      view.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
      view.far = camera.far
      const oldTarget = renderer.getRenderTarget()
      const oldClip = renderer.clippingPlanes
      const oldAuto = renderer.shadowMap.autoUpdate
      surface.visible = false
      try {
        renderer.clippingPlanes = clip
        renderer.setRenderTarget(target)
        renderer.shadowMap.autoUpdate = false
        renderer.render(scene, view)
        active.value = night ? 0.55 : 0.31
      } finally {
        renderer.setRenderTarget(oldTarget)
        renderer.clippingPlanes = oldClip
        renderer.shadowMap.autoUpdate = oldAuto
        surface.visible = true
      }
    },
    dispose() {
      target.dispose()
    },
  }
}
