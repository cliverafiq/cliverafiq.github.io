/**
 * A small stand-in for SlackDB's risk check, which calls the AutoDB API. SlackDB asks for an
 * approver at a score of 50 or more (HIGH_RISK_THRESHOLD in slackdb_bot.py); so does this.
 */
export const APPROVER_THRESHOLD = 50;

export type Category = 'low' | 'medium' | 'high' | 'critical';
export interface Risk { score: number; category: Category; reason: string; needsApprover: boolean }

const RULES: { test: RegExp; score: number; reason: string }[] = [
  { test: /^\s*drop\s+(table|database|schema)\b/i, score: 96, reason: 'deletes a table' },
  { test: /^\s*truncate\b/i, score: 92, reason: 'empties a table' },
  { test: /^\s*(delete|update)\b(?![\s\S]*\bwhere\b)/i, score: 88, reason: 'hits every row' },
  { test: /\bdrop\s+column\b/i, score: 74, reason: 'loses a column' },
  { test: /^\s*(delete|update)\b/i, score: 45, reason: 'changes rows' },
  { test: /^\s*(alter|create|insert)\b/i, score: 24, reason: 'can be undone' },
  { test: /^\s*(select|explain|show)\b/i, score: 4, reason: 'only reads' },
];

export function assess(sql: string): Risk {
  // Judge a script by its worst statement, so nothing hides behind a harmless first line.
  const statements = sql.split(';').filter(s => s.trim());
  const hits = statements.map(s => RULES.find(r => r.test.test(s)) ?? { score: 60, reason: 'not recognized' });
  const worst = hits.reduce((a, b) => (b.score > a.score ? b : a), { score: 0, reason: 'nothing to run' });
  const category: Category = worst.score >= 85 ? 'critical' : worst.score >= APPROVER_THRESHOLD ? 'high' : worst.score >= 20 ? 'medium' : 'low';
  return { score: worst.score, reason: worst.reason, category, needsApprover: worst.score >= APPROVER_THRESHOLD };
}
