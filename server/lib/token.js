import chalk from "chalk";
import { CONFIG_DIR, TOKEN_FILE } from "../cli/commands/auth/login.js";
import fs from "node:fs/promises";

export async function getStoredToken() {
    try {
        const data = await fs.readFile(TOKEN_FILE, 'utf-8');
        const token = JSON.parse(data);
        return token;
    } catch (error) {
        return null;
    }
}

export async function storeToken(token) {
    try {
        await fs.mkdir(CONFIG_DIR, { recursive: true });

        const tokenData = {
            access_token: token.access_token,
            refresh_token: token.refresh_token,
            token_type: token.token_type || "Bearer",
            expires_at: token.expires_in ? new Date(Date.now() + token.expires_in * 1000).toISOString() : null,
            scope: token.scope,
            created_at: new Date().toISOString(),
        };

        await fs.writeFile(TOKEN_FILE, JSON.stringify(tokenData,null,2), 'utf-8');
        return true;

    } catch (error) {
        console.error(chalk.red("Failed to store token: ",error.message));
        return false;
    }
}

export async function clearStoredToken() {
    try {
        await fs.unlink(TOKEN_FILE);
        return true;
    } catch (error) {
        return false; //if file not exist
    }
}

export async function isTokenExpired() {
    const token = await getStoredToken();
    if (!token || !token.expires_at) return true;

    const expiryDate = new Date(token.expires_at);
    const now = new Date();
    return expiryDate.getTime() - now.getTime() < 5 * 60 * 1000;
}

export async function requiredAuth() {
    const token = await getStoredToken();
    if (!token) {
        console.log(chalk.red("Not authenticated. Please run 'your-cli login' first."));
        process.exit(1);
    }
    if (await isTokenExpired()) {
        console.log(chalk.yellow("Your session has expired. Please login again."));
        console.log(chalk.gray(" Run: your-cli login\n"));
        process.exit(1);
    }
    return token;
}
