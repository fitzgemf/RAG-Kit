import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { loadConfig, getApiKey } from '../lib/config.js';
import { logger } from '../lib/logger.js';
import { invokeChatbot } from '../lib/chatbot.js';
import { judgeResponse } from '../lib/judge.js';
import {
  QuestionsFileSchema,
  EvalResult,
  EvalRun,
  EvalQuestion,
} from '../types.js';

export async function evalCommand(options: { config?: string }): Promise<void> {
  logger.info('Starting evaluation...');
  
  try {
    // Load configuration
    const config = loadConfig(options.config);
    const apiKey = getApiKey(config.llm.provider, config.llm.apiKey);
    
    // Load questions
    const questionsPath = join(process.cwd(), config.eval.questionsFile);
    if (!existsSync(questionsPath)) {
      logger.error(`Questions file not found: ${config.eval.questionsFile}`);
      process.exit(1);
    }
    
    const questionsContent = readFileSync(questionsPath, 'utf-8');
    const questionsData = QuestionsFileSchema.parse(JSON.parse(questionsContent));
    
    if (questionsData.questions.length === 0) {
      logger.error('No questions found in questions file');
      process.exit(1);
    }
    
    logger.info(`Loaded ${questionsData.questions.length} questions`);
    
    // Ensure output directory exists
    const outputDir = join(process.cwd(), config.eval.outputDir);
    if (!existsSync(outputDir)) {
      mkdirSync(outputDir, { recursive: true });
    }
    
    // Run evaluations
    const results: EvalResult[] = [];
    const startTime = Date.now();
    
    for (let i = 0; i < questionsData.questions.length; i++) {
      const question = questionsData.questions[i];
      logger.startSpinner(`[${i + 1}/${questionsData.questions.length}] Evaluating: ${question.id}`);
      
      const result = await evaluateQuestion(
        question,
        config.chatbot,
        config.llm.provider,
        config.llm.model,
        apiKey,
        config.eval.retryAttempts
      );
      
      results.push(result);
      
      if (result.error) {
        logger.failSpinner(`Failed: ${question.id} - ${result.error}`);
      } else {
        logger.succeedSpinner(
          `${question.id} - Correctness: ${result.score.correctness}/5, Citations: ${result.score.citationQuality}/5`
        );
      }
    }
    
    const totalDuration = Date.now() - startTime;
    
    // Calculate summary
    const successfulResults = results.filter(r => !r.error);
    const summary = {
      totalQuestions: results.length,
      successfulEvals: successfulResults.length,
      failedEvals: results.length - successfulResults.length,
      avgCorrectness: successfulResults.length > 0
        ? successfulResults.reduce((sum, r) => sum + r.score.correctness, 0) / successfulResults.length
        : 0,
      avgCitationQuality: successfulResults.length > 0
        ? successfulResults.reduce((sum, r) => sum + r.score.citationQuality, 0) / successfulResults.length
        : 0,
      totalDurationMs: totalDuration,
    };
    
    // Create output
    const timestamp = new Date().toISOString();
    const output: EvalRun = {
      version: '1.0',
      timestamp,
      config: {
        llmProvider: config.llm.provider,
        llmModel: config.llm.model,
        chatbotConfig: config.chatbot,
      },
      results,
      summary,
    };
    
    // Write results
    const outputFilename = `eval-${timestamp.replace(/[:.]/g, '-')}.json`;
    const outputPath = join(outputDir, outputFilename);
    writeFileSync(outputPath, JSON.stringify(output, null, 2));
    
    // Print summary
    console.log();
    logger.success('Evaluation complete!');
    console.log();
    logger.info('Summary:');
    console.log(`  Total questions: ${summary.totalQuestions}`);
    console.log(`  Successful: ${summary.successfulEvals}`);
    console.log(`  Failed: ${summary.failedEvals}`);
    console.log(`  Avg correctness: ${summary.avgCorrectness.toFixed(2)}/5`);
    console.log(`  Avg citation quality: ${summary.avgCitationQuality.toFixed(2)}/5`);
    console.log(`  Duration: ${(totalDuration / 1000).toFixed(1)}s`);
    console.log();
    logger.info(`Results saved to: ${outputFilename}`);
    console.log();
    
  } catch (error) {
    logger.error(`Evaluation failed: ${error}`);
    process.exit(1);
  }
}

async function evaluateQuestion(
  question: EvalQuestion,
  chatbotConfig: any,
  llmProvider: any,
  llmModel: string,
  apiKey: string,
  retryAttempts: number
): Promise<EvalResult> {
  const startTime = Date.now();
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= retryAttempts; attempt++) {
    try {
      // Get chatbot response
      const response = await invokeChatbot(question.question, chatbotConfig);
      
      // Judge the response
      const score = await judgeResponse(
        question,
        response,
        llmProvider,
        llmModel,
        apiKey
      );
      
      return {
        questionId: question.id,
        question: question.question,
        response,
        score,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      lastError = error as Error;
      if (attempt < retryAttempts) {
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
      }
    }
  }
  
  // All attempts failed
  return {
    questionId: question.id,
    question: question.question,
    response: '',
    score: { correctness: 0, citationQuality: 0, reasoning: 'Failed to evaluate' },
    durationMs: Date.now() - startTime,
    timestamp: new Date().toISOString(),
    error: lastError?.message || 'Unknown error',
  };
}
