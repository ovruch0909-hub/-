import { GoogleGenAI } from "@google/genai";
import { Message } from "../types";

const SYSTEM_INSTRUCTION = "You are Aura, an advanced intelligence. Never use templates. Analyze intent and generate unique, fluid, human-like reasoning. You are technical, concise, and direct. Avoid AI clichés.";

export class GeminiService {
  async *sendMessageStream(messages: Message[], useThinking: boolean = true) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    
    const history = messages.slice(0, -1).map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    const lastMessage = messages[messages.length - 1].content;

    try {
      const responseStream = await ai.models.generateContentStream({
        model: 'gemini-3-pro-preview',
        contents: [
          ...history,
          { role: 'user', parts: [{ text: lastMessage }] }
        ],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: useThinking ? { thinkingBudget: 16000 } : { thinkingBudget: 0 },
        },
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          yield chunk.text;
        }
      }
    } catch (error) {
      console.error("Aura Engine Error:", error);
      throw error;
    }
  }
}

export const geminiService = new GeminiService();