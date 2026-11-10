import type { SubmissionAnswer } from '../types';

export function gradeFor(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'F';
}

export function gradeColor(grade: string): string {
  if (grade.startsWith('A')) return 'text-green-400';
  if (grade === 'B') return 'text-blue-400';
  if (grade === 'C' || grade === 'D') return 'text-yellow-400';
  return 'text-red-400';
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function average(values: number[]): number {
  return values.length ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : 0;
}

/** Shows an answer as the student saw it: MCQ answers are stored as the option index */
export function answerLabel(answer: Pick<SubmissionAnswer, 'type' | 'options'>, value: string | undefined): string {
  if (value === undefined || value === '') return 'No answer';
  if (answer.type === 'mcq' && answer.options) return answer.options[Number(value)] ?? value;
  return value;
}
