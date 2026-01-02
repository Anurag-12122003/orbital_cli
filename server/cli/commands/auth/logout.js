import { confirm, intro, log } from "@clack/prompts";
import { clearStoredToken, getStoredToken } from "../../../lib/token.js";
import chalk from "chalk";
import { Command } from "commander";
import dotenv from "dotenv";
import { isCancel } from "@clack/prompts";

dotenv.config();

const URL = "http://localhost:5000";
const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
async function logoutAction() {
    intro(chalk.bold("🔒Auth Cli Logout"))
    const token=await getStoredToken();

    if(!token){
        console.log(chalk.red("You are not logged in!"));
        process.exit(1);
    }
    const shouldLogout = await confirm({
        message: "Are you sure you want to logout?",
        initialValue: false
    })
    if(isCancel(shouldLogout) || !shouldLogout){
        cancel("Logout cancelled");
        process.exit(0);
    }
    const cleared=await clearStoredToken();
    if(!cleared){
        console.log(chalk.red("Failed to logout!"));
        process.exit(1);
    }
    console.log(chalk.green("You have been logged out! Successfully."));
}

// command setup
export const logoutToken = new Command("logout")
    .description("Login to better-auth ")
    .option("--server-url <serverUrl>", "The Better Auth server URL", URL)
    .option("--client-id <id>", "The Better Auth client ID", CLIENT_ID)
    .action(logoutAction);