import { Conversation, User, CV } from '@prisma/client';
import { IWhatsAppProvider } from '../../whatsapp/whatsapp.interface.js';
import { ConversationService } from '../../domain/services/conversation.service.js';
import { CVService } from '../../domain/services/cv.service.js';
import { IntentEngine } from '../../ai/intent/IntentEngine.js';
import { ContextBuilder } from '../../ai/context/ContextBuilder.js';
import { SECTION_REGISTRY, ORDERED_SECTIONS } from './sections/SectionRegistry.js';
import { SectionId, SectionDefinition } from './sections/types.js';
import { ConversationEventBus } from '../events/event-bus.js';
import { ConversationEventType } from '../events/event-types.js';
import { logger } from '../../utils/logger.js';
import { IntentResult } from '../../ai/intent/types.js';
import { SessionMetadata } from './types.js';
import { PDFService } from "../../pdf/pdf.service.js";
import { CVDataUpdater } from './CVDataUpdater.js';

export class FSMEngine {
  private eventBus = ConversationEventBus.getInstance();
  private intentEngine = new IntentEngine();

  constructor(
    private provider: IWhatsAppProvider,
    private convService: ConversationService,
    private cvService: CVService,
    private pdfService: PDFService
  ) {}

  public async processMessage(user: User, conversation: Conversation, message: string): Promise<void> {
    const meta = (typeof conversation.metadata === 'object' && conversation.metadata !== null 
      ? conversation.metadata : {}) as SessionMetadata;
      
    const lang = meta.lang === 'sw' ? 'sw' : 'en';

    let cv = await this.cvService.getActiveCVForUser(user.id);
    if (!cv) {
      cv = await this.cvService.createCV({ userId: user.id });
    }

    if (!meta.currentSectionId || (meta.currentSectionId as any) === 'WELCOME') {
       // Start first section
       await this.startSection(ORDERED_SECTIONS[0].id, conversation, user, lang, cv);
       return;
    }


    const msgLower = message.toLowerCase();
    if (msgLower.startsWith('edit ') || msgLower.startsWith('hariri ') || msgLower.includes('badili ')) {
        let targetSection: SectionDefinition | undefined;
        for (const s of ORDERED_SECTIONS) {
           if (s.id === 'REVIEW') continue;
           if (msgLower.includes(s.name.en.toLowerCase()) || msgLower.includes(s.name.sw.toLowerCase())) {
              targetSection = s; break;
           }
        }
        if (targetSection) {
           this.eventBus.publish({
              event: ConversationEventType.EditStarted,
              timestamp: new Date().toISOString(),
              conversationId: conversation.id,
              userId: user.id,
              section: targetSection.id
           });
           if (meta.currentSectionId !== 'REVIEW' && !meta.isReviewMode) {
              meta.returnToReview = false; 
           } else {
              meta.isReviewMode = false;
              meta.returnToReview = true;
           }
           await this.startSection(targetSection.id, conversation, user, lang, cv);
           return;
        }
    }

    if (meta.isReviewMode) {
       await this.handleReviewMode(message, conversation, user, lang, cv, meta);
       return;
    }

    const context = ContextBuilder.build({
      language: lang,
      conversationId: conversation.id,
      currentSection: meta.currentSectionId,
      currentState: meta.currentFieldId || 'INTRO',
      lastBotMessage: meta.lastBotMessage || '',
      latestUserMessage: message,
      conversationHistory: [],
      cvSnapshot: cv,
      completedSections: meta.completedSections || [],
      activeTemplate: meta.template || 'modern',
      sessionMetadata: meta as any
    });

    const intentResult = await this.intentEngine.evaluate(context);

    await this.handleIntent(intentResult, conversation, user, lang, cv, meta, message);
  }

