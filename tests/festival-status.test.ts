import assert from "node:assert/strict";
import test from "node:test";
import { getFestivalPhase } from "../src/lib/festival-status";

test("el estado del festival respeta el inicio y cierre en hora de Argentina", () => {
  assert.equal(getFestivalPhase(new Date("2026-11-14T11:59:59.999Z")), "upcoming");
  assert.equal(getFestivalPhase(new Date("2026-11-14T12:00:00Z")), "ongoing");
  assert.equal(getFestivalPhase(new Date("2026-11-15T19:59:59.999Z")), "ongoing");
  assert.equal(getFestivalPhase(new Date("2026-11-15T20:00:00Z")), "past");
  assert.equal(getFestivalPhase(new Date("2026-12-10T12:00:00Z")), "past");
});

test("una fecha inválida no puede reactivar la venta de una edición", () => {
  assert.throws(() => getFestivalPhase(new Date("invalid")), RangeError);
  assert.throws(() => getFestivalPhase(Number.NaN), RangeError);
});
