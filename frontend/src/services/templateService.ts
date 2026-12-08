export type TemplateChannel = 'whatsapp' | 'email' | 'sms';

export interface CommunicationTemplate {
  id: string;
  title: string;
  description: string;
  channel: TemplateChannel;
  subject?: string; // Relevant for email
  body: string;
  isDefault: boolean;
  isCustom?: boolean;
  updatedAt: string;
}

export interface TemplateVariables {
  candidate_name?: string;
  drive_title?: string;
  candidate_url?: string;
  expiry_date?: string;
  company_name?: string;
  helpline_contact?: string;
}

export const TEMPLATE_VARIABLES_CONFIG = [
  { key: '{{candidate_name}}', label: 'Candidate Name', sample: 'Rahul Sharma', description: 'Full legal name or greeting name' },
  { key: '{{drive_title}}', label: 'Drive / Role Title', sample: 'Delhi Warehouse Walk-in Drive', description: 'Recruitment campaign or position title' },
  { key: '{{candidate_url}}', label: 'Application Portal URL', sample: 'https://onboarding.hktpl.com/apply/demo-sec-9482', description: 'Unique secure intake link' },
  { key: '{{company_name}}', label: 'Company / Team Name', sample: 'Apex Logistics & Services', description: 'Organization or recruitment agency name' },
  { key: '{{expiry_date}}', label: 'Expiry Date', sample: '15 Oct 2026', description: 'Link validity deadline or drive event date' },
  { key: '{{helpline_contact}}', label: 'Helpline Contact', sample: '+91 98765 43210', description: 'Recruiter phone number or HR support desk' },
];

export const DEFAULT_TEMPLATES: CommunicationTemplate[] = [
  {
    id: 'wa-standard-invite',
    title: 'Standard WhatsApp Invitation',
    description: 'Default onboarding message sent to candidates upon link creation.',
    channel: 'whatsapp',
    body: `Hello {{candidate_name}},

You have been invited to complete your employee onboarding for {{drive_title}}.

Please click the link below to complete your verification and details in 5 minutes:
{{candidate_url}}

Requirements:
• Mobile with front camera for selfie verification
• PAN card details (if available)
• Bank account number for payroll

Thank you,
{{company_name}}`,
    isDefault: true,
    isCustom: false,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'email-standard-invite',
    title: 'Official Email Onboarding Invitation',
    description: 'Formal corporate announcement with full instructions and audio help guidance.',
    channel: 'email',
    subject: 'Official Employee Intake & Onboarding — {{drive_title}}',
    body: `Dear {{candidate_name}},

Welcome to {{company_name}}! We are pleased to initiate your official employee intake process for {{drive_title}}.

Please access your secure onboarding portal by clicking the link below:
{{candidate_url}}

Important Instructions:
1. Mobile-friendly: This intake form can be easily completed from your smartphone or computer.
2. Regional Audio Guidance: Voice assistance is available in 8 Indian regional languages.
3. Preparation: Keep your Aadhaar/Govt ID number, bank details, and front camera ready for live photo verification.
4. Validity: Please complete this submission prior to {{expiry_date}}.

If you require any assistance or experience technical issues, our team is available at {{helpline_contact}}.

Warm regards,
Human Resources & Recruitment Operations
{{company_name}}`,
    isDefault: true,
    isCustom: false,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sms-fast-track',
    title: 'Quick SMS Notification',
    description: 'Short SMS notice designed for immediate candidate notification.',
    channel: 'sms',
    body: `Hello {{candidate_name}}, please complete your employee registration for {{drive_title}} here: {{candidate_url}} - {{company_name}}`,
    isDefault: true,
    isCustom: false,
    updatedAt: new Date().toISOString(),
  },
];

const STORAGE_KEY = 'employee_intake_communication_templates';
const LEGACY_WA_KEY = 'employee_intake_whatsapp_template';
const LEGACY_EMAIL_SUB_KEY = 'employee_intake_email_subject';
const LEGACY_EMAIL_BODY_KEY = 'employee_intake_email_body';

class TemplateService {
  /**
   * Retrieves all templates, migrating from legacy localStorage keys if present.
   */
  getTemplates(): CommunicationTemplate[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as CommunicationTemplate[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const removedIds = new Set([
            'wa-walkin-urgent',
            'wa-doc-reminder',
            'email-walkin-confirmation',
            'sms-reminder',
          ]);
          const removedTitles = new Set([
            'Urgent Walk-in Drive Notice',
            'Document Completion Reminder',
            'Walk-in Drive Confirmation & Pass',
            'SMS Expiry Reminder',
          ]);
          const filtered = parsed.filter(
            (t) => !removedIds.has(t.id) && !removedTitles.has(t.title)
          );
          if (filtered.length !== parsed.length) {
            this.saveAll(filtered);
          }
          return filtered;
        }
      }

      // Check legacy keys from SettingsPage
      const legacyWa = localStorage.getItem(LEGACY_WA_KEY);
      const legacySub = localStorage.getItem(LEGACY_EMAIL_SUB_KEY);
      const legacyBody = localStorage.getItem(LEGACY_EMAIL_BODY_KEY);

