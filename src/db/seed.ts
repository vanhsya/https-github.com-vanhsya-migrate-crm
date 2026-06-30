import { db } from './index.ts';
import { leads } from './schema.ts';

export async function seedLeads() {
  try {
    const existingLeads = await db.select().from(leads).limit(1);
    if (existingLeads.length === 0) {
      console.log("No leads found in Cloud SQL database. Seeding initial leads...");
      await db.insert(leads).values([
        {
          id: "MIG-1001",
          fullName: "Arjun Kumar",
          phone: "+919496000001",
          email: "arjun.k@gmail.com",
          visaCategory: "PR",
          ieltsScore: 7.5,
          docStatus: 60,
          stage: "Eligibility Check",
          owner: "Sarah Smith",
          nextAction: "2026-03-15",
          score: 8,
        },
        {
          id: "MIG-1002",
          fullName: "Deepa Nair",
          phone: "+919048029615",
          email: "deepa.nair@gmail.com",
          visaCategory: "Study",
          ieltsScore: 6.5,
          docStatus: 20,
          stage: "Intake",
          owner: "Unassigned",
          nextAction: "2026-03-14",
          score: 6,
        },
        {
          id: "MIG-1003",
          fullName: "Rahul Sharma",
          phone: "+919876543210",
          email: "rahul.sharma@outlook.com",
          visaCategory: "Work",
          ieltsScore: 7.0,
          docStatus: 90,
          stage: "Doc Collection",
          owner: "James Wilson",
          nextAction: "2026-03-14",
          score: 9,
        }
      ]);
      console.log("Seeding complete!");
    }
  } catch (error) {
    console.error("Failed to seed database:", error);
  }
}