  private async handleIntent(
    intentResult: IntentResult, 
    conversation: Conversation, 
    user: User, 
    lang: 'sw' | 'en', 
    cv: CV, 
    meta: SessionMetadata,
    message: string
  ) {
    const section = SECTION_REGISTRY[meta.currentSectionId as SectionId];

    if (intentResult.intent === 'help' || intentResult.intent === 'clarification' || intentResult.intent === 'unknown') {
       this.eventBus.publish({
          event: ConversationEventType.ConversationPaused,
          timestamp: new Date().toISOString(),
          conversationId: conversation.id,
          userId: user.id
       });
       const reply = intentResult.botReply || (lang === 'sw' ? 'Sijaelewa, tafadhali rudia.' : "I didn't understand, please try again.");
       await this.provider.sendMessage(user.phone, reply);
       
       this.eventBus.publish({
          event: ConversationEventType.ConversationResumed,
          timestamp: new Date().toISOString(),
          conversationId: conversation.id,
          userId: user.id
       });
       // Resend current prompt
       await this.sendCurrentPrompt(section, meta, user, lang);
       return;
    }

    if (intentResult.intent === 'skip') {
         if (section.required) {
             // Adaptive logic: If Experience is skipped, allow it but warn.
             if (section.id === 'EXPERIENCE') {
                const warnMsg = lang === 'sw' 
                   ? 'Naelewa huna uzoefu wa kazi kwa sasa. Ni sawa kabisa! Tutaangazia zaidi Elimu na Miradi yako ili kuvutia waajiri. Ungependa kuendelea bila uzoefu? (Ndio/Hapana)'
                   : 'I understand you might not have formal work experience yet. That\'s completely fine! We will highlight your Education and Projects instead to impress employers. Do you want to proceed without adding experience? (Yes/No)';
                meta.currentFieldId = 'CONFIRM_SKIP';
                await this.saveMeta(conversation.id, meta);
                await this.provider.sendMessage(user.phone, warnMsg);
             } else {
                const warnMsg = lang === 'sw' 
                   ? `Sehemu ya ${section.name.sw} ni muhimu sana kwa waajiri kwani inawasaidia kukutathmini kikamilifu. Je, una uhakika unataka kuruka sehemu hii kwa sasa? (Ndio/Hapana)`
                   : `The ${section.name.en} section is highly recommended as it helps employers evaluate you comprehensively. Are you sure you want to skip this section for now? (Yes/No)`;
                meta.currentFieldId = 'CONFIRM_SKIP';
                await this.saveMeta(conversation.id, meta);
                await this.provider.sendMessage(user.phone, warnMsg);
             }
         } else {
             this.eventBus.publish({
                event: ConversationEventType.SectionSkipped,
                timestamp: new Date().toISOString(),
                conversationId: conversation.id,
                userId: user.id,
                section: section.id
             });
             await this.completeSection(section, conversation, user, lang, cv, meta, true);
         }
         return;
    }


    if (meta.currentFieldId === 'CONFIRM_SKIP') {
       if (intentResult.intent === 'answer' || intentResult.intent === 'confirmation') {
           const ans = message.toLowerCase();
           if (ans.includes('yes') || ans.includes('ndio') || ans.includes('sawa') || ans.includes('skip') || ans.includes('ruka')) {
               this.eventBus.publish({
                  event: ConversationEventType.SectionSkipped,
                  timestamp: new Date().toISOString(),
                  conversationId: conversation.id,
                  userId: user.id,
                  section: section.id
               });
               await this.completeSection(section, conversation, user, lang, cv, meta, true);
           } else {
               meta.currentFieldId = section.fields.length > 0 ? section.fields[0].id : 'DONE';
               await this.saveMeta(conversation.id, meta);
               await this.sendCurrentPrompt(section, meta, user, lang);
           }
       }
       return;
    }

    if (intentResult.intent === 'confirmation') {

       if (meta.pendingConfirmationData) {
          // Confirming AI extracted data
          // Assume yes for now, could be yes/no
          await this.applyExtractedData(meta.pendingConfirmationData, cv);
          meta.pendingConfirmationData = undefined;
          await this.advanceField(section, conversation, user, lang, cv, meta, meta.pendingConfirmationData);
          return;
       }
    }

    if (intentResult.intent === 'answer' || intentResult.intent === 'correction') {
       if (meta.skipConfirmed) meta.skipConfirmed = false; // Reset

       if (intentResult.requiresConfirmation) {
          meta.pendingConfirmationData = intentResult.extractedData;
          await this.saveMeta(conversation.id, meta);
          const confirmMsg = lang === 'sw' 
             ? "Nimeelewa: " + JSON.stringify(intentResult.extractedData) + ". Ni sahihi?"
             : "I understood: " + JSON.stringify(intentResult.extractedData) + ". Is this correct?";
          await this.provider.sendMessage(user.phone, confirmMsg);
          return;
       }

       if (intentResult.extractedData) {
          await this.applyExtractedData(intentResult.extractedData, cv);
       }
       
       // Handle "Add Another" for multi-item sections
       if (meta.currentFieldId === 'ADD_ANOTHER') {
          // If extracted data implies yes, or if user said yes
          // For now, let's assume they said no unless intent says they want to add
          // If intent is answer, and they provided data, maybe we loop.
          // Simplification: if intent is answer, check if truthy
          // Actually, if they say 'Yes', it's confirmation
       }

       await this.advanceField(section, conversation, user, lang, cv, meta, intentResult.extractedData);
       return;
    }

    // Default catch-all
    await this.sendCurrentPrompt(section, meta, user, lang);
  }

