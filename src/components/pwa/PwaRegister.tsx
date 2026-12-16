"use client";

import { useEffect } from "react";
import { BASE_PATH, withBasePath } from "@/lib/base-path";

export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const register = async () => {
      try {
        const swUrl = withBasePath("/sw.js");
        const swScope = BASE_PATH ? `${BASE_PATH}/` : "/";
        const reg = await navigator.serviceWorker.register(swUrl, { scope: swScope });
        reg.update().catch(() => {});
      } catch (err) {
        console.warn("Service Worker registration failed:", err);
      }
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register);
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}
