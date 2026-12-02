// The contact form's sender: POST /api/contact emails the message to the support address over SMTP. No dependencies.
//
//   node contact-mail.mjs            listens on 127.0.0.1:CONTACT_PORT (default 4310); nginx forwards /api/contact here
//   node build.mjs --serve           serves the same endpoint locally next to the built site
//
// Settings come from the environment or from .env next to this file (never commit .env):
//   SMTP_HOST, SMTP_PORT (587 = STARTTLS, 465 = TLS), SMTP_SECURE (1 = TLS from the start), SMTP_USER, SMTP_PASSWORD,
//   SMTP_FROM (the sender address; the visitor's address goes in Reply-To), CONTACT_TO (default: contactEmail in
//   site.config.json), CONTACT_PORT.
//
// Spam guards: a hidden "website" field that people never fill in, a minimum time on the page, size limits, and a few
// messages per IP address per hour. A form sent without JavaScript gets a redirect back to /contact/ with ?sent=1 or ?error=1.

import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { connect as netConnect } from "node:net";
import { connect as tlsConnect } from "node:tls";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  const env = {};
  const file = join(root, ".env");
  let text = "";
  try {
    if (existsSync(file)) text = readFileSync(file, "utf8");
  } catch {
    // not readable (a systemd service gets the same settings through EnvironmentFile)
  }
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return { ...env, ...process.env };
}
const env = loadEnv();
const config = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const TO = env.CONTACT_TO || config.contactEmail;

// ---- SMTP ---------------------------------------------------------------------------------------------------------

function smtpSession(socket) {
  let buf = "";
  let waiting = null;
  const onData = (d) => {
    buf += d.toString("utf8");
    // A reply is complete when its last line is "NNN text" (a "NNN-" line means more lines follow).
    const m = buf.match(/(?:^|\r\n)(\d{3}) [^\r\n]*\r\n$/);
    if (m && waiting) {
      const reply = buf;
      buf = "";
      const w = waiting;
      waiting = null;
      w.resolve({ code: Number(m[1]), text: reply.trim() });
    }
  };
  const onError = (e) => waiting && waiting.reject(e);
  socket.on("data", onData);
  socket.on("error", onError);
  return {
    read() {
      return new Promise((resolve, reject) => {
        waiting = { resolve, reject };
        onData(Buffer.alloc(0));
      });
    },
    async send(line, expect) {
      const p = this.read();
      socket.write(`${line}\r\n`);
      const r = await p;
      if (!expect.includes(r.code)) {
        const shown = line.startsWith("AUTH") || /^[A-Za-z0-9+/=]+$/.test(line) ? "(credentials)" : line.split(" ")[0];
        throw new Error(`SMTP ${shown} answered ${r.text}`);
      }
      return r;
    },
    detach() {
      socket.off("data", onData);
      socket.off("error", onError);
    },
  };
}

function open(options, connectFn) {
  return new Promise((resolve, reject) => {
    const s = connectFn(options, () => resolve(s));
    s.once("error", reject);
    s.setTimeout(20_000, () => s.destroy(new Error("SMTP timed out")));
  });
}

