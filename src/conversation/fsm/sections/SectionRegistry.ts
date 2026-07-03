import { SectionDefinition, SectionId } from './types.js';

export const SECTION_REGISTRY: Record<SectionId, SectionDefinition> = {
  PERSONAL_INFO: {
    id: 'PERSONAL_INFO',
    order: 1,
    required: true,
    isMultiItem: false,
    name: { en: 'Personal Information', sw: 'Taarifa Binafsi' },
    fields: [
      { id: 'fullName', name: { en: 'Full Name', sw: 'Jina Kamili' }, required: true, prompt: { en: "What is your full name?", sw: "Jina lako kamili ni nani?" } },
      { id: 'email', name: { en: 'Email', sw: 'Barua Pepe' }, required: true, prompt: { en: "What is your email address?", sw: "Barua pepe yako ni ipi?" } },
      { id: 'phone', name: { en: 'Phone', sw: 'Namba ya Simu' }, required: true, prompt: { en: "What is your phone number?", sw: "Namba yako ya simu ni ipi?" } },
      { id: 'location', name: { en: 'Location', sw: 'Mahali Uliopo' }, required: true, prompt: { en: "Where are you located? (City/Region)", sw: "Unaishi wapi? (Mkoa/Mji)" } }
    ],
    introPrompt: {
      en: "Welcome. Let's begin by collecting your personal information.\n\n*Why it matters:* Employers need to know who you are and how to reach you.\n*Time:* ~1 minute.\n\nWe will ask for:\n✓ Full Name\n✓ Email\n✓ Phone\n✓ Location",
      sw: "Karibu. Tuanze kwa kukusanya taarifa zako binafsi.\n\n*Kwanini ni muhimu:* Waajiri wanahitaji kujua wewe ni nani na jinsi ya kuwasiliana nawe.\n*Muda:* ~Dakika 1.\n\nTutauliza:\n✓ Jina Kamili\n✓ Barua Pepe\n✓ Namba ya Simu\n✓ Mahali Uliopo"
    }
  },
  SUMMARY: {
    id: 'SUMMARY',
    order: 2,
    required: true,
    isMultiItem: false,
    name: { en: 'Professional Summary', sw: 'Muhtasari wa Kitaaluma' },
    fields: [
      { id: 'professionalSummary', name: { en: 'Professional Summary', sw: 'Muhtasari wa Kitaaluma' }, required: true, prompt: { en: "Write a short summary about your professional background and goals.", sw: "Andika muhtasari mfupi kuhusu uzoefu na malengo yako ya kikazi." } }
    ],
    introPrompt: {
      en: "Great. Now let's create a brief professional summary.\n\n*Why it matters:* This is the first thing employers read to understand your career profile.\n*Time:* ~2 minutes.",
      sw: "Safi. Sasa tuandike muhtasari mfupi wa kitaaluma.\n\n*Kwanini ni muhimu:* Hili ndilo jambo la kwanza ambalo waajiri husoma ili kuelewa wasifu wako.\n*Muda:* ~Dakika 2."
    }
  },
  EXPERIENCE: {
    id: 'EXPERIENCE',
    order: 3,
    required: true,
    isMultiItem: true,
    name: { en: 'Work Experience', sw: 'Uzoefu wa Kazi' },
    fields: [
      { id: 'company', name: { en: 'Company', sw: 'Kampuni' }, required: true, prompt: { en: "What is the name of the company where you worked?", sw: "Ni kampuni gani uliyofanya kazi?" } },
      { id: 'jobTitle', name: { en: 'Job Title', sw: 'Cheo' }, required: true, prompt: { en: "What was your job title?", sw: "Ulikuwa na cheo gani?" } },
      { id: 'startYear', name: { en: 'Start Year', sw: 'Mwaka wa Kuanza' }, required: true, prompt: { en: "In which year did you start?", sw: "Ulianza mwaka gani?" } },
      { id: 'endYear', name: { en: 'End Year', sw: 'Mwaka wa Kumaliza' }, required: true, prompt: { en: "In which year did you finish? (or type 'Present' if still working)", sw: "Uliishia mwaka gani? (au andika 'Sasa' kama bado unafanya kazi hapo)" } }
    ],
    introPrompt: {
      en: "Let's talk about your work experience.\n\n*Why it matters:* Shows employers what you have accomplished practically.\n*Time:* ~3 minutes.",
      sw: "Tuzungumzie uzoefu wako wa kazi.\n\n*Kwanini ni muhimu:* Inawaonyesha waajiri ulichowahi kufanya kwa vitendo.\n*Muda:* ~Dakika 3."
    }
  },
  EDUCATION: {
    id: 'EDUCATION',
    order: 4,
    required: true,
    isMultiItem: true,
    name: { en: 'Education', sw: 'Elimu' },
    fields: [
      { id: 'institution', name: { en: 'Institution', sw: 'Chuo/Shule' }, required: true, prompt: { en: "What is the name of the school or university?", sw: "Jina la shule au chuo ulichosoma?" } },
      { id: 'qualification', name: { en: 'Qualification', sw: 'Aina ya Cheti' }, required: true, prompt: { en: "What qualification did you get? (e.g., Bachelor, Master, Diploma)", sw: "Ulipata cheti gani? (mf. Shahada, Stashahada)" } },
      { id: 'field', name: { en: 'Field of Study', sw: 'Fani' }, required: true, prompt: { en: "What was your field of study?", sw: "Ulisomea fani gani?" } },
      { id: 'gradYear', name: { en: 'Graduation Year', sw: 'Mwaka wa Kuhitimu' }, required: true, prompt: { en: "What year did you graduate?", sw: "Ulihitimu mwaka gani?" } }
    ],
    introPrompt: {
      en: "Let's move on to your education.\n\n*Why it matters:* Highlights your academic background and foundational knowledge.\n*Time:* ~2 minutes.",
      sw: "Tuendelee na elimu yako.\n\n*Kwanini ni muhimu:* Inaonyesha kiwango chako cha elimu na msingi wa maarifa.\n*Muda:* ~Dakika 2."
    }
  },
  SKILLS: {
    id: 'SKILLS',
    order: 5,
    required: true,
    isMultiItem: false,
    name: { en: 'Skills', sw: 'Ujuzi' },
    fields: [
      { id: 'skills', name: { en: 'Skills', sw: 'Ujuzi' }, required: true, prompt: { en: "List your top professional skills, separated by commas.", sw: "Orodhesha ujuzi wako wa kikazi (Tenganisha kwa koma)." } }
    ],
    introPrompt: {
      en: "Next, we will add your skills.\n\n*Why it matters:* Quick keywords employers look for to match you with a job.\n*Time:* ~1 minute.",
      sw: "Sasa tutaongeza ujuzi wako.\n\n*Kwanini ni muhimu:* Maneno muhimu ambayo waajiri wanayatafuta ili kulinganisha na kazi.\n*Muda:* ~Dakika 1."
    }
  },
  LANGUAGES: {
    id: 'LANGUAGES',
    order: 6,
    required: true,
    isMultiItem: true,
    name: { en: 'Languages', sw: 'Lugha' },
    fields: [
      { id: 'languageName', name: { en: 'Language', sw: 'Lugha' }, required: true, prompt: { en: "Which language do you speak?", sw: "Unazungumza lugha gani?" } },
      { id: 'languageLevel', name: { en: 'Level', sw: 'Kiwango' }, required: true, prompt: { en: "What is your proficiency level? (e.g., Fluent, Basic, Native)", sw: "Kiwango chako cha ufasaha ni kipi? (mf. Fasaha, Wastani)" } }
    ],
    introPrompt: {
      en: "Let's add languages you speak.\n\n*Why it matters:* Communication is key in most workplaces.\n*Time:* ~1 minute.",
      sw: "Tuongeze lugha unazozungumza.\n\n*Kwanini ni muhimu:* Mawasiliano ni muhimu sana katika sehemu nyingi za kazi.\n*Muda:* ~Dakika 1."
    }
  },
  PROJECTS: {
    id: 'PROJECTS',
    order: 7,
    required: false,
    isMultiItem: true,
    name: { en: 'Projects', sw: 'Miradi' },
    fields: [
      { id: 'projectName', name: { en: 'Project Name', sw: 'Jina la Mradi' }, required: true, prompt: { en: "What is the project name?", sw: "Jina la mradi ni nini?" } },
      { id: 'projectDescription', name: { en: 'Description', sw: 'Maelezo' }, required: true, prompt: { en: "Briefly describe the project.", sw: "Elezea mradi kwa ufupi." } }
    ],
    introPrompt: {
      en: "Would you like to add any personal or professional projects? (You can skip this)\n\n*Why it matters:* Shows proactive learning and applied skills.\n*Time:* ~2 minutes.",
      sw: "Je, ungependa kuongeza mradi wowote uliowahi kufanya? (Unaweza kuruka)\n\n*Kwanini ni muhimu:* Inaonyesha kujifunza kwa vitendo na ujuzi wako.\n*Muda:* ~Dakika 2."
    }
  },
  CERTIFICATIONS: {
    id: 'CERTIFICATIONS',
    order: 8,
    required: false,
    isMultiItem: true,
    name: { en: 'Certifications', sw: 'Vyeti' },
    fields: [
      { id: 'certName', name: { en: 'Certification Name', sw: 'Jina la Cheti' }, required: true, prompt: { en: "What is the name of the certification?", sw: "Jina la cheti ni nini?" } },
      { id: 'certYear', name: { en: 'Year', sw: 'Mwaka' }, required: true, prompt: { en: "What year did you get it?", sw: "Ulikipata mwaka gani?" } }
    ],
    introPrompt: {
      en: "Do you have any specific certifications? (You can skip this)\n\n*Why it matters:* Proves specialized knowledge or training.\n*Time:* ~1 minute.",
      sw: "Je, una vyeti vyovyote vya ziada vya kitaaluma? (Unaweza kuruka)\n\n*Kwanini ni muhimu:* Inathibitisha mafunzo maalum au ujuzi zaidi.\n*Muda:* ~Dakika 1."
    }
  },
  HOBBIES: {
    id: 'HOBBIES',
    order: 9,
    required: false,
    isMultiItem: false,
    name: { en: 'Hobbies', sw: 'Hobies/Mambo unayopenda' },
    fields: [
      { id: 'hobbies', name: { en: 'Hobbies', sw: 'Hobies' }, required: true, prompt: { en: "What are your hobbies or interests?", sw: "Una mambo gani unayopenda kufanya nje ya kazi?" } }
    ],
    introPrompt: {
      en: "Any hobbies or interests you'd like to share? (You can skip this)\n\n*Why it matters:* Gives a sense of your personality and cultural fit.\n*Time:* ~1 minute.",
      sw: "Je, una mambo unayopenda kufanya nje ya kazi? (Unaweza kuruka)\n\n*Kwanini ni muhimu:* Hutoa picha ya utu wako na utamaduni wako.\n*Muda:* ~Dakika 1."
    }
  },
  REFERENCES: {
    id: 'REFERENCES',
    order: 10,
    required: true,
    isMultiItem: true,
    name: { en: 'References', sw: 'Wadhamini' },
    fields: [
      { id: 'refName', name: { en: 'Name', sw: 'Jina' }, required: true, prompt: { en: "What is the reference's name?", sw: "Jina la mdhamini ni nani?" } },
      { id: 'refCompany', name: { en: 'Company', sw: 'Kampuni' }, required: true, prompt: { en: "Where do they work?", sw: "Anafanya kazi wapi?" } },
      { id: 'refPhone', name: { en: 'Phone', sw: 'Simu' }, required: true, prompt: { en: "What is their phone number?", sw: "Namba yake ya simu ni ipi?" } }
    ],
    introPrompt: {
      en: "Finally, let's add some references.\n\n*Why it matters:* Employers need professional contacts to verify your background.\n*Time:* ~2 minutes.",
      sw: "Mwisho, tuongeze wadhamini.\n\n*Kwanini ni muhimu:* Waajiri wanahitaji watu wa kuweza kuthibitisha wasifu wako.\n*Muda:* ~Dakika 2."
    }
  },
  REVIEW: {
    id: 'REVIEW',
    order: 11,
    required: true,
    isMultiItem: false,
    name: { en: 'Review', sw: 'Uhakiki' },
    fields: [],
    introPrompt: {
      en: "Everything is set! Let's review your CV.",
      sw: "Kila kitu kipo tayari! Tuhakiki wasifu wako."
    }
  }
};

export const ORDERED_SECTIONS = Object.values(SECTION_REGISTRY).sort((a, b) => a.order - b.order);
