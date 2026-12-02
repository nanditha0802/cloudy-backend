require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const users = await prisma.user.findMany();
    console.log("✅ SUCCESS: Connected to Neon database. Users found:", users.length);
  } catch (error) {
    console.log("❌ FAILED:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}
main();