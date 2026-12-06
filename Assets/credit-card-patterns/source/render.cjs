/* Run from the repository with node Assets/credit-card-patterns/source/render.cjs. */
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.dirname(__dirname);
const issuers = [
  "bangkok-bank",
  "cardx",
  "kbank",
  "krungsri",
  "ktc",
  "ttb",
  "uob",
];

async function render() {
  const catalogPath = path.join(root, "catalog.json");
  const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
  });
  try {
    const page = await browser.newPage();
    for (const file of ["draw", ...issuers])
      await page.addScriptTag({ path: path.join(__dirname, file + ".js") });
    const ids = await page.evaluate(() => [...patterns.keys()]);
    if (
      ids.length !== catalog.length ||
      catalog.some(({ id }) => !ids.includes(id))
    )
      throw Error("The illustrations and the catalog must have the same IDs.");
    const renders = [];
    for (const record of catalog) {
      if (!/^[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(record.image))
        throw Error("Invalid card artwork path for " + record.id);
      const { bitmap, ...metadata } = await page.evaluate(
        (id) => renderPattern(id),
        record.id,
      );
      renders.push({
        image: record.image,
        bytes: Buffer.from(bitmap, "base64"),
      });
      Object.assign(record, metadata);
    }
    await Promise.all(
      renders.map(({ image, bytes }) =>
        fs.writeFile(path.join(root, image), bytes),
      ),
    );
    await fs.writeFile(catalogPath, JSON.stringify(catalog, null, 2) + "\n");
    console.log(
      `Rendered ${catalog.length} illustrations across ${issuers.length} issuers.`,
    );
  } finally {
    await browser.close();
  }
}
render().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
