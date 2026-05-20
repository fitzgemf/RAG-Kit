import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { EvalQuestion, EvalScore, LLMProvider } from '../types.js';

const JUDGE_SYSTEM_PROMPT = `You are an expert evaluator for RAG (Retrieval-Augmented Generation) systems.

Your task is to evaluate chatbot responses based on two criteria:

1. **Correctness (1-5)**: How well does the response answer the question?
   - 1: Completely wrong or irrelevant
   - 2: Partially correct but major issues
   - 3: Mostly correct with some gaps
   - 4: Correct with minor issues
   - 5: Completely correct and comprehensive

2. **Citation Quality (1-5)**: How well does the response cite sources?
   - 1: No citations or completely irrelevant citations
   - 2: Minimal citations, mostly unsupported claims
   - 3: Some citations but incomplete or vague
   - 4: Good citations with minor gaps
   - 5: Excellent, specific citations for all claims

Respond with a JSON object in this exact format:
{
  "correctness": <1-5>,
  "citationQuality": <1-5>,
  "reasoning": "<brief explanation>"
}`;

function createEvalPrompt(question: EvalQuestion, response: string): string {
  let prompt = `Question Type: ${question.type}\n\n`;
  prompt += `Question: ${question.question}\n\n`;
  
  if (question.expectedTopics && question.expectedTopics.length > 0) {
    prompt += `Expected Topics: ${question.expectedTopics.join(', ')}\n\n`;
  }
  
  if (question.expectedCitations && question.expectedCitations.length > 0) {
    prompt += `Expected Citations: ${question.expectedCitations.join(', ')}\n\n`;
  }
  
  if (question.context) {
    prompt += `Context: ${question.context}\n\n`;
  }
  
  prompt += `Chatbot Response:\n${response}\n\n`;
  prompt += `Evaluate this response and provide scores.`;
  
  return prompt;
}

export async function judgeResponse(
  question: EvalQuestion,
  response: string,
  provider: LLMProvider,
  model: string,
  apiKey: string
): Promise<EvalScore> {
  const prompt = createEvalPrompt(question, response);
  
  if (provider === 'anthropic') {
    return await judgeWithAnthropic(prompt, model, apiKey);
  } else {
    return await judgeWithOpenAI(prompt, model, apiKey);
  }
}

async function judgeWithAnthropic(
  prompt: string,
  model: string,
  apiKey: string
): Promise<EvalScore> {
  const client = new Anthropic({ apiKey });
  
  const message = await client.messages.create({
    model,
    max_tokens: 1024,
    temperature: 0.3,
    system: JUDGE_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });
  
  const content = message.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Anthropic');
  }
  
  return parseJudgeResponse(content.text);
}

async function judgeWithOpenAI(
  prompt: string,
  model: string,
  apiKey: string
): Promise<EvalScore> {
  const client = new OpenAI({ apiKey });
  
  const completion = await client.chat.completions.create({
    model,
    temperature: 0.3,
    max_tokens: 1024,
    messages: [
      {
        role: 'system',
        content: JUDGE_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    response_format: { type: 'json_object' },
  });
  
  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from OpenAI');
  }
  
  return parseJudgeResponse(content);
}

function parseJudgeResponse(text: string): EvalScore {
  try {
    // Extract JSON from markdown code blocks if present
    const jsonMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || 
                     text.match(/(\{[\s\S]*\})/);
    
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }
    
    const parsed = JSON.parse(jsonMatch[1]);
    
    return {
      correctness: parseInt(parsed.correctness),
      citationQuality: parseInt(parsed.citationQuality),
      reasoning: parsed.reasoning || '',
    };
  } catch (error) {
    throw new Error(`Failed to parse judge response: ${error}\n\nRaw response: ${text}`);
  }
}
