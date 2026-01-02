import prisma from "../lib/db.js";


export class ChatService {
    async createConversation(userId, mode = "chat", title = null) {
        return await prisma.conversation.create({
            data: {
                userId,
                mode,
                title: title || `New ${mode} conversation`
            }
        })
    }

    async getConversations(userId, conversationId = null, mode = "chat") {
        if (conversationId) {
            const conversation = await prisma.conversation.findFirst({
                where: {
                    id: conversationId,
                    userId
                },
                include: {
                    message: {
                        orderBy: {
                            createdAt: "asc"
                        }
                    }
                }
            })
            if (conversation) {
                return conversation;
            }
        }
        return await this.createConversation(userId, mode);
    }

    async addMessage(conversationId, role, content) {
        // 1. Ensure content is never undefined or null
        if (content === undefined || content === null) {
            content = ""; // or throw an error if content is mandatory
        }

        // 2. Convert to string if it's an object (handles arrays/JSON)
        const contentStr = typeof content === "object" ? JSON.stringify(content) : String(content);

        return await prisma.message.create({
            data: {
                conversationId,
                role,
                content: contentStr // Now guaranteed to be a string
            }
        });
    };

    async getMessages(conversationId) {
        const messages = await prisma.message.findMany({
            where: { conversationId },
            orderBy: { createdAt: "asc" }
        });

        return messages ?? [];
    }


    async getAllConversationFromUser(userId) {
        return await prisma.conversation.findMany({
            where: { userId },
            orderBy: { updatedAt: "desc" },
            include: {
                message: {
                    take: 1,
                    orderBy: {
                        createdAt: "desc"
                    }
                }
            }
        })
    }

    parseContent(content) {
        try {
            return JSON.parse(content);
        } catch (e) {
            return content;
        }
    }
    async deleteConversation(conversationId, userId) {
        return await prisma.conversation.delete({
            where: { id: conversationId, userId }
        })
    }

    async updateTitle(conversationId, title) {
        return await prisma.conversation.update({
            where: { id: conversationId },
            data: { title }
        })
    }

    formatMessafesForAi(messages) {
        return messages.map((m) => ({
            role: m.role,
            content: typeof m.content === "object" ? JSON.stringify(m.content) : m.content
        }))
    }
}