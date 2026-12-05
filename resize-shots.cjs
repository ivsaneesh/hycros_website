// Makes smaller copies of every screenshot in src/public/shots/, so phones and normal screens download a picture the size
// they show instead of the full 1440x900 one. Run it after capture-shots.cjs or capture-hero.cjs:
//
//   HYCROS_REPO=<path to the hycros product checkout> node resize-shots.cjs
//
// For each name.webp it writes name-540.webp, name-720.webp and name-1080.webp next to it. The build (build.mjs) then gives every
// <img src="/shots/name.webp"> a srcset listing the copies it finds. It uses playwright-core (from the product checkout,
// as the capture scripts do) and the Chrome or Edge installed on this machine to scale and re-encode the pictures.
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require(
  require.resolve("playwright-core", {
    paths: [
      process.cwd(),
      __dirname,
      path.join(__dirname, "node_modules"),
      process.env.HYCROS_REPO ? path.join(process.env.HYCROS_REPO, "node_modules", ".pnpm", "node_modules") : __dirname,
    ],
  }),
);

const DIR = path.join(__dirname, "src", "public", "shots");
const WIDTHS = [540, 720, 1080];
const QUALITY = 0.82;

(async () => {
  let browser;
  for (const channel of ["chrome", "msedge", undefined]) {
    try {
      browser = await chromium.launch(channel ? { channel } : {});
      break;
    } catch {}
  }
  if (!browser) throw new Error("No Chrome or Edge found for playwright-core.");
  const page = await browser.newPage();
  const sources = fs.readdirSync(DIR).filter((f) => /\.webp$/.test(f) && !/-\d+\.webp$/.test(f));
  for (const file of sources) {
    const data = fs.readFileSync(path.join(DIR, file)).toString("base64");
    for (const width of WIDTHS) {
      const out = await page.evaluate(
        async ({ data, width, quality }) => {
          const img = new Image();
          img.src = `data:image/webp;base64,${data}`;
          await img.decode();
          if (img.naturalWidth <= width) return null;
          const height = Math.round((img.naturalHeight * width) / img.naturalWidth);
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, width, height);
          const blob = await new Promise((r) => canvas.toBlob(r, "image/webp", quality));
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let s = "";
          for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          return btoa(s);
        },
        { data, width, quality: QUALITY },
      );
      if (!out) continue;
      const name = file.replace(/\.webp$/, `-${width}.webp`);
      fs.writeFileSync(path.join(DIR, name), Buffer.from(out, "base64"));
      console.log(`${name}  ${Math.round(Buffer.from(out, "base64").length / 1024)} KiB`);
    }
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
