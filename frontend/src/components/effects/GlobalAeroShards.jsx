import { useState } from 'react';
import AeroShards from './AeroShards.jsx';

/**
 * Global full-screen wrapper applying the exact user-selected <AeroShards /> config
 * (#896ABD / #A855F7) across EVERY route in the app.
 * Uses a single WebGPU instance at the root (no duplicate contexts on route switch).
 * Falls back cleanly to a matching luminous #896ABD / #A855F7 ambient glass layer
 * only when WebGPU is unavailable or errors.
 */
export function GlobalAeroShards() {
  const [fallback, setFallback] = useState(false);

  return (
    <div
      data-global-aero-shards={fallback ? 'fallback' : 'webgpu'}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        width: '100%',
        height: '100%',
        background:
          'radial-gradient(ellipse 65% 55% at 28% 36%, rgba(137, 106, 189, 0.30), transparent 64%), radial-gradient(ellipse 58% 48% at 76% 64%, rgba(168, 85, 247, 0.24), transparent 62%), radial-gradient(ellipse 45% 40% at 52% 14%, rgba(168, 85, 247, 0.16), transparent 60%), #07050c',
      }}
    >
      {!fallback && (
        <AeroShards
          shardColor="#896ABD"
          accentColor="#A855F7"
          placement="full"
          material="glass"
          markers="plus"
          count={1300}
          depthOfField={0.75}
          vignette={0.3}
          mouseInteraction
          pulseOnClick
          holdToGather
          lightMode={false}
          shardSize={1}
          spread={1}
          twist={1}
          billow={1}
          speed={0.32}
          scale={1}
          glow={0.35}
          grain={0.06}
          intro
          mouseStrength={0.6}
          parallax={0.5}
          paused={false}
          onError={() => setFallback(true)}
          style={{ width: '100%', height: '100%' }}
        />
      )}
    </div>
  );
}

export default GlobalAeroShards;
