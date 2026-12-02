import { ReactNode } from 'react';
import { motion, Variants } from 'motion/react';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const VIEWPORT_CONFIG = {
  once: true,
  amount: 0.12,
} as const;

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: EDITORIAL_EASE,
    },
  },
};

interface RevealBlockProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
  duration?: number;
}

export function RevealBlock({
  children,
  className,
  delay = 0,
  y = 24,
  x = 0,
  duration = 0.6,
}: RevealBlockProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface HeroEntranceProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
  duration?: number;
}

export function HeroEntrance({
  children,
  className,
  delay = 0,
  y = 24,
  x = 0,
  duration = 0.65,
}: HeroEntranceProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y, x }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      transition={{ duration, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface HairlineDrawProps {
  className?: string;
  delay?: number;
  inView?: boolean;
  origin?: 'left' | 'center';
}

export function HairlineDraw({
  className = '',
  delay = 0.1,
  inView = true,
  origin = 'left',
}: HairlineDrawProps) {
  const originClass = origin === 'center' ? 'origin-center' : 'origin-left';
  if (!inView) {
    return (
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.7, delay, ease: EDITORIAL_EASE }}
        className={`${originClass} ${className}`}
      />
    );
  }
  return (
    <motion.div
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration: 0.7, delay, ease: EDITORIAL_EASE }}
      className={`${originClass} ${className}`}
    />
  );
}
