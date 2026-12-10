"use client";

import { useCallback, useEffect, useState } from "react";

export async function adminRequest<T>(path: string, method: "GET" | "POST" | "PATCH" = "GET", body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method, signal, cache: "no-store", credentials: "same-origin",
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  if (response.status === 401) {
    window.location.replace("/admin/login");
    throw new Error("Tu sesión ha terminado. Vuelve a ingresar.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || "No se pudo completar la operación. Vuelve a intentarlo.");
  return data as T;
}

export function useAdminData<T>(path: string) {
  const [result, setResult] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => { setError(""); setAttempt(value => value + 1); }, []);
  useEffect(() => {
    const controller = new AbortController();
    adminRequest<T>(path, "GET", undefined, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult(data); })
      .catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Revisa tu conexión."); });
    return () => controller.abort();
  }, [path, attempt]);
  return { result, setResult, error, reload };
}

export function formatTime(value: string) {
  return new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
