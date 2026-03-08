import { google } from "googleapis";
import http from "http";
import { URL } from "url";
import open from "open";
import { config } from "../config.js";
import { loadTokens, saveTokens, tokensExist } from "./token-store.js";

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.labels",
  "https://www.googleapis.com/auth/gmail.modify",
];

function createOAuth2Client() {
  return new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
}

export async function getAuthenticatedClient() {
  const oauth2Client = createOAuth2Client();

  const tokens = loadTokens();
  if (!tokens) {
    throw new Error(
      "No tokens found. Run `npm run setup` to authenticate first."
    );
  }

  oauth2Client.setCredentials(tokens);

  // Auto-refresh tokens when they expire
  oauth2Client.on("tokens", (newTokens) => {
    const merged = { ...tokens, ...newTokens };
    saveTokens(merged);
    console.log("[Auth] Tokens refreshed and saved.");
  });

  return oauth2Client;
}

export async function runOAuthFlow(): Promise<void> {
  if (tokensExist()) {
    console.log("[Auth] Tokens already exist. Delete tokens.json to re-auth.");
    return;
  }

  const oauth2Client = createOAuth2Client();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent",
  });

  console.log("\n[Auth] Opening browser for Google authorization...\n");

  // Parse the redirect URI to get the port
  const redirectUrl = new URL(config.google.redirectUri);
  const port = parseInt(redirectUrl.port, 10) || 3001;
  const callbackPath = redirectUrl.pathname;

  return new Promise<void>((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || "", `http://localhost:${port}`);
        if (reqUrl.pathname !== callbackPath) return;

        const code = reqUrl.searchParams.get("code");
        if (!code) {
          res.writeHead(400);
          res.end("Missing authorization code.");
          return;
        }

        const { tokens } = await oauth2Client.getToken(code);
        saveTokens(tokens);

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(
          "<h1>Authorization successful!</h1><p>You can close this tab.</p>"
        );

        console.log("[Auth] Authorization successful! Tokens saved.");
        server.close();
        resolve();
      } catch (err) {
        res.writeHead(500);
        res.end("Authorization failed.");
        server.close();
        reject(err);
      }
    });

    server.listen(port, () => {
      console.log(`[Auth] Waiting for callback on port ${port}...`);
      open(authUrl).catch(() => {
        console.log(`[Auth] Could not open browser. Visit this URL:\n${authUrl}`);
      });
    });
  });
}
