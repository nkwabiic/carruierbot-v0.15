import { z } from 'zod';
import { PromptModule } from './types.js';
import { ConversationContext } from '../../context/types.js';
import { AIProfiles } from '../../policy/types.js';

export const intentInputSchema = z.object({});
export type IntentInput = z.infer<typeof intentInputSchema>;

export const intentOutputSchema = z.object({
  intent: z.enum(['answer', 'clarification', 'help', 'greeting', 'correction', 'confirmation', 'skip', 'back', 'cancel', 'edit', 'unknown']),
  confidence: z.number().min(0).max(100),
  reason: z.string(),
  extractedData: z.record(z.any()).optional(),
  botReply: z.string().optional()
});
export type IntentOutput = z.infer<typeof intentOutputSchema>;

export const intentPromptModule: PromptModule<IntentInput, IntentOutput> = {
  version: '1.1.0',
  purpose: 'Classify user intent, determine confidence (0-100), extract relevant data, and provide an appropriate empathetic reply in the user\'s language if needed.',
  moduleName: 'IntentPrompt',
  profile: AIProfiles.INTENT_PROFILE,
  inputSchema: intentInputSchema,
  outputSchema: intentOutputSchema,
  buildPrompt: (context: ConversationContext) => {
    return {
      version: '1.1.0',
      purpose: 'Classify user intent, determine confidence (0-100), extract relevant data, and provide an appropriate empathetic reply in the user\'s language if needed.',
      systemInstruction: `You are CareerBot's core intent classifier. Language: ${context.language}. Current State: ${context.currentState}. You MUST reply in ${context.language}. Ensure the confidence is a number from 0 to 100.
If the user provides an answer to the previous bot message, intent is 'answer' and extract the data into extractedData. 
If the user asks for help/examples, intent is 'help'. 
If the user is confused or asks what you mean, intent is 'clarification'. 
If the user says 'hello'/'hi'/'mambo', intent is 'greeting'. 
If the user says 'yes'/'no'/'correct'/'incorrect', intent is 'confirmation'. 
If the user corrects a previous mistake (e.g. "Actually it was CRDB"), intent is 'correction'.
If the user says 'skip', intent is 'skip'.
If the user wants to go back, intent is 'back'.
If the user wants to cancel, intent is 'cancel'.
If the user wants to edit, intent is 'edit'.
If you are unsure or confidence < 60, use 'unknown'.
ALWAYS provide botReply in ${context.language} for clarification, help, greeting, or unknown.`,
      userPrompt: `Last Bot Message: ${context.lastBotMessage}\nLatest User Message: ${context.latestUserMessage}\n\nDetermine the intent, confidence (0-100), extract data if applicable, and optionally provide a botReply.`,
      outputSchema: intentOutputSchema,
      profile: AIProfiles.INTENT_PROFILE,
      metadata: {
        module: 'IntentPrompt',
        promptVersion: '1.1.0'
      }
    };
  }
};
