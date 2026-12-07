// Run after npm run build:studio. Only the schema and one catalogue product enter the temporary DB.
const assert = require("node:assert/strict"),
  DB = require("better-sqlite3"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mb-editor-")),
  file = path.join(dir, "test.db");
const db = new DB(file);
function cli(op, x, fail = false) {
  const r = spawnSync(process.execPath, [".next/editorial-agent.cjs", ...op.split(" ")], {
    encoding: "utf8",
    input: JSON.stringify(x),
    env: { ...process.env, DATABASE_PATH: file },
  });
  assert.equal(r.status, fail ? 1 : 0, r.stderr);
  if (!fail) return JSON.parse(r.stdout);
}
try {
  const source = new DB(process.env.DATABASE_PATH || "data/multibook.db", { readonly: true });
  for (const name of ["products", "content_items"])
    db.exec(source.prepare("select sql from sqlite_master where type='table' and name=?").get(name).sql);
  const p = source.prepare("select * from products where is_active=1 and json_array_length(images)>0 limit 1").get();
  source.close();
  db.prepare(
    "insert into products values(" +
      Object.keys(p)
        .map(() => "?")
        .join(",") +
      ")",
  ).run(...Object.values(p));
  for (const mode of ["story", "article", "review", "post", "carousel", "quick"]) {
    const q = { mode, productId: p.id, angle: "business", brief: "Тираж" },
      { id } = cli("create", q);
    if (mode === "article") assert.deepEqual(cli("create", q), { id, created: false });
    const task = cli("get " + id);
    assert.equal(task.destination, "/corporate#brief");
    assert.match(task.product.images[0], /^\/corporate\//);
    const r = {
      ...task.result,
      title: "Обложка",
      hook: "Как заменить лист?",
      caption: "## Проверка\nМенеджер и ИИ",
      proof: "https://example.org/source",
      openings: ["Раз", "Два", "Три"],
    };
    if (r.scenes) r.scenes[0].overlay = "Лист";
    else r.slides[0].title = "Лист";
    if (r.seo) r.seo = { slug: "list", query: "замена листа", description: "Как заменить лист" };
    cli("submit", { ...r, proof: "" }, true);
    cli("submit", { ...r, version: r.version - 1000 }, true);
    if (mode === "review") cli("submit", { ...r, proof: "без источника" }, true);
    db.exec("update products set price=price+1");
    cli("submit", r, true);
    db.exec("update products set price=price-1");
    assert.deepEqual(cli("submit", r), { id, status: "review" });
    cli("submit", r, true);
    const version = cli("list").find((row) => row.id === id).version;
    cli("attach", { id, version, frames: ["YWJj"] }, true);
    if (mode === "post") {
      const { crc32, deflateSync } = require("node:zlib");
      const word = (n) => {
        const buf = Buffer.alloc(4);
        buf.writeUInt32BE(n);
        return buf;
      };
      function chunk(name, data) {
        const bytes = Buffer.concat([Buffer.from(name), data]);
        return Buffer.concat([word(data.length), bytes, word(crc32(bytes))]);
      }
      const image = Buffer.concat([
        Buffer.from("89504e470d0a1a0a", "hex"),
        chunk("IHDR", Buffer.concat([word(1080), word(1350), Buffer.from([8, 0, 0, 0, 0])])),
        chunk("IDAT", deflateSync(Buffer.alloc(1081 * 1350))),
        chunk("IEND", Buffer.alloc(0)),
      ]).toString("base64");
      const files = { id, version, frames: [image] };
      cli("attach", { ...files, frames: [image, image] }, true);
      cli("attach", { ...files, video: "YWJj" }, true);
      assert.equal(cli("attach", files).frames, 1);
      assert.equal(cli("list").find((row) => row.id === id).media, true);
      cli("attach", files, true);
    }
  }
  assert.ok(cli("list").every((x) => x.stage === "review" && !x.waitingForAgent));
  console.log("Six formats, weekly deduplication, source checks, version conflicts and replay passed");
} finally {
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
