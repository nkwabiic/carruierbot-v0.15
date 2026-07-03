import { logger } from '../utils/logger.js';
import { AIPolicyEngine } from './policy/AIPolicyEngine.js';
import { GeminiProvider } from './policy/GeminiProvider.js';
import { PromptBuilder } from './prompt/PromptBuilder.js';
import { cvEnhancementPromptModule } from './prompts/v1/cv-enhancement.prompt.js';
import { ContextBuilder } from './context/ContextBuilder.js';

export interface EnhancementResult {
  success: boolean;
  enhanced: boolean;
  fallback: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
  reason?: string;
  latency: number;
  model: string;
}

export class GeminiService {
  constructor() {
    // Ensure engine is initialized
    try {
      AIPolicyEngine.getInstance();
    } catch {
      AIPolicyEngine.initialize(new GeminiProvider());
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async enhanceCV(cvData: any): Promise<EnhancementResult> {
    const startTime = Date.now();
    const policyEngine = AIPolicyEngine.getInstance();
    
    if (!cvData || Object.keys(cvData).length === 0) {
      return {
        success: false,
        enhanced: false,
        fallback: true,
        data: cvData,
        reason: 'Empty input data',
        latency: Date.now() - startTime,
        model: 'unknown',
      };
    }

    try {
      const context = ContextBuilder.build({
        language: 'en',
        conversationId: 'system-enhancement',
        currentSection: 'enhancement',
        currentState: 'ENHANCING',
        lastBotMessage: '',
        latestUserMessage: '',
        conversationHistory: [],
        cvSnapshot: cvData,
        completedSections: [],
        activeTemplate: 'modern',
        sessionMetadata: {}
      });

      const promptDef = PromptBuilder.build(cvEnhancementPromptModule, context, { cvData });
      const result = await policyEngine.execute(promptDef, context);

      if (!result.success) {
        throw new Error(result.error);
      }

      const enhancedData = result.data;
      const mergedData = {
        ...cvData,
        professionalSummary: enhancedData?.professionalSummary !== undefined ? enhancedData.professionalSummary : cvData.professionalSummary,
        experience: enhancedData?.experience !== undefined ? enhancedData.experience : cvData.experience,
        skills: enhancedData?.skills !== undefined ? enhancedData.skills : cvData.skills,
        languages: enhancedData?.languages !== undefined ? enhancedData.languages : cvData.languages,
        education: cvData.education,
        references: cvData.references,
      };

      logger.info(`[Gemini] Successfully enhanced CV data in ${result.latencyMs}ms`);
      return {
        success: true,
        enhanced: true,
        fallback: false,
        data: mergedData,
        latency: result.latencyMs,
        model: result.modelUsed,
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`[Gemini] Error generating content after ${latency}ms: ${errorMessage}`);
      return {
        success: false,
        enhanced: false,
        fallback: true,
        data: cvData,
        reason: errorMessage,
        latency,
        model: 'unknown',
      };
    }
  }
}
