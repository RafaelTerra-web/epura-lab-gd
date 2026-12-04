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
globalThis.fetch = async (input, options) => {
  const host = typeof input === "string" && new URL(input).hostname;
  if (host !== "generativelanguage.googleapis.com") return originalFetch(input, options);
  if (options?.headers?.["x-goog-api-key"] !== "test-provider") {
    throw new Error("O teste não deve acessar um provedor externo");
  }
  const reqBody = typeof options?.body === "string" ? JSON.parse(options.body) : {};
  const contents = Array.isArray(reqBody.contents) ? reqBody.contents : [];
  const lastText = contents[contents.length - 1]?.parts?.[0]?.text ?? "";
  if (lastText.includes("O que é uma épura?")) {
    await new Promise((r) => setTimeout(r, 120));
    return new Response("upstream unavailable", { status: 503 });
  }
  const encode = (text) => "data: " + JSON.stringify({
    candidates: [{ content: { parts: [{ text }] } }],
  });
  if (lastText.includes("E se fosse elevado a cinco?")) {
    const joined = JSON.stringify(contents);
    if (!joined.includes("x³") && !joined.includes("3x²")) {
      return new Response("missing history", { status: 400 });
    }
    return new Response(
      encode("Se fosse x⁵, pela regra da potência a derivada seria ") + "\\n" + encode("5x⁴.")
    );
  }
  return new Response(
    encode("\\nResposta sobre x²") + "\\n" + encode(" + 1. <<<EXATAS_ME")
  );
};
`);
const server = spawn(process.execPath, ["--import", pathToFileURL(upstream).href, "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  env: {
    ...process.env,
    DATABASE_URL: " ",
    DATABASE_URL_POOLED: " ",
    POSTGRES_URL: " ",
    NEON_DATABASE_URL: " ",
    GEMINI_API_KEY: "test-provider",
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
const pendingEmail = "pendente-teste@example.test";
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
    db.prepare(`INSERT INTO users (id, username, email, role, status, created_at)
      VALUES (?, ?, ?, 'admin', 'pending_first_access', ?)`).run("pending-user", "pending-user", pendingEmail, now);
    db.prepare(`INSERT INTO sessions (id, token_hash, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)`).run(
      randomUUID(), createHash("sha256").update(token).digest("hex"), account,
      new Date(Date.now() + 3_600_000).toISOString(), now
    );
  } finally {
    db.close();
  }

  // 1. Security headers & first-access non-disclosure
  const homeRes = await request("/");
  assert.equal(homeRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(homeRes.headers.get("x-frame-options"), "DENY");
  const firstAccessCheck = await request("/api/auth/first-access/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: pendingEmail }),
  }).then((r) => r.json());
  assert.equal(firstAccessCheck.eligible, true);
  assert.equal("role" in firstAccessCheck, false);
  assert.equal("isPrimaryOwner" in firstAccessCheck, false);

  // 2. Progress sync, optimistic concurrency, account isolation & credential scrubbing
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
    preferences: {
      professorAutoVoice: false,
      voiceRate: 1.3,
      customGeminiKey: "AIza-must-never-persist",
    },
  };
  const first = await save(null, snapshot);
  assert.equal(first.status, 200);
  const afterFirst = await getProgress();
  assert.equal("customGeminiKey" in (afterFirst.data?.preferences ?? {}), false);
  assert.equal(JSON.stringify(afterFirst).includes("AIza-must-never-persist"), false);

  assert.equal((await save(null, {})).status, 409);
  const revision = afterFirst.revision;
  const concurrent = await Promise.all([save(revision, snapshot), save(revision, snapshot)]);
  assert.deepEqual(concurrent.map(({ status }) => status).sort(), [200, 409]);
  assert.equal((await save((await getProgress()).revision, {}, "wrong-account")).status, 409);
  assert.equal((await getProgress()).data.streak, 7);
  console.log("OK progresso autenticado, concorrência, isolamento de conta e remoção de credenciais");

  // 3. Tutor auth, payload cap, malformed context, SSE chunk join, multi-turn history & TTS limit
  assert.equal((await request("/api/tutor", {
    method: "POST", body: "{}",
  })).status, 401);
  assert.equal((await request("/api/tutor", {
    method: "POST", headers, body: "{",
  })).status, 400);
  assert.equal((await request("/api/tutor", {
    method: "POST", headers, body: JSON.stringify({ question: "a".repeat(33_000) }),
  })).status, 413);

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
    body: JSON.stringify({ stream: true, question: "Explique x²" }),
  });
  const delta = (await upstreamResponse.text()).split("\n\n")
    .filter((event) => event.startsWith("event: delta\n"))
    .map((event) => JSON.parse(event.split("\n")[1].slice(6)).text)
    .join("");
  assert.equal(delta.trim(), "Resposta sobre x² + 1.");

  const memoryResponse = await request("/api/tutor", {
    method: "POST", headers,
    body: JSON.stringify({
      stream: true,
      subject: "calc1",
      question: "E se fosse elevado a cinco?",
      history: [
        { role: "user", text: "Por que a derivada de x³ é 3x²?" },
        { role: "tutor", text: "Pela regra da potência: d/dx(x³) = 3x²." },
      ],
    }),
  });
  assert.equal(memoryResponse.status, 200);
  const memoryDelta = (await memoryResponse.text()).split("\n\n")
    .filter((event) => event.startsWith("event: delta\n"))
    .map((event) => JSON.parse(event.split("\n")[1].slice(6)).text)
    .join("");
  assert.match(memoryDelta, /5x⁴/);

  const tts = await request("/api/tts", {
    method: "POST", headers, body: JSON.stringify({ text: "narração ".repeat(500) }),
  });
  assert.equal(tts.status, 413);
  console.log("OK autenticação, memória multi-turno, contexto seguro do tutor, SSE e limites");

  // 4. Real Multi-Viewport Browser E2E (Chromium Pixel 7 + WebKit iPhone 13 + Chromium Desktop)
  const playwrightPath = process.argv[2] ?? process.env.EXATASLAB_PLAYWRIGHT_PATH;
  if (playwrightPath) {
    const { chromium, webkit, devices } = await import(pathToFileURL(playwrightPath).href);
    const mobileVideoProfiles = process.env.EXATASLAB_FIS1_ONLY ? [] : [
      ["Chromium/Pixel 7", chromium, devices["Pixel 7"]],
      ["WebKit/iPhone 13", webkit, devices["iPhone 13"]],
    ];
    for (const [name, engine, profile] of mobileVideoProfiles) {
      const browser = await engine.launch();
      try {
        const context = await browser.newContext(profile);
        await context.addCookies([{ name: "exataslab_session", value: token, url: origin }]);
        const page = await context.newPage();
        const pageErrors = [];
        page.on("pageerror", (err) => pageErrors.push(err.message));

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

        // No horizontal overflow on mobile
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        assert.ok(overflow <= 2, `${name} horizontal overflow: ${overflow}px`);

        // Two-step mobile tap: Tap 1 reveals controls WITHOUT pausing; Tap 2 on center pauses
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

        // Double-tap right +10s seek feedback
        await page.touchscreen.tap(box.x + box.width * 0.85, box.y + box.height / 2);
        await page.waitForTimeout(80);
        await page.touchscreen.tap(box.x + box.width * 0.85, box.y + box.height / 2);
        await page.locator("[data-seek-feedback=right]").waitFor({ timeout: 3000 });

        // Fullscreen -> Ask Professor exits fullscreen -> preserves draft -> 3-dot typing indicator (0 text) -> minimize while generating -> never auto-reopens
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

        let releaseTutorResponse;
        const tutorResponseGate = new Promise((resolve) => { releaseTutorResponse = resolve; });
        await page.route("**/api/tutor", async (route) => {
          const response = await route.fetch();
          await tutorResponseGate;
          await route.fulfill({ response });
        });
        const responsePromise = page.waitForResponse((response) => response.url().endsWith("/api/tutor"));
        await page.getByRole("button", { name: "Enviar pergunta" }).tap();

        // 3-dot typing indicator appears immediately with ZERO text
        const typing = page.locator("[data-typing-indicator]");
        await typing.waitFor({ timeout: 2000 });
        assert.equal((await typing.innerText()).trim(), "");

        // Minimize while generating: must stay minimized when response finishes & show unread badge
        await page.getByRole("button", { name: "Minimizar chat para bolha" }).tap();
        releaseTutorResponse();
        const tutorResponse = await responsePromise;
        assert.ok(tutorResponse.ok());
        assert.match(await tutorResponse.text(), /event: done/);
        await page.locator("[data-copilot-unread]").waitFor({ timeout: 3000 });
        assert.equal(await page.locator("[data-copilot-panel]").count(), 0);
        await page.locator("[data-copilot-bubble]").tap();
        await page.getByText("O que é uma épura?", { exact: true }).waitFor();

        assert.ok(progressReads >= 2);
        assert.equal(writeBeforeRead, false);
        const saved = (await getProgress()).data;
        assert.equal(saved.streak, 7);
        assert.equal(saved.preferences.professorAutoVoice, false);
        assert.equal(saved.savedSnapshots[0].id, "cena-salva");
        assert.equal(pageErrors.length, 0, `${name} pageErrors: ${pageErrors.join("; ")}`);
        console.log("OK " + name + " toque em duas etapas, double-tap +10s, fullscreen " +
          (nativeFullscreen ? "nativo" : "CSS") + ", typing 3 pontos, bolha e progresso");
      } finally {
        await browser.close();
      }
    }

    // Desktop viewport check (1280x800)
    const desktopBrowser = await chromium.launch();
    try {
      const context = await desktopBrowser.newContext({ viewport: { width: 1280, height: 800 } });
      await context.addCookies([{ name: "exataslab_session", value: token, url: origin }]);
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));
      await page.goto(origin + "/");
      await page.locator("[data-copilot-bubble]").waitFor();
      await page.locator("[data-enter-gd]").waitFor();
      await page.locator("[data-enter-fis1]").click();
      await page.getByRole("heading", { name: "Do zero à prova", exact: true }).waitFor();
      const map = page.getByRole("region", { name: "Mapa de aprendizagem" });
      const viewport = map.getByLabel("Trilha horizontal, role ou arraste para explorar");
      assert.ok(await viewport.evaluate((element) => element.scrollWidth > element.clientWidth));
      await map.getByRole("button", { name: "Aumentar zoom" }).click();
      assert.match(await map.locator("output").textContent(), /112%/);
      const bounds = await viewport.boundingBox();
      assert.ok(bounds);
      await viewport.scrollIntoViewIfNeeded();
      const visibleBounds = await viewport.boundingBox();
      await page.mouse.move(visibleBounds.x + 250, visibleBounds.y + 43);
      await page.mouse.down();
      await page.mouse.move(visibleBounds.x + 90, visibleBounds.y + 43, { steps: 5 });
      await page.mouse.up();
      assert.ok(await viewport.evaluate((element) => element.scrollLeft > 100));
      await map.getByRole("button", { name: "Enquadrar a trilha" }).click();
      assert.ok(await viewport.evaluate((element) => element.scrollWidth - element.clientWidth <= 2));
      await map.getByRole("button", { name: "Voltar a 100%" }).click();
      const shots = process.env.EXATASLAB_SCREENSHOT_DIR;
      if (shots) await page.screenshot({ path: join(shots, "fis1-desktop.png"), fullPage: true });
      await page.getByLabel("Δx (m)").fill("6");
      await page.getByRole("button", { name: "Conferir", exact: true }).click();
      await page.getByText("Correto. Delta indica final menos inicial", { exact: false }).waitFor();
      await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem("exataslab_progress_test-student") || "{}").fisP1Attempts || {}).length > 0);
      await page.reload();
      await page.getByText("Dominado", { exact: true }).first().waitFor();
      await page.getByRole("button", { name: "Glossário", exact: true }).click();
      await page.getByRole("textbox", { name: "Buscar símbolo ou conceito" }).fill("dx/dt");
      const availableChapter = page.getByRole("button", { name: "Ver capítulo de Decifrando a Física" }).first();
      await availableChapter.click();
      await page.waitForURL(/capitulo=instant/);
      const physicsAudio = page.locator("[data-video-player] audio");
      await page.waitForFunction(() => {
        const audio = document.querySelector("[data-video-player] audio");
        return audio?.duration > 350 && audio.currentTime > 115;
      });
      await page.locator("[data-center-play-btn]").click();
      await page.waitForFunction(() => !document.querySelector("[data-video-player] audio")?.paused);
      assert.match(await physicsAudio.getAttribute("src"), /fis-p1-decifrando/);
      if (shots) await page.screenshot({ path: join(shots, "fis1-aula.png") });
      await page.locator("[data-fullscreen-toggle]").click();
      await page.locator("[data-video-player][data-fullscreen=true]").waitFor();
      await page.locator("[data-fullscreen-toggle]").click();
      await page.locator("[data-video-player][data-fullscreen=true]").waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "Voltar à trilha" }).click();
      await page.getByRole("button", { name: "Simulado P1", exact: true }).click();
      await page.getByRole("heading", { name: "Simulado discursivo da P1" }).waitFor();
      assert.equal(await page.locator("fieldset").count(), 5);
      const firstAnswer = page.locator("fieldset input").first();
      await firstAnswer.fill("0");
      await page.getByRole("button", { name: "Próxima questão" }).click();
      await page.getByRole("button", { name: "Anterior", exact: true }).click();
      assert.equal(await firstAnswer.inputValue(), "0");
      await page.getByRole("button", { name: "Entregar simulado" }).click();
      await page.getByText("campos corretos", { exact: false }).waitFor();
      const mobile = await desktopBrowser.newContext({ ...devices["Pixel 7"] });
      await mobile.addCookies([{ name: "exataslab_session", value: token, url: origin }]);
      const phone = await mobile.newPage();
      await phone.goto(origin + "/?disciplina=fis1&aba=roadmap&etapa=loop");
      await phone.getByRole("heading", { name: "Do zero à prova" }).waitFor();
      assert.ok(await phone.getByLabel("Trilha vertical").isVisible());
      assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth <= 2));
      await phone.getByText("Explorar o diagrama", { exact: true }).click();
      await phone.getByRole("slider", { name: /H\/R/ }).fill("2");
      await phone.getByText("A normal chega a zero antes do topo", { exact: false }).waitFor();
      if (shots) await phone.screenshot({ path: join(shots, "fis1-celular.png"), fullPage: true });
      await mobile.close();
      assert.equal(pageErrors.length, 0, `Desktop pageErrors: ${pageErrors.join("; ")}`);
      console.log("OK Física: trilha, zoom, arraste, glossário, capítulo, áudio, progresso, simulado e simulador no celular");
    } finally {
      await desktopBrowser.close();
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
