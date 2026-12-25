import { isMobile } from '@/utils/utils'

const DESIGN_WIDTH = 375
const BASE = 16
const MIN_WIDTH = 320

export function initRem() {
  const applyRem = () => {
    const MAX_WIDTH = isMobile() ? Number.POSITIVE_INFINITY : 375
    const w = Math.min(Math.max(document.documentElement.clientWidth, MIN_WIDTH), MAX_WIDTH)
    document.documentElement.style.fontSize = `${(BASE * w) / DESIGN_WIDTH}px`
  }
  applyRem()
  window.addEventListener('resize', applyRem)
  window.addEventListener('orientationchange', applyRem)
}
