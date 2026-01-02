import boxen from "boxen";
import chalk from "chalk";
import { text, isCancel, cancel, intro, outro, multiselect } from "@clack/prompts";
import yoctoSpinner from "yocto-spinner";
import { marked } from "marked";
import { markedTerminal } from "marked-terminal";
import { AIservice } from "../Ai/google-service.js"
import { ChatService } from "../../service/chat.service.js";
import { getStoredToken } from "../../lib/token.js";
import prisma from "../../lib/db.js";

import {
    availableTools,
    getEnabledToolsConfig,
    enableTool,
    toggleTool,
    resetTools,
    getEnabledToolIds
} from "../../lib/tool.config.js";

marked.use(
    markedTerminal({
        code: chalk.cyan,
        blockquote: chalk.gray.italic,
        heading: chalk.green.bold,
        firstHeading: chalk.magenta.underline.bold,
        hr: chalk.reset,
        listitem: chalk.reset,
        list: chalk.reset,
        paragraph: chalk.reset,
        strong: chalk.bold,
        em: chalk.italic,
        codespan: chalk.yellow.bgBlack,
        del: chalk.dim.gray.strikethrough,
        link: chalk.blue.underline,
        href: chalk.blue.underline
    })
);

const aiService = new AIservice();
const chatService = new ChatService();

async function getUserFromToken() {
    const token = await getStoredToken();
    if (!token?.access_token) {
        throw new Error("No access token found. Please login first.");
    }
    const spinner = yoctoSpinner({ text: "logging user..." });
    spinner.start();
    const user = await prisma.user.findFirst({
        where: {
            sessions: {
                some: {
                    token: token.access_token
                }
            }
        },

    });
    if (!user) {
        spinner.error(boxen(chalk.red("User not found."), { padding: 1, borderStyle: "double", borderColor: "red" }));
        throw new Error("User not found.");
    }
    spinner.success(`Welcome back, ${user.name}`);
    return user;

}

async function selectTool() {
    const toolChoices = availableTools.map(tool => ({
        value: tool.id,
        label: tool.name,
        hint: tool.description,
    }));
    const selectedTools = await multiselect({
        message: chalk.cyan("Select tools to enable for this chat session:"),
        options: toolChoices,
        required: false
    });

    if (isCancel(selectedTools)) {
        cancel(chalk.yellow("Tool selection cancelled. Exiting chat."));
        process.exit(0);
    }
    enableTool(selectedTools);

    if (selectedTools.length === 0) {
        console.log(chalk.yellow("No tools selected. Proceeding without tools."));
    }
    else {
        const toolBox = boxen(
            chalk.green(`Enabled tools: ${selectedTools.map(id => {
                const tool = availableTools.find(t => t.id === id);
                return tool ? tool.name : id;
            }).join(", ")}`),
            {
                padding: 1, margin: { top: 1, bottom: 1 }, borderStyle: "round",
                title: "Active Tools", textAlignment: "center", borderColor: "green"
            }
        );
        console.log(toolBox);
    }
    return selectedTools.length > 0;

}

async function initConversation(userId, conversationId = null, type = "tool") {
    const spinner = yoctoSpinner({ text: "Initializing conversation..." }).start();
    const conversation = await chatService.getConversations(userId, conversationId, type);
    spinner.success("Conversation Loaded");

    const enabledTools = getEnabledToolsConfig();
    // const toolDisplay = enabledTools.length > 0 ? `\nTools: ${enabledTools.join(", ")}` : `${chalk.gray("\nNo tools enabled")}`;

    const conversationInfo = boxen(chalk.bold(`Conversation \nID: ${conversation.id}\nMode: ${conversation.mode}\nTitle: ${conversation.title}`), {
        padding: 1,
        margin: { top: 1, bottom: 1 }, borderStyle: "round", borderColor: "cyan", title: "Chat Session", titleAlignment: "center"
    });
    console.log(conversationInfo);

    // display existing message in conversations
    if (Array.isArray(conversation.messages) && conversation.messages.length > 0) {
        console.log(chalk.bold.yellow("Existing messages"));
        displayMessages(conversation.messages); // ✅
    }

    return conversation;
}

function displayMessages(messages) {
    messages.forEach((message) => {
        if (message.role === "user") {
            const userBox = boxen(chalk.white(message.content), {
                padding: 1,
                margin: { left: 2, bottom: 1 }, borderStyle: "round", borderColor: "blue", title: "You", titleAlignment: "left"
            })
            console.log(userBox);

        } else {
            const rendertext = marked.parse(message.content);
            const aiBox = boxen(rendertext.trim(), {
                padding: 1,
                margin: { left: 2, bottom: 1 }, borderStyle: "round", borderColor: "green", title: "OrbiotalAI", titleAlignment: "left"
            })
            console.log(aiBox);
        }
    });
}
async function saveMessage(conversationId, role, content) {
    return await chatService.addMessage(conversationId, role, content);
}

