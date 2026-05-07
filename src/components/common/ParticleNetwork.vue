<template>
  <canvas ref="canvasRef" class="particle-network" />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useAppStore } from '@/stores/app'

const props = defineProps<{
  scrollY?: number
}>()

const appStore = useAppStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)

let animId = 0
let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  layer: number // 0=far, 1=mid, 2=near
  color: string
}

interface DataPacket {
  fromIdx: number
  toIdx: number
  progress: number
  speed: number
  color: string
  size: number
}

let particles: Particle[] = []
let dataPackets: DataPacket[] = []
let auroraPhase = 0

const darkColors = ['#6366f1', '#818cf8', '#a78bfa', '#60a5fa', '#34d399', '#2dd4bf']
const lightColors = ['#818cf8', '#6366f1', '#a78bfa', '#60a5fa', '#34d399', '#2dd4bf']

function getConfig() {
  const isDark = appStore.isDark
  return {
    particleCount: 60,
    connectionDist: isDark ? 160 : 130,
    colors: isDark ? darkColors : lightColors,
    lineAlpha: isDark ? 0.15 : 0.08,
    bgAlpha: isDark ? 0.03 : 0.02,
    auroraAlpha: isDark ? 0.06 : 0.03,
    dataPacketChance: 0.002,
    dataPacketSpeed: isDark ? 0.02 : 0.015,
    particleSpeedFactor: isDark ? 0.4 : 0.3,
  }
}

function createParticle(layer: number): Particle {
  const config = getConfig()
  const r = layer === 0 ? 1 : layer === 1 ? 1.5 : 2.5
  const speedFactor = config.particleSpeedFactor * (layer === 0 ? 0.5 : layer === 1 ? 0.8 : 1)
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * speedFactor,
    vy: (Math.random() - 0.5) * speedFactor,
    radius: r,
    alpha: layer === 0 ? 0.3 : layer === 1 ? 0.5 : 0.8,
    layer,
    color: config.colors[Math.floor(Math.random() * config.colors.length)],
  }
}

function initParticles() {
  particles = []
  dataPackets = []
  // Layer 0: far (20), layer 1: mid (25), layer 2: near (15)
  for (let i = 0; i < 20; i++) particles.push(createParticle(0))
  for (let i = 0; i < 25; i++) particles.push(createParticle(1))
  for (let i = 0; i < 15; i++) particles.push(createParticle(2))
}

function resize() {
  if (!canvasRef.value) return
  const canvas = canvasRef.value
  const dpr = window.devicePixelRatio || 1
  const rect = canvas.parentElement?.getBoundingClientRect()
  width = rect?.width ?? window.innerWidth
  height = rect?.height ?? window.innerHeight
  canvas.width = width * dpr
  canvas.height = height * dpr
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx = canvas.getContext('2d')
  if (ctx) ctx.scale(dpr, dpr)
  initParticles()
}

function drawAurora() {
  if (!ctx) return
  const config = getConfig()
  auroraPhase += 0.003

  const gradient = ctx.createLinearGradient(0, 0, width, 0)
  const shift = Math.sin(auroraPhase) * 0.3
  gradient.addColorStop(0, 'rgba(99, 102, 241, 0)')
  gradient.addColorStop(0.3 + shift * 0.2, `rgba(99, 102, 241, ${config.auroraAlpha})`)
  gradient.addColorStop(0.5, `rgba(139, 92, 246, ${config.auroraAlpha * 1.5})`)
  gradient.addColorStop(0.7 - shift * 0.2, `rgba(52, 211, 153, ${config.auroraAlpha})`)
  gradient.addColorStop(1, 'rgba(52, 211, 153, 0)')

  ctx.fillStyle = gradient
  const yBase = height * 0.15
  const yAmp = height * 0.08
  ctx.beginPath()
  ctx.moveTo(0, yBase + Math.sin(auroraPhase) * yAmp)
  for (let x = 0; x <= width; x += 20) {
    const y = yBase + Math.sin(auroraPhase + x * 0.003) * yAmp + Math.cos(auroraPhase * 0.7 + x * 0.002) * yAmp * 0.5
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, yBase + yAmp * 3)
  ctx.lineTo(0, yBase + yAmp * 3)
  ctx.closePath()
  ctx.fill()
}

