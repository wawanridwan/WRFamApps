import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Expense, Budget, Activity, GroceryItem, Note, FamilyMember } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A summary of the period from the selected perspective.",
    },
    feedback: {
      type: Type.STRING,
      description: "Introspection and evaluation (Team evaluation if Family view, Personal evaluation if Member view).",
    },
    score: {
      type: Type.INTEGER,
      description: "Organization/Performance score (0-100).",
    },
    actionItems: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3-5 concrete solutions and improvements.",
    },
  },
  required: ["summary", "feedback", "score", "actionItems"],
};

export const analyzeFamilyOverview = async (
  expenses: Expense[], 
  budgets: Budget[],
  activities: Activity[],
  groceries: GroceryItem[],
  notes: Note[],
  periodContext: string,
  userProfile: FamilyMember | 'FAMILY'
) => {
  try {
    let contextData = {};
    let promptRole = "";
    
    // Calculate totals for context
    const totalSpending = expenses.reduce((a, b) => a + b.amount, 0);

    if (userProfile === 'FAMILY') {
        // FAMILY AGGREGATE ANALYSIS
        promptRole = "You are analyzing the **Whole Family** performance.";
        contextData = {
            mode: "FAMILY_OVERVIEW",
            period: periodContext,
            total_family_spending: totalSpending,
            spending_breakdown: expenses.reduce((acc: any, curr) => {
                acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
                return acc;
            }, {}),
            total_activities: activities.length,
            pending_activities: activities.filter(a => !a.completed).length,
            groceries_pending: groceries.filter(g => !g.completed).length,
            active_notes: notes.length,
            budgets: budgets
        };
    } else {
        // INDIVIDUAL ANALYSIS
        promptRole = `You are analyzing specific performance for: **${userProfile.name}** (Role: ${userProfile.role}).`;
        
        const userExpenses = expenses.filter(e => e.memberId === userProfile.id);
        const userActivities = activities.filter(a => a.memberId === userProfile.id);
        const userGroceries = groceries.filter(g => g.addedBy === userProfile.id);

        contextData = {
            mode: "INDIVIDUAL_VIEW",
            period: periodContext,
            user_name: userProfile.name,
            user_role: userProfile.role,
            user_spending_total: userExpenses.reduce((a, b) => a + b.amount, 0),
            user_spending_vs_family: `${Math.round((userExpenses.reduce((a, b) => a + b.amount, 0) / (totalSpending || 1)) * 100)}% of family total`,
            user_activities_completed: `${userActivities.filter(a => a.completed).length}/${userActivities.length}`,
            user_groceries_added: userGroceries.length,
            family_budgets: budgets
        };
    }

    const prompt = `
      You are a specialized Family Advisor for "WRFamApps".
      ${promptRole}
      
      Period: ${periodContext}.
      Data Context (JSON): ${JSON.stringify(contextData)}

      Your task:
      1. **Summary**: High-level overview of this period.
      2. **Feedback/Introspection**: 
         - If FAMILY mode: Evaluate overall household efficiency, budget adherence, and teamwork.
         - If INDIVIDUAL mode: Evaluate ${userProfile !== 'FAMILY' ? userProfile.name : ''}'s specific contribution, spending habits, or task completion.
      3. **Solutions**: Actionable steps to improve for next period.

      Output strictly JSON matching the schema. Currency: IDR.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating analysis:", error);
    throw error;
  }
};
