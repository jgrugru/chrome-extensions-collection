import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  blockMs, closeDecision, intervalMinutes, nextQuery, randomBetween, recentLimit, searchURL, status, tabSeconds,
} from "./lib.js";

const persona = JSON.parse(readFileSync(new URL("./persona.json", import.meta.url)));

test("queries are filled in and not repeated recently", () => {
  let recent = [];
  const queries = [];
  for (let i = 0; i < recentLimit; i++) {
    const next = nextQuery(persona, recent);
    recent = next.recent;
    queries.push(next.query);
  }
  assert.equal(new Set(queries).size, recentLimit);
  assert.ok(queries.every((query) => !query.includes("{topic}")));
  assert.equal(nextQuery(persona, recent).recent.length, recentLimit);
});

test("queries are encoded", () => {
  assert.equal(searchURL("a+b & c=d"), "https://www.google.com/search?q=a%2Bb%20%26%20c%3Dd");
});

test("interval bounds", () => {
  assert.equal(randomBetween(intervalMinutes, () => 0), 10);
  assert.equal(randomBetween(intervalMinutes, () => 1), 20);
  assert.equal(randomBetween(tabSeconds, () => 0), 20);
  assert.equal(randomBetween(tabSeconds, () => 1), 40);
});

test("only our own search is closed", () => {
  const decide = (url) => closeDecision({ url }, "kilt price");
  assert.equal(decide("https://www.google.com/search?q=kilt+price&sei=1"), "close");
  assert.equal(decide("https://www.google.com/search?q=other"), "leave");
  assert.equal(decide("https://example.com/search?q=kilt%20price"), "leave");
  assert.equal(decide("about:blank"), "leave");
  assert.equal(decide("https://www.google.com/sorry/index?continue=https://www.google.com/search%3Fq%3Dkilt%2Bprice"), "blocked");
  assert.equal(closeDecision(null, "kilt price"), "leave");
  assert.equal(closeDecision({ url: searchURL("kilt price"), incognito: true }, "kilt price"), "leave");
});

test("runs by default, and a block outranks a pause until it expires", () => {
  assert.equal(status({}, 1000), "running");
  assert.equal(status({ paused: true }, 1000), "paused");
  assert.equal(status({ blockedUntil: 2000 }, 1000), "blocked");
  assert.equal(status({ paused: true, blockedUntil: 2000 }, 1000), "blocked");
  assert.equal(status({ blockedUntil: 2000 }, 2000), "running");
  assert.equal(blockMs, 86400000);
});
