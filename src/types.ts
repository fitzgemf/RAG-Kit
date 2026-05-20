import { z } from 'zod';

// Question types for evaluation
export const QuestionTypeSchema = z.enum(['broad', 'specific', 'list', 'followup']);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

// Single evaluation question
export const EvalQuestionSchema = z.object({
  id: z.string(),
  type: QuestionTypeSchema,
  question: z.string(),
  context: z.string().optional(),
  expectedTopics: z.array(z.string()).optional(),
  expectedCitations: z.array(z.string()).optional(),
});
export type EvalQuestion = z.infer<typeof EvalQuestionSchema>;

// Questions file schema
export const QuestionsFileSchema = z.object({
  version: z.string().default('1.0'),
  questions: z.array(EvalQuestionSchema),
});
export type QuestionsFile = z.infer<typeof QuestionsFileSchema>;

// LLM provider configuration
export const LLMProviderSchema = z.enum(['anthropic', 'openai']);
export type LLMProvider = z.infer<typeof LLMProviderSchema>;

// Chatbot invocation configuration
export const ChatbotConfigSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('cli'),
    command: z.string(),
  }),
  z.object({
    type: z.literal('http'),
    url: z.string().url(),
    method: z.enum(['GET', 'POST']).default('POST'),
    headers: z.record(z.string()).optional(),
    bodyTemplate: z.string().optional(),
    responseJsonPath: z.string().default('response'),
  }),
]);
export type ChatbotConfig = z.infer<typeof ChatbotConfigSchema>;

// Main configuration file
export const RagKitConfigSchema = z.object({
  version: z.string().default('1.0'),
  
  // Crawl settings
  crawl: z.object({
    urls: z.array(z.string().url()),
    maxDepth: z.number().int().positive().default(2),
    respectRobotsTxt: z.boolean().default(true),
    userAgent: z.string().default('ragkit-crawler/1.0'),
    delayMs: z.number().int().nonnegative().default(1000),
  }),
  
  // Chunking settings
  chunking: z.object({
    chunkSize: z.number().int().positive().default(1000),
    overlap: z.number().int().nonnegative().default(200),
    strategy: z.enum(['character', 'sentence', 'paragraph']).default('character'),
  }),
  
  // LLM configuration for eval
  llm: z.object({
    provider: LLMProviderSchema,
    model: z.string(),
    apiKey: z.string().optional(),
    temperature: z.number().min(0).max(2).default(0.7),
  }),
  
  // Chatbot configuration
  chatbot: ChatbotConfigSchema,
  
  // Eval settings
  eval: z.object({
    questionsFile: z.string().default('eval/questions.json'),
    outputDir: z.string().default('eval/results'),
    parallel: z.number().int().positive().default(1),
    retryAttempts: z.number().int().nonnegative().default(2),
  }),
});
export type RagKitConfig = z.infer<typeof RagKitConfigSchema>;

// Evaluation score
export const EvalScoreSchema = z.object({
  correctness: z.number().int().min(1).max(5),
  citationQuality: z.number().int().min(1).max(5),
  reasoning: z.string(),
});
export type EvalScore = z.infer<typeof EvalScoreSchema>;

// Single evaluation result
export const EvalResultSchema = z.object({
  questionId: z.string(),
  question: z.string(),
  response: z.string(),
  score: EvalScoreSchema,
  durationMs: z.number(),
  timestamp: z.string(),
  error: z.string().optional(),
});
export type EvalResult = z.infer<typeof EvalResultSchema>;

// Evaluation run output
export const EvalRunSchema = z.object({
  version: z.string().default('1.0'),
  timestamp: z.string(),
  config: z.object({
    llmProvider: z.string(),
    llmModel: z.string(),
    chatbotConfig: ChatbotConfigSchema,
  }),
  results: z.array(EvalResultSchema),
  summary: z.object({
    totalQuestions: z.number(),
    successfulEvals: z.number(),
    failedEvals: z.number(),
    avgCorrectness: z.number(),
    avgCitationQuality: z.number(),
    totalDurationMs: z.number(),
  }),
});
export type EvalRun = z.infer<typeof EvalRunSchema>;

// Crawled content chunk
export const ContentChunkSchema = z.object({
  id: z.string(),
  url: z.string(),
  content: z.string(),
  chunkIndex: z.number(),
  totalChunks: z.number(),
  metadata: z.object({
    title: z.string().optional(),
    crawledAt: z.string(),
    contentHash: z.string(),
  }),
});
export type ContentChunk = z.infer<typeof ContentChunkSchema>;

// Crawl output
export const CrawlOutputSchema = z.object({
  version: z.string().default('1.0'),
  timestamp: z.string(),
  config: z.object({
    urls: z.array(z.string()),
    maxDepth: z.number(),
    chunkSize: z.number(),
    overlap: z.number(),
  }),
  chunks: z.array(ContentChunkSchema),
  stats: z.object({
    totalPages: z.number(),
    totalChunks: z.number(),
    duplicatesRemoved: z.number(),
    errors: z.number(),
  }),
});
export type CrawlOutput = z.infer<typeof CrawlOutputSchema>;
