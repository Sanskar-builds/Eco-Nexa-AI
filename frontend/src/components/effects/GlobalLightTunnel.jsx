import { useTheme } from '../../context/ThemeContext.jsx';
import LightTunnel from './LightTunnel.jsx';

/**
 * Global WebGL2 LightTunnel mounted once at the root in App.jsx.
 * Works across ALL routes (/welcome, /login, Dashboard & every module)
 * and automatically adapts its cable/pulse/tunnel glow to Noir Mode & Pulse Mode.
 */
export function GlobalLightTunnel() {
  const { theme } = useTheme();
  const isPulse = theme === 'pulse';

  return (
    <div
      data-global-light-tunnel={isPulse ? 'pulse' : 'noir'}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        background: isPulse
          ? 'radial-gradient(ellipse at 50% 50%, #071924 0%, #04080d 72%)'
          : 'radial-gradient(ellipse at 50% 50%, #161209 0%, #050506 72%)',
      }}
    >
      <LightTunnel
        cableColor={isPulse ? '#00B8D4' : '#D4AF37'}
        pulseColor={isPulse ? '#00E5FF' : '#F2DFA8'}
        tunnelColor={isPulse ? '#007C91' : '#8A6D1D'}
        tunnelOpacity={0.22}
        speed={0.045}
        flowDirection="inward"
        pulseSpeed={0.55}
        pulseLength={0.32}
        pulseBlend={0.65}
        pulseWidth={1.15}
        pulseDensity={0.55}
        cableCount={60}
        thickness={0.38}
        rimWidth={0.22}
        waviness={0.32}
        sway={0.5}
        bend={0.42}
        size={1.08}
        glow={1.15}
        fadeNear={0.42}
        fadeFar={2.1}
        brightness={1.18}
        colorVariance
        opacity={0.92}
        mouseInteraction
        mouseStrength={0.12}
        clickSurge
        intro
        lightMode={false}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}

export default GlobalLightTunnel;
