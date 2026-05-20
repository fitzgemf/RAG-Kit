import { readFileSync, existsSync } from 'fs';
import { join, basename } from 'path';
import chalk from 'chalk';
import { logger } from '../lib/logger.js';
import { EvalRunSchema, EvalRun, EvalResult } from '../types.js';

interface DiffRow {
  questionId: string;
  correctnessDelta: number;
  citationDelta: number;
  oldCorrectness: number;
  newCorrectness: number;
  oldCitation: number;
  newCitation: number;
}

export async function diffCommand(file1Path: string, file2Path: string): Promise<void> {
  try {
    // Resolve paths
    const cwd = process.cwd();
    const path1 = file1Path.startsWith('/') || file1Path.match(/^[A-Z]:/) 
      ? file1Path 
      : join(cwd, file1Path);
    const path2 = file2Path.startsWith('/') || file2Path.match(/^[A-Z]:/)
      ? file2Path
      : join(cwd, file2Path);
    
    // Check files exist
    if (!existsSync(path1)) {
      logger.error(`File not found: ${file1Path}`);
      process.exit(1);
    }
    if (!existsSync(path2)) {
      logger.error(`File not found: ${file2Path}`);
      process.exit(1);
    }
    
    // Load and parse files
    logger.info('Loading evaluation results...');
    const run1 = loadEvalRun(path1);
    const run2 = loadEvalRun(path2);
    
    // Create lookup maps
    const results1Map = new Map<string, EvalResult>();
    run1.results.forEach(r => results1Map.set(r.questionId, r));
    
    const results2Map = new Map<string, EvalResult>();
    run2.results.forEach(r => results2Map.set(r.questionId, r));
    
    // Find all question IDs
    const allQuestionIds = new Set([
      ...results1Map.keys(),
      ...results2Map.keys(),
    ]);
    
    // Calculate diffs
    const diffs: DiffRow[] = [];
    const regressions: DiffRow[] = [];
    
    for (const questionId of allQuestionIds) {
      const r1 = results1Map.get(questionId);
      const r2 = results2Map.get(questionId);
      
      if (!r1 || !r2 || r1.error || r2.error) {
        continue; // Skip if question missing or failed in either run
      }
      
      const correctnessDelta = r2.score.correctness - r1.score.correctness;
      const citationDelta = r2.score.citationQuality - r1.score.citationQuality;
      
      const diff: DiffRow = {
        questionId,
        correctnessDelta,
        citationDelta,
        oldCorrectness: r1.score.correctness,
        newCorrectness: r2.score.correctness,
        oldCitation: r1.score.citationQuality,
        newCitation: r2.score.citationQuality,
      };
      
      diffs.push(diff);
      
      if (correctnessDelta < 0 || citationDelta < 0) {
        regressions.push(diff);
      }
    }
    
    // Print comparison header
    console.log();
    console.log(chalk.bold('Evaluation Comparison'));
    console.log(chalk.gray('─'.repeat(80)));
    console.log();
    console.log(`${chalk.blue('Baseline:')} ${basename(path1)}`);
    console.log(`  Timestamp: ${run1.timestamp}`);
    console.log(`  Avg Correctness: ${run1.summary.avgCorrectness.toFixed(2)}/5`);
    console.log(`  Avg Citation: ${run1.summary.avgCitationQuality.toFixed(2)}/5`);
    console.log();
    console.log(`${chalk.blue('Comparison:')} ${basename(path2)}`);
    console.log(`  Timestamp: ${run2.timestamp}`);
    console.log(`  Avg Correctness: ${run2.summary.avgCorrectness.toFixed(2)}/5`);
    console.log(`  Avg Citation: ${run2.summary.avgCitationQuality.toFixed(2)}/5`);
    console.log();
    
    // Calculate overall deltas
    const avgCorrectnessDelta = run2.summary.avgCorrectness - run1.summary.avgCorrectness;
    const avgCitationDelta = run2.summary.avgCitationQuality - run1.summary.avgCitationQuality;
    
    console.log(chalk.bold('Overall Changes:'));
    console.log(`  Correctness: ${formatDelta(avgCorrectnessDelta)}`);
    console.log(`  Citation Quality: ${formatDelta(avgCitationDelta)}`);
    console.log();
    
    // Print per-question comparison
    if (diffs.length > 0) {
      console.log(chalk.bold('Per-Question Changes:'));
      console.log();
      
      printDiffTable(diffs);
      
      // Highlight regressions
      if (regressions.length > 0) {
        console.log();
        console.log(chalk.red.bold(`⚠ ${regressions.length} Question(s) Regressed:`));
        console.log();
        regressions.forEach(r => {
          console.log(`  ${chalk.yellow(r.questionId)}`);
          if (r.correctnessDelta < 0) {
            console.log(`    Correctness: ${r.oldCorrectness} → ${r.newCorrectness} (${formatDelta(r.correctnessDelta)})`);
          }
          if (r.citationDelta < 0) {
            console.log(`    Citation: ${r.oldCitation} → ${r.newCitation} (${formatDelta(r.citationDelta)})`);
          }
        });
        console.log();
      } else {
        console.log();
        logger.success('No regressions detected!');
        console.log();
      }
    }
    
  } catch (error) {
    logger.error(`Diff failed: ${error}`);
    process.exit(1);
  }
}

function loadEvalRun(path: string): EvalRun {
  try {
    const content = readFileSync(path, 'utf-8');
    const data = JSON.parse(content);
    return EvalRunSchema.parse(data);
  } catch (error) {
    throw new Error(`Failed to load ${path}: ${error}`);
  }
}

function formatDelta(delta: number): string {
  const formatted = delta >= 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2);
  
  if (delta > 0) {
    return chalk.green(formatted);
  } else if (delta < 0) {
    return chalk.red(formatted);
  } else {
    return chalk.gray(formatted);
  }
}

function printDiffTable(diffs: DiffRow[]): void {
  // Sort by magnitude of change (biggest changes first)
  const sorted = [...diffs].sort((a, b) => {
    const aChange = Math.abs(a.correctnessDelta) + Math.abs(a.citationDelta);
    const bChange = Math.abs(b.correctnessDelta) + Math.abs(b.citationDelta);
    return bChange - aChange;
  });
  
  // Print table header
  const headers = ['Question ID', 'Correctness', 'Citation'];
  const colWidths = [
    Math.max(12, ...sorted.map(d => d.questionId.length)),
    20,
    20,
  ];
  
  console.log(
    headers.map((h, i) => h.padEnd(colWidths[i])).join('  ')
  );
  console.log(
    colWidths.map(w => '─'.repeat(w)).join('  ')
  );
  
  // Print rows
  sorted.forEach(diff => {
    const questionId = diff.questionId.padEnd(colWidths[0]);
    const correctness = `${diff.oldCorrectness}→${diff.newCorrectness} (${formatDelta(diff.correctnessDelta)})`.padEnd(colWidths[1] + 9); // +9 for ANSI codes
    const citation = `${diff.oldCitation}→${diff.newCitation} (${formatDelta(diff.citationDelta)})`;
    
    console.log(`${questionId}  ${correctness}  ${citation}`);
  });
}
