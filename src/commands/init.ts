import { existsSync, mkdirSync, copyFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../lib/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export async function initCommand(): Promise<void> {
  logger.info('Initializing ragkit project...');
  
  const cwd = process.cwd();
  const configPath = join(cwd, 'ragkit.config.json');
  
  // Check if already initialized
  if (existsSync(configPath)) {
    logger.error('Project already initialized (ragkit.config.json exists)');
    process.exit(1);
  }
  
  try {
    // Create directory structure
    const dirs = [
      'eval',
      'eval/results',
      'ingest',
    ];
    
    for (const dir of dirs) {
      const dirPath = join(cwd, dir);
      if (!existsSync(dirPath)) {
        mkdirSync(dirPath, { recursive: true });
        logger.success(`Created ${dir}/`);
      }
    }
    
    // Copy template files
    const templateDir = join(__dirname, '../../templates/default');
    
    // Config file
    const configSrc = join(templateDir, 'ragkit.config.json');
    if (existsSync(configSrc)) {
      copyFileSync(configSrc, configPath);
      logger.success('Created ragkit.config.json');
    }
    
    // Questions file
    const questionsSrc = join(templateDir, 'questions.json');
    const questionsDest = join(cwd, 'eval/questions.json');
    if (existsSync(questionsSrc)) {
      copyFileSync(questionsSrc, questionsDest);
      logger.success('Created eval/questions.json');
    }
    
    // Example ingest script
    const ingestSrc = join(templateDir, 'ingest.example.py');
    const ingestDest = join(cwd, 'ingest/example.py');
    if (existsSync(ingestSrc)) {
      copyFileSync(ingestSrc, ingestDest);
      logger.success('Created ingest/example.py');
    }
    
    // Create .gitkeep for results
    writeFileSync(join(cwd, 'eval/results/.gitkeep'), '');
    
    console.log();
    logger.success('✨ Project initialized successfully!');
    console.log();
    logger.info('Next steps:');
    console.log('  1. Edit ragkit.config.json to configure your crawl targets and LLM settings');
    console.log('  2. Run: ragkit crawl');
    console.log('  3. Edit eval/questions.json with your test questions');
    console.log('  4. Run: ragkit eval');
    console.log();
    
  } catch (error) {
    logger.error(`Failed to initialize project: ${error}`);
    process.exit(1);
  }
}
