#!/usr/bin/env node
import { Command } from 'commander';
import { initCommand } from './commands/init.js';
import { crawlCommand } from './commands/crawl.js';
import { evalCommand } from './commands/eval.js';
import { diffCommand } from './commands/diff.js';

const program = new Command();

program
  .name('ragkit')
  .description('Minimal CLI tool for scaffolding, running, and evaluating RAG pipelines')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize a new RAG project with config and directory structure')
  .action(async () => {
    await initCommand();
  });

program
  .command('crawl')
  .description('Crawl URLs from config, chunk content, and save to local JSON')
  .option('-c, --config <path>', 'Path to config file', 'ragkit.config.json')
  .action(async (options) => {
    await crawlCommand(options);
  });

program
  .command('eval')
  .description('Evaluate chatbot responses using LLM-as-judge')
  .option('-c, --config <path>', 'Path to config file', 'ragkit.config.json')
  .action(async (options) => {
    await evalCommand(options);
  });

program
  .command('diff')
  .description('Compare two evaluation result files')
  .argument('<file1>', 'First evaluation result file')
  .argument('<file2>', 'Second evaluation result file')
  .action(async (file1, file2) => {
    await diffCommand(file1, file2);
  });

program.parse();
