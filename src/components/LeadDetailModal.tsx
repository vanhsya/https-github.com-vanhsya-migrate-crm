import React, { useState, useEffect } from 'react';
import { 
  X, Calendar, CheckSquare, Mail, FileSpreadsheet, FileText, 
  HardDrive, Phone, Clock, Plus, ShieldCheck, CheckCircle, AlertCircle
} from 'lucide-react';
import { Lead } from '../types';
import { 
  createCalendarEvent, createGoogleTask, sendGmailEmail, 
  createSpreadsheet, createGoogleDoc, uploadFileToDrive 
} from '../lib/workspace.ts';
import { collection, getDocs, setDoc, doc, query, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';

interface LeadDetailModalProps {
  lead: Lead;
  accessToken: string;
  authToken: string;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<Lead>) => void;
}

export const LeadDetailModal: React.FC<LeadDetailModalProps> = ({ 
  lead, accessToken, authToken, onClose, onUpdate 
}) => {
  const [activeTab, setActiveTab] = useState<'workspace' | 'calls' | 'eligibility'>('workspace');
  const [callLogs, setCallLogs] = useState<any[]>([]);
  const [newLogNotes, setNewLogNotes] = useState('');
  const [newLogDuration, setNewLogDuration] = useState('120'); // 2 minutes default
  const [logsLoading, setLogsLoading] = useState(false);

  // Status indicators for workspace tasks
  const [taskStatus, setTaskStatus] = useState<{ [key: string]: { state: 'idle' | 'loading' | 'success' | 'error', message?: string, url?: string } }>({
    calendar: { state: 'idle' },
    task: { state: 'idle' },
    gmail: { state: 'idle' },
    sheets: { state: 'idle' },
    docs: { state: 'idle' },
    drive: { state: 'idle' },
  });

  useEffect(() => {
    fetchCallLogs();
  }, [lead.id]);

  const fetchCallLogs = async () => {
    setLogsLoading(true);
    const path = `leads/${lead.id}/call_logs`;
    try {
      const q = query(
        collection(db, 'leads', lead.id, 'call_logs'),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const logs: any[] = [];
      querySnapshot.forEach((doc) => {
        logs.push(doc.data());
      });
      setCallLogs(logs);
    } catch (error) {
      console.error("Failed to fetch logs:", error);
      handleFirestoreError(error, OperationType.GET, path);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleAddCallLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogNotes.trim()) return;

    const logId = 'log_' + Math.random().toString(36).substring(2, 11);
    const createdAt = new Date().toISOString();
    const durationSeconds = parseInt(newLogDuration);

    const newLog = {
      id: logId,
      leadId: lead.id,
      notes: newLogNotes,
      durationSeconds,
      createdAt,
    };

    const path = `leads/${lead.id}/call_logs/${logId}`;
    try {
      await setDoc(doc(db, 'leads', lead.id, 'call_logs', logId), newLog);
      setCallLogs([newLog, ...callLogs]);
      setNewLogNotes('');
      // Increase docStatus slightly on successful call interaction to show live progress
      const nextStatus = Math.min(lead.docStatus + 10, 100);
      onUpdate(lead.id, { docStatus: nextStatus });
    } catch (error) {
      console.error("Failed to create call log:", error);
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  // Google Workspace API execution helpers (with explicit confirmations)
  const triggerCalendarSync = async () => {
    const confirm = window.confirm(`Are you sure you want to schedule a Google Calendar consultation for ${lead.fullName} on ${lead.nextAction}?`);
    if (!confirm) return;

    setTaskStatus(prev => ({ ...prev, calendar: { state: 'loading' } }));
    try {
      await createCalendarEvent(
        accessToken,
        lead.email,
        `Visa Consultation: ${lead.fullName} (${lead.visaCategory})`,
        `Consultation to evaluate eligibility and language status of ${lead.fullName}. IELTS Score: ${lead.ieltsScore}`,
        lead.nextAction
      );
      setTaskStatus(prev => ({ ...prev, calendar: { state: 'success', message: 'Event successfully added to Google Calendar!' } }));
    } catch (error: any) {
      setTaskStatus(prev => ({ ...prev, calendar: { state: 'error', message: error.message } }));
    }
  };

  const triggerTaskSync = async () => {
    const confirm = window.confirm(`Create a high-priority follow-up task in Google Tasks for ${lead.fullName}?`);
    if (!confirm) return;

    setTaskStatus(prev => ({ ...prev, task: { state: 'loading' } }));
    try {
      await createGoogleTask(
        accessToken,
        `Follow up with ${lead.fullName} (${lead.phone})`,
        `Review documents collected. Category: ${lead.visaCategory} Visa. Document percentage: ${lead.docStatus}%`,
        lead.nextAction
      );
      setTaskStatus(prev => ({ ...prev, task: { state: 'success', message: 'Task created successfully!' } }));
    } catch (error: any) {
      setTaskStatus(prev => ({ ...prev, task: { state: 'error', message: error.message } }));
    }
  };

  const triggerGmailWelcome = async () => {
    const confirm = window.confirm(`Send the official "Migration Welcome Pack & Required Document Checklist" email to ${lead.email}?`);
    if (!confirm) return;

    setTaskStatus(prev => ({ ...prev, gmail: { state: 'loading' } }));
    try {
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 20px; color: #333;">
          <h2 style="color: #2563EB;">Welcome to MigratePro</h2>
          <p>Dear <strong>${lead.fullName}</strong>,</p>
          <p>Thank you for choosing MigratePro for your visa application process. Below are your migration roadmap details:</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
            <tr style="background: #F3F4F6;">
              <th style="padding: 10px; border: 1px solid #E5E7EB; text-align: left;">Visa Category</th>
              <td style="padding: 10px; border: 1px solid #E5E7EB;">${lead.visaCategory}</td>
            </tr>
            <tr>
              <th style="padding: 10px; border: 1px solid #E5E7EB; text-align: left;">IELTS/PTE Level</th>
              <td style="padding: 10px; border: 1px solid #E5E7EB;">${lead.ieltsScore}</td>
            </tr>
            <tr style="background: #F3F4F6;">
              <th style="padding: 10px; border: 1px solid #E5E7EB; text-align: left;">Document Status</th>
              <td style="padding: 10px; border: 1px solid #E5E7EB;">${lead.docStatus}% Complete</td>
            </tr>
          </table>
          <p style="margin-top: 20px;">Please compile your remaining passports, bank balances, and test transcripts so we can submit your file before embassy deadlines.</p>
          <p>Best regards,<br/><strong>MigratePro Consultants Team</strong></p>
        </div>
      `;
      await sendGmailEmail(accessToken, lead.email, `Welcome to MigratePro: Your ${lead.visaCategory} Visa Roadmap`, emailHtml);
      setTaskStatus(prev => ({ ...prev, gmail: { state: 'success', message: 'Welcome email successfully sent via Gmail!' } }));
    } catch (error: any) {
      setTaskStatus(prev => ({ ...prev, gmail: { state: 'error', message: error.message } }));
    }
  };

  const triggerExportSheets = async () => {
    const confirm = window.confirm(`Generate a new Google Spreadsheet containing this lead's profile?`);
    if (!confirm) return;

    setTaskStatus(prev => ({ ...prev, sheets: { state: 'loading' } }));
    try {
      const headers = ['Lead ID', 'Full Name', 'Phone', 'Email', 'Category', 'IELTS Score', 'Doc Status (%)', 'Stage', 'Next Follow Up'];
      const rows = [[
        lead.id, lead.fullName, lead.phone, lead.email, lead.visaCategory,
        lead.ieltsScore.toString(), lead.docStatus.toString(), lead.stage, lead.nextAction
      ]];
      const res = await createSpreadsheet(accessToken, `Lead Profile: ${lead.fullName}`, headers, rows);
      setTaskStatus(prev => ({ 
        ...prev, 
        sheets: { 
          state: 'success', 
          message: 'Spreadsheet created successfully!', 
          url: res.spreadsheetUrl 
        } 
      }));
    } catch (error: any) {
      setTaskStatus(prev => ({ ...prev, sheets: { state: 'error', message: error.message } }));
    }
  };

  const triggerDocGeneration = async () => {
    const confirm = window.confirm(`Create a dynamic Google Doc "Visa Intake Roadmap" for ${lead.fullName}?`);
    if (!confirm) return;

    setTaskStatus(prev => ({ ...prev, docs: { state: 'loading' } }));
    try {
      const docContent = `
MIGRATEPRO INTAKE ROADMAP
-------------------------
Lead Reference: ${lead.id}
Client Name: ${lead.fullName}
Visa Target: ${lead.visaCategory}

Language Assessment:
Current IELTS/PTE Score: ${lead.ieltsScore}
Language Proficiency: ${lead.ieltsScore >= 7.0 ? 'Superior (Maximum Points)' : 'Standard (Needs Practice)'}

Application Stages and Benchmarks:
1. Intake (Completed)
2. Eligibility Verification (Current Stage: ${lead.stage})
3. Checklist & Document Collection (${lead.docStatus}% Collected)
4. Official Embassy Submission

Assigned Lead Auditor: Sarah Smith
Next Milestone Action Date: ${lead.nextAction}
      `;
      const res = await createGoogleDoc(accessToken, `Visa Checklist - ${lead.fullName}`, docContent);
      setTaskStatus(prev => ({ 
        ...prev, 
        docs: { 
          state: 'success', 
          message: 'Intake document created in Google Docs!', 
          url: res.docUrl 
        } 
      }));
    } catch (error: any) {
      setTaskStatus(prev => ({ ...prev, docs: { state: 'error', message: error.message } }));
    }
  };

  const triggerDriveUpload = async () => {
    const confirm = window.confirm(`Upload a passport intake verification record file for ${lead.fullName} to Google Drive?`);
    if (!confirm) return;

    setTaskStatus(prev => ({ ...prev, drive: { state: 'loading' } }));
    try {
      const passportRecord = `
PASSPORT DATA MOCK RECORD
=========================
Full Name: ${lead.fullName}
Email: ${lead.email}
Phone: ${lead.phone}
Target Destination Category: ${lead.visaCategory}
Registered on: ${new Date().toLocaleDateString()}
      `;
      const res = await uploadFileToDrive(accessToken, `PassportRecord_${lead.id}.txt`, passportRecord);
      setTaskStatus(prev => ({ 
        ...prev, 
        drive: { 
          state: 'success', 
          message: 'Uploaded to Google Drive successfully!', 
          url: res.driveUrl 
        } 
      }));
    } catch (error: any) {
      setTaskStatus(prev => ({ ...prev, drive: { state: 'error', message: error.message } }));
    }
  };

  const renderStatus = (key: string) => {
    const status = taskStatus[key];
    if (status.state === 'loading') {
      return <span className="text-xs text-blue-500 font-bold animate-pulse">Running automation...</span>;
    }
    if (status.state === 'success') {
      return (
        <div className="mt-1">
          <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" /> Done
          </span>
          {status.url && (
            <a 
              href={status.url} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-xs text-blue-600 underline font-semibold mt-1 block"
            >
              Open Resource ↗
            </a>
          )}
        </div>
      );
    }
    if (status.state === 'error') {
      return <span className="text-xs text-red-500 font-medium block mt-1">Error: {status.message}</span>;
    }
    return null;
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[600px]">
        {/* Left pane: Lead brief profile */}
        <div className="md:w-1/3 bg-slate-900 text-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-6">
              <span className="text-[10px] uppercase font-bold tracking-widest bg-blue-600 text-white px-3 py-1 rounded-full">
                {lead.stage}
              </span>
              <button onClick={onClose} className="md:hidden p-1 bg-slate-800 rounded-full">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            
            <h2 className="text-2xl font-bold tracking-tight mb-1">{lead.fullName}</h2>
            <p className="text-xs font-mono text-slate-400 mb-6">{lead.id}</p>

            <div className="space-y-4">
              <div>
                <p className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Email Address</p>
                <p className="text-sm font-medium">{lead.email}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Phone</p>
                <p className="text-sm font-medium font-mono">{lead.phone}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Visa Target</p>
                <p className="text-sm font-medium">{lead.visaCategory} Visa Category</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Assigned Owner</p>
                <p className="text-sm font-medium">{lead.owner}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 mt-6">
            <div className="flex items-center gap-2 text-xs text-blue-400 font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Workspace & DB Synced</span>
            </div>
          </div>
        </div>

        {/* Right pane: Content tabs */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="border-b border-slate-100 px-6 py-4 flex justify-between items-center bg-slate-50">
            <div className="flex gap-4">
              <button 
                onClick={() => setActiveTab('workspace')}
                className={`pb-1 text-sm font-bold border-b-2 transition-all ${
                  activeTab === 'workspace' ? 'border-blue-600 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Google Automations
              </button>
              <button 
                onClick={() => setActiveTab('calls')}
                className={`pb-1 text-sm font-bold border-b-2 transition-all ${
                  activeTab === 'calls' ? 'border-blue-600 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Call Logs ({callLogs.length})
              </button>
              <button 
                onClick={() => setActiveTab('eligibility')}
                className={`pb-1 text-sm font-bold border-b-2 transition-all ${
                  activeTab === 'eligibility' ? 'border-blue-600 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                IELTS & Points
              </button>
            </div>
            <button onClick={onClose} className="hidden md:block p-2 hover:bg-slate-100 rounded-full transition-colors">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          {/* Tab content wrapper */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'workspace' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">Direct Google Ecosystem integrations</h3>
                  <p className="text-xs text-slate-500">Operate directly on the client's Workspace files and records with secure authentication</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Google Calendar */}
                  <div className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">Google Calendar</h4>
                      </div>
                      <p className="text-[11px] text-slate-400">Schedule consultation event for {lead.nextAction} in Google Calendar.</p>
                    </div>
                    <div className="mt-4">
                      <button 
                        onClick={triggerCalendarSync}
                        className="text-xs bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:text-blue-600 transition-all shadow-sm"
                      >
                        Schedule Sync
                      </button>
                      {renderStatus('calendar')}
                    </div>
                  </div>

                  {/* Google Tasks */}
                  <div className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                          <CheckSquare className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">Google Tasks</h4>
                      </div>
                      <p className="text-[11px] text-slate-400">Add a pending follow-up checklist chore directly to Google Tasks list.</p>
                    </div>
                    <div className="mt-4">
                      <button 
                        onClick={triggerTaskSync}
                        className="text-xs bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:text-emerald-600 transition-all shadow-sm"
                      >
                        Create Task
                      </button>
                      {renderStatus('task')}
                    </div>
                  </div>

                  {/* Gmail Integration */}
                  <div className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-red-50 text-red-600 rounded-lg">
                          <Mail className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">Gmail Welcome Kit</h4>
                      </div>
                      <p className="text-[11px] text-slate-400">Send personalized welcome kit to {lead.email} via connected Gmail inbox.</p>
                    </div>
                    <div className="mt-4">
                      <button 
                        onClick={triggerGmailWelcome}
                        className="text-xs bg-white hover:bg-red-50 border border-slate-200 hover:border-red-300 px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:text-red-600 transition-all shadow-sm"
                      >
                        Send Welcome Email
                      </button>
                      {renderStatus('gmail')}
                    </div>
                  </div>

                  {/* Google Sheets */}
                  <div className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-green-50 text-green-600 rounded-lg">
                          <FileSpreadsheet className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">Google Sheets Export</h4>
                      </div>
                      <p className="text-[11px] text-slate-400">Export this lead's CRM parameters into a fresh Google Spreadsheet file.</p>
                    </div>
                    <div className="mt-4">
                      <button 
                        onClick={triggerExportSheets}
                        className="text-xs bg-white hover:bg-green-50 border border-slate-200 hover:border-green-300 px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:text-green-600 transition-all shadow-sm"
                      >
                        Create Spreadsheet
                      </button>
                      {renderStatus('sheets')}
                    </div>
                  </div>

                  {/* Google Docs */}
                  <div className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                          <FileText className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">Google Docs Intake</h4>
                      </div>
                      <p className="text-[11px] text-slate-400">Generate a custom "Visa Roadmap" draft document for application records.</p>
                    </div>
                    <div className="mt-4">
                      <button 
                        onClick={triggerDocGeneration}
                        className="text-xs bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:text-indigo-600 transition-all shadow-sm"
                      >
                        Generate Doc
                      </button>
                      {renderStatus('docs')}
                    </div>
                  </div>

                  {/* Google Drive */}
                  <div className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-purple-50 text-purple-600 rounded-lg">
                          <HardDrive className="w-4 h-4" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">Google Drive Upload</h4>
                      </div>
                      <p className="text-[11px] text-slate-400">Upload passport registration confirmation file directly to Google Drive storage.</p>
                    </div>
                    <div className="mt-4">
                      <button 
                        onClick={triggerDriveUpload}
                        className="text-xs bg-white hover:bg-purple-50 border border-slate-200 hover:border-purple-300 px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:text-purple-600 transition-all shadow-sm"
                      >
                        Upload Check
                      </button>
                      {renderStatus('drive')}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'calls' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">CRM Call Interaction logs</h3>
                  <p className="text-xs text-slate-500">Every interaction gets recorded directly in the Cloud SQL database pool</p>
                </div>

                <form onSubmit={handleAddCallLog} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
                  <div className="flex gap-4">
                    <div className="flex-1 space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Interaction Notes</label>
                      <input 
                        required
                        type="text" 
                        placeholder="e.g. Client agreed to send transcripts tomorrow." 
                        className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-none"
                        value={newLogNotes}
                        onChange={e => setNewLogNotes(e.target.value)}
                      />
                    </div>
                    <div className="w-32 space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Duration (Sec)</label>
                      <select 
                        className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-sm focus:outline-none"
                        value={newLogDuration}
                        onChange={e => setNewLogDuration(e.target.value)}
                      >
                        <option value="30">30 sec</option>
                        <option value="60">1 min</option>
                        <option value="120">2 min</option>
                        <option value="300">5 min</option>
                        <option value="600">10 min</option>
                      </select>
                    </div>
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Save Call Entry
                  </button>
                </form>

                {logsLoading ? (
                  <p className="text-center text-xs text-slate-400">Loading call logs...</p>
                ) : (
                  <div className="space-y-3">
                    {callLogs.map((log) => (
                      <div key={log.id} className="p-4 rounded-2xl border border-slate-100 bg-white shadow-sm flex justify-between items-start">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-slate-800">{log.notes}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Duration: {log.durationSeconds}s</span>
                            <span>•</span>
                            <span>{new Date(log.createdAt).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {callLogs.length === 0 && (
                      <p className="text-center text-xs text-slate-400 py-6">No call interaction records registered yet.</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'eligibility' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">Visa Eligibility Points Assessment</h3>
                  <p className="text-xs text-slate-500">Calculate CRS / Migration suitability scores in real-time</p>
                </div>

                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 space-y-4">
                  <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">IELTS Language Rating</h4>
                      <p className="text-xs text-slate-500">English / French assessment level</p>
                    </div>
                    <span className="text-lg font-bold text-blue-600">{lead.ieltsScore} Score</span>
                  </div>

                  <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Embassy Submission Readiness</h4>
                      <p className="text-xs text-slate-500">Complete status based on document collected (%)</p>
                    </div>
                    <span className="text-sm font-mono text-emerald-600 font-bold">{lead.docStatus}% Complete</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Automatic Eligibility Index</h4>
                      <p className="text-xs text-slate-500">Overall score calculated dynamically</p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-black text-blue-600">{lead.score} / 10</span>
                      <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">CRS Priority</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex gap-3 text-amber-800">
                  <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold">IELTS score below 7.0 benchmark warning</p>
                    <p className="text-[11px] text-amber-700">A test score under 7.0 drops total PR eligibility points significantly. Recommend booking an IELTS training slot via the tasks menu.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
