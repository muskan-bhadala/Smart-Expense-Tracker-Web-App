require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const cron = require("node-cron");
const { parse } = require("csv-parse/sync");
const { z } = require("zod");
const { PrismaClient } = require("@prisma/client");
const { auth } = require("./middleware");
const { suggestCategory } = require("./categorize");

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 3001);
const SECRET = process.env.JWT_SECRET || "local-development-secret";
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "2mb" }));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const tokenFor = user => jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: "7d" });
const safeUser = user => ({ id: user.id, email: user.email, name: user.name, currency: user.currency });

async function ensureCategories(userId) {
  const defaults = [
    ["Food","EXPENSE","🍔"],["Transport","EXPENSE","🚕"],["Shopping","EXPENSE","🛍️"],
    ["Housing","EXPENSE","🏠"],["Utilities","EXPENSE","💡"],["Health","EXPENSE","💊"],
    ["Entertainment","EXPENSE","🎬"],["Other","EXPENSE","📦"],["Salary","INCOME","💼"],["Other Income","INCOME","💰"]
  ];
  for (const [name,type,icon] of defaults) {
    await prisma.category.upsert({
      where: { userId_name_type: { userId, name, type } },
      update: {},
      create: { userId, name, type, icon }
    });
  }
}

function baseAmount(amount, currency, base = "INR") {
  if (currency === base) return amount;
  if (currency === "USD" && base === "INR") return amount * 83;
  if (currency === "INR" && base === "USD") return amount / 83;
  return amount;
}

app.get("/health", (_req,res) => res.json({ status: "ok", service: "Smart Expense Tracker API" }));

app.post("/auth/register", async (req,res) => {
  try {
    const body = z.object({
      name: z.string().min(1).max(80),
      email: z.string().email(),
      password: z.string().min(6),
      currency: z.enum(["INR","USD"]).default("INR")
    }).parse(req.body);
    const exists = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
    if (exists) return res.status(409).json({ error: "An account with this email already exists." });
    const user = await prisma.user.create({
      data: { ...body, email: body.email.toLowerCase(), password: await bcrypt.hash(body.password, 10) }
    });
    await ensureCategories(user.id);
    res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
  } catch (e) { res.status(400).json({ error: e.errors?.[0]?.message || "Could not register." }); }
});

app.post("/auth/login", async (req,res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Enter a valid email and password." });
  const user = await prisma.user.findUnique({ where: { email: body.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(body.data.password, user.password)))
    return res.status(401).json({ error: "Invalid email or password." });
  await ensureCategories(user.id);
  res.json({ token: tokenFor(user), user: safeUser(user) });
});

app.get("/auth/me", auth, async (req,res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: "User not found." });
  res.json(safeUser(user));
});

app.get("/categories", auth, async (req,res) => {
  await ensureCategories(req.user.id);
  res.json(await prisma.category.findMany({ where: { userId: req.user.id }, orderBy: { name: "asc" } }));
});

app.post("/transactions", auth, async (req,res) => {
  try {
    const body = z.object({
      amount: z.coerce.number().positive(),
      currency: z.enum(["INR","USD"]).default("INR"),
      type: z.enum(["INCOME","EXPENSE"]).default("EXPENSE"),
      date: z.string(),
      description: z.string().max(180).optional().default(""),
      categoryId: z.string().optional().nullable(),
      source: z.enum(["manual","csv","ocr"]).default("manual")
    }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    let categoryId = body.categoryId || null;
    if (!categoryId) {
      const suggested = suggestCategory(body.description, body.type);
      const category = await prisma.category.findFirst({ where: { userId: req.user.id, name: suggested, type: body.type } });
      categoryId = category?.id || null;
    }
    const txn = await prisma.transaction.create({
      data: { ...body, date: new Date(body.date), categoryId, userId: req.user.id,
        amountBase: baseAmount(body.amount, body.currency, user?.currency || "INR") },
      include: { category: true }
    });
    res.status(201).json(txn);
  } catch (e) { res.status(400).json({ error: e.errors?.[0]?.message || "Could not save transaction." }); }
});

app.get("/transactions", auth, async (req,res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 100));
  const search = String(req.query.search || "");
  const type = String(req.query.type || "");
  const where = { userId: req.user.id };
  if (type === "INCOME" || type === "EXPENSE") where.type = type;
  if (search) where.description = { contains: search };
  const [items,total] = await Promise.all([
    prisma.transaction.findMany({ where, include: { category: true }, orderBy: { date: "desc" }, skip: (page-1)*size, take: size }),
    prisma.transaction.count({ where })
  ]);
  res.json({ items, total, page, size });
});

app.delete("/transactions/:id", auth, async (req,res) => {
  const result = await prisma.transaction.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
  if (!result.count) return res.status(404).json({ error: "Transaction not found." });
  res.json({ success: true });
});

app.post("/budgets", auth, async (req,res) => {
  try {
    const body = z.object({
      amount: z.coerce.number().positive(), period: z.enum(["monthly","weekly"]),
      currency: z.enum(["INR","USD"]).default("INR"), categoryId: z.string().nullable().optional(),
      startOn: z.string()
    }).parse(req.body);
    const budget = await prisma.budget.create({ data: { ...body, startOn: new Date(body.startOn), userId: req.user.id } });
    res.status(201).json(budget);
  } catch (e) { res.status(400).json({ error: e.errors?.[0]?.message || "Could not save budget." }); }
});

