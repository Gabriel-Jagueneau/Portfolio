import { useCallback, useEffect, useRef, useState } from 'react'
import { GlassSurfaceProvider } from '@/components/liquid-glass'
import legacyMarkup from '@/data/legacy-markup.json'
import { CosmicIntro } from './components/CosmicIntro'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { About } from './components/About'
import { Experience } from './components/Experience'
import { Projects } from './components/Projects'
import { Showcase } from './components/Showcase'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'

declare global {
  interface Window {
    AOS?: { init: () => void; refresh: () => void }
  }
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

export function App() {
  const initializedRef = useRef(false)
  const treeStartedRef = useRef(false)
  const treeInitFnRef = useRef<((cb?: () => void, opts?: { skipIntro?: boolean }) => void) | null>(null)
  const [entered, setEntered] = useState(false)
  const [loadProgress, setLoadProgress] = useState(0.08)
  const [assetsReady, setAssetsReady] = useState(false)

  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true

    const preloadImage = (src: string) =>
      new Promise<void>((resolve) => {
        const img = new Image()
        img.onload = () => resolve()
        img.onerror = () => resolve()
        img.src = src
      })

    const waitForWindowLoad = () =>
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise<void>((resolve) => window.addEventListener('load', () => resolve(), { once: true }))

    // Yield briefly so the lightweight cosmic intro & loader droplet paint first,
    // then genuinely preload ALL scripts, images, fonts & the mature 3D tree behind the loader.
    void (async () => {
      const [
        { initWebGLTree },
        { initializeOrbits },
        { initCardHover },
        { initConfetti },
        { initMacUI },
        { initMac3D },
        { initDynamicDates },
        { initBentoGrid },
      ] = await Promise.all([
        import('../js/tree-3d.js'),
        import('../js/cards-physics.js'),
        import('../js/card-hover.js'),
        import('../js/confetti.js'),
        import('../js/mac-ui.js'),
        import('../js/mac-3d.js'),
        import('../js/dynamic-dates.js'),
        import('../js/bento-grid.js'),
      ])
      setLoadProgress(0.28)

      treeInitFnRef.current = initWebGLTree

      initDynamicDates()
      initBentoGrid()
      initializeOrbits()
      initCardHover()
      initConfetti()
      initMacUI()
      initMac3D()
      setLoadProgress(0.45)

      // Mount Wayglim dynamic wallpaper after #imagurrrr / [data-wayglim] exists in DOM
      if (
        document.querySelector('[data-wayglim="wl-6mx099"]:not([data-wayglim-ready])') &&
        !document.querySelector('script[data-wayglim-loader]')
      ) {
        const s = document.createElement('script')
        s.src = '/wayglim.js'
        s.async = false
        s.dataset.wayglimLoader = 'true'
        document.body.appendChild(s)
      }

      // Preload critical images & webfonts in parallel
      await Promise.all([
        preloadImage('images/photo-perso.webp'),
        preloadImage('images/tree-bark.webp'),
        document.fonts?.ready ?? Promise.resolve(),
      ])
      setLoadProgress(0.68)

      // Give the browser a quick breath so the loader stays silky, then build the mature 3D tree
      // INSIDE the loader so clicking "Start the experience" never freezes Chrome.
      await wait(120)
      if (!treeStartedRef.current) {
        treeStartedRef.current = true
        initWebGLTree(
          () => {
            if (window.AOS) {
              window.AOS.init()
              window.AOS.refresh()
            }
          },
          { skipIntro: true },
        )
      }
      setLoadProgress(0.90)

      await waitForWindowLoad()
      // Two rAF ticks let WebGL shaders & textures finish uploading before marking 100% ready
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
      setLoadProgress(1)
      setAssetsReady(true)
    })()
  }, [])

  // Everything heavy is already preloaded during CosmicIntro, so entering is instant and smooth
  const handlePrepareEnter = useCallback(async () => {
    if (!treeStartedRef.current) {
      treeStartedRef.current = true
      const initTree = treeInitFnRef.current
        ?? (await import('../js/tree-3d.js')).initWebGLTree
      initTree(
        () => {
          if (window.AOS) {
            window.AOS.init()
            window.AOS.refresh()
          }
        },
        { skipIntro: true },
      )
    }
    await wait(240)
  }, [])

  // Executed synchronously inside GlassActionButton's View Transition wave sweep
  const handleEnterSite = useCallback(() => {
    setEntered(true)
    document.body.classList.add('site-revealed', 'site-revealing')
    if (window.AOS) {
      window.AOS.init()
      window.AOS.refresh()
    }
    window.setTimeout(() => {
      document.body.classList.remove('site-revealing')
    }, 1200)
  }, [])

  return (
    <GlassSurfaceProvider surface="hybrid">
      {!entered && (
        <CosmicIntro
          loadProgress={loadProgress}
          assetsReady={assetsReady}
          onPrepareEnter={handlePrepareEnter}
          onEnter={handleEnterSite}
        />
      )}
      <div
        style={{ display: 'contents' }}
        dangerouslySetInnerHTML={{ __html: legacyMarkup.realBg }}
      />
      <Navbar />
      <main>
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Showcase />
        <Contact />
      </main>
      <Footer />
    </GlassSurfaceProvider>
  )
}
export default App
