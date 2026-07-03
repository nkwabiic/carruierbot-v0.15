import { GoogleGenAI } from '@google/genai';
import { AIProvider } from './AIProvider.js';
import { PromptDefinition } from '../prompts/v1/types.js';
import { ConversationContext } from '../context/types.js';
import { config } from '../../app/config/env.js';

export class GeminiProvider implements AIProvider {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({
      apiKey: config.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  public async execute<TOutput>(promptDef: PromptDefinition<TOutput>, context: ConversationContext): Promise<string> {
    const { profile, systemInstruction, userPrompt } = promptDef;

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('AI request timeout')), profile.timeoutMs);
    });

    const responsePromise = this.ai.models.generateContent({
      model: profile.model,
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: profile.responseMimeType,
        temperature: profile.temperature,
        topP: profile.topP,
        maxOutputTokens: profile.maxOutputTokens
      },
    });

    const response = await Promise.race([responsePromise, timeoutPromise]);
    
    if (!response.text) {
      throw new Error('Empty response from AI Provider');
    }
    
    return response.text;
  }
}
