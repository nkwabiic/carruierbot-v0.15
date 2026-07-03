import { z } from 'zod';
import { PromptModule } from './types.js';
import { ConversationContext } from '../../context/types.js';
import { AIProfiles } from '../../policy/types.js';

export const experienceInputSchema = z.object({
  rawExperienceText: z.string()
});
export type ExperienceInput = z.infer<typeof experienceInputSchema>;

export const experienceOutputSchema = z.object({
  enhancedDescription: z.string(),
  extractedSkills: z.array(z.string())
});
export type ExperienceOutput = z.infer<typeof experienceOutputSchema>;

export const experiencePromptModule: PromptModule<ExperienceInput, ExperienceOutput> = {
  version: '1.0.0',
  purpose: 'Enhance a user\'s raw experience description.',
  moduleName: 'ExperiencePrompt',
  profile: AIProfiles.SUMMARY_PROFILE, // using summary profile for larger token limits
  inputSchema: experienceInputSchema,
  outputSchema: experienceOutputSchema,
  buildPrompt: (context: ConversationContext, input: ExperienceInput) => {
    return {
      version: '1.0.0',
      purpose: 'Enhance a user\'s raw experience description.',
      systemInstruction: `You are an expert CV writer. Language: ${context.language}.`,
      userPrompt: `Raw Experience: ${input.rawExperienceText}\n\nEnhance this experience description to be professional and impactful.`,
      outputSchema: experienceOutputSchema,
      profile: AIProfiles.SUMMARY_PROFILE,
      metadata: {
        module: 'ExperiencePrompt',
        promptVersion: '1.0.0'
      }
    };
  }
};
