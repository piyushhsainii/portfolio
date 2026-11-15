import React, { useEffect, useRef, useState } from "react";
import { Alignment, Fit, Layout, RuntimeLoader, useRive } from "@rive-app/react-webgl2";

// Bundle WASM locally rather than relying on a third-party CDN at runtime.
RuntimeLoader.setWasmUrl(new URL("../node_modules/@rive-app/webgl2/rive.wasm", import.meta.url).href);

type InteractiveLightProps = { className?: string; label?: string; src?: string; poster?: string };

function AnimatedLight({ onError, src }: { onError: () => void; src: string }) {
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { rive, RiveComponent } = useRive({
    src,
    artboard: "Interactive Light",
    stateMachine: "Main",
    autoplay: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    onLoadError: onError,
  });
  useEffect(() => () => { if (idleTimer.current) clearTimeout(idleTimer.current); }, []);
  const interact = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    const input = rive?.stateMachineInputs('Main').find(input => input.name === 'Track In/Out');
    if (input) input.value = true;
    idleTimer.current = setTimeout(() => { if (input) input.value = false; }, 2500);
  };
  return <RiveComponent onPointerMove={interact} onPointerDown={interact} style={{ width: "100%", height: "100%", touchAction: "pan-y" }} />;
}

/** The light tracking, transitions, and scrolling all run inside the CLI-built Rive file. */
export default function InteractiveLight({ className = "", label = "Interactive violet light. Move your pointer horizontally to move the spotlight.", src = "/animations/interactive-light.riv?v=emerging-beam-4", poster = "/animations/interactive-light.png?v=emerging-beam-4" }: InteractiveLightProps) {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return (
    <div className={className} role="img" aria-label={label} style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", overflow: "hidden", background: "#050309" }}>
      <img src={poster} alt="" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
      {!reducedMotion && !failed && <div aria-hidden="true" style={{ position: "absolute", inset: 0 }}><AnimatedLight src={src} onError={() => setFailed(true)} /></div>}
    </div>
  );
}
