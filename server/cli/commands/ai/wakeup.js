import chalk from "chalk";
import { Command } from "commander";
import yoctoSpinner from "yocto-spinner";
import { getStoredToken } from "../../../lib/token.js";
import prisma from "../../../lib/db.js";
import { select } from "@clack/prompts";
import { startChat } from "../../chat/chatwithAi.js";
import { startToolChat } from "../../chat/chat-with-ai-tool.js";

const wakeUpAction = async () => {
    const token = await getStoredToken();
    if (!token?.access_token) {
        console.log(chalk.red("No access token found. Please login first."));
        process.exit(1);
        return;
    }
    const spinner = yoctoSpinner({ text: "Waking up..." });
    spinner.start();
    const user = await prisma.user.findFirst({
        where: {
            sessions: {
                some: {
                    token: token.access_token
                }
            }
        },
        select: {
            id: true,
            name: true,
            email: true,
            image: true
        }
    });
    spinner.stop();
    if(!user){
        console.log(chalk.red("User not found."));
        process.exit(1);
        return;
    }
    console.log(chalk.bold.green(`\n Welcome back, ${user.name} \n` ));

    // choise after wakeup
    const choice= await select({
        message:"Select an option",
        options:[
            {
                value:"chat",
                label:"Chat",
                hint:"Chat with AI"
            },
            {
                value:"tool",
                label:"Tool",
                hint:"Chat with AI tools (Google Search, Code Execution)"
            },
            {
                value:"agent",
                label:"Agent",
                hint:"Adavance AI agent (coming soon)"
            }
        ]
    });

    switch(choice){
        case "chat":{
            await startChat("chat");
            break;
        }
        case "tool":{
            await startToolChat();
            break;
        }
        case "agent":{
            console.log(chalk.bold.yellow(`agent calling is selected` ));
            break;
        }
    }

}

export const wakeUp=new Command("wakeup")
    .description("Wake up orbital cli ai")
    .action(wakeUpAction);