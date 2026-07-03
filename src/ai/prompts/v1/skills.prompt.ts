import { z } from 'zod';
import { PromptModule } from './types.js';
import { ConversationContext } from '../../context/types.js';
import { AIProfiles } from '../../policy/types.js';

export const skillsInputSchema = z.object({});
export type SkillsInput = z.infer<typeof skillsInputSchema>;

export const skillsOutputSchema = z.object({
  suggestedSkills: z.array(z.string())
});
export type SkillsOutput = z.infer<typeof skillsOutputSchema>;

export const skillsPromptModule: PromptModule<SkillsInput, SkillsOutput> = {
  version: '1.0.0',
  purpose: 'Suggest skills based on the user\'s existing CV data.',
  moduleName: 'SkillsPrompt',
  profile: AIProfiles.SUMMARY_PROFILE,
  inputSchema: skillsInputSchema,
  outputSchema: skillsOutputSchema,
  buildPrompt: (context: ConversationContext) => {
    return {
      version: '1.0.0',
      purpose: 'Suggest skills based on the user\'s existing CV data.',
      systemInstruction: `You are an expert CV writer. Language: ${context.language}.`,
      userPrompt: `CV Data: ${JSON.stringify(context.cvSnapshot, null, 2)}\n\nSuggest 5-10 professional skills based on the user's experience and education.`,
      outputSchema: skillsOutputSchema,
      profile: AIProfiles.SUMMARY_PROFILE,
      metadata: {
        module: 'SkillsPrompt',
        promptVersion: '1.0.0'
      }
    };
  }
};
