import { exec } from 'child_process';
import { promisify } from 'util';
import fetch from 'node-fetch';
import { ChatbotConfig } from '../types.js';

const execAsync = promisify(exec);

export async function invokeChatbot(
  question: string,
  config: ChatbotConfig
): Promise<string> {
  if (config.type === 'cli') {
    return await invokeCLI(question, config.command);
  } else {
    return await invokeHTTP(question, config);
  }
}

async function invokeCLI(question: string, command: string): Promise<string> {
  const escapedQuestion = question.replace(/"/g, '\\"');
  const fullCommand = command.replace('{question}', escapedQuestion);
  
  try {
    const { stdout, stderr } = await execAsync(fullCommand, {
      maxBuffer: 10 * 1024 * 1024, // 10MB
      timeout: 60000, // 60s timeout
    });
    
    if (stderr) {
      console.warn('Chatbot stderr:', stderr);
    }
    
    return stdout.trim();
  } catch (error: any) {
    throw new Error(`Chatbot CLI failed: ${error.message}`);
  }
}

async function invokeHTTP(
  question: string,
  config: Extract<ChatbotConfig, { type: 'http' }>
): Promise<string> {
  const { url, method, headers, bodyTemplate, responseJsonPath } = config;
  
  const body = bodyTemplate
    ? bodyTemplate.replace('{question}', question)
    : JSON.stringify({ question });
  
  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: method === 'POST' ? body : undefined,
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json() as any;
    
    // Navigate JSON path
    const parts = responseJsonPath.split('.');
    let result = data;
    for (const part of parts) {
      result = result[part];
      if (result === undefined) {
        throw new Error(`Response path '${responseJsonPath}' not found in response`);
      }
    }
    
    return String(result);
  } catch (error: any) {
    throw new Error(`Chatbot HTTP failed: ${error.message}`);
  }
}
