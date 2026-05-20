# RagKit Examples

## Mock Chatbot

A simple mock chatbot for testing ragkit evaluation without requiring a real RAG system.

### Usage

1. Make the script executable:
```bash
chmod +x mock-chatbot.py
```

2. Update your `ragkit.config.json` to use it:
```json
{
  "chatbot": {
    "type": "cli",
    "command": "python examples/mock-chatbot.py \"{question}\""
  }
}
```

3. Run evaluation:
```bash
npx ragkit eval
```

## HTTP Chatbot Example

If you have an HTTP-based chatbot:

```json
{
  "chatbot": {
    "type": "http",
    "url": "http://localhost:8000/chat",
    "method": "POST",
    "headers": {
      "Authorization": "Bearer your-token"
    },
    "bodyTemplate": "{\"query\": \"{question}\", \"stream\": false}",
    "responseJsonPath": "response.text"
  }
}
```

## Custom Question Types

Questions can be categorized by type to enable different evaluation strategies:

- **broad**: General questions requiring comprehensive answers
- **specific**: Targeted questions with specific expected information
- **list**: Questions expecting enumerated items
- **followup**: Questions that depend on previous context

Example:

```json
{
  "version": "1.0",
  "questions": [
    {
      "id": "arch-overview",
      "type": "broad",
      "question": "What is the overall architecture?",
      "expectedTopics": ["microservices", "api gateway", "database"]
    },
    {
      "id": "rate-limits",
      "type": "specific",
      "question": "What are the API rate limits?",
      "expectedTopics": ["rate limit", "quota"],
      "expectedCitations": ["api documentation"]
    }
  ]
}
```
