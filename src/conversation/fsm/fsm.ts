import { Conversation, User, CV } from '@prisma/client';
import { IWhatsAppProvider } from '../../whatsapp/whatsapp.interface.js';
import { ConversationService } from '../../domain/services/conversation.service.js';
import { UserService } from '../../domain/services/user.service.js';
import { CVService } from '../../domain/services/cv.service.js';
import { GeminiService } from '../../ai/gemini.service.js';
import { PDFService } from '../../pdf/pdf.service.js';
import { CvPreviewService } from '../../domain/services/cv-preview.service.js';
import { FSMEngine } from './FSMEngine.js';

export class FiniteStateMachine {
  private engine: FSMEngine;

  constructor(
    provider: IWhatsAppProvider,
    convService: ConversationService,
    userService: UserService,
    cvService: CVService,
    geminiService: GeminiService,
    private pdfService: PDFService,
    private cvPreviewService: CvPreviewService
  ) {
     this.engine = new FSMEngine(provider, convService, cvService, pdfService);
  }

  async processMessage(user: User, conversation: Conversation, message: string): Promise<void> {
    await this.engine.processMessage(user, conversation, message);
  }
}
