import React from 'react';
import { Phone, MessageSquare, Mail, User, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import { Lead } from '../types';
import { motion } from 'motion/react';

interface LeadCardProps {
  lead: Lead;
  onUpdate: (id: string, updates: Partial<Lead>) => void;
  onOpenDetails: (lead: Lead) => void;
}

export const LeadCard: React.FC<LeadCardProps> = ({ lead, onUpdate, onOpenDetails }) => {
  const getStageClass = (stage: string) => {
    switch (stage) {
      case 'Intake': return 'stage-intake';
      case 'Eligibility Check': return 'stage-eligibility';
      case 'Retained': return 'stage-retained';
      case 'Doc Collection': return 'stage-docs';
      case 'Submission': return 'stage-submission';
      case 'Grant/Refusal': return 'stage-grant';
      default: return '';
    }
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-pointer flex flex-col justify-between"
      onClick={() => onOpenDetails(lead)}
    >
      <div>
        <div className="flex justify-between items-start mb-4">
          <div>
            <span className={`status-pill ${getStageClass(lead.stage)} mb-2 inline-block`}>
              {lead.stage}
            </span>
            <h3 className="text-lg font-bold text-slate-900">{lead.fullName}</h3>
            <p className="text-xs text-slate-500 font-mono">{lead.id}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-blue-600">{lead.score}/10</div>
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Lead Score</p>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center text-sm text-slate-600">
            <User className="w-4 h-4 mr-2 text-slate-400" />
            <span>{lead.visaCategory} Visa</span>
          </div>
          <div className="flex items-center text-sm text-slate-600">
            <Calendar className="w-4 h-4 mr-2 text-slate-400" />
            <span>Next Action: {lead.nextAction}</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-500 h-full transition-all duration-500" 
              style={{ width: `${lead.docStatus}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-400 text-right font-medium">Documents: {lead.docStatus}%</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2" onClick={e => e.stopPropagation()}>
        <a 
          href={`tel:${lead.phone}`}
          className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-blue-50 hover:text-blue-600 transition-colors group"
        >
          <Phone className="w-5 h-5 mb-1 text-slate-400 group-hover:text-blue-600" />
          <span className="text-[10px] font-bold uppercase text-slate-500 group-hover:text-blue-600">Call</span>
        </a>
        <button 
          onClick={() => onOpenDetails(lead)}
          className="flex flex-col items-center justify-center p-3 rounded-xl bg-blue-50/60 hover:bg-blue-600 hover:text-white text-blue-700 transition-all group"
        >
          <MessageSquare className="w-5 h-5 mb-1 text-blue-600 group-hover:text-white" />
          <span className="text-[10px] font-bold uppercase">Workspace</span>
        </button>
        <button 
          onClick={() => onUpdate(lead.id, { stage: 'Retained' })}
          className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 transition-colors group"
        >
          <CheckCircle2 className="w-5 h-5 mb-1 text-slate-400 group-hover:text-indigo-600" />
          <span className="text-[10px] font-bold uppercase text-slate-500 group-hover:text-indigo-600">Retain</span>
        </button>
      </div>
    </motion.div>
  );
};