  private async applyExtractedData(data: Record<string, any>, cv: CV) {
      await CVDataUpdater.updateCV(cv.id, data);
  }

  private async startSection(sectionId: SectionId, conversation: Conversation, user: User, lang: 'sw' | 'en', cv: CV) {
    const section = SECTION_REGISTRY[sectionId];
    if (!section) return;

    this.eventBus.publish({
       event: ConversationEventType.SectionStarted,
       timestamp: new Date().toISOString(),
       conversationId: conversation.id,
       userId: user.id,
       section: sectionId
    });

    const meta = (typeof conversation.metadata === 'object' && conversation.metadata !== null 
      ? conversation.metadata : {}) as SessionMetadata;
    
    meta.currentSectionId = sectionId;
    meta.currentFieldId = section.fields.length > 0 ? section.fields[0].id : 'DONE';
    meta.skipConfirmed = false;
    meta.pendingConfirmationData = undefined;

    // Show Progress
    await this.showProgress(section, meta, user, lang);

    let intro = section.introPrompt[lang];
    if (section.id === 'REVIEW') {
       intro += '\n\n' + await this.buildReviewText(cv, meta, lang);
    }
    await this.provider.sendMessage(user.phone, intro);
    
    await this.saveMeta(conversation.id, meta);

    if (meta.currentFieldId !== 'DONE') {
      await this.sendCurrentPrompt(section, meta, user, lang);
    } else {
      // Review section is practically "done" fields-wise
      if (sectionId !== 'REVIEW') {
         await this.completeSection(section, conversation, user, lang, cv, meta, false);
      }
    }
  }