export async function sendMail({ to, replyTo, subject, text }) {
  const host = env.SMTP_HOST;
  const port = Number(env.SMTP_PORT || 587);
  const secure = env.SMTP_SECURE === "1" || env.SMTP_SECURE === "true" || port === 465;
  if (!host || !env.SMTP_USER || !env.SMTP_PASSWORD) throw new Error("SMTP is not set up (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).");
  const from = env.SMTP_FROM || env.SMTP_USER;

  let socket = secure
    ? await open({ host, port, servername: host }, tlsConnect)
    : await open({ host, port }, netConnect);
  let s = smtpSession(socket);
  try {
    const hi = await s.read();
    if (hi.code !== 220) throw new Error(`SMTP greeting: ${hi.text}`);
    const ehlo = await s.send("EHLO hycros-website", [250]);
    if (!secure) {
      if (!/STARTTLS/i.test(ehlo.text)) throw new Error("The SMTP server does not offer STARTTLS.");
      await s.send("STARTTLS", [220]);
      s.detach();
      socket = await open({ socket, servername: host }, tlsConnect);
      s = smtpSession(socket);
      await s.send("EHLO hycros-website", [250]);
    }
    await s.send("AUTH LOGIN", [334]);
    await s.send(Buffer.from(env.SMTP_USER).toString("base64"), [334]);
    await s.send(Buffer.from(env.SMTP_PASSWORD).toString("base64"), [235]);
    await s.send(`MAIL FROM:<${from}>`, [250]);
    await s.send(`RCPT TO:<${to}>`, [250, 251]);
    await s.send("DATA", [354]);
    const word = (v) => `=?UTF-8?B?${Buffer.from(v).toString("base64")}?=`;
    const body = Buffer.from(text.replace(/\r?\n/g, "\r\n")).toString("base64").replace(/.{76}/g, "$&\r\n");
    const message = [
      `From: ${word("HYCROS website")} <${from}>`,
      `To: <${to}>`,
      `Reply-To: <${replyTo}>`,
      `Subject: ${word(subject)}`,
      `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
      `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${from.split("@")[1] || "hycros.com"}>`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "Content-Transfer-Encoding: base64",
      "",
      body,
      ".",
    ].join("\r\n");
    await s.send(message, [250]);
    await s.send("QUIT", [221]).catch(() => {});
  } finally {
    socket.end();
  }
}

// ---- The endpoint ---------------------------------------------------------------------------------------------------

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const hits = new Map(); // ip -> times of recent messages
const LIMIT = 5; // per IP per hour

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > 32_000) {
        reject(Object.assign(new Error("Too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/** Handles POST /api/contact. Returns JSON to fetch(), or a redirect to a plain form post. */
export async function handleContact(req, res) {
  const wantsJson = /json/.test(req.headers.accept || "") || /json/.test(req.headers["content-type"] || "");
  const answer = (status, message) => {
    if (wantsJson) {
      res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      return res.end(JSON.stringify({ ok: status === 200, message }));
    }
    res.writeHead(303, { location: status === 200 ? "/contact/?sent=1#form" : "/contact/?error=1#form" });
    res.end();
  };
  if (req.method !== "POST") return answer(405, "Use POST.");
  try {
    const raw = await readBody(req);
    const data = /json/.test(req.headers["content-type"] || "")
      ? JSON.parse(raw || "{}")
      : Object.fromEntries(new URLSearchParams(raw));
    const field = (k, max) => String(data[k] ?? "").trim().slice(0, max);
    const name = field("name", 120).replace(/[\r\n]+/g, " ");
    const email = field("email", 190);
    const organisation = field("organisation", 160).replace(/[\r\n]+/g, " ");
    const message = field("message", 8000);

    // Bots: the hidden field is filled, or the form came back faster than a person can type. Pretend it worked.
    const started = Number(data.t || 0);
    if (field("website", 200) || (started && Date.now() - started < 3000)) return answer(200, "Thanks, your message has reached us. Our team will contact you within 24 to 48 hours.");

    if (!name || !message) return answer(400, "Please add your name and a message.");
    if (!EMAIL.test(email)) return answer(400, "Please check your email address.");

    const ip = String(req.headers["x-real-ip"] || req.socket.remoteAddress || "?");
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < 3_600_000);
    if (recent.length >= LIMIT) return answer(429, `That is a lot of messages. Please write to ${TO} instead.`);
    recent.push(now);
    hits.set(ip, recent);

    await sendMail({
      to: TO,
      replyTo: email,
      subject: `Website contact: ${name}${organisation ? ` (${organisation})` : ""}`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Organisation: ${organisation || "-"}`,
        `Sent from: ${req.headers.referer || "the contact page"}`,
        "",
        message,
        "",
        "-- ",
        "Sent by the contact form on the HYCROS website. Reply to this email to answer the visitor.",
      ].join("\n"),
    });
    console.log(`Contact form: sent a message from ${email} to ${TO}.`);
    return answer(200, "Thanks, your message has reached us. Our team will contact you within 24 to 48 hours.");
  } catch (e) {
    console.error("Contact form failed:", e.message);
    return answer(e.status || 502, `Sorry, the message could not be sent. Please write to ${TO}.`);
  }
}

// Run on its own (production): node contact-mail.mjs
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(env.CONTACT_PORT) || 4310;
  createServer((req, res) => {
    if ((req.url || "").split("?")[0] === "/api/contact") return handleContact(req, res);
    res.writeHead(404).end();
  }).listen(port, "127.0.0.1", () => console.log(`Contact form sender on http://127.0.0.1:${port}/api/contact -> ${TO}`));
}
