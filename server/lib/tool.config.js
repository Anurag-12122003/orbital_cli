import { google } from "@ai-sdk/google";
import chalk from 'chalk'

export const availableTools = [
    {
        id: "google_search",
        name: "Google Search",
        description: "Access up-to-date information from the web using Google Search API.",
        getTool: () => google.tools.googleSearch({}),
        enabled: false
    },
    {
        id: "code_execution",
        name: "Code Execution",
        description: "Execute code snippets in a secure sandboxed environment.",
        getTool: () => google.tools.codeExecution({}),
        enabled: false
    },
    {
        id: "url_context",
        name: "URL Context",
        description: "Fetch and summarize content from a given URL to provide context-aware responses.",
        getTool: () => google.tools.urlContext({}),
        enabled: false
    }
]

export function getEnabledToolsConfig() {
    const toolsConfig = {};
    try {
        for (const tool of availableTools) {
            if (tool.enabled) {
                toolsConfig[tool.id] = tool.getTool();
            }
        }
        //DEBUG LOGGING
        if (Object.keys(toolsConfig).length > 0) {
            console.log(chalk.gray(`[DEBUG] Enabled tools: ${Object.keys(toolsConfig).join(", ")}`));
        }
        else {
            console.log(chalk.gray("[DEBUG] No tools enabled."));
        }
        return toolsConfig; // always return an object

    } catch (error) {
        console.error(chalk.red("[Error] failed initializing tools:"), error.message);
        return undefined;
    }
}
export function getEnabledToolIds() {
    return availableTools
        .filter(tool => tool.enabled)
        .map(tool => tool.id);
}

export function toggleTool(toolId) {
    const tool = availableTools.find(t => t.id === toolId);
    if (tool) {
        tool.enabled = !tool.enabled;
        console.log(chalk.green(`[Info] Tool "${tool.name}" is now ${tool.enabled ? "enabled" : "disabled"}.`));

        return tool.enabled;
    }
    console.log(chalk.red(`[DEBUG] Tool ${toolId} not found`));
    return false;

}

export function enableTool(toolId) {
    console.log(chalk.green(`[DEBUG] enabledTools called with: ${toolId}`));
    availableTools.forEach(tool => {
        const wasEnabled = tool.enabled;
        tool.enabled = toolId.includes(tool.id);
        if (tool.enabled !== wasEnabled) {
            console.log(chalk.green(`[Info] Tool "${tool.name}" is now ${tool.enabled ? "enabled" : "disabled"}.`));
        }
    })

    const enableCount = availableTools.filter(t => t.enabled).length;
    console.log(chalk.gray(`[DEBUG] Total tools enabled: ${enableCount}/${availableTools.length}`));

}

export function resetTools() {
    availableTools.forEach(tool => tool.enabled = false);
}