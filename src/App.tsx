import { useState, useEffect } from 'react';
import { Layout, Plus, Search, Filter, Bell, Settings, LogOut, ShieldAlert, LogIn, Sparkles } from 'lucide-react';
import { Lead } from './types';
import { LeadCard } from './components/LeadCard';
import { StatsHeader } from './components/StatsHeader';
import { LeadForm } from './components/LeadForm';
import { LeadDetailModal } from './components/LeadDetailModal';
import { googleSignIn, logout, initAuth, db, handleFirestoreError, OperationType } from './lib/firebase.ts';
import { collection, getDocs, setDoc, doc, updateDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { User as FirebaseUser } from 'firebase/auth';

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authToken, setAuthToken] = useState<string>('');
  const [accessToken, setAccessToken] = useState<string>('');
  const [authLoading, setAuthLoading] = useState(true);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStage, setFilterStage] = useState<string>('All');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // Initialize Auth state
  useEffect(() => {
    const unsubscribe = initAuth(
      async (user, gToken) => {
        const idToken = await user.getIdToken();
        setCurrentUser(user);
        setAuthToken(idToken);
        setAccessToken(gToken);
        setAuthLoading(false);
      },
      () => {
        setCurrentUser(null);
        setAuthToken('');
        setAccessToken('');
        setAuthLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch leads when authenticated
  useEffect(() => {
    if (authToken) {
      fetchLeads();
    }
  }, [authToken]);

  const fetchLeads = async () => {
    setLoading(true);
    const path = 'leads';
    try {
      const querySnapshot = await getDocs(collection(db, path));
      const fetchedLeads: Lead[] = [];
      querySnapshot.forEach((doc) => {
        fetchedLeads.push(doc.data() as Lead);
      });
      setLeads(fetchedLeads);
    } catch (error) {
      console.error('Error fetching leads:', error);
      handleFirestoreError(error, OperationType.GET, path);
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        const idToken = await result.user.getIdToken();
        setCurrentUser(result.user);
        setAuthToken(idToken);
        setAccessToken(result.accessToken);
      }
    } catch (error) {
      console.error('Sign in failed:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setCurrentUser(null);
      setAuthToken('');
      setAccessToken('');
      setLeads([]);
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const addLead = async (newLeadData: Omit<Lead, 'id' | 'created'>) => {
    const leadId = 'lead_' + Math.random().toString(36).substring(2, 11);
    const createdDate = new Date().toISOString();
    const newLead: Lead = {
      ...newLeadData,
      id: leadId,
      created: createdDate,
    };
    const path = `leads/${leadId}`;
    try {
      await setDoc(doc(db, 'leads', leadId), newLead);
      setLeads([...leads, newLead]);
    } catch (error) {
      console.error('Error adding lead:', error);
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const updateLead = async (id: string, updates: Partial<Lead>) => {
    const path = `leads/${id}`;
    try {
      const leadRef = doc(db, 'leads', id);
      await updateDoc(leadRef, updates);
      setLeads(leads.map(l => l.id === id ? { ...l, ...updates } : l));
      // If the updated lead is currently active in detail modal, update it there too
      if (selectedLead?.id === id) {
        setSelectedLead({ ...selectedLead, ...updates });
      }
    } catch (error) {
      console.error('Error updating lead:', error);
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const filteredLeads = leads.filter(lead => {
    const nameMatch = lead.fullName?.toLowerCase().includes(searchTerm.toLowerCase());
    const emailMatch = lead.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSearch = nameMatch || emailMatch;
    const matchesStage = filterStage === 'All' || lead.stage === filterStage;
    return matchesSearch && matchesStage;
  });

  const stages = ['All', 'Intake', 'Eligibility Check', 'Retained', 'Doc Collection', 'Submission', 'Grant/Refusal'];

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          <p className="text-sm font-semibold text-slate-500">Connecting to secure Workspace...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-md rounded-3xl p-8 max-w-md w-full border border-white/10 shadow-2xl text-center space-y-6"
        >
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
            <Layout className="w-8 h-8 text-white" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-black text-white tracking-tight">MigratePro</h1>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">Top-End Migration CRM</p>
          </div>

          <p className="text-slate-300 text-sm leading-relaxed">
            Manage visa applicants, schedule consultations, sync folders, send legal welcome kits, and generate immigration documents directly in Google Workspace.
          </p>

          <button 
            onClick={handleSignIn}
            className="w-full flex items-center justify-center gap-3 py-3.5 bg-white hover:bg-slate-50 text-slate-900 font-bold text-sm rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-blue-600" />
            Connect Google Account
          </button>

          <div className="pt-4 border-t border-white/5 flex items-center justify-center gap-2 text-[10px] text-slate-400 font-medium">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            <span>Secure OAuth Verification Enabled</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col p-6 hidden lg:flex">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <Layout className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">MigratePro</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <button className="w-full flex items-center gap-3 p-3 bg-blue-600 rounded-xl text-sm font-medium">
            <Layout className="w-4 h-4" /> Dashboard
          </button>
          <button className="w-full flex items-center gap-3 p-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl text-sm font-medium transition-colors">
            <Search className="w-4 h-4" /> Leads
          </button>
          <button 
            onClick={() => setIsFormOpen(true)}
            className="w-full flex items-center gap-3 p-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> New Intake
          </button>
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-800 space-y-2">
          <button className="w-full flex items-center gap-3 p-3 text-slate-400 hover:text-white text-sm font-medium">
            <Settings className="w-4 h-4" /> Settings
          </button>
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 p-3 text-red-400 hover:text-red-300 text-sm font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Migration Dashboard</h2>
            <p className="text-slate-500">Welcome back, {currentUser.displayName || 'Consultant'}</p>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsFormOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Lead
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600 bg-white rounded-xl border border-slate-200 shadow-sm">
              <Bell className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right">
                <p className="text-sm font-bold text-slate-900">{currentUser.displayName || 'Sarah Smith'}</p>
                <p className="text-xs text-slate-500">Senior Consultant</p>
              </div>
              <div className="w-10 h-10 bg-slate-200 rounded-full border-2 border-white shadow-sm overflow-hidden">
                <img 
                  src={currentUser.photoURL || "https://picsum.photos/seed/sarah/100/100"} 
                  alt="Profile" 
                  referrerPolicy="no-referrer" 
                />
              </div>
            </div>
          </div>
        </header>

        <StatsHeader leads={leads} />

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search leads by name or email..." 
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
            {stages.map(stage => (
              <button
                key={stage}
                onClick={() => setFilterStage(stage)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                  filterStage === stage 
                    ? 'bg-slate-900 text-white shadow-md' 
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
                }`}
              >
                {stage}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="data-grid">
            <AnimatePresence>
              {filteredLeads.map(lead => (
                <LeadCard 
                  key={lead.id} 
                  lead={lead} 
                  onUpdate={updateLead} 
                  onOpenDetails={(selected) => setSelectedLead(selected)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {filteredLeads.length === 0 && !loading && (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No leads found</h3>
            <p className="text-slate-500">Try adjusting your search or filters</p>
          </div>
        )}

        {isFormOpen && (
          <LeadForm 
            onClose={() => setIsFormOpen(false)} 
            onSubmit={addLead} 
          />
        )}

        {selectedLead && (
          <LeadDetailModal 
            lead={selectedLead}
            accessToken={accessToken}
            authToken={authToken}
            onClose={() => setSelectedLead(null)}
            onUpdate={updateLead}
          />
        )}
      </main>
    </div>
  );
}
