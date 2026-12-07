// Both Codex and Claude use this protocol. Only reviewed drafts can leave the editor.
import { attach, mediaFor } from "../src/lib/studio-media";
import { eq } from "drizzle-orm";
import { readFileSync } from "node:fs";
import { db, schema } from "../src/db";
import { task, receive, enqueue } from "../src/lib/studio";
const [op, id] = process.argv.slice(2);
function run() {
  if (op === "attach") {
    const x = JSON.parse(readFileSync(0, "utf8"));
    return attach(
      x.id,
      x.version,
      x.frames.map((b: string) => Buffer.from(b, "base64")),
      x.video ? Buffer.from(x.video, "base64") : undefined,
    );
  }
  if (op === "products")
    return db
      .select({ id: schema.products.id, title: schema.products.shortTitle, stock: schema.products.stock })
      .from(schema.products)
      .where(eq(schema.products.isActive, true))
      .all();
  if (op === "create") {
    const x = JSON.parse(readFileSync(0, "utf8"));
    const angle = x.angle ?? "how";
    if (!["business", "gift", "how", "kit", "planning", "review"].includes(angle)) throw Error("Укажите тему");
    return enqueue(Number(x.productId), x.mode, x.brief, angle, "Редакция");
  }
  if (op === "list")
    return db
      .select()
      .from(schema.contentItems)
      .all()
      .map((c) => ({
        id: c.id,
        title: c.title,
        stage: c.status,
        version: c.updatedAt.getTime(),
        media: !!mediaFor(c),
        planned: c.data.studio?.planned,
        channel: c.data.studio?.channel,
        waitingForAgent: !!c.data.studio?.pending,
        format: c.data.studio?.mode ?? c.kind,
      }));
  if (op === "get") {
    const c = db
      .select()
      .from(schema.contentItems)
      .where(eq(schema.contentItems.id, Number(id)))
      .get();
    if (!c?.productId || !c.data.studio?.pending) throw Error("Нет открытого задания");
    const p = db.select().from(schema.products).where(eq(schema.products.id, c.productId)).get();
    if (!p?.isActive) throw Error("Проверьте товар");
    return task(c, p);
  }
  if (op === "submit") return receive(JSON.parse(readFileSync(0, "utf8")));
  throw Error("products | create | list | get ID | submit < result.json");
}
try {
  console.log(JSON.stringify(run(), null, 2));
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
}
