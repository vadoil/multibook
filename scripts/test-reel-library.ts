import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { hookGroups, reels, groupOf, mergeHookGroups, matchesReel, matchesHook,
  reelAssignment, findReel, openingIndex, type Opening } from "../src/lib/reel-library";

const original = readFileSync(".agents/skills/multibook-content-factory/references/hooks-63.json");
assert.equal(createHash("sha256").update(original).digest("hex"), "2c4f89edeebc8cc7a2f5e2f72e92d106076fe312cbdf08faa437e791377de929");
assert.equal(reels.length, 15);
assert.equal(hookGroups.length, 78);
assert.deepEqual(hookGroups.slice(0, 63), JSON.parse(original.toString()));
assert.deepEqual(hookGroups.map(([id]) => id), Array.from({ length: 78 }, (_, i) => String(i + 1)));
assert.deepEqual(mergeHookGroups(hookGroups, hookGroups.slice(63)), hookGroups);
assert.equal(findReel("TT01"), undefined);
assert.equal(openingIndex("unexpected"), 0);
assert.equal(reels.filter((r) => matchesReel(r, "retail", "")).length, 9);
assert.equal(reels.filter((r) => matchesReel(r, "business", "")).length, 6);
assert.ok(matchesHook(hookGroups[0], hookGroups[0][2].split(" ")[0]));
const source = { title: "Проверяемая модель А5", slug: "verified-model", stock: 2, images: ["https://static.tildacdn.com/real.jpg"] };
for (const [i, reel] of reels.entries()) {
  assert.equal(reel.id, `MB${String(i + 1).padStart(2, "0")}`);
  assert.equal(groupOf(reel), String(i + 64));
  assert.equal(reel.brand, "Мультибук");
  assert.equal(reel.mode, "story");
  assert.equal(reel.starts.length, 3);
  assert.equal(reel.cta.length <= 120, true);
  for (const q of [reel.topic, reel.method, ...reel.starts.map((s) => s.line)])
    assert.ok(matchesReel(reel, "all", q.toUpperCase().replaceAll("Ё", "Е")), q);
  for (const selected of [0, 1, 2] as Opening[]) {
    const seed = reelAssignment(reel, selected, source);
    assert.equal(seed.hook, reel.starts[selected].line);
    assert.equal(seed.openings[0], seed.hook);
    assert.deepEqual(new Set(seed.openings), new Set(reel.starts.map((s) => s.line)));
    assert.ok(seed.openings.every((s) => s.length <= 180));
    assert.ok(seed.brief.length <= 2200);
    assert.ok(seed.proof.length <= 3000, `${reel.id}: proof ${seed.proof.length}`);
    for (const text of [reel.starts[selected].frame, reel.middle, reel.end, reel.check, "0–2 с", "2–10 с", "10–16 с", "№ 11", source.images[0]])
      assert.ok(seed.proof.includes(text), text);
    assert.ok(seed.copy.includes(seed.hook));
    assert.ok(seed.proof.includes(reel.track === "Тираж" ? "/corporate#brief" : "/product/verified-model"));
    for (const preset of reel.presets) {
      assert.ok(preset.url.startsWith("https://artlist.io/"));
      assert.ok(seed.proof.includes(preset.url));
    }
    assert.match(reelAssignment(reel, selected, { ...source, stock: null }).proof, /не подтверждено каталогом/);
  }
}
async function checkBlank() {
  // Verify enqueue's initial data without inserting a draft anywhere.
  process.env.DATABASE_PATH = ":memory:";
  const { blank } = await import("../src/lib/studio");
  const p = { shortTitle: source.title } as import("../src/db/schema").Product;
  for (const reel of reels) for (const selected of [0, 1, 2] as Opening[]) {
    const seed = reelAssignment(reel, selected, source);
    const data = blank(p, "story", seed.brief, undefined, seed);
    assert.equal(data.hook, seed.openings[0]);
    assert.deepEqual(data.studio?.openings, seed.openings);
    assert.equal(data.studio?.proof, seed.proof);
    assert.equal(data.studio?.pending, true);
    assert.equal(data.cta, reel.cta);
  }
  console.log("15 Multibook stories, 45 openings and draft seeds, 78 stable groups, search, seed limits and idempotent composition passed. No drafts created.");
}
checkBlank().catch((e) => { console.error(e); process.exitCode = 1; });
