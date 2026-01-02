#!/usr/bin/env node

import dotenv from "dotenv";
import chalk from "chalk";
import figlet from "figlet"; //to create banner

import {Command} from "commander";
import { login } from "./commands/auth/login.js";
import { logoutToken } from "./commands/auth/logout.js";
import { whoAmI } from "./commands/auth/whoamI.js";
import { wakeUp } from "./commands/ai/wakeup.js";
dotenv.config();

async function main() {
    //display banner
    console.log(
        chalk.cyan(
            figlet.textSync("Orbital Cli",{
                font:"Standard",
                horizontalLayout:"default",
                
            })
        )
    );
    console.log(chalk.gray("A cli based AI tool \n"));
    
    const program=new Command("orbital");
    program.version("1.0.0")
    .description("Orbital CLI - A cli based AI tool")
    .addCommand(login)
    .addCommand(logoutToken)
    .addCommand(whoAmI)
    .addCommand(wakeUp)
    
    program.action(()=>{
        program.help();
    })
    
    program.parse()
}

main().catch((err)=>{
    console.log(chalk.red("Error running orbital cli",err));
    process.exit(1);
});