async function updateConversationTitle(conversationId, userInput, messageCount) {
    if (messageCount === 1) {
        const title = userInput.slice(0, 50) + (userInput.length > 50 ? "..." : ``);
        await chatService.updateTitle(conversationId, title);
    }
}
async function chatLoop(conversation) {

    const enabledToolsConfig = getEnabledToolsConfig(); // object for AI
    const enabledToolIds = getEnabledToolIds();         // array for UI
    const helpBox = boxen(
        `${chalk.gray("Type your message to chat with OrbiotalAI.")}\n ${chalk.gray('AI has access to:')} ${enabledToolIds.length > 0 ? enabledToolIds.join(", ") : chalk.gray("No tools")}\n ${chalk.gray("Type 'exit' to end the conversation.")}\n ${chalk.gray("Press ctrl+c to exit anytime.")}`, {
        padding: 1,
        margin: { bottom: 1 },
        borderStyle: "round", borderColor: "cyan",
        dimBorder: true,
    })
    console.log(helpBox);
    while (true) {
        const userInput = await text({
            message: "You: ",
            placeholder: "Type your message...",
            validate: (input) => {
                if (!input || input.trim().length === 0) {
                    return "Message can't be empty";
                }
            }
        })
        if (isCancel(userInput)) {
            const exitBox = boxen(chalk.red("Goodbye! thanks for chatting"), {
                padding: 1,
                margin: { bottom: 1 },
                borderStyle: "round", borderColor: "red",
                dimBorder: true,
            })
            console.log(exitBox);
            process.exit(0);
        }
        if (userInput.toLowerCase() === "exit") {
            const exitBox = boxen(chalk.red("Chat session ended, Goodbye!"), {
                padding: 1,
                margin: { bottom: 1 },
                borderStyle: "round", borderColor: "red",
                dimBorder: true,
            })
            console.log(exitBox);
            break;
        }
        const userBox = boxen(chalk.white(userInput), {
            padding: 1,
            margin: { left: 2, bottom: 1 }, borderStyle: "round", borderColor: "blue", title: "You", titleAlignment: "left"
        });
        console.log(userBox);

        await saveMessage(conversation.id, "user", userInput);
        const messages = await chatService.getMessages(conversation.id);

        const aiResponse = await getAiResponse(conversation.id)
        await saveMessage(conversation.id, "assistant", aiResponse);
        await updateConversationTitle(conversation.id, userInput, messages.length);

    }
}

export async function startToolChat(conversationId = null) {
    try {
        intro(boxen(chalk.bold.cyan("🤖 Chat with OrbiotalAI using Tools"), {
            padding: 1,
            borderStyle: "double",
            borderColor: "blue"
        }));

        const user = await getUserFromToken();
        await selectTool();
        const conversation = await initConversation(user.id, conversationId, "tool");
        await chatLoop(conversation);
        resetTools();
        outro(chalk.green("👋 Goodbye! thanks for chatting with tools"));

    } catch (error) {
        const errorBox = boxen(chalk.red("Error: ", error.message), { padding: 1, borderStyle: "double", borderColor: "red" });
        console.error(errorBox);
        process.exit(1);
    }
}

async function getAiResponse(conversationId) {
    const spinner = yoctoSpinner({ text: "Ai is thinking...", color: "cyan" }).start();
    const dpMessage = (await chatService.getMessages(conversationId)) ?? [];
    const aiMessage = chatService.formatMessafesForAi(dpMessage);

     // 2️⃣ ✅ Define tools here! This was missing
    const tools = getEnabledToolsConfig();
    let fullResponse = "";
    let isFirstChunk = true;
    const toolCallsDetected = [];

    try {
        const result = await aiService.sendMessage(aiMessage, (chunk) => {
            if (isFirstChunk) {
                spinner.stop();
                console.log("\n");
                const header = chalk.green.bold("OrbiotalAI");
                console.log(header);
                console.log(chalk.gray("-".repeat(60)));
                isFirstChunk = false;
            }
            fullResponse += chunk;
        },tools,(toolCall)=>{
            toolCallsDetected.push(toolCall);
        });
        
        if(toolCallsDetected.length>0){
            console.log("\n");
            const toolCallBox= boxen(
                toolCallsDetected.map(tc=>`${chalk.cyan("Tools:")} ${tc.toolname}\n${chalk.gray("Args:")} ${JSON.stringify(tc.args,null,2)}`).join("\n\n"),
                {
                    padding:1,
                    borderStyle:"round",
                    margin:1,
                    title:"Tool Calls Detected",
                    borderColor:"cyan"
                }
            );
            console.log(toolCallBox);
        }
        if(result.toolResults && result.toolResults.length>0){
            const resultBox= boxen(
                result.toolResults.map(tc=>`${chalk.green("Tools:")} ${tc.toolname}\n${chalk.gray("Result:")} ${JSON.stringify(tc.result,null,2).slice(0,200)}...`).join("\n\n"),
                {
                    padding:1,
                    borderStyle:"round",
                    margin:1,
                    title:"Tool Calls Detected",
                    borderColor:"green"
                }
            );
            console.log(resultBox);
        }
        //render the markdown
        console.log("\n");
        const renderMarkdown = marked.parse(fullResponse);
        console.log(renderMarkdown);
        console.log(chalk.gray("-".repeat(60)));
        console.log("\n");
        

        return result.content;
    } catch (error) {
        spinner.error("Failed to get ai response")
        throw error;
    }

}