import { z } from 'zod';
import { PromptModule } from './types.js';
import { ConversationContext } from '../../context/types.js';
import { AIProfiles } from '../../policy/types.js';

export const summaryInputSchema = z.object({});
export type SummaryInput = z.infer<typeof summaryInputSchema>;

export const summaryOutputSchema = z.object({
  summary: z.string(),
  keywords: z.array(z.string())
});
export type SummaryOutput = z.infer<typeof summaryOutputSchema>;

export const summaryPromptModule: PromptModule<SummaryInput, SummaryOutput> = {
  version: '1.0.0',
  purpose: 'Generate a professional summary for the user based on their CV data.',
  moduleName: 'SummaryPrompt',
  profile: AIProfiles.SUMMARY_PROFILE,
  inputSchema: summaryInputSchema,
  outputSchema: summaryOutputSchema,
  buildPrompt: (context: ConversationContext) => {
    return {
      version: '1.0.0',
      purpose: 'Generate a professional summary for the user based on their CV data.',
      systemInstruction: `You are an expert CV writer. Write a professional summary for this user. Language: ${context.language}.`,
      userPrompt: `CV Data: ${JSON.stringify(context.cvSnapshot, null, 2)}\n\nGenerate the summary.`,
      outputSchema: summaryOutputSchema,
      profile: AIProfiles.SUMMARY_PROFILE,
      metadata: {
        module: 'SummaryPrompt',
        promptVersion: '1.0.0'
      }
    };
  }
};
