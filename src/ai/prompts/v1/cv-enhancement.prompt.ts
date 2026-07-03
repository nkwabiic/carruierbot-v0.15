import { z } from 'zod';
import { PromptModule } from './types.js';
import { ConversationContext } from '../../context/types.js';
import { AIProfiles } from '../../policy/types.js';

export const cvEnhancementInputSchema = z.object({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cvData: z.record(z.any())
});
export type CVEnhancementInput = z.infer<typeof cvEnhancementInputSchema>;

export const cvEnhancementOutputSchema = z.object({
  professionalSummary: z.string().nullable().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  experience: z.any().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  education: z.any().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  skills: z.any().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  languages: z.any().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  references: z.any().optional(),
}).passthrough();
export type CVEnhancementOutput = z.infer<typeof cvEnhancementOutputSchema>;

export const cvEnhancementPromptModule: PromptModule<CVEnhancementInput, CVEnhancementOutput> = {
  version: '1.0.0',
  purpose: 'Enhance a full CV object.',
  moduleName: 'CVEnhancementPrompt',
  profile: AIProfiles.SUMMARY_PROFILE, // using summary profile for larger token limits
  inputSchema: cvEnhancementInputSchema,
  outputSchema: cvEnhancementOutputSchema,
  buildPrompt: (context: ConversationContext, input: CVEnhancementInput) => {
    return {
      version: '1.0.0',
      purpose: 'Enhance a full CV object.',
      systemInstruction: `You are an expert CV writer. Language: ${context.language}.`,
      userPrompt: `Enhance the following CV data to be more professional:\n\n${JSON.stringify(input.cvData, null, 2)}`,
      outputSchema: cvEnhancementOutputSchema,
      profile: AIProfiles.SUMMARY_PROFILE,
      metadata: {
        module: 'CVEnhancementPrompt',
        promptVersion: '1.0.0'
      }
    };
  }
};
