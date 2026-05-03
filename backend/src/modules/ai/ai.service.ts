import OpenAI from 'openai';
import { env } from '../../config/env';

// Initialize Groq client using OpenAI-compatible SDK
const groq = new OpenAI({
  apiKey: env.GROQ_API_KEY || 'dummy_key',
  baseURL: 'https://api.groq.com/openai/v1',
});

/**
 * Enterprise AI Intelligence Service
 * Provides business logic for automated job classification and note summarization via Groq.
 */
export async function classifyJobIntake(text: string) {
  try {
    if (!env.GROQ_API_KEY) {
      console.warn('[AI] GROQ_API_KEY missing, using legacy rule-engine fallback.');
      return fallbackClassifier(text);
    }

    console.log(`[AI] Dispatching intelligence request to Groq: "${text.slice(0, 30)}..."`);

    const response = await groq.chat.completions.create({
      model: 'mixtral-8x7b-32768',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a field service dispatch assistant. Analyze the customer intake text and return a JSON object with:
          - trade (plumbing, electrical, hvac, or general)
          - priority (low, medium, high, emergency)
          - estimatedHours (number)
          - recommendation (string)
          - confidence (0-1)`
        },
        { role: 'user', content: text }
      ],
      temperature: 0.1,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return {
      trade: result.trade || 'General',
      priority: result.priority || 'medium',
      estimatedHours: result.estimatedHours || 1.0,
      confidence: result.confidence || 0.85,
      recommendation: result.recommendation || 'Automated classification complete.'
    };

  } catch (error) {
    console.error('[AI] Groq intelligence error, falling back:', error);
    return fallbackClassifier(text);
  }
}

export async function summarizeJobNotes(notes: string) {
  try {
    if (!env.GROQ_API_KEY) return { summary: notes.substring(0, 100) + '...', tokensUsed: 0 };

    const response = await groq.chat.completions.create({
      model: 'mixtral-8x7b-32768',
      messages: [
        { role: 'system', content: 'Summarize the following field service notes into a single professional sentence.' },
        { role: 'user', content: notes }
      ],
      max_tokens: 100,
    });

    return {
      summary: response.choices[0].message.content,
      tokensUsed: response.usage?.total_tokens || 0,
      timestamp: new Date().toISOString()
    };
  } catch (err) {
    return { summary: notes.substring(0, 100) + '...', timestamp: new Date().toISOString() };
  }
}

// ─── 23.2 Smart Scheduling Suggestions ───────────────────────────────────────

export async function getSchedulingSuggestions(params: {
  jobTitle: string;
  jobDescription: string;
  estimatedHours: number;
  availableTechnicians: Array<{ id: string; name: string; skills?: string[] }>;
  existingSchedule: Array<{ technicianId: string; start: string; end: string }>;
  preferredDate?: string;
}) {
  const { jobTitle, jobDescription, estimatedHours, availableTechnicians, existingSchedule, preferredDate } = params;

  if (!env.GROQ_API_KEY || availableTechnicians.length === 0) {
    // Fallback: suggest first available technician with no conflicts
    const busyIds = new Set(existingSchedule.map((s) => s.technicianId));
    const free = availableTechnicians.find((t) => !busyIds.has(t.id));
    return {
      suggestions: free
        ? [{ technicianId: free.id, technicianName: free.name, suggestedStart: preferredDate ?? new Date().toISOString(), confidence: 0.5, reason: 'First available technician' }]
        : [],
      source: 'fallback',
    };
  }

  const prompt = `You are a field service scheduling assistant.

Job: "${jobTitle}" — ${jobDescription}
Estimated duration: ${estimatedHours} hours
Preferred date: ${preferredDate ?? 'as soon as possible'}

Available technicians:
${availableTechnicians.map((t) => `- ${t.name} (id: ${t.id})${t.skills?.length ? ', skills: ' + t.skills.join(', ') : ''}`).join('\n')}

Existing schedule conflicts:
${existingSchedule.length ? existingSchedule.map((s) => `- Technician ${s.technicianId}: ${s.start} to ${s.end}`).join('\n') : 'None'}

Return a JSON object with a "suggestions" array. Each suggestion must have: technicianId, technicianName, suggestedStart (ISO 8601), confidence (0-1), reason (string).`;

  try {
    const response = await groq.chat.completions.create({
      model: 'mixtral-8x7b-32768',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are a scheduling assistant. Always respond with valid JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return { suggestions: result.suggestions ?? [], source: 'ai' };
  } catch (err) {
    console.error('[AI] Scheduling suggestion error:', err);
    return { suggestions: [], source: 'error' };
  }
}

/**
 * Legacy Rule-Engine Fallback
 */
function fallbackClassifier(text: string) {
  const keywords = {
    plumbing: ['leak', 'pipe', 'clog', 'water', 'drain'],
    electrical: ['wire', 'outlet', 'spark', 'light', 'breaker'],
    hvac: ['ac', 'heat', 'cool', 'filter', 'furnace']
  };

  let detectedTrade = 'General';
  for (const [trade, terms] of Object.entries(keywords)) {
    if (terms.some(t => text.toLowerCase().includes(t))) {
      detectedTrade = trade;
      break;
    }
  }

  const priority = (text.toLowerCase().includes('emergency') || text.toLowerCase().includes('leak')) ? 'high' : 'medium';
  
  return {
    trade: detectedTrade,
    priority,
    estimatedHours: priority === 'high' ? 2.5 : 1.0,
    confidence: 0.6,
    recommendation: 'Used rule-based fallback classification.'
  };
}
