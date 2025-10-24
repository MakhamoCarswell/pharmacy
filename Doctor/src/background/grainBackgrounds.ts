// grainBackgrounds.ts
import React, { type JSX } from 'react';

/**
 * The most advanced grain/noise background utility for modern web applications
 */
export type GrainBackgroundStyle = React.CSSProperties & {
  backgroundImage: string;
  backgroundBlendMode?: React.CSSProperties['backgroundBlendMode'];
  backgroundColor: string;
  '--noise-intensity'?: number;
  '--noise-size'?: string;
};

export type NoisePatterns = Record<string, GrainBackgroundStyle>;

// Base noise SVG encoded for better performance (avoids external requests)
const BASE_NOISE_SVG = "url('data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.25'/%3E%3C/svg%3E')";

export const grainBackgrounds: NoisePatterns = {
  // Modern UI backgrounds
  light: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "multiply",
    backgroundColor: "rgba(255, 255, 255, 0.97)",
    '--noise-intensity': 0.25
  },
  dark: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "multiply",
    backgroundColor: "rgba(10, 10, 12, 0.98)",
    '--noise-intensity': 0.3
  },
  warm: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "overlay",
    backgroundColor: "rgba(255, 245, 235, 0.96)",
    '--noise-intensity': 0.2
  },
  cool: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "screen",
    backgroundColor: "rgba(235, 245, 255, 0.96)",
    '--noise-intensity': 0.2
  },

  // Specialized backgrounds
  intense: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "hard-light",
    backgroundColor: "rgba(200, 200, 255, 0.9)",
    '--noise-intensity': 0.4
  },
  subtle: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "soft-light",
    backgroundColor: "rgba(248, 248, 248, 0.99)",
    '--noise-intensity': 0.15
  },
  highContrast: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "difference",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    '--noise-intensity': 0.35
  },
  colored: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "color-burn",
    backgroundColor: "rgba(255, 220, 220, 0.95)",
    '--noise-intensity': 0.25
  },
  premiumDark: {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: "overlay",
    backgroundColor: "rgba(18, 18, 20, 0.98)",
    '--noise-intensity': 0.35,
    '--noise-size': "200px 200px"
  }
};

export const alternativeNoisePatterns: NoisePatterns = {
  subtleNoise: {
    backgroundImage: "url('data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.04' numOctaves='1'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.15'/%3E%3C/svg%3E')",
    backgroundColor: "rgba(255, 255, 255, 0.95)"
  },
  carbon: {
    backgroundImage: "url('data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h100v100H0z' fill='%23222'/%3E%3Cpath d='M0 0h1v1H0z' fill='%23333' transform='translate(0 0)'/%3E%3C/svg%3E')",
    backgroundBlendMode: "overlay",
    backgroundColor: "rgba(30, 30, 30, 0.95)",
    backgroundSize: "10px 10px"
  },
  paper: {
    backgroundImage: "url('data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h100v100H0z' fill='%23f5f5f5'/%3E%3Cpath d='M0 0h100v1H0z' fill='%23eee' transform='translate(0 20)'/%3E%3C/svg%3E')",
    backgroundBlendMode: "multiply",
    backgroundColor: "rgba(250, 250, 250, 0.95)",
    backgroundSize: "100px 100px"
  },

};

type RGBColor = `${number}, ${number}, ${number}`;
type RGBAColor = `${RGBColor}, ${number}`;

interface CreateGrainOptions {
  blendMode?: React.CSSProperties['backgroundBlendMode'];
  opacity?: number;
  intensity?: number;
  size?: string;
  dynamic?: boolean;
}

export const createGrainBackground = (
  bgColor: RGBColor | RGBAColor,
  options: CreateGrainOptions = {}
): GrainBackgroundStyle => {
  const {
    blendMode = 'multiply',
    opacity = 0.97,
    intensity = 0.25,
    size = 'auto',
    dynamic = false
  } = options;

  const backgroundColor = bgColor.includes(', 0.')
    ? (bgColor as RGBAColor)
    : `rgba(${bgColor}, ${opacity})`;

  return {
    backgroundImage: BASE_NOISE_SVG,
    backgroundBlendMode: blendMode,
    backgroundColor,
    '--noise-intensity': intensity,
    '--noise-size': size,
    ...(dynamic && {
      '--dynamic-bg': bgColor,
      backgroundImage: "var(--dynamic-noise, " + BASE_NOISE_SVG + ")"
    })
  };
};

export type WithGrainBackgroundProps = {
  grainVariant?: keyof typeof grainBackgrounds | keyof typeof alternativeNoisePatterns;
  customGrain?: GrainBackgroundStyle;
  className?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  as?: keyof JSX.IntrinsicElements;
} & React.HTMLAttributes<HTMLElement>;

/**
 * Ultra-optimized GrainBackground component with zero runtime overhead
 */


// CSS-in-JS string for global styles (to be used with your CSS-in-JS solution)
export const grainGlobalStyles = `
  .grain-background {
    position: relative;
    isolation: isolate;
  }
  
  .grain-background::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: ${BASE_NOISE_SVG};
    background-size: var(--noise-size, 200px 200px);
    opacity: var(--noise-opacity, 0.25);
    pointer-events: none;
    z-index: -1;
    mix-blend-mode: var(--noise-blend-mode, multiply);
  }
`;

// Utility hooks
export const useGrainTexture = (variant: keyof typeof grainBackgrounds = 'light') => {
  return React.useMemo(() => grainBackgrounds[variant], [variant]);
};

// Type guards
export const isGrainVariant = (variant: string): variant is keyof typeof grainBackgrounds => {
  return variant in grainBackgrounds;
};