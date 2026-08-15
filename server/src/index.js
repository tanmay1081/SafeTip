import { app } from "./app.js";
import { env } from "./env.js";
import { initDatabase } from "./db/initDb.js";

async function start() {
  await initDatabase();
  app.listen(env.port, () => {
    console.log(`SafeTip server running on port ${env.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
