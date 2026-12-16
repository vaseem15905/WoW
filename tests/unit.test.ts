import assert from "node:assert/strict";
import test from "node:test";
import { dayKey, monthCells, toLocalInput } from "../src/lib/date.ts";
import { isRich, toHtml } from "../src/lib/rich.ts";
import { addDot, isPattern, W_PATTERN } from "../src/lib/pattern.ts";
import { createToken, safeEqual, SESSION_DAYS, verifyToken } from "../src/lib/token.ts";
import { parseBody, parseDate, parseMedia, withinLimits } from "../src/lib/validate.ts";

const id = "123e4567-e89b-12d3-a456-426614174000";

test("month grid starts on Monday and fills whole weeks", () => {
  const cells = monthCells(new Date(2026, 11, 1)); // 1 December 2026 is a Tuesday
  assert.equal(cells[0], null);
  assert.equal(cells[1]?.getDate(), 1);
  assert.equal(cells.length % 7, 0);
  assert.equal(cells.filter(Boolean).length, 31);
  assert.equal(monthCells(new Date(2028, 1, 1)).filter(Boolean).length, 29);
});

test("entries near midnight stay on the local day", () => {
  const late = new Date(2026, 11, 16, 23, 59);
  assert.equal(dayKey(late), "2026-12-16");
  assert.equal(toLocalInput(late), "2026-12-16T23:59");
  assert.equal(new Date(toLocalInput(late)).getTime(), late.getTime());
});

test("session tokens reject tampering, expiry and other secrets", () => {
  const token = createToken("secret", 1000);
  assert.ok(verifyToken(token, "secret", 2000));
  assert.ok(!verifyToken(token, "other", 2000));
  assert.ok(!verifyToken(token.replace(/^\d/, "9"), "secret", 2000));
  assert.ok(!verifyToken(token, "secret", 1001 + SESSION_DAYS * 86_400_000));
  assert.ok(!verifyToken(undefined, "secret"));
  assert.ok(safeEqual("123456", "123456"));
  assert.ok(!safeEqual("123456", "1234567"));
});

test("input validation", () => {
  assert.equal(parseBody("  hi  "), "hi");
  assert.equal(parseBody("   "), null);
  assert.equal(parseBody("x".repeat(5001)), null);
  assert.equal(parseDate("nonsense"), null);
  assert.equal(parseDate("2026-12-16T10:00:00+05:30"), "2026-12-16T04:30:00.000Z");
  assert.equal(parseMedia([{ kind: "image", path: "../secret.webp" }]), null);
  assert.equal(parseMedia([{ kind: "video", path: `${id}.webp` }]), null);
  assert.equal(parseMedia([{ kind: "image", path: `${id}.jpg`, bytes: 10 }])?.length, 1);
  assert.ok(!withinLimits([{ kind: "video" }, { kind: "video" }]));
  assert.ok(withinLimits([...Array(4).fill({ kind: "image" }), { kind: "video" }]));
});

test("drawing a W gives the W pattern, including dots passed over", () => {
  assert.equal([1, 7, 5, 9, 3].reduce(addDot, [] as number[]).join(""), W_PATTERN);
  assert.equal([1, 4, 7, 5, 9, 6, 3].reduce(addDot, [] as number[]).join(""), W_PATTERN);
  assert.ok(isPattern(W_PATTERN));
  assert.ok(!isPattern("123"));
  assert.ok(!isPattern("1123"));
});

test("plain entries open in the editor as escaped paragraphs", () => {
  assert.equal(toHtml("a <b>\nc & d"), "<p>a &lt;b&gt;</p><p>c &amp; d</p>");
  assert.equal(toHtml("<p>hi</p>"), "<p>hi</p>");
  assert.ok(!isRich("<img src=x onerror=alert(1)>"));
});
