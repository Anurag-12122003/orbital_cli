import prisma from "../../../lib/db.js";
import { requiredAuth } from "../../../lib/token.js";
import chalk from "chalk";
import { Command } from "commander";
import dotenv from "dotenv";

dotenv.config();

const URL = "http://localhost:5000";
const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
async function whoAmIAction(){
    const token =await requiredAuth();
    if(!token?.access_token){
        console.log(chalk.red("No access token found. Please login first."));
        process.exit(1);
    }
    const user= await prisma.user.findFirst({
        where:{
            sessions:{
                some:{
                    token:token.access_token
                }
            }
        },
        select:{
            id:true,
            name:true,
            email:true,
            image:true
        }
    });

    console.log(chalk.bold.green(`\n User: ${user.name} \n Email: ${user.email} \n ID: ${user.id} \n`));
}

export const whoAmI = new Command("whoami")
    .description("Login to better-auth ")
    .option("--server-url <serverUrl>", "The Better Auth server URL", URL)
    .option("--client-id <id>", "The Better Auth client ID", CLIENT_ID)
    .action(whoAmIAction);