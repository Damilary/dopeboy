"use client";

import { useRef, useCallback } from "react";
import { 
  motion, 
  useScroll, 
  useTransform, 
  useSpring, 
  useMotionValue, 
  useVelocity,
  useReducedMotion 
} from "framer-motion";
import Link from "next/link";

// Exact luxury kinetic quintic curve specified by Owner
const LUXURY_KINETIC_EASE = [0.22, 1, 0.36, 1] as const;

export default function DropStatement() {
  const containerRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // ---------------------------------------------------------------------------
  // 1. Scroll-Driven Parallax Engine
  // ---------------------------------------------------------------------------
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 85,
    damping: 28,
    restDelta: 0.0005,
  });

  // Opposing vertical parallax vectors for multi-plane depth
  const yStructure = useTransform(smoothScroll, [0, 1], [36, -36]);
  const yItalic1 = useTransform(smoothScroll, [0, 1], [50, -25]);
  const yCulture = useTransform(smoothScroll, [0, 1], [-20, 35]);
  const yItalic2 = useTransform(smoothScroll, [0, 1], [-10, 50]);

  // Scroll velocity stretch across tracking grid
  const scrollTracking = useTransform(
    smoothScroll,
    [0, 0.5, 1],
    ["-0.035em", "-0.015em", "-0.035em"]
  );

  // ---------------------------------------------------------------------------
  // 2. Cursor Vector Kinetic Stretch Engine
  // ---------------------------------------------------------------------------
  const mouseNormX = useMotionValue(0);
  const mouseNormY = useMotionValue(0);

  const smoothMouseX = useSpring(mouseNormX, { stiffness: 70, damping: 22 });
  const smoothMouseY = useSpring(mouseNormY, { stiffness: 70, damping: 22 });

  // Cursor-driven micro-parallax shift
  const cursorShiftX1 = useTransform(smoothMouseX, [-0.5, 0.5], [-16, 16]);
  const cursorShiftX2 = useTransform(smoothMouseX, [-0.5, 0.5], [16, -16]);
  const cursorTrackingSpread = useTransform(
    smoothMouseX,
    [-0.5, 0, 0.5],
    ["0.015em", "0em", "0.015em"]
  );

  // Kinetic perspective tilt
  const tiltRotateX = useTransform(smoothMouseY, [-0.5, 0.5], [2.5, -2.5]);
  const tiltRotateY = useTransform(smoothMouseX, [-0.5, 0.5], [-3.5, 3.5]);

  // Inertial scroll velocity tilt for dynamic 3D depth across mobile touch & desktop
  const scrollVelocity = useVelocity(smoothScroll);
  const smoothVelocity = useSpring(scrollVelocity, { stiffness: 90, damping: 25 });
  const scrollInertialTiltX = useTransform(smoothVelocity, [-1.5, 1.5], [-2, 2]);

  // Combined perspective tilt: cursor vector + scroll inertial dynamic
  const combinedTiltX = useTransform(
    [tiltRotateX, scrollInertialTiltX],
    ([mouseTilt, velocityTilt]) => (Number(mouseTilt) || 0) + (Number(velocityTilt) || 0)
  );

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseNormX.set(x);
    mouseNormY.set(y);
  }, [mouseNormX, mouseNormY, prefersReducedMotion]);

  const handleMouseLeave = useCallback(() => {
    mouseNormX.set(0);
    mouseNormY.set(0);
  }, [mouseNormX, mouseNormY]);

  return (
    <section 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="Drop Statement"
      className="relative w-full min-h-[64dvh] sm:min-h-[72dvh] md:min-h-[70vh] flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#FCFCFA] via-[#F7F5F0] to-[#EAE7DF] text-neutral-950 py-14 sm:py-20 md:py-24 border-b border-neutral-200/60 overflow-hidden select-none"
      style={{ perspective: 1200 }}
    >
      <div className="container mx-auto px-6 md:px-12 lg:px-20 max-w-5xl text-center">
        
        {/* Kinetic Parallax Stage (Hardware Accelerated) */}
        <motion.div 
          style={
            prefersReducedMotion
              ? undefined
              : {
                  rotateX: combinedTiltX,
                  rotateY: tiltRotateY,
                  transformStyle: "preserve-3d",
                  willChange: "transform",
                }
          }
          className="flex flex-col items-center transform-gpu"
        >
          {/* =============================================================== */}
          {/* Beat 1: STRUCTURE (Fluid Scroll & Cursor Parallax Layer)        */}
          {/* =============================================================== */}
          <div className="flex flex-col items-center relative">
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      y: yStructure,
                      x: cursorShiftX1,
                      willChange: "transform",
                    }
              }
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 35 }}
              whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.9, ease: LUXURY_KINETIC_EASE }}
              className="transform-gpu"
            >
              <motion.h2 
                style={prefersReducedMotion ? undefined : { letterSpacing: scrollTracking }}
                className="font-serif text-[clamp(2.75rem,10.5vw,7.375rem)] font-bold uppercase leading-[0.88] text-neutral-950"
              >
                Structure
              </motion.h2>
            </motion.div>

            {/* Fluid Overlapping Italic Counterpoint */}
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      y: yItalic1,
                      x: cursorShiftX2,
                      willChange: "transform",
                    }
              }
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 25 }}
              whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.85, delay: 0.15, ease: LUXURY_KINETIC_EASE }}
              className="-mt-2 sm:-mt-4 md:-mt-5 transform-gpu"
            >
              <motion.span 
                style={prefersReducedMotion ? undefined : { letterSpacing: cursorTrackingSpread }}
                className="font-serif italic font-light text-2xl sm:text-4xl md:text-5xl lg:text-[56px] text-neutral-500 block"
              >
                without restraint.
              </motion.span>
            </motion.div>
          </div>

          {/* =============================================================== */}
          {/* Beat 2: CULTURE (Opposing Dynamic Vector & Interlocking Drift)  */}
          {/* =============================================================== */}
          <div className="flex flex-col items-center relative mt-6 sm:mt-8 md:mt-10">
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      y: yCulture,
                      x: cursorShiftX2,
                      willChange: "transform",
                    }
              }
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 35 }}
              whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.9, delay: 0.25, ease: LUXURY_KINETIC_EASE }}
              className="transform-gpu"
            >
              <motion.h2 
                style={prefersReducedMotion ? undefined : { letterSpacing: scrollTracking }}
                className="font-serif text-[clamp(2.75rem,10.5vw,7.375rem)] font-bold uppercase leading-[0.88] text-neutral-950"
              >
                Culture
              </motion.h2>
            </motion.div>

            {/* Fluid Overlapping Italic Counterpoint */}
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      y: yItalic2,
                      x: cursorShiftX1,
                      willChange: "transform",
                    }
              }
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 25 }}
              whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.85, delay: 0.35, ease: LUXURY_KINETIC_EASE }}
              className="-mt-2 sm:-mt-4 md:-mt-5 transform-gpu"
            >
              <motion.span 
                style={prefersReducedMotion ? undefined : { letterSpacing: cursorTrackingSpread }}
                className="font-serif italic font-light text-2xl sm:text-4xl md:text-5xl lg:text-[56px] text-neutral-500 block"
              >
                without compromise.
              </motion.span>
            </motion.div>
          </div>

          {/* =============================================================== */}
          {/* Beat 3: Mechanical Micro-Interaction CTA Layer                  */}
          {/* =============================================================== */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.75, delay: 0.45, ease: LUXURY_KINETIC_EASE }}
            className="mt-8 sm:mt-10 md:mt-12 w-full flex justify-center"
          >
            <Link
              href="/shop"
              className="group relative inline-flex items-center justify-center min-h-[48px] w-full max-w-[280px] sm:w-auto px-8 sm:px-10 py-4 sm:py-4.5 border border-neutral-950/25 hover:border-neutral-950 active:border-neutral-950 active:scale-[0.98] transition-all duration-500 overflow-hidden cursor-pointer select-none rounded-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-950 focus-visible:outline-offset-4"
            >
              {/* Center-Anchor Fluid Fill Layer (Expands fluidly from center) */}
              <span 
                className="absolute inset-0 bg-neutral-950 origin-center scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" 
                aria-hidden="true" 
              />

              {/* Text Layer with Mechanical Tracking Expansion & Inversion (ZERO ARROWS) */}
              <span className="relative z-10 font-mono text-xs uppercase tracking-[0.25em] group-hover:tracking-[0.34em] text-neutral-950 group-hover:text-white group-active:text-white transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
                Enter Your World
              </span>
            </Link>
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
