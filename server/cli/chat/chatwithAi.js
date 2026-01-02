import boxen from "boxen";
import chalk from "chalk";
import { text, isCancel, cancel, intro, outro } from "@clack/prompts";
import yoctoSpinner from "yocto-spinner";
import { marked } from "marked";
import { markedTerminal } from "marked-terminal";
import { AIservice } from "../Ai/google-service.js"
import { ChatService } from "../../service/chat.service.js";
import { getStoredToken } from "../../lib/token.js";
import prisma from "../../lib/db.js";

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

export async function startChat(mode = "chat", conversationId = null) {
    try {
        console.log("\n");

        intro(boxen(chalk.bold("🤖Chat with OrbiotalAI"), {
            padding: 1,
            borderStyle: "double",
            borderColor: "cyan"
        }));

        const user = await getUserFromToken();
        const conversation = await initConversation(user.id, conversationId, mode);
        await chatLoop(conversation);

        outro(chalk.green("👋 Goodbye! thanks for chatting"));
    } catch (error) {
        const errorBox = boxen(chalk.red("Error: ", error.message), { padding: 1, borderStyle: "double", borderColor: "red" });
        console.error(errorBox);
        process.exit(1);
    }
}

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

async function initConversation(userId, conversationId = null, mode = "chat") {
    const spinner = yoctoSpinner({ text: "initializing conversation..." }).start();
    const conversation = await chatService.getConversations(userId, conversationId, mode);
    spinner.success("conversation Loaded");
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
    const helpBox = boxen(`${chalk.gray(" Type your message and press enter to send.")}\n ${chalk.gray("MarkDown formatting is supported in response")}\n ${chalk.gray(" Type 'exit' to end the conversation.")}\n ${chalk.gray(" press ctrl+c to exit anytime.")}`, {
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

        await saveMessage(conversation.id, "user", userInput);
        const messages = await chatService.getMessages(conversation.id);

        const aiResponse = await getAiResponse(conversation.id)
        await saveMessage(conversation.id, "assistant", aiResponse.content);
        await updateConversationTitle(conversation.id, userInput, messages.length);



    }
}

async function getAiResponse(conversationId) {
    const spinner = yoctoSpinner({ text: "Ai is thinking...", color: "cyan" }).start();
    const dpMessage = (await chatService.getMessages(conversationId)) ?? [];
    const aiMessage = chatService.formatMessafesForAi(dpMessage);


    let fullResponse = "";
    let isFirstChunk = true;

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
        })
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