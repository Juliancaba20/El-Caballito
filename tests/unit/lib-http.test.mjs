import { afterEach, describe, expect, it, vi } from "vitest";
import { pedirJSON } from "../../scripts/lib-http.mjs";

const respuesta = (status, cuerpo = {}, headers = {}) => ({ ok: status >= 200 && status < 300, status, json: async () => cuerpo, headers: { get: (k) => headers[k.toLowerCase()] ?? null } });
afterEach(() => vi.unstubAllGlobals());

describe("pedirJSON", () => {
  it("devuelve el JSON cuando todo va bien", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respuesta(200, { ok: 1 })));
    expect(await pedirJSON("http://x", { espera: 1 })).toEqual({ ok: 1 });
  });
  it("reintenta ante «demasiadas consultas» y se recupera", async () => {
    const f = vi.fn().mockResolvedValueOnce(respuesta(429, {}, { "retry-after": "0" })).mockResolvedValueOnce(respuesta(200, { ok: 2 }));
    vi.stubGlobal("fetch", f);
    expect(await pedirJSON("http://x", { espera: 1 })).toEqual({ ok: 2 });
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("si se agotan los reintentos LANZA un error claro (antes devolvía vacío y ocultaba el motivo)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respuesta(429, {}, { "retry-after": "0" })));
    await expect(pedirJSON("http://x", { intentos: 3, espera: 1 })).rejects.toThrow(/429.*3 intentos/);
  });
  it("un error definitivo (404) no se reintenta", async () => {
    const f = vi.fn(async () => respuesta(404));
    vi.stubGlobal("fetch", f);
    await expect(pedirJSON("http://x", { espera: 1 })).rejects.toThrow("HTTP 404");
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("reintenta ante fallas de red", async () => {
    const f = vi.fn().mockRejectedValueOnce(new Error("fetch failed")).mockResolvedValueOnce(respuesta(200, { ok: 3 }));
    vi.stubGlobal("fetch", f);
    expect(await pedirJSON("http://x", { espera: 1 })).toEqual({ ok: 3 });
  });
});
