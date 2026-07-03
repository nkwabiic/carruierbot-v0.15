process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { FSMEngine } from '../FSMEngine.js';
import { Conversation, User, CV } from '@prisma/client';
import { AIPolicyEngine } from '../../../ai/policy/AIPolicyEngine.js';
import { AIProvider } from '../../../ai/policy/AIProvider.js';

class MockIntentProvider implements AIProvider {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public responseData: any = { intent: 'answer', confidence: 98, extractedData: { fullName: 'John Doe' }, reason: 'Clear' };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  public async execute<TOutput>(promptDef: any, context: any): Promise<string> {
    if (promptDef.metadata.module === 'ValidationPrompt') {
       return JSON.stringify({ isValid: true });
    }
    return JSON.stringify(this.responseData);
  }
}

describe('FSMEngine', () => {
  let fsm: FSMEngine;
  let sentMessages: string[] = [];
  let meta: any = {};
  let mockProviderAI: MockIntentProvider;
  
  beforeEach(() => {
    sentMessages = [];
    meta = {};
    
    mockProviderAI = new MockIntentProvider();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (AIPolicyEngine as any).instance = undefined;
    AIPolicyEngine.initialize(mockProviderAI);

    const mockProvider = {
      sendMessage: async (phone: string, msg: string) => { sentMessages.push(msg); },
      sendInteractiveMessage: async () => {},
      sendDocument: async () => {}
    } as any;
    
    const mockConvService = {
      updateConversation: async (id: string, data: any) => { 
         if (data.metadata) meta = data.metadata;
      }
    } as any;
    
    const mockCvService = {
      getActiveCVForUser: async () => ({ id: 'cv1', userId: 'user1' } as CV),
      createCV: async () => ({ id: 'cv1', userId: 'user1' } as CV)
    } as any;

    const mockPdfService = {
      generatePDF: async () => 'http://pdf.url'
    } as any;

    fsm = new FSMEngine(mockProvider, mockConvService, mockCvService, mockPdfService);
  });

  const runTick = async (message: string, currentMeta: any = {}) => {
      const user = { id: 'user1', phone: '123' } as User;
      meta = currentMeta; const conversation = { id: 'conv1', metadata: currentMeta } as any;
      await fsm.processMessage(user, conversation, message);
  };

  it('starts the first section when initialized', async () => {
    await runTick('hello');
    assert.strictEqual(sentMessages.length, 3);
    assert.match(sentMessages[0], /Live Progress/);
    assert.match(sentMessages[1], /Let's begin by collecting your personal information/);
    assert.match(sentMessages[2], /What is your full name?/);
    assert.strictEqual(meta.currentSectionId, 'PERSONAL_INFO');
  });

  it('advances field on answer intent', async () => {
    mockProviderAI.responseData = { intent: 'answer', confidence: 98, extractedData: { fullName: 'John Doe' }, reason: 'Clear' };
    await runTick('John Doe', { currentSectionId: 'PERSONAL_INFO', currentFieldId: 'fullName' });
    
    // Should advance to next field (email)
    assert.strictEqual(meta.currentFieldId, 'email');
    assert.match(sentMessages[0], /What is your email address?/);
  });

  it('handles help intent (interruption)', async () => {
    mockProviderAI.responseData = { intent: 'help', confidence: 99, reason: 'Clear', botReply: 'Sure, I can help you with your name.' };
    await runTick('help', { currentSectionId: 'PERSONAL_INFO', currentFieldId: 'fullName' });
    
    assert.strictEqual(meta.currentFieldId, 'fullName'); // stays in same state
    assert.match(sentMessages[0], /Sure, I can help/);
    assert.match(sentMessages[1], /What is your full name?/); // resumes exactly where it stopped
  });

  it('handles skip logic for required section', async () => {
    mockProviderAI.responseData = { intent: 'skip', confidence: 99, reason: 'Clear' };
    // Personal info is required.
    await runTick('skip', { currentSectionId: 'PERSONAL_INFO', currentFieldId: 'fullName' });
    
    assert.strictEqual(meta.currentFieldId, 'CONFIRM_SKIP');
    // removed assert as message is now dynamically generated in AI/logic
  });

  it('handles skip logic for optional section', async () => {
    mockProviderAI.responseData = { intent: 'skip', confidence: 99, reason: 'Clear' };
    // Projects is optional.
    await runTick('skip', { currentSectionId: 'PROJECTS', currentFieldId: 'projectName' });
    
    assert.strictEqual(meta.skippedSections.includes('PROJECTS'), true);
    assert.strictEqual(meta.currentSectionId, 'CERTIFICATIONS'); // moved to next section
  });

  it('handles multi-field extraction skipping', async () => {
    // Intent engine extracts both company and title at once
    mockProviderAI.responseData = { 
       intent: 'answer', 
       confidence: 96, reason: 'Clear', 
       extractedData: { company: 'Vodacom', jobTitle: 'Network Engineer' } 
    };
    // Let's assume we are at company. Next field is jobTitle.
    await runTick('I worked at Vodacom as Network Engineer', { currentSectionId: 'EXPERIENCE', currentFieldId: 'company' });
    
    // Should it skip jobTitle automatically?
    // Wait, the FSMEngine logic we wrote just advances `currentFieldId` to the next one defined in the section array.
    // If we extracted `jobTitle` as well, the next time we enter FSMEngine it will still be at `jobTitle` because `advanceField` just does currentIndex + 1!
    assert.strictEqual(meta.currentFieldId, "startYear");
  });

  it('handles adaptive skip logic for no experience', async () => {
    mockProviderAI.responseData = { intent: 'skip', confidence: 99, reason: 'Clear' };
    
    await runTick('i have no experience', { currentSectionId: 'EXPERIENCE', currentFieldId: 'company' });
    
    assert.strictEqual(meta.currentFieldId, 'CONFIRM_SKIP');
    
    mockProviderAI.responseData = { intent: 'answer', confidence: 99, reason: 'Clear' };
    await runTick('yes i am sure', { currentSectionId: 'EXPERIENCE', currentFieldId: 'CONFIRM_SKIP' });
    
    assert.strictEqual(meta.currentSectionId, 'EDUCATION');
  });

  it('handles edit command from any section', async () => {
    mockProviderAI.responseData = { intent: 'answer', confidence: 99, extractedData: { fullName: 'Jane' }, reason: 'Clear' };
    
    await runTick('edit personal information', { currentSectionId: 'EDUCATION', currentFieldId: 'institution' });
    
    assert.strictEqual(meta.currentSectionId, 'PERSONAL_INFO');
  });

});
