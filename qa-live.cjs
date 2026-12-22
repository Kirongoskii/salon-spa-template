const pw = require("/workspace/farm-template-tools/node_modules/playwright-core");
const BASE = "https://salon-spa-template.vercel.app";
const OUT = "/workspace/salon-spa-template/qa-screenshots";
(async () => {
  const browser = await pw.chromium.launch({ headless: true, executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"] });
  const errors = [];
  const notes = [];
  const attach = (page, label) => {
    page.on("console", m => { if (m.type()==="error") errors.push(label+" console: "+m.text()); });
    page.on("pageerror", e => errors.push(label+" pageerror: "+e.message));
    page.on("response", r => { if (r.status()>=400) errors.push(label+" http "+r.status()+" "+r.url()); });
    page.on("requestfailed", r => errors.push(label+" reqfailed "+r.url()));
  };
  const ov = async (page, label, tag) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o>0) errors.push(label+" overflow "+o+"px at "+tag); };
  const scrollAll = async (page) => { await page.evaluate(async () => { for (let y=0; y<document.body.scrollHeight; y+=300) { window.scrollTo(0,y); await new Promise(r=>setTimeout(r,80)); } }); };

  // Desktop
  let ctx = await browser.newContext({ viewport: { width: 1024, height: 540 }, reducedMotion: "reduce" });
  let page = await ctx.newPage(); attach(page, "desktop");
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2500);
  await ov(page, "desktop", "hero");
  await page.screenshot({ path: OUT+"/final-desktop-hero.png" });
  await scrollAll(page);
  await page.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(3500);
  notes.push("canvas: " + JSON.stringify(await page.evaluate(() => { const c = document.querySelector("canvas"); return c ? [c.width, c.height] : null; })));
  await page.screenshot({ path: OUT+"/final-desktop-3d.png" });
  for (const id of ["rituals","menu","memberships","visit"]) { await page.evaluate((i)=>document.getElementById(i).scrollIntoView(), id); await page.waitForTimeout(2200); await page.screenshot({ path: OUT+"/final-desktop-"+id+".png" }); await ov(page,"desktop",id); }

  // Concierge from header
  await page.evaluate(() => window.scrollTo(0,0));
  await page.getByRole("button", { name: /AI Concierge/ }).first().click();
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Bridal prep for my wedding" }).click();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: OUT+"/final-desktop-concierge.png" });
  await page.getByRole("button", { name: /Reserve Bridal Preparation Ritual/ }).click();
  await page.waitForTimeout(1500);
  notes.push("prefilled treatment: " + await page.locator("#bk-treatment").inputValue());
  await page.screenshot({ path: OUT+"/final-desktop-prefilled.png" });

  // E2E booking through UI
  await page.fill("#bk-name", "QA Live E2E");
  await page.fill("#bk-phone", "+254 700 000 099");
  await page.fill("#bk-date", "2026-12-29");
  await page.getByRole("button", { name: /Confirm reservation/ }).click();
  await page.waitForTimeout(3500);
  const conf = await page.locator("text=Your ritual is reserved.").count();
  const code = conf ? await page.locator("dd").first().innerText() : "";
  notes.push("ui booking confirmation: " + conf + " code " + code);
  await page.screenshot({ path: OUT+"/final-desktop-confirmation.png" });

  // admin
  await page.goto(BASE+"/admin", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  await ov(page, "desktop", "admin");
  const adminHas = await page.locator("text=QA Live E2E").count();
  notes.push("admin shows E2E booking: " + adminHas);
  await page.screenshot({ path: OUT+"/final-desktop-admin.png" });
  if (adminHas) {
    const row = page.locator("tr", { hasText: "QA Live E2E" });
    await row.locator("select").selectOption("Confirmed");
    await page.waitForTimeout(1200);
    notes.push("status after update: " + await row.locator("select").inputValue());
  }
  await page.getByRole("button", { name: /Memberships/ }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: OUT+"/final-desktop-admin-memberships.png" });
  await ctx.close();

  // Mobile
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: "reduce" });
  page = await ctx.newPage(); attach(page, "mobile");
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2500);
  await ov(page, "mobile", "hero");
  await page.screenshot({ path: OUT+"/final-mobile-hero.png" });
  await scrollAll(page);
  for (const id of ["menu","sanctuary","book","memberships","visit"]) { await page.evaluate((i)=>document.getElementById(i).scrollIntoView(), id); await page.waitForTimeout(2500); await page.screenshot({ path: OUT+"/final-mobile-"+id+".png" }); await ov(page,"mobile",id); }
  await page.evaluate(() => window.scrollTo(0,0));
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT+"/final-mobile-nav.png" });
  await page.goto(BASE+"/admin", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  await ov(page, "mobile", "admin");
  await page.screenshot({ path: OUT+"/final-mobile-admin.png" });
  await ctx.close();
  await browser.close();
  console.log(JSON.stringify({ errors, notes }, null, 1));
})();
