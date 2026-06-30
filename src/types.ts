export interface Lead {
  id: string;
  created: string;
  fullName: string;
  phone: string;
  email: string;
  visaCategory: 'Study' | 'Work' | 'PR' | 'Visitor' | 'Spouse';
  ieltsScore: number;
  docStatus: number; // Percentage
  stage: 'Intake' | 'Eligibility Check' | 'Retained' | 'Doc Collection' | 'Submission' | 'Grant/Refusal';
  owner: string;
  nextAction: string;
  score: number;
}

export type LeadStage = Lead['stage'];
export type VisaCategory = Lead['visaCategory'];
