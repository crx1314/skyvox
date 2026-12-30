#!/usr/bin/env node
// SkyVox compatibility probe: measures whether an OpenAI-compatible
// endpoint can (1) chat, (2) see an image, and (3) call a desktop tool.
//
//   node scripts/cn-probe.mjs --base https://open.bigmodel.cn/api/coding/paas/v4 \
//     --key "$ZHIPU_API_KEY" --models glm-5.3-flash,glm-5.4 --modes text,image,tool
//
//   node scripts/cn-probe.mjs --base <url> --key <key> --list
//
// Flags: --modes text,image,tool (default text) · --image <png> (default: a
// generated "HELLO 42" picture) · --out <jsonl> · --timeout <ms>
// The key can also come from CN_PROBE_KEY.
import { deflateSync } from "node:zlib";
import { writeFileSync, readFileSync } from "node:fs";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
};
const base = (flag("--base", "") || "").replace(/\/+$/, "");
const key = flag("--key", process.env.CN_PROBE_KEY || "");
const models = flag("--models", "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
const modes = flag("--modes", "text")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
const out = flag("--out", "");
const timeout = Number(flag("--timeout", "120000"));
const listOnly = args.includes("--list");

if (!base || !key) {
  console.error(
    "Usage: node scripts/cn-probe.mjs --base <url> --key <key> --models a,b [--modes text,image,tool] [--out file]",
  );
  process.exit(2);
}

// ---- a tiny "HELLO 42" picture, drawn with a 5x7 bitmap font ---------------
const GLYPHS = {
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};
function crc32(buf) {
  let c,
    crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function helloImage(text = "HELLO 42") {
  const scale = 8,
    pad = 16,
    cw = 6 * scale,
    w = pad * 2 + cw * text.length,
    h = pad * 2 + 7 * scale;
  const rgb = Buffer.alloc(w * h * 3, 0xff);
  for (let i = 0; i < text.length; i++) {
    const rows = GLYPHS[text[i]] || GLYPHS[" "];
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 5; x++) {
        if (rows[y][x] !== "1") continue;
        for (let dy = 0; dy < scale; dy++)
          for (let dx = 0; dx < scale; dx++) {
            const px = pad + i * cw + x * scale + dx;
            const py = pad + y * scale + dy;
            const o = (py * w + px) * 3;
            rgb[o] = rgb[o + 1] = rgb[o + 2] = 0;
          }
      }
  }
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const headers = {
  "Content-Type": "application/json",
  Authorization: "Bearer " + key,
};
const chatUrl = base + "/chat/completions";

async function chat(body) {
  const t0 = performance.now();
  const res = await fetch(chatUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({ stream: false, ...body }),
    signal: AbortSignal.timeout(timeout),
  });
  const ms = Math.round(performance.now() - t0);
  const text = await res.text();
  if (!res.ok) {
    const error = new Error(text.slice(0, 300));
    error.ms = ms;
    throw error;
  }
  const json = JSON.parse(text);
  const choice = json.choices?.[0] || {};
  return { ms, message: choice.message || {}, json };
}

// Same shape as the "desktop" tool the app sends, trimmed to one step.
const desktopTool = {
  type: "function",
  function: {
    name: "desktop",
    description: "Do steps on the user's computer.",
    parameters: {
      type: "object",
      properties: {
        steps: {
          type: "array",
          maxItems: 8,
          items: {
            type: "object",
            properties: {
              action: {
                type: "string",
                enum: ["click", "type", "press", "open", "scroll", "wait"],
              },
              x: { type: "integer" },
              y: { type: "integer" },
              text: { type: "string" },
              effect: { type: "string" },
            },
            required: ["action", "effect"],
            additionalProperties: true,
          },
        },
      },
      required: ["steps"],
    },
  },
};

const tests = {
  async text() {
    const { ms, message } = await chat({
      model: current,
      messages: [{ role: "user", content: "Reply with exactly one word: OK" }],
      max_tokens: 2048,
    });
    const answer = (message.content || "").trim();
    return { ok: /OK/i.test(answer), ms, note: answer.slice(0, 80) };
  },
  async image() {
    const { ms, message } = await chat({
      model: current,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "What text is written in this image? Answer with that text only.",
            },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
      max_tokens: 2048,
    });
    const answer = (message.content || "").trim();
    return {
      ok: /hello\s*42/i.test(answer),
      ms,
      note: answer.slice(0, 80),
    };
  },
  async tool() {
    const { ms, message } = await chat({
      model: current,
      messages: [{ role: "user", content: "Open Notepad on my computer." }],
      tools: [desktopTool],
      tool_choice: "auto",
      max_tokens: 2048,
    });
    const calls = message.tool_calls || [];
    return {
      ok: calls.some((c) => c.function?.name === "desktop"),
      ms,
      note: calls.length
        ? "tool call: " + calls[0].function?.name
        : (message.content || "").slice(0, 60),
    };
  },
};

const imageUrl =
  "data:image/png;base64," +
  (flag("--image", "")
    ? readFileSync(flag("--image", "")).toString("base64")
    : helloImage().toString("base64"));

let current = "";

async function main() {
  if (listOnly) {
    const res = await fetch(base + "/models", { headers });
    const json = await res.json();
    console.log((json.data || []).map((m) => m.id).join("\n"));
    return;
  }
  if (!models.length) {
    console.error("Missing --models <a,b>");
    process.exit(2);
  }
  const rows = [];
  for (current of models) {
    for (const mode of modes) {
      let row;
      try {
        row = await tests[mode]();
      } catch (error) {
        row = {
          ok: false,
          ms: error.ms ?? null,
          note: String(error.message).replace(/\s+/g, " ").slice(0, 140),
        };
      }
      row = { model: current, mode, ...row };
      rows.push(row);
      if (out)
        writeFileSync(
          out,
          rows.map((r) => JSON.stringify(r)).join("\n") + "\n",
        );
      console.log(
        `${row.ok ? "PASS" : "FAIL"}  ${current.padEnd(24)} ${mode.padEnd(5)} ${String(row.ms ?? "-").padStart(6)} ms  ${row.note}`,
      );
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
