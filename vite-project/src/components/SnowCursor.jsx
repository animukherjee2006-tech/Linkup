import React, { useEffect, useRef } from 'react'

function SnowCursor() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const particles = []
    const ambientSnow = Array.from({ length: 36 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 2.8,
      vy: 0.45 + Math.random() * 0.9,
      drift: (Math.random() - 0.5) * 0.5,
      alpha: 0.25 + Math.random() * 0.4,
    }))

    let lastSpawn = 0
    let pointer = { x: -999, y: -999, active: false }

    const spawnSnowball = (x, y, count = 1, burst = false) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = burst ? 1.4 + Math.random() * 3.6 : 0.4 + Math.random() * 1.2
        particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed * (burst ? 1 : 0.35),
          vy: (burst ? Math.sin(angle) * speed : 0.6 + Math.random() * 1.1) - (burst ? 0.8 : 0),
          r: burst ? 2.5 + Math.random() * 4.5 : 2 + Math.random() * 4,
          life: 1,
          decay: burst ? 0.022 + Math.random() * 0.015 : 0.016 + Math.random() * 0.012,
        })
      }
    }

    const onResize = () => {
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }

    const onMove = (e) => {
      pointer = { x: e.clientX, y: e.clientY, active: true }
      const now = performance.now()
      if (now - lastSpawn > 24) {
        lastSpawn = now
        spawnSnowball(e.clientX, e.clientY, 2, false)
      }
    }

    const onClick = (e) => {
      spawnSnowball(e.clientX, e.clientY, 14, true)
    }

    const onLeave = () => {
      pointer.active = false
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onClick)
    window.addEventListener('pointerleave', onLeave)

    let rafId
    const render = () => {
      ctx.clearRect(0, 0, width, height)

      // Subtle glowing snowball halo on hover
      if (pointer.active) {
        const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 38)
        glow.addColorStop(0, 'rgba(59, 130, 246, 0.16)')
        glow.addColorStop(0.55, 'rgba(255, 255, 255, 0.45)')
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(pointer.x, pointer.y, 38, 0, Math.PI * 2)
        ctx.fill()
      }

      // Ambient drifting snow
      for (const flake of ambientSnow) {
        flake.y += flake.vy
        flake.x += flake.drift + (pointer.active ? (pointer.x - flake.x) * 0.00025 : 0)

        if (flake.y > height + 10) {
          flake.y = -10
          flake.x = Math.random() * width
        }
        if (flake.x < -10) flake.x = width + 10
        if (flake.x > width + 10) flake.x = -10

        ctx.fillStyle = `rgba(255, 255, 255, ${flake.alpha})`
        ctx.beginPath()
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Interactive cursor snowballs
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.035 // gentle gravity
        p.vx *= 0.985
        p.life -= p.decay

        if (p.life <= 0) {
          particles.splice(i, 1)
          continue
        }

        const ballGrad = ctx.createRadialGradient(
          p.x - p.r * 0.3,
          p.y - p.r * 0.3,
          p.r * 0.1,
          p.x,
          p.y,
          p.r
        )
        ballGrad.addColorStop(0, `rgba(255, 255, 255, ${p.life * 0.95})`)
        ballGrad.addColorStop(0.75, `rgba(219, 234, 254, ${p.life * 0.7})`)
        ballGrad.addColorStop(1, `rgba(99, 102, 241, ${p.life * 0.15})`)

        ctx.fillStyle = ballGrad
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onClick)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  )
}

export default SnowCursor
