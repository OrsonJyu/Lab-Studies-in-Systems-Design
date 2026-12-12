import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= "0";
const { chromium } = await import("playwright");

const [address, only, historyStart = "2026-12-10T21:03:38", historyEnd = "2026-12-10T21:08:38",
  historySeek = "0", historyPoster = "6"] = process.argv.slice(2);
if (!address) {
  console.error("Usage: node capture_screens.mjs <Node-RED origin> [take name]");
  process.exit(2);
}
const origin = new URL(address).origin;
const ownerThermal = only === "thermal-pages";
const directory = fileURLToPath(new URL(ownerThermal ? "../public/media/" : "../public/media/screens/", import.meta.url));
const size = { width: 1920, height: 1080 };
const thermalTitles = { "thermal-live": "Thermal Monitor", "thermal-history": "Thermal History" };

const browser = await chromium.launch({ args: ["--no-proxy-server"] });

function renderedCredentials() {
  const text = document.body?.innerText ?? "";
  const labelledSecret = /\b(?:password|(?:access |api |bearer )token|api key|wi[ -]?fi (?:key|password))\s*[:=]\s*[^\s*•—][^\s]{3,}/i;
  return /\brtsps?:\/\//i.test(text) || labelledSecret.test(text) ||
    [...document.querySelectorAll('input[type="password"]')].some(el =>
      el.getClientRects().length && el.value);
}

async function guard(page) {
  for (const frame of page.frames()) {
    try {
      if (await frame.evaluate(renderedCredentials)) {
        throw new Error("页面显示敏感信息，已删除本次录制");
      }
    } catch (error) {
      if (!/detached|context was destroyed/i.test(error.message)) throw error;
    }
  }
}

async function open(page, path) {
  const response = await page.goto(new URL(path, origin).href, { waitUntil: "domcontentloaded" });
  if ([401, 403].includes(response?.status())) throw new Error("页面要求登录或授权");
  if (!response?.ok() || new URL(page.url()).origin !== origin) {
    throw new Error("页面无法打开");
  }
  await guard(page);
}

const dashboardContext = {
  viewport: size,
  deviceScaleFactor: 1,
  locale: "en-HK",
  timezoneId: "Asia/Hong_Kong",
  serviceWorkers: "block",
  acceptDownloads: false,
};

async function readOnly(context) {
  await context.route("**/*", route => {
    const method = route.request().method();
    const url = new URL(route.request().url());
    // Socket.IO uses polling POSTs to connect and request dashboard views.
    const dashboardTransport = method === "POST" && url.origin === origin &&
      url.pathname === "/dashboard/socket.io/" && url.searchParams.get("transport") === "polling";
    return ["GET", "HEAD", "OPTIONS"].includes(method) || dashboardTransport
      ? route.continue()
      : route.abort();
  });
}

async function thermalPaths() {
  const context = await browser.newContext(dashboardContext);
  try {
    await readOnly(context);
    const page = await context.newPage();
    await open(page, "/dashboard/camera");
    await page.getByRole("heading", { name: "Recording timeline" }).waitFor({ timeout: 15000 });
    return await page.locator("a[href]").evaluateAll((links, titles) => Object.fromEntries(
      Object.entries(titles).map(([name, title]) => [
        name, links.find(link => link.textContent.trim() === title)?.getAttribute("href"),
      ]),
    ), thermalTitles);
  } finally {
    await context.close();
  }
}

