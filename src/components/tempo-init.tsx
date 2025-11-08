"use client";

/* import { TempoDevtools } from 'tempo-devtools'; [deprecated] */
import { useEffect } from "react";

export function TempoInit() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_TEMPO) {
      try {
        /* TempoDevtools.init() [deprecated] */;
      } catch (error) {
        console.warn("Failed to initialize Tempo devtools:", error);
      }
    }
  }, []);

  return null;
}