function draw() {
  if (!ctx) return
  const config = getConfig()
  const isDark = appStore.isDark
  const scrollOffset = (props.scrollY ?? 0) * 0.1

  ctx.clearRect(0, 0, width, height)

  // Aurora effect
  drawAurora()

  // Update and draw particles
  for (const p of particles) {
    const parallax = p.layer === 0 ? 0.02 : p.layer === 1 ? 0.05 : 0.1
    p.x += p.vx
    p.y += p.vy

    if (p.x < 0) p.x = width
    if (p.x > width) p.x = 0
    if (p.y < 0) p.y = height
    if (p.y > height) p.y = 0

    const drawY = p.y - scrollOffset * parallax

    ctx.beginPath()
    ctx.arc(p.x, drawY, p.radius, 0, Math.PI * 2)
    ctx.fillStyle = p.color
    ctx.globalAlpha = p.alpha
    ctx.fill()
  }

  // Draw connections
  ctx.globalAlpha = 1
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      if (particles[i].layer !== particles[j].layer) continue
      const dx = particles[i].x - particles[j].x
      const dy = particles[i].y - particles[j].y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < config.connectionDist) {
        const parallax = particles[i].layer === 0 ? 0.02 : particles[i].layer === 1 ? 0.05 : 0.1
        const drawYi = particles[i].y - scrollOffset * parallax
        const drawYj = particles[j].y - scrollOffset * parallax
        ctx.beginPath()
        ctx.moveTo(particles[i].x, drawYi)
        ctx.lineTo(particles[j].x, drawYj)
        ctx.strokeStyle = particles[i].color
        ctx.globalAlpha = config.lineAlpha * (1 - dist / config.connectionDist)
        ctx.lineWidth = 0.5
        ctx.stroke()
      }
    }
  }

  // Data packets
  ctx.globalAlpha = 1
  // Spawn new data packets
  for (let i = 0; i < particles.length; i++) {
    if (Math.random() < config.dataPacketChance) {
      for (let j = i + 1; j < particles.length; j++) {
        if (particles[i].layer !== particles[j].layer) continue
        const dx = particles[i].x - particles[j].x
        const dy = particles[i].y - particles[j].y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < config.connectionDist) {
          dataPackets.push({
            fromIdx: i,
            toIdx: j,
            progress: 0,
            speed: config.dataPacketSpeed + Math.random() * 0.01,
            color: particles[i].color,
            size: particles[i].layer === 2 ? 3 : 2,
          })
          break
        }
      }
    }
  }

  // Update and draw data packets
  const newPackets: DataPacket[] = []
  for (const dp of dataPackets) {
    dp.progress += dp.speed
    if (dp.progress >= 1) continue
    newPackets.push(dp)

    const from = particles[dp.fromIdx]
    const to = particles[dp.toIdx]
    if (!from || !to) continue
    const parallax = from.layer === 0 ? 0.02 : from.layer === 1 ? 0.05 : 0.1
    const x = from.x + (to.x - from.x) * dp.progress
    const y = from.y + (to.y - from.y) * dp.progress - scrollOffset * parallax

    ctx.beginPath()
    ctx.arc(x, y, dp.size, 0, Math.PI * 2)
    ctx.fillStyle = dp.color
    ctx.globalAlpha = 0.9 * (1 - dp.progress * 0.5)
    ctx.fill()

    // Glow
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, dp.size * 3)
    gradient.addColorStop(0, dp.color)
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.beginPath()
    ctx.arc(x, y, dp.size * 3, 0, Math.PI * 2)
    ctx.fillStyle = gradient
    ctx.globalAlpha = 0.3 * (1 - dp.progress * 0.5)
    ctx.fill()
  }
  dataPackets = newPackets
  ctx.globalAlpha = 1

  animId = requestAnimationFrame(draw)
}

function handleResize() {
  resize()
}

onMounted(() => {
  resize()
  draw()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  cancelAnimationFrame(animId)
  window.removeEventListener('resize', handleResize)
})

watch(() => appStore.isDark, () => {
  // Re-color particles on theme change
  const config = getConfig()
  for (const p of particles) {
    p.color = config.colors[Math.floor(Math.random() * config.colors.length)]
  }
})
</script>

<style scoped>
.particle-network {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}
</style>
