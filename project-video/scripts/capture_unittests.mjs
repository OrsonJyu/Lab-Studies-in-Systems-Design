import { execFileSync, spawn } from "node:child_process";
import { mkdtemp, mkdir, rename, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= "0";
const { chromium } = await import("playwright");
const root = fileURLToPath(new URL("../../", import.meta.url));
const media = fileURLToPath(new URL("../public/media/", import.meta.url));
const dimensions = { width: 1920, height: 1080 };
const ref = process.argv[2] ?? "origin/code/console-v2";
const suite = [
  "project-camera/src/recorder/test_tracker.py",
  "project-camera/src/recorder/test_recorder.py",
  "project-camera/src/recorder/test_webview.py",
  "project-camera/deploy/test_gecko_rock.py",
];
const temporary = await mkdtemp(join(tmpdir(), "team02-unittests-"));
const checkout = join(temporary, "checkout");
let browser;

function run(command, args, options = {}) {
  return execFileSync(command, args, { encoding: "utf8", ...options });
}

function runTests(onOutput) {
  return new Promise((resolve, reject) => {
    const child = spawn("python3", ["-m", "unittest", ...suite], {
      cwd: checkout,
      env: { ...process.env, PYTHONWARNINGS: "ignore::ResourceWarning" },
    });
    child.stdout.setEncoding("utf8").on("data", onOutput);
    child.stderr.setEncoding("utf8").on("data", onOutput);
    child.on("error", reject);
    child.on("close", resolve);
  });
}

try {
  await mkdir(media, { recursive: true });
  await mkdir(checkout);
  const commit = run("git", ["rev-parse", "--verify", `${ref}^{commit}`], { cwd: root }).trim();
  const archive = join(temporary, "source.tar");
  run("git", ["archive", "-o", archive, commit], { cwd: root });
  run("tar", ["-xf", archive, "-C", checkout]);

  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: dimensions, recordVideo: { dir: temporary, size: dimensions },
  });
  const page = await context.newPage();
  const video = page.video();
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8">
    <style>
      body { margin: 0; background: #0d131b; color: #e7edfa; }
      main { padding: 90px 105px; }
      pre { margin: 0; font: 33px/1.52 Menlo, Consolas, monospace; white-space: pre-wrap; }
      #prompt { color: #caff7a; }
      #output { margin-top: 40px; }
    </style>
    <main><pre><span id="prompt">$ </span><span id="command"></span></pre><pre id="output"></pre></main></html>`);
  const command = ["python3 -m unittest", ...suite].join(" \\\n    ");
  await page.locator("#command").evaluate((el, command) => { el.textContent = command; }, command);
  await delay(3200);

  let output = "";
  const exitCode = await runTests(chunk => {
    output += chunk;
    // Keep in-progress output short, and display only the actual unittest summary at the end.
    const progress = output.match(/^[.FEsx]+/m)?.[0] ?? "";
    void page.locator("#output").evaluate((el, value) => { el.textContent = value; }, progress).catch(() => {});
  });
  const ending = output.match(/^-{4,}\nRan \d+ tests? in [\d.]+s\n\n(?:OK|FAILED[^\n]*)/m)?.[0];
  if (!ending) throw new Error("The test process produced no recognizable unittest summary");
  const progress = output.match(/^[.FEsx]+/m)?.[0] ?? "";
  await page.locator("#output").evaluate((el, value) => { el.textContent = value; }, `${progress}\n\n${ending}`);
  await delay(5000);
  await context.close();
  const source = await video.path();
  const duration = Number(run("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", source,
  ]));
  const trim = `[0:v]split[a][b];[a]trim=start=0.3:end=3.05,setpts=PTS-STARTPTS[start];` +
    `[b]trim=start=${Math.max(3.05, duration - 4.75)},setpts=PTS-STARTPTS[end];` +
    "[start][end]concat=n=2:v=1:a=0,fps=30";
  const outputFile = join(temporary, "ev-unittests.mp4");
  run("ffmpeg", [
    "-nostdin", "-v", "error", "-y", "-i", source, "-filter_complex", trim,
    "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", "18",
    "-movflags", "+faststart", "-an", outputFile,
  ]);
  await rename(outputFile, join(media, "ev-unittests.mp4"));
  console.log(commit);
  console.log(ending);
  process.exitCode = exitCode ?? 1;
} finally {
  await browser?.close();
  await rm(temporary, { recursive: true, force: true });
}
