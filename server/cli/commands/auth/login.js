
import { cancel, confirm, intro, isCancel, outro } from "@clack/prompts";
import { logger } from "better-auth";
import { createAuthClient } from "better-auth/client";
import { deviceAuthorizationClient } from "better-auth/client/plugins";

import chalk from "chalk";
import { Command } from "commander";
import fs from "node:fs/promises";
import open from "open";// open any link from cli
import os from "os";
import path from 'path';
import yoctoSpinner from "yocto-spinner";
import * as z from "zod/v4";
import dotenv from 'dotenv';
import prisma from "../../../lib/db.js";
import { de } from "zod/v4/locales";
import { access } from "node:fs";
import { getStoredToken, isTokenExpired, storeToken } from "../../../lib/token.js";

dotenv.config();

const URL = "http://localhost:5000";
const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
export const CONFIG_DIR = path.join(os.homedir(), ".better-auth");
export const TOKEN_FILE = path.join(CONFIG_DIR, "token.json");

// Token - management
//======================


export async function loginAuth() {
    const options = z.object({
        serverUrl: z.string().optional(),
        clientId: z.string().optional(),
    });

    const serverUrl = options.serverUrl || URL;
    const clientId = options.clientId || CLIENT_ID;

    intro(chalk.bold("🔒Auth Cli Login"));

    const existingToken = await getStoredToken();
    const expired = await isTokenExpired();

    if (existingToken && !expired) {
        const shouldReAuth = await confirm({
            message: "You are already logged in, do you want to login again",
            initialValue: false,
        });

        if (isCancel(shouldReAuth) || !shouldReAuth) {
            cancel("Login cancelled");
            process.exit(0);
        }
    }

    const authClient = createAuthClient({
        baseURL: serverUrl,
        plugins: [deviceAuthorizationClient()]
    })

    const spinner = yoctoSpinner({ text: "Requesting device authorization..." });
    spinner.start();

    try {
        const { data, error } = await authClient.device.code({
            client_id: clientId,
            scope: "user profile email"
        });
        spinner.stop();
        if (error || !data) {
            logger.error(
                `Error requesting device authorization: ${error?.error_description || "Unknown error"}`
            )
            process.exit(1);
        }
        const { device_code, user_code, verification_uri, expires_in, verification_uri_complete, interval = 5 } = data;

        console.log(chalk.cyan("Device Authorization Required"));
        console.log(`Please visit" ${chalk.underline.blue(verification_uri || verification_uri_complete)}`);

        console.log(`Enter code : ${chalk.bold.green(user_code)}`);
        const shouldOpen = await confirm({
            message: "Open in browser",
            initialValue: true
        })
        if (!isCancel(shouldOpen) || shouldOpen) {
            const urlOpen =  verification_uri_complete ||verification_uri ;
            await open(urlOpen);
        }
        console.log(chalk.gray(
            `Waiting for authorization (expires in ${Math.floor(expires_in / 60)} minutes)...`
        ));

        const pollToken = await pollForToken(authClient, device_code, clientId, interval);

        if (pollToken) {
            const saved = await storeToken(pollToken);
            if (!saved) {
                console.log(chalk.yellow("\n Warning: Could not save authentication token."));
                console.log(chalk.yellow(" you may need to login again on next use."));

            }
            // const user=await prisma.user.findFirst({
                
            // });

            outro(chalk.green("Login successful"));
            console.log(chalk.gray(`
                \n Token saved to: ${TOKEN_FILE}`));

            console.log(chalk.gray("You can now use AI commands without logging in again\n"));
            
            
        }

    } catch (error) {
        spinner.stop();
        console.error(chalk.red("\nLogin failed: ",error.message));
        process.exit(1);
    }

}


// pollForToken function
async function pollForToken(authClient, deviceCode, clientId, interval) {
  let pollingInterval = interval;
  const spinner = yoctoSpinner({ text: "", color: "yellow" });
  let dots = 0;

  return new Promise((resolve, reject) => {
    const poll = async () => {
      dots = (dots + 1) % 4;
      spinner.text = chalk.gray(
        `Waiting for authorization${".".repeat(dots)}${" ".repeat(3 - dots)}`
      );

      if (!spinner.isSpinning) spinner.start();

      try {
        const { data, error } = await authClient.device.token({
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          device_code: deviceCode,
          client_id: clientId,
        });

        // ✅ SUCCESS
        if (data?.access_token) {
          spinner.stop();
          console.log(chalk.green.bold("\n✔ Device authorized successfully\n"));
          resolve(data);
          return;
        }

        // ❌ ERROR HANDLING
        if (error) {
          switch (error.error) {
            case "authorization_pending":
              break; // continue polling

            case "slow_down":
              pollingInterval += 5;
              break;

            case "access_denied":
              spinner.stop();
              reject(new Error("User denied device authorization"));
              return;

            case "expired_token":
              spinner.stop();
              reject(new Error("Device code expired"));
              return;

            default:
              spinner.stop();
              reject(new Error(error.error_description || "Unknown error"));
              return;
          }
        }
      } catch (err) {
        spinner.stop();
        reject(new Error(`Network error while polling: ${err.message}`));
        return;
      }

      setTimeout(poll, pollingInterval * 1000);
    };

    setTimeout(poll, pollingInterval * 1000);
  });
}

// command setup
export const login = new Command("login")
    .description("Login to better-auth ")
    .option("--server-url <serverUrl>", "The Better Auth server URL", URL)
    .option("--client-id <id>", "The Better Auth client ID", CLIENT_ID)
    .action(loginAuth);