import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { once } from "node:events";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const portReservation = createServer().listen({ host: "127.0.0.1", port: 0 });
await once(portReservation, "listening");
const { port } = portReservation.address();
await new Promise((resolve) => portReservation.close(resolve));

const origin = `http://127.0.0.1:${port}`;
const temp = await mkdtemp(join(tmpdir(), "exataslab-test-"));
const database = join(temp, "test.sqlite");
const upstream = join(temp, "upstream.mjs");
await writeFile(upstream, `
const originalFetch = globalThis.fetch;
globalThis.fetch = (input, options) => {
  const host = typeof input === "string" && new URL(input).hostname;
  if (host !== "generativelanguage.googleapis.com") return originalFetch(input, options);
  if (options?.headers?.["x-goog-api-key"] !== "test-provider") {
    throw new Error("O teste não deve acessar um provedor externo");
  }
  const encode = (text) => "data: " + JSON.stringify({
    candidates: [{ content: { parts: [{ text }] } }],
  });
  return Promise.resolve(new Response(
    encode("\\nResposta sobre x²") + "\\n" + encode(" + 1. <<<EXATAS_ME")
  ));
};
`);
const server = spawn(process.execPath, ["--import", pathToFileURL(upstream).href, "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  env: {
    ...process.env,
    DATABASE_URL: " ",
    DATABASE_URL_POOLED: " ",
    POSTGRES_URL: " ",
    NEON_DATABASE_URL: " ",
    GEMINI_API_KEY: " ",
    EXATASLAB_SQLITE_PATH: database,
  },
  stdio: ["ignore", "pipe", "pipe"],
});
const exited = once(server, "exit");
let serverOutput = "";
for (const stream of [server.stdout, server.stderr]) {
  stream.on("data", (data) => { serverOutput += data.toString(); });
}
const account = "test-student";
const token = randomUUID();
const cookie = `exataslab_session=${token}`;
const headers = { cookie, "Content-Type": "application/json" };
const request = (path, options) => fetch(origin + path, options);

