const fs = require("node:fs");
const path = require("node:path");
const { Telegraf, Markup } = require("telegraf");

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = process.env.ADMIN_ID;
const BITUNIX_INVITE_URL =
  process.env.BITUNIX_INVITE_URL ||
  "https://bitunix.top";
const BITUNIX_COPY_URL =
  process.env.BITUNIX_COPY_URL || "https://bitunix.com";
const ALERTS_FILE =const fs = require("node:fs");
const path = require("node:path");
const { Telegraf, Markup } = require("telegraf");

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = process.env.ADMIN_ID;
const BITUNIX_INVITE_URL =
  process.env.BITUNIX_INVITE_URL ||
  "https://bitunix.top";
const BITUNIX_COPY_URL =
  process.env.BITUNIX_COPY_URL || "https://bitunix.com";
const ALERTS_FILE =
  process.env.ALERTS_FILE || path.join(__dirname, "data", "alerts.json");

if (!BOT_TOKEN) {
  console.error("Missing BOT_TOKEN environment variable.");
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

function ensureDataDirectory() {
  fs.mkdirSync(path.dirname(ALERTS_FILE), { recursive: true });
}

function readSubscribers() {
  ensureDataDirectory();
  try {
    const value = JSON.parse(fs.readFileSync(ALERTS_FILE, "utf8"));
    return Array.isArray(value) ? new Set(value) : new Set();
  } catch {
    return new Set();
  }
}

function saveSubscribers(subscribers) {
  ensureDataDirectory();
  fs.writeFileSync(
    ALERTS_FILE,
    JSON.stringify([...subscribers].sort((a, b) => a - b), null, 2)
  );
}

function mainMenu() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("ℹ️ Información", "info"),
      Markup.button.callback("🎁 Invitado", "invite"),
    ],
    [
      Markup.button.url("📈 Copia trading", BITUNIX_COPY_URL),
      Markup.button.callback("🔔 Alerta", "alert"),
    ],
    [Markup.button.url("🌐 Abrir Bitunix (Navegador)", BITUNIX_INVITE_URL)],
  ]);
}

async function showMainMenu(ctx) {
  await ctx.reply(
    "⚡ *Galaxy S Ultra — Bitunix Oficial*\n\nSelecciona una opción en el menú:",
    {
      parse_mode: "Markdown",
      ...mainMenu(),
    }
  );
}

bot.start(showMainMenu);
bot.help(showMainMenu);
bot.command("menu", showMainMenu);

bot.action("info", async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.reply(
    "📊 *Sistema Dual de Trading — Galaxy S Ultra*\n\n" +
      "• *Modo Monje:* Entradas Límite limpias en retrocesos (`4H + 1H + 15M`).\n" +
      "• *Modo Ninja:* Rupturas de precisión (`15M + 5M + 1M`).\n" +
      "• *Gestión:* Riesgo estricto, preservación de capital y cero sobreoperación.",
    { parse_mode: "Markdown", ...mainMenu() }
  );
});

bot.action("invite", async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.reply(
    "🎁 *Regístrate en Bitunix con mi enlace oficial de invitado:*\n\n" +
      `${BITUNIX_INVITE_URL}`,
    {
      parse_mode: "Markdown",
      disable_web_page_preview: true,
      ...Markup.inlineKeyboard([
        [Markup.button.url("🚀 Abrir registro en navegador", BITUNIX_INVITE_URL)],
        [
          Markup.button.url(
            "🔗 Compartir enlace con amigos",
            `https://t.me{encodeURIComponent(BITUNIX_INVITE_URL)}`
          ),
        ],
        [Markup.button.callback("⬅️ Volver al menú", "menu")],
      ]),
    }
  );
});

bot.action("menu", async (ctx) => {
  await ctx.answerCbQuery();
  await showMainMenu(ctx);
});

bot.action("alert", async (ctx) => {
  await ctx.answerCbQuery();
  const chatId = ctx.callbackQuery.message.chat.id;
  const subscribers = readSubscribers();
  const enabled = subscribers.has(chatId);

  await ctx.reply(
    enabled
      ? "🔔 Tus alertas están *ACTIVADAS*."
      : "🔕 Tus alertas están *DESACTIVADAS*.",
    {
      parse_mode: "Markdown",
      ...Markup.inlineKeyboard([
        [
          enabled
            ? Markup.button.callback("🔕 Desactivar alertas", "alert_off")
            : Markup.button.callback("🔔 Activar alertas", "alert_on"),
        ],
        [Markup.button.callback("⬅️ Volver al menú", "menu")],
      ]),
    }
  );
});

bot.action("alert_on", async (ctx) => {
  await ctx.answerCbQuery("Alertas activadas");
  const chatId = ctx.callbackQuery.message.chat.id;
  const subscribers = readSubscribers();
  subscribers.add(chatId);
  saveSubscribers(subscribers);
  await ctx.editMessageText("🔔 Tus alertas están *ACTIVADAS*.", {
    parse_mode: "Markdown",
    ...Markup.inlineKeyboard([
      [Markup.button.callback("🔕 Desactivar alertas", "alert_off")],
      [Markup.button.callback("⬅️ Volver al menú", "menu")],
    ]),
  });
});

bot.action("alert_off", async (ctx) => {
  await ctx.answerCbQuery("Alertas desactivadas");
  const chatId = ctx.callbackQuery.message.chat.id;
  const subscribers = readSubscribers();
  subscribers.delete(chatId);
  saveSubscribers(subscribers);
  await ctx.editMessageText("🔕 Tus alertas están *DESACTIVADAS*.", {
    parse_mode: "Markdown",
    ...Markup.inlineKeyboard([
      [Markup.button.callback("🔔 Activar alertas", "alert_on")],
      [Markup.button.callback("⬅️ Volver al menú", "menu")],
    ]),
  });
});

bot.command("sendalert", async (ctx) => {
  if (!ctx.from || ctx.chat.type !== "private") return;
  if (!ADMIN_ID || String(ctx.from.id) !== String(ADMIN_ID)) {
    await ctx.reply("No tienes permiso para enviar alertas.");
    return;
  }

  const text = ctx.message.text.replace(/^\/sendalert(?:@\S+)?\s*/, "").trim();
  if (!text) {
    await ctx.reply("Uso: /sendalert tu mensaje");
    return;
  }

  const subscribers = readSubscribers();
  let sent = 0;
  for (const chatId of subscribers) {
    try {
      await bot.telegram.sendMessage(
        chatId,
        `🔔 *Alerta Galaxy S Ultra:*\n\n${text}`,
        { parse_mode: "Markdown" }
      );
      sent += 1;
    } catch (error) {
      console.error(`Error enviando alerta a ${chatId}:`, error.message);
    }
  }
  await ctx.reply(`✅ Alerta enviada a ${sent} suscriptor(es).`);
});

bot.catch((error) => {
  console.error("Bot error:", error);
});

const http = require("node:http");
const PORT = process.env.PORT || 3000;
http
  .createServer((req, res) => {
    res.writeHead(200);
    res.end("Bot activo");
  })
  .listen(PORT);

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));

bot.launch();
console.log("✅ Galaxy S Ultra Bitunix Bot activo 24/7.");
