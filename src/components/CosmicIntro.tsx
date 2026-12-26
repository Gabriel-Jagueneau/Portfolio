import { useEffect, useRef, useState } from 'react'
import { GlassActionButton, GlassCounter, GlassLayer } from '@/components/liquid-glass'

type CosmicIntroProps = {
  loadProgress?: number
  assetsReady?: boolean
  onPrepareEnter: () => Promise<void>
  onEnter: () => void
}

const COSMIC_VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

// Lightweight 1-pass FBM cosmic nebula cloud shader inspired by Spline "World"
const COSMIC_FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float stars(vec2 uv, float scale, float density, float t) {
  vec2 gv = fract(uv * scale) - 0.5;
  vec2 id = floor(uv * scale);
  float rnd = hash(id);
  if (rnd < density) return 0.0;
  vec2 offset = vec2(hash(id + 13.7), hash(id + 29.3)) - 0.5;
  float d = length(gv - offset * 0.55);
  float twinkle = 0.55 + 0.45 * sin(t * (1.6 + rnd * 3.0) + rnd * 6.2831);
  return smoothstep(0.06, 0.0, d) * twinkle * smoothstep(density, 1.0, rnd);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec2 p = uv + (uMouse - 0.5) * 0.16;
  float t = uTime * 0.11;

  // Domain-warped cosmic nebula clouds
  vec2 q = vec2(
    fbm(p * 1.15 + vec2(0.0, t * 0.85)),
    fbm(p * 1.15 + vec2(5.2, 1.3 - t * 0.65))
  );
  vec2 r = vec2(
    fbm(p * 1.6 + 2.4 * q + vec2(1.7, 9.2) + t * 0.5),
    fbm(p * 1.6 + 2.4 * q + vec2(8.3, 2.8) - t * 0.42)
  );
  float cloud = fbm(p * 1.35 + 2.1 * r);
  float ridge = pow(clamp(fbm(p * 2.2 - 1.6 * r + vec2(t * 0.35)), 0.0, 1.0), 1.8);

  // Deep obsidian void with 3 distinct, airy brand-colored cloud lobes (low opacity)
  vec3 col = vec3(0.045, 0.048, 0.062);
  vec3 brandYellow = vec3(0.933, 1.0, 0.0);
  vec3 brandCyan = vec3(0.0, 0.682, 1.0);
  vec3 brandMagenta = vec3(1.0, 0.0, 0.949);

  // Softly drifting spatial anchors so all 3 colors stay clearly distinct
  vec2 yCenter = vec2(-0.46 + sin(uTime * 0.14) * 0.10, 0.24 + cos(uTime * 0.11) * 0.08);
  vec2 cCenter = vec2(0.46 + cos(uTime * 0.12) * 0.10, 0.08 + sin(uTime * 0.15) * 0.09);
  vec2 mCenter = vec2(-0.06 + sin(uTime * 0.10 + 1.8) * 0.12, -0.34 + cos(uTime * 0.13) * 0.07);

  float wisp = smoothstep(0.28, 0.88, cloud * 0.72 + ridge * 0.42);
  float yMask = exp(-dot(p - yCenter, p - yCenter) * 2.15) * (0.42 + 0.58 * wisp);
  float cMask = exp(-dot(p - cCenter, p - cCenter) * 1.95) * (0.45 + 0.55 * wisp);
  float mMask = exp(-dot(p - mCenter, p - mCenter) * 2.05) * (0.42 + 0.58 * wisp);

  col += brandYellow * yMask * 0.22;
  col += brandCyan * cMask * 0.30;
  col += brandMagenta * mMask * 0.24;

  // Delicate starlight wisps along cloud crests (crisp white reflections)
  float crest = smoothstep(0.54, 0.94, ridge * r.y * 1.42);
  col += mix(brandCyan, vec3(1.0), 0.78) * crest * 0.22;

  // Multi-layer delicate starfield
  vec2 sUv = uv + (uMouse - 0.5) * 0.04;
  float st = stars(sUv, 14.0, 0.86, uTime) * 0.52
           + stars(sUv + 0.37, 26.0, 0.90, uTime * 1.15) * 0.34;
  col += vec3(0.95, 0.97, 1.0) * st;

  // Soft vignette framing the centered loader / CTA
  float vig = smoothstep(1.75, 0.28, length(uv * vec2(0.92, 1.06)));
  col *= mix(0.58, 1.0, vig);

  gl_FragColor = vec4(col, 1.0);
}
`

const COSMIC_SWEEP_COLORS: readonly string[] = ['#5b3dff', '#ff00f2', '#00aeff', '#eeff00']
const COSMIC_SWEEP_TUNE = {
  wave: {
    anticipation: 0.08,
    travel: 1.55,
    rimFade: 1.1,
  },
}

const ONE_DIGIT_FORMAT: Intl.NumberFormatOptions = {
  minimumIntegerDigits: 1,
  maximumFractionDigits: 0,
}

const getEntryY = () =>
  typeof window !== 'undefined' ? -(window.innerHeight / 2) - 24 : -420

const MORPH_TARGETS = {
  cell: { w: 52, h: 28, r: 14 },
  loading: { w: 300, h: 172, r: 30 },
  morphing: { w: 254, h: 48, r: 24 },
} as const

export function CosmicIntro({
  loadProgress = 1,
  assetsReady = true,
  onPrepareEnter,
  onEnter,
}: CosmicIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const loadProgressRef = useRef(loadProgress)
  const assetsReadyRef = useRef(assetsReady)
  useEffect(() => {
    loadProgressRef.current = loadProgress
  }, [loadProgress])
  useEffect(() => {
    assetsReadyRef.current = assetsReady
  }, [assetsReady])
  const morphStateRef = useRef({
    w: 52,
    h: 28,
    r: 14,
    y: getEntryY(),
    vw: 0,
    vh: 0,
    vr: 0,
    vy: 0,
  })
  const [phase, setPhase] = useState<'cell' | 'loading' | 'morphing' | 'ready'>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'loading'
      : 'cell'
  )
  const [contentVisible, setContentVisible] = useState(false)
  const [barProgress, setBarProgress] = useState(0)
  const [displayPct, setDisplayPct] = useState(0)
  const [heroVisible, setHeroVisible] = useState(false)
  const [morphShellDone, setMorphShellDone] = useState(false)

  // Real 60fps spring driving width, height, border-radius & vertical entry (top -> center)
  // directly on the DOM, dispatching `glass-measure` each frame so Liquid Glass's WebGL2
  // lens stays pixel-locked with zero CSS layout transition lag or side glitching.
  useEffect(() => {
    if (phase === 'ready') return
    const anchor = anchorRef.current
    const host = anchor?.querySelector<HTMLElement>('[data-glass-host]')
    if (!anchor || !host) return

    const target = {
      ...MORPH_TARGETS[phase],
      y: phase === 'cell' ? getEntryY() : phase === 'morphing' ? 114 : 0,
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const st = morphStateRef.current

    const apply = (w: number, h: number, r: number, y: number) => {
      anchor.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`
      host.style.width = `${w.toFixed(2)}px`
      host.style.height = `${h.toFixed(2)}px`
      host.style.borderRadius = `${r.toFixed(2)}px`
      host.dispatchEvent(new Event('glass-measure'))
    }

    if (reduced || phase === 'cell') {
      st.w = target.w
      st.h = target.h
      st.r = target.r
      st.y = reduced ? 0 : target.y
      st.vw = 0
      st.vh = 0
      st.vr = 0
      st.vy = 0
      apply(target.w, target.h, target.r, st.y)
      return
    }

    // Gravity-driven liquid bounce on vertical drop (zeta ≈ 0.46) + gentle harmonic
    // bounce on card expansion (zeta ≈ 0.56). Morph into the button stays sleek & taut.
    const stiffness = phase === 'morphing' ? 210 : 165
    const damping = phase === 'morphing' ? 27 : 14.5
    const yStiffness = phase === 'morphing' ? 195 : 155
    const yDamping = phase === 'morphing' ? 25 : 11.5

    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
      last = now

      const axW = (target.w - st.w) * stiffness - st.vw * damping
      const axH = (target.h - st.h) * stiffness - st.vh * damping
      const axR = (target.r - st.r) * stiffness - st.vr * damping
      const axY = (target.y - st.y) * yStiffness - st.vy * yDamping

      st.vw += axW * dt
      st.vh += axH * dt
      st.vr += axR * dt
      st.vy += axY * dt

      st.w += st.vw * dt
      st.h += st.vh * dt
      st.r += st.vr * dt
      st.y += st.vy * dt

      // Real liquid squash-and-stretch deformation driven by vertical velocity:
      // falling fast elongates vertically; bouncing squashes wider & flatter.
      const deform = phase === 'loading' ? Math.max(-18, Math.min(18, st.vy * 0.011)) : 0
      const visualW = Math.max(12, st.w - deform * 0.9)
      const visualH = Math.max(12, st.h + deform * 0.9)
      const visualR = Math.max(4, Math.min(st.r, Math.min(visualW, visualH) / 2))

      const settled =
        Math.abs(target.w - st.w) < 0.15 &&
        Math.abs(target.h - st.h) < 0.15 &&
        Math.abs(target.r - st.r) < 0.15 &&
        Math.abs(target.y - st.y) < 0.15 &&
        Math.abs(st.vw) < 0.5 &&
        Math.abs(st.vh) < 0.5 &&
        Math.abs(st.vr) < 0.5 &&
        Math.abs(st.vy) < 0.5

      if (settled) {
        st.w = target.w
        st.h = target.h
        st.r = target.r
        st.y = target.y
        st.vw = 0
        st.vh = 0
        st.vr = 0
        st.vy = 0
        apply(target.w, target.h, target.r, target.y)
        return
      }

      apply(visualW, visualH, visualR, st.y)
      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  // Step 1: Start as a 1cm x 1cm (38x38px) glass cell, then expand into the loading panel.
  useEffect(() => {
    if (phase !== 'cell') return
    let raf1 = 0
    let raf2 = 0
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setPhase('loading')
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [phase])

  // Fade loader content in after the 1cm cell begins opening into the panel.
  useEffect(() => {
    if (phase !== 'loading') return
    const id = window.setTimeout(() => setContentVisible(true), 220)
    return () => window.clearTimeout(id)
  }, [phase])

  // Step 3: After the panel finishes morphing into the button capsule, hand over
  // to the interactive Liquid GlassActionButton without any jump or flash.
  useEffect(() => {
    if (phase !== 'morphing') return
    const id = window.setTimeout(() => setPhase('ready'), 620)
    return () => window.clearTimeout(id)
  }, [phase])

  // Keep the morphing glass shell alive for 320ms during the crossfade so WebGL2 never flashes
  useEffect(() => {
    if (phase !== 'ready') return
    const id = window.setTimeout(() => setMorphShellDone(true), 320)
    return () => window.clearTimeout(id)
  }, [phase])

  // Step 2: Smooth GPU progress bar + paced real-digit GlassCounter updates (every ~165ms)
  // starting once the card has opened so the expansion reads cleanly first.
  useEffect(() => {
    if (phase !== 'loading') return
    let raf = 0
    let done = false
    let morphTimer = 0
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const startDelay = reduced ? 0 : 420
    const minDuration = 1650
    let start = 0
    let lastDigitUpdate = 0
    let lastShown = 0

    const delayTimer = window.setTimeout(() => {
      if (done) return
      start = performance.now()
      lastDigitUpdate = start

      const tick = (now: number) => {
        if (done) return
        const elapsed = now - start
        const pageDone = document.readyState === 'complete' && assetsReadyRef.current
        const realCap = assetsReadyRef.current ? 1.0 : Math.min(0.95, Math.max(0.08, loadProgressRef.current))
        const timeT = Math.min(1, elapsed / minDuration)
        const eased = 1 - Math.pow(1 - timeT, 2.15)
        const target = Math.min(realCap, Math.max(0, eased))

        setBarProgress(target)

        const rawPct = Math.min(100, Math.max(lastShown, Math.round(target * 100)))
        // Ensure we always stop at 99 before stepping to 100 so tens (9->0) and ones (9->0)
        // each roll a single synchronized notch instead of flashing 107/108/109.
        let nextPct = rawPct
        if (lastShown < 99 && rawPct >= 100) nextPct = 99
        if (lastShown === 99 && rawPct >= 100 && pageDone && now - lastDigitUpdate >= 220) {
          nextPct = 100
        }

        const isFinal = nextPct === 100 && pageDone
        if (nextPct > lastShown && (isFinal || now - lastDigitUpdate >= 165)) {
          lastShown = nextPct
          lastDigitUpdate = now
          setDisplayPct(nextPct)
        }

        if (isFinal && lastShown === 100) {
          done = true
          // Wait for the 3 drums to land crisply on "100%", then morph the panel into the button
          morphTimer = window.setTimeout(() => {
            setContentVisible(false)
            setHeroVisible(true)
            setPhase('morphing')
          }, 760)
          return
        }
        raf = requestAnimationFrame(tick)
      }

      raf = requestAnimationFrame(tick)
    }, startDelay)

    return () => {
      done = true
      window.clearTimeout(delayTimer)
      window.clearTimeout(morphTimer)
      cancelAnimationFrame(raf)
    }
  }, [phase])

  // Lightweight 1-pass WebGL cosmic nebula cloud shader
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh)
        return null
      }
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, COSMIC_VERT)
    const fs = compile(gl.FRAGMENT_SHADER, COSMIC_FRAG)
    if (!vs || !fs) return

    const prog = gl.createProgram()
    if (!prog) return
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(prog, 'uRes')
    const uTime = gl.getUniformLocation(prog, 'uTime')
    const uMouse = gl.getUniformLocation(prog, 'uMouse')

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }
    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / Math.max(1, window.innerWidth)
      mouse.ty = 1 - e.clientY / Math.max(1, window.innerHeight)
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
      const w = Math.max(1, Math.floor(window.innerWidth * dpr))
      const h = Math.max(1, Math.floor(window.innerHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      if (uRes) gl.uniform2f(uRes, w, h)
    }
    resize()
    window.addEventListener('resize', resize, { passive: true })

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let raf = 0
    const t0 = performance.now()
    const render = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.05
      mouse.y += (mouse.ty - mouse.y) * 0.05
      if (uTime) gl.uniform1f(uTime, reduced ? 4.2 : (now - t0) * 0.001 + 4.2)
      if (uMouse) gl.uniform2f(uMouse, mouse.x, mouse.y)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (!reduced) raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', resize)
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  return (
    <div
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 26% 36%, rgba(238,255,0,0.12) 0%, transparent 42%), radial-gradient(circle at 76% 46%, rgba(0,174,255,0.16) 0%, transparent 46%), radial-gradient(circle at 48% 78%, rgba(255,0,242,0.13) 0%, transparent 44%), #0b0c12',
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div className="relative z-10 flex items-center justify-center px-6 text-center">
        {/* Dead-center glass anchor: emerges from top edge -> expands into loader -> morphs into button */}
        <div
          ref={anchorRef}
          className="relative flex items-center justify-center"
          style={{
            transform: `translate3d(0, ${morphStateRef.current.y}px, 0)`,
            willChange: phase === 'ready' ? undefined : 'transform',
          }}
        >
          {/* Profile photo & short intro roll up like the loader drums right above the capsule */}
          <div
            className="pointer-events-none absolute bottom-[calc(100%+32px)] left-1/2 flex w-[min(92vw,560px)] -translate-x-1/2 flex-col items-center gap-5"
            aria-hidden={!heroVisible}
          >
            <div className="overflow-hidden rounded-full p-2">
              <img
                src="images/photo-perso.webp"
                alt="Gabriel Jagueneau"
                className={`size-24 rounded-full border border-white/25 object-cover transition-[transform,opacity] duration-550 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:size-28 ${
                  heroVisible
                    ? 'translate-y-0 opacity-100'
                    : 'translate-y-[115%] opacity-0'
                }`}
              />
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="overflow-hidden py-0.5">
                <h1
                  className={`text-3xl font-bold tracking-[-0.03em] text-white transition-[transform,opacity] duration-550 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:text-4xl ${
                    heroVisible
                      ? 'translate-y-0 opacity-100 delay-75'
                      : 'translate-y-[120%] opacity-0'
                  }`}
                >
                  Hi, I&apos;m Gabriel.
                </h1>
              </div>
              <div className="overflow-hidden py-0.5">
                <p
                  className={`max-w-[480px] text-[15px] leading-snug text-white/70 transition-[transform,opacity] duration-550 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    heroVisible
                      ? 'translate-y-0 opacity-100 delay-150'
                      : 'translate-y-[120%] opacity-0'
                  }`}
                >
                  Future Agronomy Engineer, Student-Entrepreneur &amp; Multi-stack Developer.
                </p>
              </div>
            </div>
          </div>
          {/* Morphing glass shell: stays painted underneath during the crossfade so WebGL2 never flashes */}
          {!morphShellDone && (
            <div
              data-glass-host=""
              className={`relative flex items-center justify-center border border-white/15 bg-white/10 p-0 text-white outline-none select-none backdrop-blur-md transition-opacity duration-300 ease-out motion-reduce:transition-none ${
                phase === 'ready' ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
              style={{
                width: morphStateRef.current.w,
                height: morphStateRef.current.h,
                borderRadius: morphStateRef.current.r,
                willChange: phase === 'ready' ? 'opacity' : 'width, height, border-radius',
              }}
            >
              <GlassLayer material="clear" surface="hybrid" live swell={false} />
              <div className="pointer-events-none relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit]">
                {/* Loader content: rises in from below, rolls UP out of view at 100% */}
                <div
                  className={`absolute flex w-[300px] flex-col items-center gap-4 px-8 py-7 transition-[opacity,transform,filter] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    contentVisible
                      ? 'translate-y-0 opacity-100 blur-0'
                      : phase === 'morphing' || phase === 'ready'
                        ? '-translate-y-5 opacity-0 blur-[6px]'
                        : 'translate-y-4 opacity-0 blur-[6px]'
                  }`}
                >
                  <span className="text-[11px] font-semibold tracking-[0.22em] text-white/65 uppercase">
                    Loading experience
                  </span>

                  {(() => {
                    const clamped = Math.min(100, Math.max(0, displayPct))
                    const hundreds = Math.floor(clamped / 100)
                    const tens = Math.floor((clamped % 100) / 10)
                    const ones = clamped % 10
                    return (
                      <div className="flex items-baseline justify-center gap-0.5 text-[52px] leading-none font-bold tracking-tight text-white tabular-nums">
                        <span
                          className={`inline-flex overflow-hidden transition-all duration-300 ${
                            hundreds > 0 ? 'w-[0.68em] opacity-100' : 'w-0 opacity-0'
                          }`}
                          aria-hidden={hundreds === 0}
                        >
                          <GlassCounter value={hundreds} format={ONE_DIGIT_FORMAT} />
                        </span>
                        <span
                          className={`inline-flex overflow-hidden transition-all duration-300 ${
                            clamped >= 10 ? 'w-[0.68em] opacity-100' : 'w-0 opacity-0'
                          }`}
                          aria-hidden={clamped < 10}
                        >
                          <GlassCounter value={tens} format={ONE_DIGIT_FORMAT} />
                        </span>
                        <GlassCounter value={ones} format={ONE_DIGIT_FORMAT} />
                        <span className="ml-0.5 text-xl font-medium text-white/65">%</span>
                      </div>
                    )
                  })()}

                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full w-full origin-left rounded-full"
                      style={{
                        transform: `scaleX(${Math.max(0.02, Math.min(1, barProgress))})`,
                        background: 'linear-gradient(90deg, #eeff00 0%, #00aeff 50%, #ff00f2 100%)',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Pre-warmed GlassActionButton mounted invisible during morphing so its first WebGL2 frame
              is already ready before it crossfades in seamlessly at phase === 'ready' */}
          {(phase === 'morphing' || phase === 'ready') && (
            <div
              className={`flex items-center justify-center transition-opacity duration-250 ease-out motion-reduce:transition-none ${
                morphShellDone ? 'relative' : 'absolute inset-0'
              } ${
                phase === 'ready' ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              <GlassActionButton
                size="lg"
                material="clear"
                className="pl-4! text-white"
                pendingLabel="Entering"
                successLabel="Welcome"
                onAction={onPrepareEnter}
                sweep={{
                  from: 'center',
                  colors: COSMIC_SWEEP_COLORS,
                  tune: COSMIC_SWEEP_TUNE,
                  change: onEnter,
                }}
              >
                Start the experience
              </GlassActionButton>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