try {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error("O servidor encerrou na inicialização");
    const ready = await request("/api/auth/session").then((response) => response.ok, () => false);
    if (ready) break;
    await delay(100);
  }

  await request("/api/auth/first-access/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "inexistente@example.test" }),
  });

  const db = new DatabaseSync(database);
  try {
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO users (id, username, email, role, status, created_at)
      VALUES (?, ?, ?, 'student', 'active', ?)`).run(account, account, account + "@example.test", now);
    db.prepare(`INSERT INTO sessions (id, token_hash, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)`).run(
      randomUUID(), createHash("sha256").update(token).digest("hex"), account,
      new Date(Date.now() + 3_600_000).toISOString(), now
    );
  } finally {
    db.close();
  }

  const save = (revision, snapshot, owner = account) => request("/api/progress", {
    method: "POST",
    headers: { ...headers, "x-progress-account": owner, "x-progress-revision": revision ?? "new" },
    body: JSON.stringify(snapshot),
  });
  const getProgress = () => request("/api/progress", { headers }).then((response) => response.json());
  const initial = await getProgress();
  assert.equal(initial.storageMode, "sqlite");
  assert.equal(initial.revision, null);
  const snapshot = {
    xp: 200,
    streak: 7,
    updatedAt: "2025-01-01T00:00:00.000Z",
    savedSnapshots: [{ id: "cena-salva", name: "Cena salva", points: [] }],
    recentMistakes: [{ topicKey: "diedros", itemId: "ex1", summary: "Revisar diedros" }],
    preferences: { professorAutoVoice: false, voiceRate: 1.3 },
  };
  const first = await save(null, snapshot);
  assert.equal(first.status, 200);
  assert.equal((await save(null, {})).status, 409);
  const revision = (await getProgress()).revision;
  const concurrent = await Promise.all([save(revision, snapshot), save(revision, snapshot)]);
  assert.deepEqual(concurrent.map(({ status }) => status).sort(), [200, 409]);
  assert.equal((await save((await getProgress()).revision, {}, "wrong-account")).status, 409);
  assert.equal((await getProgress()).data.streak, 7);
  console.log("OK progresso autenticado, concorrência e isolamento de conta");

  assert.equal((await request("/api/tutor", {
    method: "POST", body: "{}",
  })).status, 401);
  assert.equal((await request("/api/tutor", {
    method: "POST", headers, body: "{",
  })).status, 400);
  const tutor = await request("/api/tutor", {
    method: "POST", headers,
    body: JSON.stringify({
      stream: true, subject: "gd", question: "O que é uma épura?",
      context: { subject: 1, video: { playerId: "gd_motion", episodeId: "inexistente", episodeScenes: [null] },
        exercise: { prompt: {} }, studentProfile: { weakTopics: [null] }, lab: { gd: { points: [null] } } },
    }),
  });
  assert.equal(tutor.status, 200);
  const stream = await tutor.text();
  assert.match(stream, /event: delta/);
  assert.match(stream, /event: done/);
  assert.doesNotMatch(stream, /inexistente|EXATAS_META/);
  const upstreamResponse = await request("/api/tutor", {
    method: "POST", headers,
    body: JSON.stringify({ stream: true, question: "Explique x²", customApiKey: "test-provider" }),
  });
  const delta = (await upstreamResponse.text()).split("\n\n")
    .filter((event) => event.startsWith("event: delta\n"))
    .map((event) => JSON.parse(event.split("\n")[1].slice(6)).text)
    .join("");
  assert.equal(delta.trim(), "Resposta sobre x² + 1.");
  const tts = await request("/api/tts", {
    method: "POST", headers, body: JSON.stringify({ text: "narração ".repeat(500) }),
  });
  assert.equal(tts.status, 413);
  console.log("OK autenticação, JSON inválido, contexto do tutor, SSE de fallback e limite de TTS");

  const playwrightPath = process.argv[2] ?? process.env.EXATASLAB_PLAYWRIGHT_PATH;
  if (playwrightPath) {
    const { chromium, webkit, devices } = await import(pathToFileURL(playwrightPath).href);
    for (const [name, engine, profile] of [
      ["Chromium/Pixel 7", chromium, devices["Pixel 7"]],
      ["WebKit/iPhone 13", webkit, devices["iPhone 13"]],
    ]) {
      const browser = await engine.launch();
      try {
        const context = await browser.newContext(profile);
        await context.addCookies([{ name: "exataslab_session", value: token, url: origin }]);
        const page = await context.newPage();
        if (engine === webkit) {
          await page.addInitScript(() => {
            HTMLElement.prototype.requestFullscreen = undefined;
            HTMLElement.prototype.webkitRequestFullscreen = undefined;
          });
        }
        let progressReads = 0;
        let writeBeforeRead = false;
        await page.route("**/api/progress", async (route) => {
          if (route.request().method() === "GET" && ++progressReads === 1) {
            return route.fulfill({ status: 503, json: { ok: false } });
          }
          if (route.request().method() === "POST" && progressReads < 2) writeBeforeRead = true;
          await route.continue();
        });
        await page.goto(origin + "/?disciplina=gd&aba=lessons");
        const center = page.locator("[data-center-play-btn]");
        await center.waitFor();
        await center.tap();
        await page.waitForFunction(() => document.querySelector("[data-center-play-btn]")?.getAttribute("aria-label") === "Pausar videoaula");
        await page.waitForFunction(() => document.querySelector("[data-center-play-btn]")?.disabled === true, null, { timeout: 8000 });
        const stage = page.locator("[data-stage-gesture-layer]");
        const box = await stage.boundingBox();
        assert.ok(box);
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForFunction(() => document.querySelector("[data-center-play-btn]")?.disabled === false);
        assert.equal(await center.getAttribute("aria-label"), "Pausar videoaula");
        await center.tap();
        assert.equal(await center.getAttribute("aria-label"), "Reproduzir videoaula");

        const fullscreen = page.locator("[data-fullscreen-toggle]");
        await fullscreen.tap();
        await page.waitForFunction(() => document.querySelector("[data-fullscreen=true]"));
        const nativeFullscreen = await page.evaluate(() => Boolean(document.fullscreenElement));
        if (engine === webkit) assert.equal(nativeFullscreen, false);
        await page.locator("[data-stage-ask-professor]").tap();
        await page.waitForFunction(() => !document.querySelector("[data-fullscreen=true]"));
        const textbox = page.getByRole("textbox");
        await textbox.fill("O que é uma épura?");
        await page.getByRole("button", { name: "Minimizar chat para bolha" }).tap();
        await page.getByRole("button", { name: "Abrir chat com o Professor IA" }).tap();
        assert.equal(await textbox.inputValue(), "O que é uma épura?");
        const responsePromise = page.waitForResponse((response) => response.url().endsWith("/api/tutor"));
        await page.getByRole("button", { name: "Enviar pergunta" }).tap();
        const tutorResponse = await responsePromise;
        assert.ok(tutorResponse.ok());
        assert.match(await tutorResponse.text(), /event: done/);
        await page.getByText("O que é uma épura?", { exact: true }).waitFor();
        assert.ok(progressReads >= 2);
        assert.equal(writeBeforeRead, false);
        const saved = (await getProgress()).data;
        assert.equal(saved.streak, 7);
        assert.equal(saved.preferences.professorAutoVoice, false);
        assert.equal(saved.savedSnapshots[0].id, "cena-salva");
        console.log("OK " + name + " toque em duas etapas, fullscreen " +
          (nativeFullscreen ? "nativo" : "CSS") + ", chat e recuperação do progresso");
      } finally {
        await browser.close();
      }
    }
  }
} catch (error) {
  console.error(serverOutput);
  throw error;
} finally {
  if (server.exitCode === null) server.kill();
  await exited;
  await rm(temp, { recursive: true, force: true });
}
