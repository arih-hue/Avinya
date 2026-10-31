"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DirectionalLight, HemisphereLight } from "three";
import { world } from "@/lib/world-store";
import { createPaletteOut, samplePalette } from "./palette";

const SPACE_KEY = new Color("#cfe0ff");
const SPACE_RIM = new Color("#7a5cff");

/** Key/rim lights take the colour of whichever island the boat is nearing. */
export function SceneLights() {
  const key = useRef<DirectionalLight>(null);
  const rim = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const pal = useMemo(() => createPaletteOut(), []);
  const tmp = useMemo(() => new Color(), []);

  useFrame(() => {
    samplePalette(world.mood, pal);
    const s = world.space;
    if (key.current) {
      tmp.copy(pal.hz).lerp(pal.sun, 0.35).lerp(SPACE_KEY, s);
      key.current.color.copy(tmp);
      key.current.intensity = 2.4 + s * 0.6;
    }
    if (rim.current) {
      rim.current.color.copy(pal.top).lerp(new Color("#ffffff"), 0.25).lerp(SPACE_RIM, s);
      rim.current.intensity = 1.1;
    }
    if (hemi.current) {
      hemi.current.color.copy(pal.top).lerp(pal.hz, 0.4);
      hemi.current.groundColor.copy(pal.water);
      hemi.current.intensity = 0.9;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={key} position={[-3, 2.5, -4]} />
      <directionalLight ref={rim} position={[4, 3, 5]} />
    </>
  );
}
