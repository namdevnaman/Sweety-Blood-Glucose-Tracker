import { useEffect } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'

/**
 * Counts to a new value instead of snapping. The initial render shows the real
 * number (no staged page-load animation); only later data changes animate.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  className,
}: {
  value: number
  decimals?: number
  className?: string
}) {
  const shouldReduceMotion = useReducedMotion()
  const motionValue = useMotionValue(value)
  const text = useTransform(motionValue, (current) => current.toFixed(decimals))

  useEffect(() => {
    if (shouldReduceMotion) {
      motionValue.set(value)
      return
    }

    const controls = animate(motionValue, value, {
      duration: 0.38,
      ease: [0.23, 1, 0.32, 1],
    })

    return () => controls.stop()
  }, [motionValue, shouldReduceMotion, value])

  return <motion.span className={className}>{text}</motion.span>
}
