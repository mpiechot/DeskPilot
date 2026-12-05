import { safeStorage, shell } from "electron";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { AddressInfo } from "node:net";
import type { GoogleConnection, GoogleClientInput } from "../shared/services.js";

const scopes = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/calendar.events"
];
type Credentials = { clientId: string; clientSecret: string; refreshToken: string; account: string };
type TokenResponse = { access_token?: string; refresh_token?: string; scope?: string };

async function exchange(parameters: Record<string, string>, signal: AbortSignal): Promise<TokenResponse> {
  const result = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams(parameters),
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)])
  });
  if (!result.ok) throw new Error("Google token request failed (" + result.status + "). Reconnect if access has expired.");
  return await result.json() as TokenResponse;
}

export class GoogleOAuth {
  private readonly file: string;
  private pending: AbortController | null = null;
  private credentials: Credentials | null = null;
  private message = "";

  constructor(directory: string) {
    this.file = path.join(directory, "google-oauth.encrypted");
    try {
      if (existsSync(this.file)) {
        this.assertEncryption();
        this.credentials = JSON.parse(safeStorage.decryptString(readFileSync(this.file))) as Credentials;
        if (!this.credentials?.refreshToken || !this.credentials.clientId) throw new Error("Invalid credentials.");
      }
    } catch {
      this.credentials = null;
      this.message = "Saved credentials could not be decrypted. Reconnect locally.";
    }
  }

  private assertEncryption(): void {
    if (!safeStorage.isEncryptionAvailable() ||
        (process.platform === "linux" && safeStorage.getSelectedStorageBackend() === "basic_text")) {
      throw new Error("OS credential encryption unavailable. No credentials were stored.");
    }
  }

  get status(): GoogleConnection {
    return { connected: Boolean(this.credentials), connecting: Boolean(this.pending), account: this.credentials?.account ?? null, message: this.message };
  }
  get ready(): boolean { return Boolean(this.credentials); }

  async connect(input: GoogleClientInput): Promise<GoogleConnection> {
    if (this.pending) throw new Error("A Google sign-in is already in progress.");
    if (this.credentials) throw new Error("Disconnect the existing account before connecting another.");
    if (!input || typeof input.clientId !== "string" || typeof input.clientSecret !== "string") throw new Error("Invalid OAuth client settings.");
    const clientId = input.clientId.trim();
    const clientSecret = input.clientSecret.trim();
    if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId) || !clientSecret || clientSecret.length > 512) {
      throw new Error("Enter the credentials of your own Google Cloud Desktop OAuth client.");
    }
    this.assertEncryption();
    const controller = new AbortController();
    this.pending = controller;
    this.message = "Complete authorization in your browser.";
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5 * 60 * 1000)]);
    const verifier = randomBytes(48).toString("base64url");
    const state = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    let deliver: ((code: string) => void) | undefined;
    let rejectCode: ((error: Error) => void) | undefined;
    const server = createServer((request, response) => {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (request.method !== "GET" || url.pathname !== "/oauth/callback" || url.searchParams.get("state") !== state) {
        response.writeHead(400, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
        response.end("Invalid OAuth callback.");
        return;
      }
      const code = url.searchParams.get("code");
      response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
      response.end(code ? "Authorization received. Return to DeskPilot." : "Authorization declined. Return to DeskPilot.");
      if (code) deliver?.(code);
      else rejectCode?.(new Error("Google authorization declined."));
    });
    try {
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });
      signal.throwIfAborted();
      const redirectUri = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/oauth/callback";
      const codePromise = new Promise<string>((resolve, reject) => {
        deliver = resolve; rejectCode = reject;
        signal.addEventListener("abort", () => reject(new Error("Google sign-in cancelled or timed out.")), { once: true });
      });
      // Attach rejection handler immediately, even if opening the browser fails.
      void codePromise.catch(() => undefined);
      const query = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code",
        scope: scopes.join(" "), access_type: "offline", prompt: "consent", state,
        code_challenge: challenge, code_challenge_method: "S256" });
      await shell.openExternal("https://accounts.google.com/o/oauth2/v2/auth?" + query);
      const code = await codePromise;
      const token = await exchange({ client_id: clientId, client_secret: clientSecret, code,
        code_verifier: verifier, redirect_uri: redirectUri, grant_type: "authorization_code" }, signal);
      if (!token.access_token || !token.refresh_token || !scopes.every((scope) => token.scope?.split(" ").includes(scope))) {
        throw new Error("Google did not grant both required permissions and offline access.");
      }
      const profile = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", {
        headers: { Authorization: "Bearer " + token.access_token },
        signal: AbortSignal.any([signal, AbortSignal.timeout(30000)])
      });
      if (!profile.ok) throw new Error("Gmail API is not enabled or accessible.");
      const { emailAddress } = await profile.json() as { emailAddress?: string };
      if (!emailAddress) throw new Error("Google did not identify the Gmail account.");
      signal.throwIfAborted();
      const credentials = { clientId, clientSecret, refreshToken: token.refresh_token, account: emailAddress };
      mkdirSync(path.dirname(this.file), { recursive: true });
      const temporary = this.file + ".tmp";
      writeFileSync(temporary, safeStorage.encryptString(JSON.stringify(credentials)), { mode: 0o600 });
      renameSync(temporary, this.file);
      this.credentials = credentials;
      this.message = "Google account connected locally.";
    } catch (error) {
      this.message = error instanceof Error ? error.message : "Google sign-in failed.";
      throw new Error(this.message);
    } finally {
      this.pending = null;
      controller.abort();
      server.close();
      server.closeAllConnections();
    }
    return this.status;
  }

  cancel(): void { this.pending?.abort(); }

  async disconnect(): Promise<GoogleConnection> {
    this.cancel();
    const old = this.credentials;
    // Remove local access first, even if revocation is unavailable.
    rmSync(this.file, { force: true });
    this.credentials = null;
    this.message = "Local credentials removed.";
    if (old) {
      try {
        const response = await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST", body: new URLSearchParams({ token: old.refreshToken }),
          signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) throw new Error("Revocation failed.");
        this.message = "Disconnected and Google access revoked.";
      } catch {
        this.message = "Local credentials removed. Revoke DeskPilot in your Google account to finish disconnecting.";
      }
    }
    return this.status;
  }

  async accessToken(signal: AbortSignal): Promise<string> {
    const credentials = this.credentials;
    if (!credentials) throw new Error("Connect Google locally in the service settings first.");
    const result = await exchange({ client_id: credentials.clientId, client_secret: credentials.clientSecret,
      refresh_token: credentials.refreshToken, grant_type: "refresh_token" }, signal);
    if (!result.access_token) throw new Error("Google did not return an access token.");
    return result.access_token;
  }
}