  private async advanceField(section: SectionDefinition, conversation: Conversation, user: User, lang: 'sw'|'en', cv: CV, meta: SessionMetadata, extractedData?: Record<string, any>) {
     let currentIndex = section.fields.findIndex(f => f.id === meta.currentFieldId);
     
     // auto-skip logic
     if (extractedData) {
        while (currentIndex < section.fields.length - 1) {
           const nextF = section.fields[currentIndex + 1];
           if (extractedData[nextF.id] !== undefined && extractedData[nextF.id] !== null) {
               currentIndex++; // skip because it was just extracted!
           } else {
               break;
           }
        }
     }

     if (currentIndex === -1 || currentIndex >= section.fields.length - 1) {
         if (section.isMultiItem && meta.currentFieldId !== 'ADD_ANOTHER') {
            meta.currentFieldId = 'ADD_ANOTHER';
            await this.saveMeta(conversation.id, meta);
            const prompt = lang === 'sw' ? 'Je, ungependa kuongeza nyingine? (Ndio/Hapana)' : 'Would you like to add another? (Yes/No)';
            await this.provider.sendMessage(user.phone, prompt);
            return;
         }
         if (meta.currentFieldId === 'ADD_ANOTHER') {
             // For now we assume complete.
         }
         await this.completeSection(section, conversation, user, lang, cv, meta, false);
     } else {
         const nextField = section.fields[currentIndex + 1];
         meta.currentFieldId = nextField.id;
         await this.saveMeta(conversation.id, meta);
         await this.sendCurrentPrompt(section, meta, user, lang);
     }
  }

  private async sendCurrentPrompt(section: SectionDefinition, meta: SessionMetadata, user: User, lang: 'sw'|'en') {
     const field = section.fields.find(f => f.id === meta.currentFieldId);
     if (field) {
        const prompt = field.prompt[lang];
        meta.lastBotMessage = prompt;
        await this.provider.sendMessage(user.phone, prompt);
     }
  }

  private async completeSection(section: SectionDefinition, conversation: Conversation, user: User, lang: 'sw'|'en', cv: CV, meta: SessionMetadata, skipped: boolean) {
      if (!meta.completedSections) meta.completedSections = [];
      if (!meta.skippedSections) meta.skippedSections = [];

      if (skipped) {
         if (!meta.skippedSections.includes(section.id)) meta.skippedSections.push(section.id);
      } else {
         if (!meta.completedSections.includes(section.id)) meta.completedSections.push(section.id);
      }

      this.eventBus.publish({
         event: ConversationEventType.SectionCompleted,
         timestamp: new Date().toISOString(),
         conversationId: conversation.id,
         userId: user.id,
         section: section.id
      });

      // Show rewarding message
      if (!skipped && section.id !== 'REVIEW') {
         const ack = this.getAcknowledgement(lang);
         const reward = lang === 'sw' ? `${ack} ${section.name.sw} imeongezwa kikamilifu.` : `${ack} Your ${section.name.en} has been successfully added.`;
         await this.provider.sendMessage(user.phone, reward);
      }

      if (meta.returnToReview) {
         meta.returnToReview = false;
         await this.startSection('REVIEW', conversation, user, lang, cv);
      } else {
         const currentIndex = ORDERED_SECTIONS.findIndex(s => s.id === section.id);
         if (currentIndex < ORDERED_SECTIONS.length - 1) {
            const nextSection = ORDERED_SECTIONS[currentIndex + 1];
            await this.startSection(nextSection.id, conversation, user, lang, cv);
         } else {
            // Finished Review!
            const endMsg = lang === 'sw' ? 'Hongera! CV yako imekamilika. Tutaandaa PDF sasa.' : 'Congratulations! Your CV is complete. We will generate the PDF now.';
            await this.provider.sendMessage(user.phone, endMsg);
         }
      }
  }

  private async showProgress(section: SectionDefinition, meta: SessionMetadata, user: User, lang: 'sw'|'en') {
      const total = ORDERED_SECTIONS.length - 1; // exclude review
      const current = section.order;
      
      let msg = lang === 'sw' ? '📊 *Maendeleo Yako:*\n\n' : '📊 *Live Progress:*\n\n';
      
      const comp: string[] = [];
      let next = null;
      let remain = 0;
      ORDERED_SECTIONS.forEach(s => {
         if (s.id === 'REVIEW') return;
         if (meta.completedSections?.includes(s.id) || meta.skippedSections?.includes(s.id)) {
            comp.push(s.name[lang]);
         } else if (s.id === section.id) {
            next = s.name[lang];
         } else if (s.order > current) {
            remain++;
         }
      });
      
      if (comp.length > 0) {
         msg += `✅ Kamili: ${comp.length}/${total}\n`;
      }
      if (next) {
         msg += `➡️ Inayofuata: *${next}*\n`;
      }
      if (remain > 0) {
         msg += lang === 'sw' ? `\nZilizobaki: ${remain}\n` : `\nRemaining: ${remain}\n`;
      }
      await this.provider.sendMessage(user.phone, msg);
  }

