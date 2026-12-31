"use client";
import { useEffect, useState } from "react";
import { esDemo, llamar } from "./datos";
import type { Web } from "./tipos";

// Datos públicos de la panadería: llegan del servidor y en la demostración se leen en el navegador
export function useWeb(inicial: Web | null) {
  const [w, setW] = useState(inicial), [error, setError] = useState("");
  useEffect(() => { if (!inicial || esDemo()) llamar<Web>("web").then(setW).catch((e) => setError(e.message)); }, [inicial]);
  return { w, error };
}
