require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const email = "demo@example.com";
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) user = await prisma.user.create({ data: {
    email, name: "Demo User", password: await bcrypt.hash("Demo@123", 10), currency: "INR"
  }});
  const cats = [
    ["Food","EXPENSE","🍔"],["Transport","EXPENSE","🚕"],["Shopping","EXPENSE","🛍️"],
    ["Housing","EXPENSE","🏠"],["Utilities","EXPENSE","💡"],["Health","EXPENSE","💊"],
    ["Entertainment","EXPENSE","🎬"],["Other","EXPENSE","📦"],["Salary","INCOME","💼"],["Other Income","INCOME","💰"]
  ];
  for (const [name,type,icon] of cats) await prisma.category.upsert({
    where: { userId_name_type: { userId: user.id, name, type } }, update: {},
    create: { userId: user.id, name, type, icon }
  });
  const count = await prisma.transaction.count({ where: { userId: user.id } });
  if (!count) {
    const category = await prisma.category.findFirst({ where: { userId: user.id, name: "Salary", type: "INCOME" } });
    const food = await prisma.category.findFirst({ where: { userId: user.id, name: "Food", type: "EXPENSE" } });
    const transport = await prisma.category.findFirst({ where: { userId: user.id, name: "Transport", type: "EXPENSE" } });
    const now = new Date();
    const samples = [
      { amount: 35000, type:"INCOME", description:"Monthly salary", categoryId:category.id, days:2 },
      { amount: 450, type:"EXPENSE", description:"Swiggy dinner", categoryId:food.id, days:1 },
      { amount: 220, type:"EXPENSE", description:"Uber ride", categoryId:transport.id, days:3 },
      { amount: 1200, type:"EXPENSE", description:"Restaurant bill", categoryId:food.id, days:5 },
      { amount: 799, type:"EXPENSE", description:"Online shopping", categoryId:null, days:7 }
    ];
    for (const s of samples) {
      const date = new Date(now); date.setDate(date.getDate()-s.days);
      await prisma.transaction.create({ data: { userId:user.id, amount:s.amount, amountBase:s.amount,
        currency:"INR", type:s.type, description:s.description, categoryId:s.categoryId, date, source:"manual" } });
    }
  }
  console.log("Demo account ready: demo@example.com / Demo@123");
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
