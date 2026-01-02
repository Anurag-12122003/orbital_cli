import { config } from "../../lib/google.config.js";
import { google } from '@ai-sdk/google';
import { convertToModelMessages, streamText } from "ai";
import chalk from "chalk";

export class AIservice {
    constructor() {
        if (!config.googleApiKey) {
            throw new Error("Google api key not found in env");
        }
        // It's helpful to log this once during dev to see exactly what's being loaded
        // console.log("Initializing AI with model:", config.model); 

        this.model = google(config.model, {
            apiKey: config.googleApiKey
        });
    }
    /* 
    send message to AI and get streaming response

    */
    async sendMessage(messages, onChunk, tools = undefined, onToolCall = null) {
        try {
            const streamConfig = {
                model: this.model,
                messages: messages,
            }
            if (tools && Object.keys(tools).length > 0) {
                streamConfig.tools = tools;
                streamConfig.maxSteps = 5; // Limit the number of tool calls

                console.log(chalk.gray(`[DEBUG] Tools enabled: ${Object.keys(tools).join(", ")}`));

            }
            const result = streamText(streamConfig);

            let fullResponse = "";
            for await (const chunk of result.textStream) {

                fullResponse += chunk;
                if (onChunk) {
                    onChunk(chunk);
                }
            }

            const fullResult = result;
            const toolCalls=[];
            const toolResults=[];
            if(fullResult.steps && Array.isArray(fullResult.steps)){
                for(const step of fullResult.steps){
                    if(step.toolCalls && step.toolCalls.length>0){
                        for(const toolCall of step.toolCalls){
                            toolCalls.push(toolCall);
                            if(onToolCall){
                                onToolCall(toolCall);
                            }
                        }
                    }
                    
                    if(step.toolResults && step.toolResults.length>0){
                        toolResults.push(...step.toolResults);
                    }
                    
                }
            }

            return {
                content: fullResponse,
                finishResponse: fullResult.finishReason,
                usage: fullResult.usage,
                toolCalls:toolCalls,
                toolResults:toolResults,
                steps:fullResult.steps
            }
        } catch (error) {
            console.error(chalk.red("Ai service Error:"), error.message);
            throw error;
        }
    }

    async getMessage(messages, tools = undefined) {
        let fullResponse = "";
        const result=await this.sendMessage(messages, (chunk) => {
            fullResponse += chunk;
        }, tools);
        return result.content;
    }
}