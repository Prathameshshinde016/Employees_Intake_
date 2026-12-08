import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Mail,
  Smartphone,
  Plus,
  RotateCcw,
  Check,
  Trash2,
  Layers,
} from 'lucide-react';
import {
  templateService,
  CommunicationTemplate,
  TemplateChannel,
} from '@/services/templateService';
import {
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Modal,
} from '@/components/ui';

const EXCLUDED_TEMPLATE_IDS = new Set([
  'wa-walkin-urgent',
  'wa-doc-reminder',
  'email-walkin-confirmation',
  'sms-reminder',
]);

const EXCLUDED_TEMPLATE_TITLES = new Set([
  'Urgent Walk-in Drive Notice',
  'Document Completion Reminder',
  'Walk-in Drive Confirmation & Pass',
  'SMS Expiry Reminder',
]);

const isAllowedTemplate = (t: CommunicationTemplate) =>
  !EXCLUDED_TEMPLATE_IDS.has(t.id) && !EXCLUDED_TEMPLATE_TITLES.has(t.title);

export const TemplatesPage: React.FC = () => {
  // Core template collection
  const [templates, setTemplates] = useState<CommunicationTemplate[]>(() =>
    templateService.getTemplates().filter(isAllowedTemplate)
  );

  // Active channel filter tab
  const [channelFilter, setChannelFilter] = useState<'all' | TemplateChannel>('all');

  // Currently selected template for editing
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
    const list = templateService.getTemplates().filter(isAllowedTemplate);
    return list[0]?.id || 'wa-standard-invite';
  });

  // Current working copy of the template in editor
  const [editingTemplate, setEditingTemplate] = useState<CommunicationTemplate | null>(null);

  // Feedback states
  const [saveFeedback, setSaveFeedback] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Create Modal Form state
  const [newTitle, setNewTitle] = useState('');
  const [newChannel, setNewChannel] = useState<TemplateChannel>('whatsapp');
  const [newDescription, setNewDescription] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newBody, setNewBody] = useState('');

  // Textarea reference for editor
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync editingTemplate when selectedTemplateId changes or templates refresh
  useEffect(() => {
    const valid = templates.filter(isAllowedTemplate);
    const current = valid.find((t) => t.id === selectedTemplateId) || valid[0];
    if (current) {
      if (current.id !== selectedTemplateId) {
        setSelectedTemplateId(current.id);
      }
      setEditingTemplate({ ...current });
    }
  }, [selectedTemplateId, templates]);

  // Auto-expand textarea height to fit content completely without internal scrolling
  useEffect(() => {
    const adjustTextareaHeight = () => {
      const textarea = bodyTextareaRef.current;
      if (textarea) {
        textarea.style.height = 'auto';
        const nextHeight = Math.max(textarea.scrollHeight + 6, 260);
        textarea.style.height = `${nextHeight}px`;
      }
    };

    const frameId = requestAnimationFrame(adjustTextareaHeight);
    window.addEventListener('resize', adjustTextareaHeight);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', adjustTextareaHeight);
    };
  }, [editingTemplate?.id, editingTemplate?.body, selectedTemplateId]);

  const handleBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!editingTemplate) return;
    const value = e.target.value;
    setEditingTemplate({ ...editingTemplate, body: value });
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.max(e.target.scrollHeight + 6, 260)}px`;
  };

  // Filtered template tabs
  const filteredTemplates = useMemo(() => {
    const valid = templates.filter(isAllowedTemplate);
    if (channelFilter === 'all') return valid;
    return valid.filter((t) => t.channel === channelFilter);
  }, [templates, channelFilter]);

  // Statistics
  const stats = useMemo(() => {
    const valid = templates.filter(isAllowedTemplate);
    return {
      total: valid.length,
      whatsapp: valid.filter((t) => t.channel === 'whatsapp').length,
      email: valid.filter((t) => t.channel === 'email').length,
      sms: valid.filter((t) => t.channel === 'sms').length,
    };
  }, [templates]);

  // Handle saving current changes to storage
  const handleSaveCurrent = () => {
    if (!editingTemplate) return;
    const updated = templateService.saveTemplate(editingTemplate).filter(isAllowedTemplate);
    setTemplates(updated);
    setSaveFeedback(true);
    setTimeout(() => setSaveFeedback(false), 2000);
  };

  // Delete current custom template
  const handleDeleteConfirm = () => {
    if (!editingTemplate) return;
    const updated = templateService.deleteTemplate(editingTemplate.id).filter(isAllowedTemplate);
    setTemplates(updated);
    setSelectedTemplateId(updated[0]?.id || '');
    setDeleteConfirmOpen(false);
  };

  // Reset all to factory defaults
  const handleResetAll = () => {
    const defaults = templateService.resetToDefaults().filter(isAllowedTemplate);
    setTemplates(defaults);
    setSelectedTemplateId(defaults[0]?.id || 'wa-standard-invite');
    setResetConfirmOpen(false);
  };

  // Create new custom template submit
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newTemplate: CommunicationTemplate = {
      id: `custom-${newChannel}-${Date.now().toString(36)}`,
      title: newTitle.trim(),
      description: newDescription.trim() || 'Custom communication template',
      channel: newChannel,
      subject: newChannel === 'email' ? newSubject.trim() || 'Employee Intake Notification' : undefined,
      body:
        newBody.trim() ||
        (newChannel === 'sms'
          ? 'Hello {{candidate_name}}, please complete your registration: {{candidate_url}} - {{company_name}}'
          : `Hello {{candidate_name}},\n\nPlease complete your registration for {{drive_title}}:\n{{candidate_url}}\n\nThank you,\n{{company_name}}`),
      isDefault: false,
      isCustom: true,
      updatedAt: new Date().toISOString(),
    };

    const updated = templateService.saveTemplate(newTemplate).filter(isAllowedTemplate);
    setTemplates(updated);
    setSelectedTemplateId(newTemplate.id);
    setCreateModalOpen(false);
    // Reset form
    setNewTitle('');
    setNewDescription('');
    setNewSubject('');
    setNewBody('');
  };

  return (
    <div className="w-full max-w-full min-w-0 px-3 sm:px-5 lg:px-6 py-4 sm:py-5 space-y-5">
      {/* 1. TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 border border-indigo-200 shrink-0">
              <MessageSquare className="h-3 w-3 text-indigo-600" />
              Recruiter Outreach
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-semibold text-slate-500">Communication Studio</span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1 break-words">
            Communication Templates
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl leading-relaxed break-words">
            Standardize recruitment outreach across WhatsApp, Email, and SMS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            icon={<RotateCcw className="h-4 w-4 shrink-0" />}
            onClick={() => setResetConfirmOpen(true)}
            title="Reset all templates to system defaults"
            id="btn-reset-templates"
            className="h-auto min-h-[40px] px-4 sm:px-5 py-2.5 rounded-[10px] gap-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center shadow-2xs hover:shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap"
          >
            Reset Defaults
          </Button>

          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4 shrink-0" />}
            onClick={() => {
              setNewChannel(channelFilter === 'all' ? 'whatsapp' : channelFilter);
              setCreateModalOpen(true);
            }}
            id="btn-create-template"
            className="h-auto min-h-[40px] px-4 sm:px-5 py-2.5 rounded-[10px] gap-2 text-xs sm:text-sm font-bold inline-flex items-center justify-center shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap"
          >
            New Template
          </Button>
        </div>
      </div>

      {/* 2. CHANNEL STATS & TABS */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200 shadow-2xs w-full max-w-full min-w-0">
        <button
          type="button"
          id="tab-channel-all"
          onClick={() => setChannelFilter('all')}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            channelFilter === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>All Templates</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
            channelFilter === 'all' ? 'bg-slate-700 text-slate-100' : 'bg-slate-200 text-slate-700'
          }`}>
            {stats.total}
          </span>
        </button>

        <button
          type="button"
          id="tab-channel-whatsapp"
          onClick={() => setChannelFilter('whatsapp')}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            channelFilter === 'whatsapp'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
          <span>WhatsApp</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
            channelFilter === 'whatsapp' ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700'
          }`}>
            {stats.whatsapp}
          </span>
        </button>

        <button
          type="button"
          id="tab-channel-email"
          onClick={() => setChannelFilter('email')}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            channelFilter === 'email'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
          }`}
        >
          <Mail className="h-3.5 w-3.5 text-blue-500" />
          <span>Email</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
            channelFilter === 'email' ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'
          }`}>
            {stats.email}
          </span>
        </button>

        <button
          type="button"
          id="tab-channel-sms"
          onClick={() => setChannelFilter('sms')}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            channelFilter === 'sms'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-amber-50 hover:text-amber-700'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5 text-amber-500" />
          <span>SMS / Direct</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
            channelFilter === 'sms' ? 'bg-amber-700 text-white' : 'bg-slate-200 text-slate-700'
          }`}>
            {stats.sms}
          </span>
        </button>
      </div>

      {/* 3. TEMPLATE PICKER & EXPANDED EDITOR */}
      <div className="w-full max-w-full min-w-0 space-y-4">
        {/* Template Quick Switcher Cards */}
        <div className="flex flex-wrap items-center gap-2.5 w-full max-w-full min-w-0">
          {filteredTemplates.map((item) => {
            const isSelected = item.id === selectedTemplateId;
            return (
              <button
                key={item.id}
                id={`btn-select-template-${item.id}`}
                onClick={() => setSelectedTemplateId(item.id)}
                type="button"
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer max-w-full ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 shadow-xs ring-1 ring-indigo-600/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="shrink-0">
                  {item.channel === 'whatsapp' && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                      <MessageSquare className="h-3.5 w-3.5" />
                    </span>
                  )}
                  {item.channel === 'email' && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                      <Mail className="h-3.5 w-3.5" />
                    </span>
                  )}
                  {item.channel === 'sms' && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                      <Smartphone className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-bold break-words line-clamp-1 sm:line-clamp-none">
                    {item.title}
                  </div>
                  {item.isCustom && (
                    <div className="text-[10px] text-purple-600 font-semibold mt-0.5">
                      Custom
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Template Editor Card (Expanded to full width) */}
        {editingTemplate && (
          <Card className="border-slate-200 shadow-xs w-full max-w-full min-w-0 overflow-hidden">
            <CardHeader className="p-4 sm:p-5 border-b border-slate-100 min-w-0">
              <div className="flex items-start justify-between gap-3 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                        editingTemplate.channel === 'whatsapp'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : editingTemplate.channel === 'email'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {editingTemplate.channel === 'whatsapp' && <MessageSquare className="h-3 w-3" />}
                      {editingTemplate.channel === 'email' && <Mail className="h-3 w-3" />}
                      {editingTemplate.channel === 'sms' && <Smartphone className="h-3 w-3" />}
                      {editingTemplate.channel.toUpperCase()}
                    </span>

                    {editingTemplate.isCustom && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                        Custom Template
                      </span>
                    )}
                  </div>

                  <CardTitle className="text-base sm:text-lg break-words">
                    Edit {editingTemplate.title}
                  </CardTitle>
                  <CardDescription className="break-words">
                    {editingTemplate.description}
                  </CardDescription>
                </div>

                {editingTemplate.isCustom && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      id="btn-delete-template"
                      onClick={() => setDeleteConfirmOpen(true)}
                      title="Delete custom template"
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 p-4 sm:p-5 min-w-0">
              {/* Title & Channel Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 min-w-0">
                <div className="sm:col-span-2 min-w-0">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Template Title
                  </label>
                  <Input
                    id="input-template-title"
                    value={editingTemplate.title}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, title: e.target.value })
                    }
                    placeholder="e.g. Standard WhatsApp Invitation"
                    className="w-full max-w-full"
                  />
                </div>

                <div className="min-w-0">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Channel
                  </label>
                  <select
                    id="select-template-channel"
                    value={editingTemplate.channel}
                    onChange={(e) =>
                      setEditingTemplate({
                        ...editingTemplate,
                        channel: e.target.value as TemplateChannel,
                      })
                    }
                    className="w-full max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 shadow-2xs focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                    <option value="sms">SMS / Direct</option>
                  </select>
                </div>
              </div>

              {/* Email Subject Line (If Email) */}
              {editingTemplate.channel === 'email' && (
                <div className="min-w-0">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email Subject Line
                  </label>
                  <Input
                    id="input-email-subject"
                    value={editingTemplate.subject || ''}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, subject: e.target.value })
                    }
                    placeholder="e.g. Employee Intake Portal — {{drive_title}}"
                    className="w-full max-w-full"
                  />
                </div>
              )}

              {/* Body Textarea */}
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Message Body Content
                  </label>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                    <span>{editingTemplate.body.length} chars</span>
                    <span>{editingTemplate.body.trim().split(/\s+/).filter(Boolean).length} words</span>
                    {editingTemplate.channel === 'sms' && (
                      <span className="text-amber-700 font-bold">
                        {Math.ceil(editingTemplate.body.length / 160) || 1} SMS segment(s)
                      </span>
                    )}
                  </div>
                </div>

                <textarea
                  ref={bodyTextareaRef}
                  id="textarea-template-body"
                  value={editingTemplate.body}
                  onChange={handleBodyChange}
                  className="w-full max-w-full box-border min-h-[260px] resize-y rounded-xl border border-slate-300 bg-white px-3.5 sm:px-4 py-3 sm:py-3.5 font-sans text-xs sm:text-sm leading-relaxed text-slate-900 shadow-2xs focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 overflow-y-auto custom-scrollbar [scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,0.35)_transparent] break-words whitespace-pre-wrap transition-[height] duration-75"
                  placeholder="Enter your message template text..."
                />
              </div>

              {/* Bottom Action Bar */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3 min-w-0">
                {saveFeedback && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 animate-in fade-in">
                    <Check className="h-3.5 w-3.5" />
                    Saved to storage!
                  </span>
                )}

                <Button
                  type="button"
                  variant="primary"
                  icon={<Check className="h-4 w-4 shrink-0" />}
                  onClick={handleSaveCurrent}
                  id="btn-save-template"
                  className="h-auto min-h-[40px] px-5 sm:px-6 py-2.5 rounded-[10px] gap-2 text-xs sm:text-sm font-bold inline-flex items-center justify-center shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 ease-out whitespace-nowrap"
                >
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ======================================================== */}
      {/* 4. CREATE NEW TEMPLATE MODAL                             */}
      {/* ======================================================== */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create New Custom Template"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Template Title *
            </label>
            <Input
              id="input-create-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Evening Shift Driver Invitation"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Channel *
              </label>
              <select
                id="select-create-channel"
                value={newChannel}
                onChange={(e) => setNewChannel(e.target.value as TemplateChannel)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 shadow-2xs focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
                <option value="sms">SMS / Direct</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Description
              </label>
              <Input
                id="input-create-description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Brief internal note"
              />
            </div>
          </div>

          {newChannel === 'email' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Subject Line
              </label>
              <Input
                id="input-create-subject"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="e.g. Employee Intake Portal — {{drive_title}}"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Initial Message Content
            </label>
            <textarea
              id="textarea-create-body"
              rows={5}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Hello {{candidate_name}}, please complete your registration for {{drive_title}}: {{candidate_url}}"
              className="w-full rounded-xl border border-slate-300 bg-white p-3 font-sans text-xs text-slate-900 shadow-2xs focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={<Plus className="h-3.5 w-3.5" />}
              id="btn-submit-create-template"
            >
              Create Template
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* 5. RESET CONFIRMATION MODAL                              */}
      {/* ======================================================== */}
      <Modal
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset All Templates to Factory Defaults?"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            This will restore all WhatsApp, Email, and SMS message templates to their default factory presets. Any custom templates or unsaved edits will be cleared.
          </p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setResetConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="md"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleResetAll}
              id="btn-confirm-reset-all"
            >
              Yes, Reset to Defaults
            </Button>
          </div>
        </div>
      </Modal>

      {/* ======================================================== */}
      {/* 6. DELETE CUSTOM TEMPLATE CONFIRMATION MODAL             */}
      {/* ======================================================== */}
      <Modal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete Custom Template?"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Are you sure you want to permanently delete <strong>{editingTemplate?.title}</strong>? This action cannot be undone.
          </p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="md"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={handleDeleteConfirm}
              id="btn-confirm-delete-template"
            >
              Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TemplatesPage;