  private async buildReviewText(cv: CV, meta: SessionMetadata, lang: 'sw'|'en'): Promise<string> {
      let msg = lang === 'sw' ? '📋 *Uhakiki wa CV Yako:*\n\n' : '📋 *Review your CV:*\n\n';
      ORDERED_SECTIONS.forEach(s => {
          if (s.id === 'REVIEW') return;
          const isSkipped = meta.skippedSections?.includes(s.id);
          const isCompleted = meta.completedSections?.includes(s.id);
          let status = '';
          if (isSkipped) status = lang === 'sw' ? '⏭️ Rukwa' : '⏭️ Skipped';
          else if (isCompleted) status = lang === 'sw' ? '✅ Kamili' : '✅ Completed';
          else status = lang === 'sw' ? '❌ Inakosekana' : '❌ Missing';
          
          msg += `${status} | ${s.name[lang]}\n`;
      });
      msg += lang === 'sw' ? '\n✏️ *Kurekebisha:* Andika "hariri [jina la sehemu]" (mfano: hariri elimu)\n✅ *Kukamilisha:* Andika "Sahihi" au "Ndio" ili kutengeneza PDF.' : '\n✏️ *To Edit:* Type "edit [section name]" (e.g., edit education)\n✅ *To Finish:* Type "Correct" or "Yes" to generate PDF.';
      return msg;
  }

  private async handleReviewMode(message: string, conversation: Conversation, user: User, lang: 'sw'|'en', cv: CV, meta: SessionMetadata) {
       const msgLower = message.toLowerCase();
       if (msgLower.includes('correct') || msgLower.includes('sahihi') || msgLower.includes('yes') || msgLower.includes('ndio') || msgLower.includes('generate')) {
           this.eventBus.publish({
             event: ConversationEventType.ReviewCompleted,
             timestamp: new Date().toISOString(),
             conversationId: conversation.id,
             userId: user.id
           });
           const endMsg = lang === 'sw' ? 'Tunatengeneza CV yako sasa...' : 'Generating your CV now...';
           await this.provider.sendMessage(user.phone, endMsg);
           const htmlContent = `<html><body><h1>CV for ${user.fullName || 'User'}</h1><pre>${JSON.stringify(cv, null, 2)}</pre></body></html>`;
           const pdfUrl = await this.pdfService.generatePDF(htmlContent, `CV_${user.id}.pdf`);
           if (pdfUrl) {
               await this.provider.sendMessage(user.phone, lang === "sw" ? `Asante kwa kutumia CareerBot! CV yako ipo tayari: ${pdfUrl}` : `Thank you for using CareerBot! Your CV is ready: ${pdfUrl}`);
           } else {
               await this.provider.sendMessage(user.phone, "Error generating PDF.");
           }
       }
  }


  private getAcknowledgement(lang: 'sw'|'en'): string {
      const sw = ['Safi.', 'Vizuri.', 'Sawa kabisa.', 'Asante.', 'Nzuri.'];
      const en = ['Excellent.', 'Great.', 'Perfect.', 'Thank you.', 'Got it.'];
      const arr = lang === 'sw' ? sw : en;
      return arr[Math.floor(Math.random() * arr.length)];
  }

  private async saveMeta(conversationId: string, meta: SessionMetadata) {
     await this.convService.updateConversation(conversationId, { metadata: meta as any });
  }
}