      if (legacyWa || legacySub || legacyBody) {
        const initialized = DEFAULT_TEMPLATES.map((tmpl) => {
          if (tmpl.id === 'wa-standard-invite' && legacyWa) {
            return { ...tmpl, body: legacyWa };
          }
          if (tmpl.id === 'email-standard-invite') {
            return {
              ...tmpl,
              subject: legacySub || tmpl.subject,
              body: legacyBody || tmpl.body,
            };
          }
          return tmpl;
        });
        this.saveAll(initialized);
        return initialized;
      }
    } catch (e) {
      console.warn('Failed to read templates from storage, using defaults', e);
    }

    return DEFAULT_TEMPLATES;
  }

  /**
   * Persist full template list to localStorage
   */
  saveAll(templates: CommunicationTemplate[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));

      // Sync active defaults with legacy keys for backwards compatibility with SettingsPage and ShareModal
      const defWa = templates.find((t) => t.channel === 'whatsapp' && t.isDefault);
      if (defWa) {
        localStorage.setItem(LEGACY_WA_KEY, defWa.body);
      }
      const defEmail = templates.find((t) => t.channel === 'email' && t.isDefault);
      if (defEmail) {
        if (defEmail.subject) localStorage.setItem(LEGACY_EMAIL_SUB_KEY, defEmail.subject);
        localStorage.setItem(LEGACY_EMAIL_BODY_KEY, defEmail.body);
      }
    } catch (e) {
      console.error('Failed to save templates to storage', e);
    }
  }

  /**
   * Find a single template by ID
   */
  getTemplateById(id: string): CommunicationTemplate | undefined {
    return this.getTemplates().find((t) => t.id === id);
  }

  /**
   * Get the active default template for a channel (whatsapp, email, sms)
   */
  getDefaultTemplate(channel: TemplateChannel): CommunicationTemplate {
    const list = this.getTemplates().filter((t) => t.channel === channel);
    const def = list.find((t) => t.isDefault);
    return def || list[0] || DEFAULT_TEMPLATES.find((t) => t.channel === channel)!;
  }

  /**
   * Upsert a template (add or update)
   */
  saveTemplate(template: CommunicationTemplate): CommunicationTemplate[] {
    const list = this.getTemplates();
    const existingIndex = list.findIndex((t) => t.id === template.id);

    let updatedList: CommunicationTemplate[];
    const updatedTemplate = { ...template, updatedAt: new Date().toISOString() };

    if (existingIndex >= 0) {
      // If marked as default, unset other defaults in the same channel
      if (updatedTemplate.isDefault) {
        updatedList = list.map((t) =>
          t.channel === updatedTemplate.channel
            ? { ...t, isDefault: t.id === updatedTemplate.id }
            : t
        );
        updatedList[existingIndex] = updatedTemplate;
      } else {
        updatedList = [...list];
        updatedList[existingIndex] = updatedTemplate;
      }
    } else {
      if (updatedTemplate.isDefault) {
        updatedList = list.map((t) =>
          t.channel === updatedTemplate.channel ? { ...t, isDefault: false } : t
        );
        updatedList.push(updatedTemplate);
      } else {
        updatedList = [...list, updatedTemplate];
      }
    }

    this.saveAll(updatedList);
    return updatedList;
  }

  /**
   * Set a specific template as default for its channel
   */
  setDefaultTemplate(id: string): CommunicationTemplate[] {
    const list = this.getTemplates();
    const target = list.find((t) => t.id === id);
    if (!target) return list;

    const updatedList = list.map((t) => {
      if (t.channel === target.channel) {
        return { ...t, isDefault: t.id === id };
      }
      return t;
    });

    this.saveAll(updatedList);
    return updatedList;
  }

  /**
   * Duplicate an existing template
   */
  duplicateTemplate(id: string): CommunicationTemplate[] {
    const list = this.getTemplates();
    const target = list.find((t) => t.id === id);
    if (!target) return list;

    const newId = `custom-${target.channel}-${Date.now().toString(36)}`;
    const cloned: CommunicationTemplate = {
      ...target,
      id: newId,
      title: `${target.title} (Copy)`,
      isDefault: false,
      isCustom: true,
      updatedAt: new Date().toISOString(),
    };

    const updatedList = [...list, cloned];
    this.saveAll(updatedList);
    return updatedList;
  }

  /**
   * Delete a custom template
   */
  deleteTemplate(id: string): CommunicationTemplate[] {
    const list = this.getTemplates();
    const target = list.find((t) => t.id === id);
    if (!target || !target.isCustom) return list; // Preserve system presets

    const updatedList = list.filter((t) => t.id !== id);

    // If deleted template was default, make the first template of that channel the new default
    if (target.isDefault) {
      const firstOfChannel = updatedList.find((t) => t.channel === target.channel);
      if (firstOfChannel) {
        firstOfChannel.isDefault = true;
      }
    }

    this.saveAll(updatedList);
    return updatedList;
  }

  /**
   * Reset all templates to factory defaults
   */
  resetToDefaults(): CommunicationTemplate[] {
    const defaults = DEFAULT_TEMPLATES.map((t) => ({ ...t, updatedAt: new Date().toISOString() }));
    this.saveAll(defaults);
    return defaults;
  }

  /**
   * Render dynamic variables into a text template
   */
  renderText(text: string, variables: TemplateVariables): string {
    if (!text) return '';
    let rendered = text;

    const fallbackValues: Record<string, string> = {
      candidate_name: variables.candidate_name || 'Rahul Sharma',
      drive_title: variables.drive_title || 'Delhi Warehouse Walk-in Drive',
      candidate_url: variables.candidate_url || 'https://onboarding.hktpl.com/apply/demo-sec-9482',
      expiry_date: variables.expiry_date || '15 Oct 2026',
      company_name: variables.company_name || 'Apex Logistics & Services',
      helpline_contact: variables.helpline_contact || '+91 98765 43210',
    };

    Object.entries(fallbackValues).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      rendered = rendered.replace(regex, value);
    });

    return rendered;
  }
}

export const templateService = new TemplateService();
