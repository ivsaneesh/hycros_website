// Cloudflare Pages Function: POST /api/contact on hycros.com. Emails the contact form to support over SMTP (Zoho), using
// Cloudflare's TCP sockets. The same job as contact-mail.mjs, which does it for `node build.mjs --serve` and nginx installs.
//
// Pages picks this up from the functions/ folder at the repository root (Git-connected builds, or `wrangler pages deploy dist`
// run from the repository root). A drag-and-drop upload of dist/ does not include Functions.
//
// Settings: Pages project > Settings > Variables and Secrets (Production), as secrets:
//   SMTP_HOST, SMTP_PORT (587 = STARTTLS, 465 = TLS), SMTP_USER, SMTP_PASSWORD, SMTP_FROM, and optionally CONTACT_TO
//   (default support@hycros.com).

import { connect } from "cloudflare:sockets";

const DEFAULT_TO = "support@hycros.com";
const SENT = "Thanks, your message has reached us. Our team will contact you within 24 to 48 hours.";
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const enc = new TextEncoder();
const dec = new TextDecoder();

function b64(text) {
  let s = "";
  for (const b of enc.encode(text)) s += String.fromCharCode(b);
  return btoa(s);
}

class Smtp {
  constructor(socket) {
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
    this.buf = "";
  }
  async read() {
    for (;;) {
      // A reply is complete when its last line is "NNN text" ("NNN-" means more lines follow).
      const m = this.buf.match(/(?:^|\r\n)(\d{3}) [^\r\n]*\r\n$/);
      if (m) {
        const text = this.buf.trim();
        this.buf = "";
        return { code: Number(m[1]), text };
      }
      const { value, done } = await this.reader.read();
      if (done) throw new Error("SMTP connection closed");
      this.buf += dec.decode(value, { stream: true });
    }
  }
  async send(line, expect, label) {
    await this.writer.write(enc.encode(`${line}\r\n`));
    const r = await this.read();
    if (!expect.includes(r.code)) throw new Error(`SMTP ${label || line.split(" ")[0]} answered ${r.text}`);
    return r;
  }
  release() {
    this.reader.releaseLock();
    this.writer.releaseLock();
  }
}

async function sendMail(env, { to, replyTo, subject, text }) {
  const host = env.SMTP_HOST;
  const port = Number(env.SMTP_PORT || 587);
  if (!host || !env.SMTP_USER || !env.SMTP_PASSWORD) throw new Error("SMTP is not set up (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).");
  const from = env.SMTP_FROM || env.SMTP_USER;
  const tlsFromStart = port === 465 || env.SMTP_SECURE === "1" || env.SMTP_SECURE === "true";

  let socket = connect({ hostname: host, port }, { secureTransport: tlsFromStart ? "on" : "starttls" });
  let s = new Smtp(socket);
  try {
    const hi = await s.read();
    if (hi.code !== 220) throw new Error(`SMTP greeting: ${hi.text}`);
    await s.send("EHLO hycros-website", [250]);
    if (!tlsFromStart) {
      await s.send("STARTTLS", [220]);
      s.release();
      socket = socket.startTls();
      s = new Smtp(socket);
      await s.send("EHLO hycros-website", [250]);
    }
    await s.send("AUTH LOGIN", [334]);
    await s.send(b64(env.SMTP_USER), [334], "AUTH user");
    await s.send(b64(env.SMTP_PASSWORD), [235], "AUTH password");
    await s.send(`MAIL FROM:<${from}>`, [250]);
    await s.send(`RCPT TO:<${to}>`, [250, 251]);
    await s.send("DATA", [354]);
    const word = (v) => `=?UTF-8?B?${b64(v)}?=`;
    const body = b64(text.replace(/\r?\n/g, "\r\n")).replace(/.{76}/g, "$&\r\n");
    const message = [
      `From: ${word("HYCROS website")} <${from}>`,
      `To: <${to}>`,
      `Reply-To: <${replyTo}>`,
      `Subject: ${word(subject)}`,
      `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
      `Message-ID: <${Date.now()}.${crypto.randomUUID()}@${from.split("@")[1] || "hycros.com"}>`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "Content-Transfer-Encoding: base64",
      "",
      body,
      ".",
    ].join("\r\n");
    await s.send(message, [250], "DATA body");
    await s.send("QUIT", [221]).catch(() => {});
  } finally {
    await socket.close().catch(() => {});
  }
}

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("SMTP timed out")), ms))]);
}

export async function onRequestPost({ request, env }) {
  const to = env.CONTACT_TO || DEFAULT_TO;
  const type = request.headers.get("content-type") || "";
  const wantsJson = /json/.test(request.headers.get("accept") || "") || /json/.test(type);
  const answer = (status, message) =>
    wantsJson
      ? new Response(JSON.stringify({ ok: status === 200, message }), {
          status,
          headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
        })
      : new Response(null, { status: 303, headers: { location: status === 200 ? "/contact/?sent=1#form" : "/contact/?error=1#form" } });

  try {
    const raw = await request.text();
    if (raw.length > 32_000) return answer(413, "That message is too long.");
    const data = /json/.test(type) ? JSON.parse(raw || "{}") : Object.fromEntries(new URLSearchParams(raw));
    const field = (k, max) => String(data[k] ?? "").trim().slice(0, max);
    const name = field("name", 120).replace(/[\r\n]+/g, " ");
    const email = field("email", 190);
    const organisation = field("organisation", 160).replace(/[\r\n]+/g, " ");
    const message = field("message", 8000);

    // Bots: the hidden field is filled, or the form came back faster than a person can type. Pretend it worked.
    const started = Number(data.t || 0);
    if (field("website", 200) || (started && Date.now() - started < 3000)) return answer(200, SENT);

    if (!name || !message) return answer(400, "Please add your name and a message.");
    if (!EMAIL.test(email)) return answer(400, "Please check your email address.");

    await withTimeout(
      sendMail(env, {
        to,
        replyTo: email,
        subject: `Website contact: ${name}${organisation ? ` (${organisation})` : ""}`,
        text: [
          `Name: ${name}`,
          `Email: ${email}`,
          `Organisation: ${organisation || "-"}`,
          `Country: ${request.cf?.country || "-"}`,
          "",
          message,
          "",
          "-- ",
          "Sent by the contact form on the HYCROS website. Reply to this email to answer the visitor.",
        ].join("\n"),
      }),
      20_000,
    );
    return answer(200, SENT);
  } catch (e) {
    console.error("Contact form failed:", e.message);
    return answer(502, `Sorry, the message could not be sent. Please write to ${to}.`);
  }
}

export function onRequest() {
  return new Response("Use POST.", { status: 405, headers: { allow: "POST" } });
}
