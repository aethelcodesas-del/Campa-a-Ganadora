import type { Transition, Variants } from 'motion/react';

/**
 * Sistema unificado de animaciones Apple iOS para toda la plataforma.
 * Prioriza resortes críticos estilo iOS ProMotion (sin rebotes artificiales)
 * y anima únicamente transform y opacity para fluidez constante a 60/120 FPS.
 */

export const IOS_EASE = {
  /** Curva fluida clásica de hojas modales y navegación iOS */
  springSheet: [0.32, 0.72, 0, 1] as const,
  /** Curva orgánica de desaceleración suave */
  decelerate: [0.22, 1, 0.36, 1] as const,
  /** Curva rápida para salidas limpias */
  exit: [0.4, 0, 1, 1] as const,
} as const;

export const IOS_DURATION = {
  micro: 0.11,
  fast: 0.15,
  backdrop: 0.16,
  page: 0.2,
  sheet: 0.24,
} as const;

export const IOS_SPRING: Record<'gentle' | 'snappy' | 'sheet' | 'card' | 'interactive' | 'pill', Transition> = {
  gentle: { type: 'spring', stiffness: 400, damping: 32, mass: 0.8 },
  snappy: { type: 'spring', stiffness: 480, damping: 34, mass: 0.72 },
  sheet: { type: 'spring', stiffness: 430, damping: 34, mass: 0.78 },
  card: { type: 'spring', stiffness: 460, damping: 32, mass: 0.72 },
  interactive: { type: 'spring', stiffness: 520, damping: 30, mass: 0.65 },
  pill: { type: 'spring', stiffness: 460, damping: 34, mass: 0.75 },
};

/** Fondo atenuado limpio (evita doble blur detrás de hojas Liquid Glass) */
export const iosBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: IOS_DURATION.backdrop, ease: IOS_EASE.decelerate },
  },
  exit: {
    opacity: 0,
    transition: { duration: IOS_DURATION.micro, ease: IOS_EASE.exit },
  },
};

/** Entrada/salida fluida con resorte iOS para hojas y modales */
export const iosSheetVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.976 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: IOS_SPRING.sheet,
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.985,
    transition: { duration: IOS_DURATION.micro, ease: IOS_EASE.exit },
  },
};

/** Contenedor escalonado fluido tipo ola continua */
export const iosStaggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.03,
      delayChildren: 0.01,
    },
  },
};

/** Tarjeta individual con entrada física fluida */
export const iosStaggerCardVariants: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.984 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: IOS_SPRING.card,
  },
};

/** Transición ágil entre pasos (Selector <-> Login) sin pausas muertas */
export const iosStepVariants: Variants = {
  hidden: { opacity: 0, x: 8, scale: 0.994 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: IOS_SPRING.snappy,
  },
  exit: {
    opacity: 0,
    x: -6,
    scale: 0.994,
    transition: { duration: IOS_DURATION.micro, ease: IOS_EASE.exit },
  },
};

/** Transición entre vistas/pantallas del dashboard */
export const iosPageVariants: Variants = {
  hidden: { opacity: 0, y: 5 },
  visible: {
    opacity: 1,
    y: 0,
    transition: IOS_SPRING.gentle,
  },
  exit: {
    opacity: 0,
    y: -3,
    transition: { duration: IOS_DURATION.micro, ease: IOS_EASE.exit },
  },
};

/** Notificaciones flotantes estilo banner iOS */
export const iosToastVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: IOS_SPRING.snappy,
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.97,
    transition: { duration: IOS_DURATION.micro, ease: IOS_EASE.exit },
  },
};

/** Menús desplegables y popovers */
export const iosDropdownVariants: Variants = {
  hidden: { opacity: 0, y: -4, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: IOS_SPRING.snappy,
  },
  exit: {
    opacity: 0,
    y: -3,
    scale: 0.975,
    transition: { duration: IOS_DURATION.micro, ease: IOS_EASE.exit },
  },
};
