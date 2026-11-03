"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { useCapabilities } from "@/hooks/use-capabilities";

const VoyageCanvas = dynamic(() => import("./VoyageCanvas"), { ssr: false });

/** A still dusk, for no WebGL or a failed context. */
const Still = () => (
  <div className="absolute inset-0 bg-[radial-gradient(120%_70%_at_58%_58%,#ffd9a3_0%,#ff7d45_20%,#7a2f4a_46%,#241846_74%,#0a0a1e_100%)]" />
);

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Still /> : this.props.children;
  }
}

/** The fixed 3D world behind the page. Content scrolls over it. */
export function VoyageStage() {
  const caps = useCapabilities();
  return (
    <div id="world-root" aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[100lvh] bg-[#05030a]">
      {caps.known && !caps.webgl && <Still />}
      {caps.known && caps.webgl && (
        <Guard>
          <VoyageCanvas />
        </Guard>
      )}
    </div>
  );
}
