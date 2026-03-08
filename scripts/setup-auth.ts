import { runOAuthFlow } from "../src/auth/oauth.js";
import { ensureSalesLabels } from "../src/gmail/labels.js";
import { tokensExist } from "../src/auth/token-store.js";

async function main() {
  console.log("=== Gmail Sales Agent — Setup ===\n");

  // Step 1: OAuth
  console.log("[Setup] Step 1: Google OAuth Authentication");
  await runOAuthFlow();

  // Step 2: Create Gmail labels
  if (tokensExist()) {
    console.log("\n[Setup] Step 2: Creating Gmail Sales Labels");
    await ensureSalesLabels();
    console.log("\n[Setup] Setup complete! You can now run: npm run agent:run");
  }
}

main().catch((err) => {
  console.error("Setup failed:", err.message);
  process.exit(1);
});
