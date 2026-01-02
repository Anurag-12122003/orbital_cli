import dotenv from "dotenv";
dotenv.config();

export const config = {
    googleApiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    // Use gemini-2.0-flash for the best balance of speed and availability
    model: process.env.GOOGLE_MODEL || "gemini-2.0-flash", 
}