app.get("/budgets", auth, async (req,res) => {
  const budgets = await prisma.budget.findMany({ where: { userId: req.user.id }, include: { category: true }, orderBy: { createdAt: "desc" } });
  const now = new Date();
  const result = await Promise.all(budgets.map(async b => {
    const start = new Date(b.startOn);
    if (b.period === "monthly") start.setDate(1);
    else start.setDate(now.getDate() - 6);
    start.setHours(0,0,0,0);
    const txns = await prisma.transaction.findMany({
      where: { userId: req.user.id, type: "EXPENSE", date: { gte: start, lte: now },
        ...(b.categoryId ? { categoryId: b.categoryId } : {}) }
    });
    const spent = txns.reduce((sum,t) => sum + t.amountBase, 0);
    return { ...b, spent, progress: Math.min(100, Math.round(spent / b.amount * 100)) };
  }));
  res.json(result);
});

app.get("/reports/summary", auth, async (req,res) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const txns = await prisma.transaction.findMany({ where: { userId: req.user.id, date: { gte: start, lte: now } }, include: { category: true } });
  const income = txns.filter(t => t.type === "INCOME").reduce((s,t) => s+t.amountBase, 0);
  const expense = txns.filter(t => t.type === "EXPENSE").reduce((s,t) => s+t.amountBase, 0);
  const byCategory = {};
  txns.filter(t => t.type === "EXPENSE").forEach(t => {
    const name = t.category?.name || "Uncategorized";
    byCategory[name] = (byCategory[name] || 0) + t.amountBase;
  });
  const days = {};
  txns.forEach(t => {
    const key = new Date(t.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    days[key] ||= { date: key, income: 0, expense: 0 };
    days[key][t.type.toLowerCase()] += t.amountBase;
  });
  res.json({ monthIncome: income, monthSpend: expense, net: income-expense,
    categoryBreakdown: Object.entries(byCategory).map(([name,value]) => ({ name, value })),
    cashflow: Object.values(days).sort((a,b) => new Date(a.date)-new Date(b.date)) });
});

app.post("/import/csv", auth, upload.single("file"), async (req,res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Choose a CSV file first." });
    const rows = parse(req.file.buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    let imported = 0;
    for (const row of rows) {
      const normalized = Object.fromEntries(Object.entries(row).map(([k,v]) => [k.toLowerCase(), v]));
      const amount = Math.abs(Number(normalized.amount));
      const date = new Date(normalized.date);
      if (!Number.isFinite(amount) || amount <= 0 || Number.isNaN(date.getTime())) continue;
      const type = String(normalized.type || "EXPENSE").toUpperCase() === "INCOME" ? "INCOME" : "EXPENSE";
      const currency = String(normalized.currency || "INR").toUpperCase() === "USD" ? "USD" : "INR";
      const description = normalized.description || normalized.memo || "Imported transaction";
      const catName = suggestCategory(description, type);
      const category = await prisma.category.findFirst({ where: { userId: req.user.id, name: catName, type } });
      await prisma.transaction.create({ data: { userId: req.user.id, amount, currency, type, date,
        description, source: "csv", categoryId: category?.id || null, amountBase: baseAmount(amount,currency,user?.currency || "INR") } });
      imported++;
    }
    res.json({ imported, skipped: rows.length-imported });
  } catch (e) { res.status(400).json({ error: "CSV could not be read. Check the column names and date format." }); }
});

app.post("/import/ocr", auth, upload.single("image"), async (req,res) => {
  if (!req.file) return res.status(400).json({ error: "Upload a receipt image." });
  res.json({ mode: "demo-stub", lines: ["Café Latte - 180.00 INR", "GST - 9.00 INR", "Total - 189.00 INR"],
    message: "Demo only: no actual OCR was performed." });
});

app.post("/recurring", auth, async (req,res) => {
  try {
    const body = z.object({ amount: z.coerce.number().positive(), currency: z.enum(["INR","USD"]).default("INR"),
      type: z.enum(["INCOME","EXPENSE"]).default("EXPENSE"), description: z.string().max(180).optional(),
      categoryId: z.string().optional().nullable(), nextRun: z.string(), pattern: z.string().default("monthly:1") }).parse(req.body);
    const rule = await prisma.recurringRule.create({ data: { ...body, nextRun: new Date(body.nextRun), userId: req.user.id } });
    res.status(201).json(rule);
  } catch (e) { res.status(400).json({ error: e.errors?.[0]?.message || "Could not save recurring rule." }); }
});

app.get("/recurring", auth, async (req,res) => {
  res.json(await prisma.recurringRule.findMany({ where: { userId: req.user.id }, orderBy: { nextRun: "asc" } }));
});

async function processDueRules(userId = null) {
  const now = new Date();
  const rules = await prisma.recurringRule.findMany({ where: { active: true, nextRun: { lte: now }, ...(userId ? { userId } : {}) } });
  let created = 0;
  for (const rule of rules) {
    const user = await prisma.user.findUnique({ where: { id: rule.userId } });
    await prisma.transaction.create({ data: { userId: rule.userId, amount: rule.amount, currency: rule.currency,
      amountBase: baseAmount(rule.amount,rule.currency,user?.currency || "INR"), type: rule.type,
      description: rule.description || "Recurring transaction", categoryId: rule.categoryId, date: now, source: "manual", recurringId: rule.id } });
    const next = new Date(rule.nextRun);
    if (rule.pattern.startsWith("weekly")) next.setDate(next.getDate()+7);
    else next.setMonth(next.getMonth()+1);
    await prisma.recurringRule.update({ where: { id: rule.id }, data: { nextRun: next } });
    created++;
  }
  return created;
}
app.post("/recurring/run-due", auth, async (req,res) => {
  res.json({ created: await processDueRules(req.user.id) });
});
cron.schedule("0 6 * * *", () => processDueRules().catch(console.error));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Unexpected server error." });
});

app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
process.on("SIGINT", async () => { await prisma.$disconnect(); process.exit(0); });