async function camera(page, begin, hold) {
  await open(page, "/dashboard/camera");
  const controls = page.getByRole("group", { name: "Camera to control" });
  await controls.waitFor({ timeout: 15000 });
  const timeline = page.getByRole("region", { name: "Recording timeline" });
  const events = timeline.locator(".ev:not(.open):not(.failed):visible");
  await events.first().waitFor({ timeout: 8000 }).catch(() => {});
  const board = page.getByRole("group", { name: "ROCK board status" });
  const feeds = new Set();
  const frameImage = id => page.locator(`.live[data-cam="camera${id}"] iframe.live-img`)
    .contentFrame().locator("img");
  const hasImage = async id => frameImage(id).evaluate(img => img.naturalWidth > 0, null, {
    timeout: 600,
  }).catch(() => false);
  const waitForImage = async id => {
    const deadline = performance.now() + 7500;
    do {
      if (await hasImage(id)) return true;
      await guard(page);
      await delay(250);
    } while (performance.now() < deadline);
    return false;
  };
  await waitForImage("01");
  begin();
  await hold(4, "控制台和时间轴");
  for (const id of ["01", "02", "03"]) {
    await controls.getByRole("button", { name: `IP camera ${id}`, exact: true }).click();
    await page.locator(`.live[data-cam="camera${id}"]`).evaluate(el =>
      el.scrollIntoView({ block: "start", inline: "nearest" }));
    const loaded = await waitForImage(id);
    if (loaded) feeds.add(id);
    await hold(4, `IP camera ${id}${loaded ? " 直播" : " 直播画面为空白"}`);
  }
  await board.hover();
  await hold(3, "悬停主板 CPU、温度、负载及内存状态区");

  const sheet = page.getByRole("dialog");
  const close = sheet.getByRole("button", { name: "Close", exact: true });
  let played = false;
  const hit = await events.evaluateAll(elements => {
    const marks = elements.map(el => [el, el.getBoundingClientRect()]).sort(([elA, a], [elB, b]) =>
      Number(elB.title.startsWith("IP camera 01")) - Number(elA.title.startsWith("IP camera 01")) ||
      b.right - a.right);
    for (const [el, box] of marks) {
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      if (el.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null;
  });
  if (hit) {
    await page.mouse.click(hit.x, hit.y);
    await sheet.waitFor();
    const player = sheet.locator("video");
    await player.waitFor({ timeout: 2500 }).catch(() => {});
    played = await player.evaluate(async el => {
      el.muted = true;
      return Promise.race([
        el.play().then(() => true, () => false),
        new Promise(resolve => setTimeout(() => resolve(false), 4000)),
      ]);
    }, null, { timeout: 600 }).catch(() => false);
    await hold(12, "点击时间轴上的已有片段，查看回放面板");
    played = played || await player.evaluate(el => el.currentTime > 0, null, { timeout: 600 })
      .catch(() => false);
    await close.click();
  }
  const allClips = timeline.getByRole("button", { name: /^All clips/ });
  await allClips.click();
  await hold(2, "打开 All clips");
  await sheet.locator(".sheet-bd").hover();
  for (let step = 0; step < 8; step++) {
    await page.mouse.wheel(0, 113);
    await hold(0.35);
  }
  await hold(2, "浏览已保存的片段列表");
  await close.click();
  await hold(2, "关闭列表，返回控制台");

  const live = feeds.size === 3 ? "三路直播均加载" :
    feeds.size ? `仅 ${[...feeds].join("、")} 路直播加载，其余画面为空白` : "直播画面为空白";
  const playback = played ? "已有片段正常播放" :
    "已有片段未成功播放，回放镜头需补拍";
  return { usable: feeds.size === 3 && played, reason: `${live}，${playback}` };
}

async function thermal(page, begin, hold, name, path) {
  const url = path && new URL(path, origin);
  if (!url || url.origin !== origin || !url.pathname.startsWith("/dashboard/")) {
    throw new Error("仪表板导航中没有找到该热成像页面");
  }
  await open(page, url.pathname);
  if (name === "thermal-history") {
    const play = page.getByRole("button", { name: /^(?:▶\s*)?(?:Play|播放)$/ });
    await play.waitFor({ timeout: 15000 });
    const chinese = await page.getByRole("heading", { name: "历史热图", exact: true }).count() > 0;
    const recent = page.getByRole("button", { name: /^(?:Last 5 Minutes|近 5 分钟)$/i });
    if (await recent.count()) await recent.click();
    await delay(1500);
    begin();
    await hold(4, "历史页、热力图和回放控件");
    const replay = await play.isEnabled();
    if (replay) await play.click();
    await hold(11, replay ? "播放当前历史数据" : "历史热力图和当前数据状态");
    const status = replay ? "历史数据已加载，已点击回放" : "播放器没有可回放数据";
    return { usable: replay && !chinese, reason: chinese ? `${status}，现网界面为中文，英文版需补拍` : status };
  }

  const nameInUi = page.getByText("Thermal Monitor", { exact: true }).filter({ visible: true });
  await nameInUi.first().waitFor({ timeout: 15000 });
  await delay(1700);
  begin();
  await hold(15, "实时热力图及传感器状态");
  const offline = await page.getByText(/offline|disconnected|waiting for|no data|离线|等待热帧/i).filter({
    visible: true,
  }).count();
  const chinese = await page.getByRole("heading", { name: "实时热图", exact: true }).count() > 0;
  const status = offline ? "界面显示未连接或等待数据" : "实时热力图可见";
  return { usable: !offline && !chinese,
    reason: chinese ? `${status}，现网界面为中文，英文版需补拍` : status };
}

function hongKongNow() {
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Hong_Kong" });
}

async function thermalLiveTake(page, begin, hold) {
  const path = "/dashboard/page1";
  await open(page, path);
  await page.getByRole("heading", { name: "实时热图", exact: true }).waitFor({ timeout: 15000 });
  await page.getByText("正在接收热帧", { exact: true }).waitFor({ timeout: 16000 });
  const frameLabel = page.getByText("帧号", { exact: true }).first();
  const frameNumber = () => frameLabel.evaluate(el => {
    const match = el.parentElement.innerText.match(/帧号\s*(\d+)/);
    return match ? Number(match[1]) : null;
  });
  const started = hongKongNow();
  const frames = new Set();
  begin();
  const until = performance.now() + 15000;
  while (performance.now() < until) {
    const frame = await frameNumber();
    if (frame !== null) frames.add(frame);
    await hold(0.25);
  }
  if (frames.size < 2) throw new Error("页面实时帧号未推进，未保留为实时录屏");
  const finished = hongKongNow();
  return { usable: true, path, captured_at_hkt: started, capture_end_hkt: finished,
    observed_frames: frames.size, stillAt: 7,
    description: `Live thermal heatmap updating on ${path}, captured ${started}–${finished} HKT; at least ${frames.size} distinct displayed frame IDs.` };
}

async function thermalHistoryTake(page, begin, hold) {
  const path = "/dashboard/page2";
  await open(page, path);
  await page.getByRole("heading", { name: "历史热图", exact: true }).waitFor({ timeout: 15000 });
  const fields = page.locator("input[type=datetime-local]");
  await fields.nth(0).fill(historyStart);
  await fields.nth(1).fill(historyEnd);
  await page.getByRole("button", { name: "查询时段", exact: true }).click({ timeout: 15000 });
  const slider = page.getByRole("slider", { name: "选择历史帧" });
  const maximum = await slider.evaluate(async el => {
    const deadline = performance.now() + 12000;
    while (Number(el.max) < 1 && performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    return Number(el.max);
  });
  if (maximum < 1 || maximum >= 500) throw new Error("页面历史查询未返回可剪辑的帧序列");
  await page.getByRole("combobox", { name: "播放速度" }).selectOption("4");
  const seek = Number(historySeek);
  if (!Number.isInteger(seek) || seek < 0 || seek > maximum) throw new Error("页面回放入点超出查询结果");
  await slider.evaluate((el, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, seek);
  const before = Number(await slider.inputValue());
  const started = hongKongNow();
  begin();
  await hold(0.4, "已加载历史热图和查询时段");
  await page.getByRole("button", { name: "播放", exact: true }).click();
  await hold(15, "按 4× 实时回放历史热图");
  const after = Number(await slider.inputValue());
  if (after <= before) throw new Error("页面回放未向前推进");
  return { usable: true, path, captured_at_hkt: started, query_start_hkt: historyStart,
    query_end_hkt: historyEnd, frame_count: maximum + 1, speed: 4,
    playback_positions: [before + 1, after + 1], stillAt: Number(historyPoster),
    description: `Thermal history and moving heatmap at 4× on ${path}, captured ${started} HKT; query ${historyStart} to ${historyEnd} HKT returned ${maximum + 1} frames.` };
}

async function habitat(page, begin, hold) {
  await open(page, "/dashboard/habitat");
  const dashboard = page.locator("#habitat-tab-dashboard");
  const history = page.locator("#habitat-tab-history");
  await dashboard.waitFor({ timeout: 15000 });
  await delay(1200);
  await dashboard.click();
  begin();
  await hold(8, "Hiding Dashboard，温湿度、体重及设备状态");
  await history.click();
  await hold(8, "Hiding History，查看已保存的历史数据");
  return { usable: true, reason: "仪表板和历史标签可用，仪表板出现 Offline 时按已保存数据使用" };
}

async function editor(page, begin, hold) {
  // Cover the workflow canvas and side panels before the editor first paints.
  await page.addInitScript(() => {
    const addStyle = () => {
      const style = document.createElement("style");
      style.textContent = `
        #red-ui-workspace-chart, #red-ui-workspace-footer, #red-ui-sidebar,
        #red-ui-palette, #red-ui-notifications, #red-ui-workspace-navigator {
          visibility: hidden !important;
        }
      `;
      document.documentElement.append(style);
    };
    if (document.documentElement) addStyle();
    else document.addEventListener("DOMContentLoaded", addStyle, { once: true });
  });
  await open(page, "/");
  if (await page.locator('input[type="password"]:visible').count()) {
    throw new Error("编辑器要求登录");
  }
  const bar = page.locator("#red-ui-workspace-tabs");
  const tabs = [ "SD5531 · Camera recorder", "Thermal_History", "Hiding" ]
    .map(name => bar.getByText(name, { exact: true }));
  await tabs[0].waitFor({ state: "attached", timeout: 15000 });
  begin();
  await hold(3, "Node-RED 编辑器的流程标签栏");
  for (const tab of tabs) {
    if (await tab.count()) {
      await tab.click();
      await hold(3, "切换流程标签，画面只显示标签栏");
    }
  }
  return { usable: true, reason: "编辑器可直接打开，画布和侧栏已遮住" };
}

async function record(name, take) {
  const temporary = await mkdtemp(join(directory, ".capture-"));
  let context;
  let result;
  try {
    context = await browser.newContext({
      ...dashboardContext, recordVideo: { dir: temporary, size },
    });
    await readOnly(context);
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const video = page.video();
    const createdAt = performance.now();
    let startedAt;
    const cues = [];
    const begin = () => { startedAt = performance.now(); };
    const hold = async (seconds, description) => {
      const now = performance.now();
      if (description) cues.push([Math.round((now - startedAt) / 1000), description]);
      while (performance.now() < now + seconds * 1000) {
        await guard(page);
        await delay(250);
      }
    };
    result = await take(page, begin, hold);
    await guard(page);
    const elapsed = (performance.now() - startedAt) / 1000;
    const lead = (startedAt - createdAt) / 1000;
    await context.close();
    const input = await video.path();
    const file = `${name}.mp4`;
    const stage = join(temporary, file);
    execFileSync("ffmpeg", [
      "-nostdin", "-hide_banner", "-v", "error", "-y",
      "-ss", String(lead), "-i", input, "-t", String(elapsed),
      "-vf", "fps=30", "-c:v", "libx264", "-preset", "fast", "-profile:v", "high",
      "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", stage,
    ], { stdio: "pipe" });
    const duration = Number(execFileSync("ffprobe", [
      "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", stage,
    ]));
    if (ownerThermal) {
      const still = `images/${name}.png`;
      const image = join(temporary, `${name}.png`);
      execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(result.stillAt), "-i", stage,
        "-frames:v", "1", image], { stdio: "pipe" });
      await rename(image, join(directory, still));
      const { stillAt, ...details } = result;
      await writeFile(join(directory, `${name}.json`), JSON.stringify({ ...details, still,
        duration_s: Number(duration.toFixed(3)), stable_ranges: [[0, Number(duration.toFixed(3))]],
        editorial_use: "UI in Chinese, accepted by owner 12 Dec",
      }, null, 2) + "\n");
    }
    await rename(stage, join(directory, file));
    return { ...result, file, duration, cues };
  } catch (error) {
    const reason = /^页面|^编辑器|^仪表板/.test(error.message)
      ? error.message
      : "页面或控件未在期限内就绪，或录制失败";
    return { usable: false, reason, error: error.name };
  } finally {
    await context?.close();
    await rm(temporary, { recursive: true, force: true });
  }
}

try {
  await mkdir(directory, { recursive: true });
  if (ownerThermal) await mkdir(join(directory, "images"), { recursive: true });
  const paths = (!only || only in thermalTitles) ? await thermalPaths().catch(() => ({})) : {};
  const takes = ownerThermal ? {
    "ev-thermal-live-page": thermalLiveTake,
    "ev-thermal-history-4x": thermalHistoryTake,
  } : {
    "camera-console": camera,
    "thermal-live": (page, begin, hold) => thermal(page, begin, hold, "thermal-live", paths["thermal-live"]),
    "thermal-history": (page, begin, hold) => thermal(page, begin, hold, "thermal-history", paths["thermal-history"]),
    "hiding-habitat": habitat,
    "nodered-tab-bar": editor,
  };
  if (only && !ownerThermal && !(only in takes)) throw new Error("Unknown take");
  const results = {};
  for (const [name, take] of Object.entries(takes)) {
    if (only && !ownerThermal && name !== only) continue;
    results[name] = await record(name, take);
    console.log(name, JSON.stringify(results[name]));
  }
  if (ownerThermal && Object.values(results).some(take => !take.usable)) process.exitCode = 1;
  const report = [ "# Team 02 现场录屏", "" ];
  for (const [name, take] of Object.entries(results)) {
    const label = take.file ? `${take.file} · ${take.duration.toFixed(2)} s` : `${name} · 未保留`;
    report.push(`## ${label}`, "", `可用 ${take.usable ? "Yes" : "No"}。 ${take.reason}。`, "");
    for (const [time, description] of take.cues ?? []) {
      const stamp = `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}`;
      report.push(`- ${stamp} ${description}`);
    }
    if (take.cues) report.push("");
  }
  if (!only) await writeFile(join(directory, "README.md"), report.join("\n"));
} finally {
  await browser.close();
}
