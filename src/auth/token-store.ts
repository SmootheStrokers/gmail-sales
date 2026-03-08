import fs from "fs";
import { config } from "../config.js";
import type { Credentials } from "google-auth-library";

export function loadTokens(): Credentials | null {
  try {
    const data = fs.readFileSync(config.paths.tokens, "utf-8");
    return JSON.parse(data) as Credentials;
  } catch {
    return null;
  }
}

export function saveTokens(tokens: Credentials): void {
  fs.writeFileSync(config.paths.tokens, JSON.stringify(tokens, null, 2));
}

export function tokensExist(): boolean {
  return fs.existsSync(config.paths.tokens);
}

export function clearTokens(): void {
  if (fs.existsSync(config.paths.tokens)) {
    fs.unlinkSync(config.paths.tokens);
  }
}
