import { prisma } from "../src/lib/prisma";

async function main() {
  // Multi-user mode: dane startowe tworzymy dla konkretnego użytkownika
  // podczas rejestracji/logowania OAuth.
  console.log("Seed skipped (multi-user auth mode)");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
