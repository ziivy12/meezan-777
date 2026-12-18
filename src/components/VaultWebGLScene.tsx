import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Light-mode 3D topographic silk & emerald-contour terrain shader for Meezan 777.
 * Uses THREE.Timer, proper linear->sRGB color encoding, GPU disposal, and reduced-motion safety.
 */
export default function VaultWebGLScene() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#f1f5f4')
    scene.fog = new THREE.Fog('#f1f5f4', 8, 22)

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      45,
    )
    camera.position.set(0, 3.6, 8.6)
    camera.lookAt(0, -0.3, 0)

    // Sculpted topographic contour terrain shader
    const planeGeo = new THREE.PlaneGeometry(24, 15, 110, 72)
    const terrainMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uBaseColor: { value: new THREE.Color('#f2f6f5') },
        uMidColor: { value: new THREE.Color('#ccebe3') },
        uDeepColor: { value: new THREE.Color('#0f7f6b') },
        uAccentColor: { value: new THREE.Color('#d95a34') },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uMouse;
        varying vec2 vUv;
        varying float vElevation;

        void main() {
          vUv = uv;
          vec3 pos = position;

          float wave1 = sin(pos.x * 0.42 + uTime * 0.48 + uMouse.x * 0.8) * 0.62;
          float wave2 = cos(pos.y * 0.55 - uTime * 0.36 + uMouse.y * 0.7) * 0.48;
          float wave3 = sin((pos.x * 0.32 + pos.y * 0.45) + uTime * 0.25) * 0.36;
          float ridge = cos(pos.x * 0.85 - pos.y * 0.45 + uTime * 0.22) * 0.16;

          float elevation = wave1 + wave2 + wave3 + ridge;
          pos.z += elevation;
          vElevation = elevation;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uBaseColor;
        uniform vec3 uMidColor;
        uniform vec3 uDeepColor;
        uniform vec3 uAccentColor;
        varying vec2 vUv;
        varying float vElevation;

        void main() {
          // Smooth normalized elevation [0..1]
          float h = clamp((vElevation + 1.45) / 2.9, 0.0, 1.0);

          // Crisp topographic elevation bands
          float contourVal = fract(h * 11.0);
          float contourLine = 1.0 - smoothstep(0.0, 0.055, min(contourVal, 1.0 - contourVal));

          // Secondary fine index contour
          float majorVal = fract(h * 3.0);
          float majorLine = 1.0 - smoothstep(0.0, 0.032, min(majorVal, 1.0 - majorVal));

          // Soft painterly sunlit surface color
          vec3 col = mix(uBaseColor, uMidColor, smoothstep(0.18, 0.8, h));
          col = mix(col, uDeepColor, contourLine * 0.36);
          col = mix(col, uAccentColor, majorLine * smoothstep(0.5, 0.94, h) * 0.46);

          // Gentle edge vignette into canvas background so edges vanish seamlessly
          float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x)
                         * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
          col = mix(uBaseColor, col, edgeFade);

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })

    const terrain = new THREE.Mesh(planeGeo, terrainMat)
    terrain.rotation.x = -Math.PI * 0.42
    terrain.position.y = -1.35
    scene.add(terrain)

    // Floating precision golden-emerald orbital coin rings in upper atmosphere
    const ringGroup = new THREE.Group()
    ringGroup.position.set(3.2, 1.9, -2.5)
    scene.add(ringGroup)

    const outerRingGeo = new THREE.TorusGeometry(2.1, 0.025, 16, 96)
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#0f7f6b',
      transparent: true,
      opacity: 0.24,
    })
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat)
    ringGroup.add(outerRing)

    const innerRingGeo = new THREE.TorusGeometry(1.45, 0.03, 16, 80)
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: '#d95a34',
      transparent: true,
      opacity: 0.28,
    })
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat)
    innerRing.rotation.x = Math.PI * 0.35
    ringGroup.add(innerRing)

    // Subtle luminous floating mineral motes
    const particleCount = 90
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16
      positions[i * 3 + 1] = Math.random() * 5.2 - 0.8
      positions[i * 3 + 2] = (Math.random() - 0.5) * 9 - 1
    }
    const pointsGeo = new THREE.BufferGeometry()
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const pointsMat = new THREE.PointsMaterial({
      color: '#0d6e5d',
      size: 0.075,
      transparent: true,
      opacity: 0.32,
    })
    const particles = new THREE.Points(pointsGeo, pointsMat)
    scene.add(particles)

    const targetMouse = new THREE.Vector2(0, 0)
    const smoothMouse = new THREE.Vector2(0, 0)
    let scrollFactor = 0

    const onPointerMove = (e: PointerEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1
      targetMouse.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    const onScroll = () => {
      scrollFactor = Math.min(1, window.scrollY / 900)
    }
    const onResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    const timer = new THREE.Timer()
    timer.connect(document)

    const renderFrame = () => {
      if (document.hidden) return
      timer.update()
      const elapsed = reducedMotion ? 1.2 : timer.getElapsed()

      smoothMouse.lerp(targetMouse, 0.045)
      terrainMat.uniforms.uTime.value = elapsed
      terrainMat.uniforms.uMouse.value.copy(smoothMouse)

      camera.position.x = smoothMouse.x * 0.55
      camera.position.y = 3.6 - scrollFactor * 0.9 + smoothMouse.y * 0.25
      camera.lookAt(0, -0.35 - scrollFactor * 0.35, 0)

      ringGroup.rotation.z = elapsed * 0.14
      ringGroup.rotation.y = elapsed * 0.2 + smoothMouse.x * 0.35
      particles.rotation.y = elapsed * 0.025

      renderer.render(scene, camera)
    }

    if (reducedMotion) {
      renderFrame()
    } else {
      renderer.setAnimationLoop(renderFrame)
    }

    return () => {
      renderer.setAnimationLoop(null)
      timer.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      planeGeo.dispose()
      terrainMat.dispose()
      outerRingGeo.dispose()
      outerRingMat.dispose()
      innerRingGeo.dispose()
      innerRingMat.dispose()
      pointsGeo.dispose()
      pointsMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print"
    />
  )
}
