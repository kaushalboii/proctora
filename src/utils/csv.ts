import { QuestionDifficulty, QuestionItem } from '@/types';

/**
 * Parses a CSV string with columns:
 * questionText,optionA,optionB,optionC,optionD,correctIndex(0-3 or A-D),marks,subject,topic,difficulty,explanation
 */
export function parseQuestionsCsv(csvText: string): { questions: QuestionItem[]; errors: string[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { questions: [], errors: ['CSV file is empty.'] };
  }

  const questions: QuestionItem[] = [];
  const errors: string[] = [];

  const splitCsvRow = (row: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i += 1) {
      const ch = row[i];
      if (ch === '"' && row[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const firstCols = splitCsvRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCols[0]?.includes('question') || firstCols[1]?.includes('option');
  const startIndex = hasHeader ? 1 : 0;

  for (let i = startIndex; i < lines.length; i += 1) {
    const cols = splitCsvRow(lines[i]);
    if (cols.length < 7) {
      errors.push(`Row ${i + 1}: expected at least 7 columns, found ${cols.length}.`);
      continue;
    }

    const [
      questionText,
      optA,
      optB,
      optC,
      optD,
      rawCorrect,
      rawMarks,
      subject = 'General',
      topic = 'General',
      rawDifficulty = 'medium',
      explanation = '',
    ] = cols;

    if (!questionText || !optA || !optB || !optC || !optD) {
      errors.push(`Row ${i + 1}: question text and all 4 options are required.`);
      continue;
    }

    const letterMap: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };
    const normalizedCorrect = rawCorrect.toLowerCase();
    const correctAnswer =
      normalizedCorrect in letterMap ? letterMap[normalizedCorrect] : Number(rawCorrect);

    if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer > 3) {
      errors.push(`Row ${i + 1}: invalid correct answer "${rawCorrect}" (use 0-3 or A-D).`);
      continue;
    }

    const marks = Number(rawMarks);
    if (!Number.isFinite(marks) || marks <= 0) {
      errors.push(`Row ${i + 1}: invalid marks "${rawMarks}".`);
      continue;
    }

    const diffLower = rawDifficulty.toLowerCase();
    const difficulty: QuestionDifficulty =
      diffLower === 'easy' || diffLower === 'hard' ? diffLower : 'medium';

    questions.push({
      questionId: `q_csv_${Date.now()}_${i}`,
      questionText,
      options: [optA, optB, optC, optD],
      correctAnswer,
      marks,
      subject: subject || 'General',
      topic: topic || 'General',
      difficulty,
      explanation,
      order: questions.length,
    });
  }

  return { questions, errors };
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
