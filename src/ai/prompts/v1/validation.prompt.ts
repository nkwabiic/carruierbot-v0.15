import { z } from 'zod';
import { PromptModule } from './types.js';
import { ConversationContext } from '../../context/types.js';
import { AIProfiles } from '../../policy/types.js';

export const validationInputSchema = z.object({
  fieldName: z.string(),
  fieldValue: z.string()
});
export type ValidationInput = z.infer<typeof validationInputSchema>;

export const validationOutputSchema = z.object({
  isValid: z.boolean(),
  reason: z.string().optional(),
  correctedValue: z.string().optional()
});
export type ValidationOutput = z.infer<typeof validationOutputSchema>;

export const validationPromptModule: PromptModule<ValidationInput, ValidationOutput> = {
  version: '1.0.0',
  purpose: 'Perform semantic validation on complex user inputs (Layer 3 validation).',
  moduleName: 'ValidationPrompt',
  profile: AIProfiles.VALIDATION_PROFILE,
  inputSchema: validationInputSchema,
  outputSchema: validationOutputSchema,
  buildPrompt: (context: ConversationContext, input: ValidationInput) => {
    return {
      version: '1.0.0',
      purpose: 'Perform semantic validation on complex user inputs (Layer 3 validation).',
      systemInstruction: `You are validating user input for a CV. Language: ${context.language}. Current State: ${context.currentState}.`,
      userPrompt: `Field: ${input.fieldName}\nInput Value: ${input.fieldValue}\n\nAnalyze if this is a logically valid entry for the given field in a professional CV. If invalid, provide a natural, friendly reason with examples of what is expected, instead of a generic error. e.g. instead of 'Invalid phone number format', say 'That doesn't look like a valid phone number. Please enter a number like 0712345678 or +255712345678'.`,
      outputSchema: validationOutputSchema,
      profile: AIProfiles.VALIDATION_PROFILE,
      metadata: {
        module: 'ValidationPrompt',
        promptVersion: '1.0.0'
      }
    };
  }
};
