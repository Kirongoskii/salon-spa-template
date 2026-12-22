const pw = require("/workspace/farm-template-tools/node_modules/playwright-core");
const BASE = process.argv[2] || "http://localhost:3939";
const OUT = "/workspace/salon-spa-template/qa-screenshots";
const prefix = process.argv[3] || "local";
(async () => {
  const browser = await pw.chromium.launch({ headless: true, executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"] });
  const errors = [];
  const shots = [];
  for (const [label, vp, mobile] of [["desktop", {width:1024,height:540}, false], ["mobile", {width:390,height:844}, true]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    page.on("console", m => { if (m.type()==="error") errors.push(label+" console: "+m.text()); });
    page.on("pageerror", e => errors.push(label+" pageerror: "+e.message));
    page.on("response", r => { if (r.status()>=400) errors.push(label+" http "+r.status()+" "+r.url()); });
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(2500);
    const ov = async (tag) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o>0) errors.push(label+" overflow "+o+"px at "+tag); };
    await ov("hero");
    await page.screenshot({ path: OUT+"/"+prefix+"-"+label+"-hero.png" });
    if (label==="desktop") {
      await page.evaluate(() => document.getElementById("sanctuary").scrollIntoView());
      await page.waitForTimeout(3000);
      await page.screenshot({ path: OUT+"/"+prefix+"-desktop-3d.png" });
      await page.evaluate(() => document.getElementById("menu").scrollIntoView());
      await page.waitForTimeout(1500);
      await page.screenshot({ path: OUT+"/"+prefix+"-desktop-menu.png" });
      await page.evaluate(() => document.getElementById("memberships").scrollIntoView());
      await page.waitForTimeout(1500);
      await page.screenshot({ path: OUT+"/"+prefix+"-desktop-memberships.png" });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1500);
      await page.screenshot({ path: OUT+"/"+prefix+"-desktop-footer.png" });
    } else {
      await page.evaluate(() => document.getElementById("book").scrollIntoView());
      await page.waitForTimeout(2500);
      await page.screenshot({ path: OUT+"/"+prefix+"-mobile-book.png" });
      await page.evaluate(() => document.getElementById("sanctuary").scrollIntoView());
      await page.waitForTimeout(2500);
      await page.screenshot({ path: OUT+"/"+prefix+"-mobile-3d.png" });
    }
    await ov("sections");
    await page.goto(BASE+"/admin", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1500);
    await ov("admin");
    await page.screenshot({ path: OUT+"/"+prefix+"-"+label+"-admin.png" });
    await ctx.close();
  }
  await browser.close();
  console.log(JSON.stringify(errors, null, 1));
})();
