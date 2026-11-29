// Captures the two employee states the home page hero starts with (the management step is the Team assigned tasks shot from capture-shots.cjs), from the same throwaway demo company as
// capture-shots.cjs (read its header for how to start the demo database, API and web app). Never point this at a real
// company: the screens are published on the website.
//
//   HYCROS_REPO=<path to the hycros product checkout> SHOTS_BASE=http://localhost:5180 node capture-hero.cjs
//
// It saves, in src/public/shots/:
//   hero-start.webp    My Tasks: an employee's task list, with the one-click timer button on each task
//   hero-running.webp  the same screen one click later: the timer is running, so the timesheet fills itself
// and prints where the Start button sits (in the 1440x900 picture) so the hero can highlight just that button.
// The timer is paused again afterwards so the demo data stays as it was.
const path = require("node:path");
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
const fs = require("node:fs");

const BASE = process.env.SHOTS_BASE ?? "http://localhost:5180";
const EMAIL = process.env.SHOTS_EMAIL ?? "asha@acme-demo.test";
const PASSWORD = process.env.SHOTS_PASSWORD ?? "Demo-Pass-2026-Screens!";
const OUT = path.join(__dirname, "src", "public", "shots");
fs.mkdirSync(OUT, { recursive: true });

const quiet = `#wellnessIndicatorWrap,#appStartPageTour,#wellnessOnboardingModal,.modal-backdrop,.app-toast-stack,.navi-companion{display:none!important}*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}`;

(async () => {
  const browser = await chromium.launch();
  const page = await (
    await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" })
  ).newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.locator("#login-email").fill(EMAIL);
  await page.locator("#login-password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !/\/login/.test(u.pathname), { timeout: 20000 });

  const ready = async (route) => {
    await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    for (const label of ["Skip tour", "Close", "Got it", "Dismiss", "Not now"]) {
      const button = page.getByRole("button", { name: label, exact: true }).first();
      if (await button.isVisible().catch(() => false)) await button.click().catch(() => {});
    }
    await page.addStyleTag({ content: quiet });
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
  };
  const save = async (name) => {
    const png = await page.screenshot();
    // Chromium has no WebP screenshot, so the PNG is re-encoded through a canvas.
    const webp = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d").drawImage(img, 0, 0);
      return canvas.toDataURL("image/webp", 0.88).split(",")[1];
    }, png.toString("base64"));
    fs.writeFileSync(path.join(OUT, `${name}.webp`), Buffer.from(webp, "base64"));
    console.log("saved", name);
  };
  const timerButtons = () => page.getByRole("button", { name: /^(Start|Resume)$/ });
  const box = async (locator) => {
    const b = await locator.boundingBox();
    return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  };

  // 1 and 2: an employee's task list, before and after pressing Start
  await ready("/my-tasks");
  const names = await page.getByRole("button").evaluateAll((els) => els.map((e) => e.textContent.trim()).filter(Boolean).slice(0, 40));
  console.log("buttons on My Tasks:", JSON.stringify(names));
  // the third task already has an estimate, so one click starts its timer (a task without one asks for it first)
  const start = timerButtons().nth(2);
  if (!(await start.isVisible().catch(() => false))) throw new Error("No Start or Resume button is visible on My Tasks.");
  console.log("start button box", JSON.stringify(await box(start)), "label", await start.textContent());
  await save("hero-start");
  await start.click();
  // the demo tasks have no estimate yet, and the product asks for one before the first timer; real tasks come with
  // one from the manager, so give this demo task its estimate and carry on
  const estimate = page.getByRole("spinbutton").first();
  if (await estimate.isVisible({ timeout: 1500 }).catch(() => false)) {
    await estimate.fill("4");
    await page.getByRole("button", { name: "Save and continue" }).click();
  }
  await page.waitForTimeout(2200);
  await page.addStyleTag({ content: quiet });
  await page.mouse.move(0, 0);
  await save("hero-running");
  // pause it again so the demo data is left as it was
  const pause = page.getByRole("button", { name: /^Pause$/ }).first();
  if (await pause.isVisible().catch(() => false)) await pause.click().catch(() => {});

  await browser.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
