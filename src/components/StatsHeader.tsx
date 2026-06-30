import React from 'react';
import { Users, Target, CheckCircle, Clock } from 'lucide-react';
import { Lead } from '../types';

interface StatsHeaderProps {
  leads: Lead[];
}

export const StatsHeader: React.FC<StatsHeaderProps> = ({ leads }) => {
  const stats = [
    {
      label: 'Total Leads',
      value: leads.length,
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50'
    },
    {
      label: 'High Potential',
      value: leads.filter(l => l.score >= 8).length,
      icon: Target,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50'
    },
    {
      label: 'Retained',
      value: leads.filter(l => l.stage === 'Retained').length,
      icon: CheckCircle,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50'
    },
    {
      label: 'Pending Action',
      value: leads.filter(l => l.nextAction === new Date().toISOString().split('T')[0]).length,
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, i) => (
        <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <div className={`p-2 rounded-lg ${stat.bg}`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <span className="text-2xl font-bold text-slate-900">{stat.value}</span>
          </div>
          <p className="text-sm font-medium text-slate-500">{stat.label}</p>
        </div>
      ))}
    </div>
  );
};
