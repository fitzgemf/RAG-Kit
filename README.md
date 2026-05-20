# ragkit

A minimal CLI tool for scaffolding, running, and evaluating RAG (Retrieval-Augmented Generation) pipelines.

## Features

- 🚀 **Zero mandatory cloud dependencies** — everything runs locally
- 🔌 **Black-box evaluation** — works with any RAG implementation in any language
- ⚙️ **Config-driven** — swap LLM providers, chunk sizes, and crawl targets without touching code
- 📊 **Plain JSON outputs** — readable, diffable in git, and easy to pipe into other tools

## Installation

```bash
npm install -g ragkit
# or use npx
npx ragkit --help
```

## Quick Start

```bash
# Initialize a new RAG project
npx ragkit init

# Configure your crawl targets in ragkit.config.json

# Crawl and chunk content
npx ragkit crawl

# Add evaluation questions to eval/questions.json

# Evaluate your chatbot
npx ragkit eval

# Compare two evaluation runs
npx ragkit diff eval/results/run1.json eval/results/run2.json
```

## Commands

### `ragkit init`

Scaffolds a new RAG project with configuration, eval directory, and question templates.

```bash
npx ragkit init
```

Creates:
- `ragkit.config.json` - Main configuration
- `eval/questions.json` - Test question dataset
- `eval/results/` - Evaluation output directory
- `ingest/example.py` - Example ingest script

### `ragkit crawl`

Crawls URLs from `ragkit.config.json`, performs BFS with configurable depth, deduplicates via MD5, and outputs chunked text.

```bash
npx ragkit crawl
```

Options:
- `--config <path>` - Custom config file path (default: ragkit.config.json)

Outputs `crawl-output.json` with:
- Deduplicated and chunked content
- Metadata (titles, URLs, timestamps)
- Statistics (pages crawled, chunks created)

### `ragkit eval`

Evaluates your chatbot using questions from `eval/questions.json`. Uses LLM-as-judge to score:
- **Correctness (1-5)**: How well the response answers the question
- **Citation quality (1-5)**: How well sources are cited

```bash
npx ragkit eval
```

Options:
- `--config <path>` - Custom config file path

Outputs timestamped JSON files in `eval/results/` with:
- Individual question scores and reasoning
- Overall summary statistics
- Full chatbot responses for analysis

**Environment variables:**
- `ANTHROPIC_API_KEY` - For Anthropic Claude models
- `OPENAI_API_KEY` - For OpenAI GPT models

### `ragkit diff`

Compares two evaluation result files and shows:
- Per-question score changes
- Overall delta
- Regressions (questions that got worse)

```bash
npx ragkit diff eval/results/baseline.json eval/results/latest.json
```

## Configuration

The `ragkit.config.json` file controls all aspects of ragkit:

```jsonc
{
  "version": "1.0",
  
  // Web crawling settings
  "crawl": {
    "urls": ["https://example.com/docs"],
    "maxDepth": 2,                    // How many links deep to follow
    "respectRobotsTxt": true,
    "userAgent": "ragkit-crawler/1.0",
    "delayMs": 1000                   // Delay between requests
  },
  
  // Content chunking settings
  "chunking": {
    "chunkSize": 1000,
    "overlap": 200,
    "strategy": "character"           // character | sentence | paragraph
  },
  
  // LLM for evaluation
  "llm": {
    "provider": "anthropic",          // anthropic | openai
    "model": "claude-3-5-sonnet-20241022",
    "apiKey": "...",                  // Optional, can use env var
    "temperature": 0.3
  },
  
  // Your chatbot configuration
  "chatbot": {
    // CLI invocation:
    "type": "cli",
    "command": "python chatbot.py \"{question}\""
    
    // OR HTTP invocation:
    // "type": "http",
    // "url": "http://localhost:8000/chat",
    // "method": "POST",
    // "headers": { "Authorization": "Bearer token" },
    // "bodyTemplate": "{\"query\": \"{question}\"}",
    // "responseJsonPath": "response.text"
  },
  
  // Evaluation settings
  "eval": {
    "questionsFile": "eval/questions.json",
    "outputDir": "eval/results",
    "parallel": 1,                    // Concurrent evaluations (WIP)
    "retryAttempts": 2
  }
}
```

## Question Format

Questions in `eval/questions.json` support rich metadata:

```json
{
  "version": "1.0",
  "questions": [
    {
      "id": "unique-id",
      "type": "specific",              // broad | specific | list | followup
      "question": "What is the pricing?",
      "context": "Optional context",
      "expectedTopics": ["pricing", "cost"],
      "expectedCitations": ["pricing page"]
    }
  ]
}
```

## Advanced Usage

### Custom Chatbot Integration

RagKit treats your chatbot as a black box. It works with:

**CLI-based chatbots:**
```json
{
  "chatbot": {
    "type": "cli",
    "command": "python my_rag_system.py \"{question}\""
  }
}
```

**HTTP APIs:**
```json
{
  "chatbot": {
    "type": "http",
    "url": "https://api.example.com/chat",
    "method": "POST",
    "headers": {
      "Content-Type": "application/json",
      "X-API-Key": "your-key"
    },
    "bodyTemplate": "{\"message\": \"{question}\", \"model\": \"default\"}",
    "responseJsonPath": "data.answer"
  }
}
```

### Tracking Improvements Over Time

1. Create a baseline evaluation:
```bash
ragkit eval
# Creates eval/results/eval-2026-05-20T10-00-00.json
```

2. Make improvements to your RAG system

3. Run evaluation again:
```bash
ragkit eval
# Creates eval/results/eval-2026-05-20T11-30-00.json
```

4. Compare results:
```bash
ragkit diff eval/results/eval-2026-05-20T10-00-00.json \
             eval/results/eval-2026-05-20T11-30-00.json
```

### Multi-Site Crawling

Crawl multiple documentation sites:

```json
{
  "crawl": {
    "urls": [
      "https://docs.example.com",
      "https://api.example.com/reference",
      "https://blog.example.com/tutorials"
    ],
    "maxDepth": 3
  }
}
```

### Custom Chunking Strategies

Choose the best strategy for your content:

- **character**: Fixed-size chunks (best for general text)
- **sentence**: Semantic boundaries (best for prose)
- **paragraph**: Natural sections (best for structured docs)

```json
{
  "chunking": {
    "chunkSize": 1500,
    "overlap": 300,
    "strategy": "sentence"
  }
}
```

### Continuous Evaluation in CI/CD

```yaml
# .github/workflows/eval.yml
name: RAG Evaluation

on:
  pull_request:
    paths:
      - 'src/**'
      - 'data/**'

jobs:
  evaluate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        
      - name: Run evaluation
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
        run: |
          npx ragkit eval
          npx ragkit diff eval/results/baseline.json eval/results/latest.json
          
      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: eval-results
          path: eval/results/
```

## Troubleshooting

### "Configuration file not found"

Run `ragkit init` first to create the project structure.

### "API key not found"

Set environment variable:
```bash
export ANTHROPIC_API_KEY=your_key_here
# or
export OPENAI_API_KEY=your_key_here
```

Or add to `ragkit.config.json`:
```json
{
  "llm": {
    "apiKey": "your_key_here"
  }
}
```

### "Chatbot CLI failed"

Test your chatbot command manually:
```bash
python chatbot.py "test question"
```

Ensure it:
- Exits with code 0 on success
- Prints response to stdout
- Completes within 60 seconds

### Crawl returns no pages

- Check URL accessibility
- Verify `robots.txt` allows crawling
- Try reducing `maxDepth` or increasing `delayMs`

## Roadmap

- [ ] Parallel evaluation execution
- [ ] Streaming evaluation progress
- [ ] Custom eval metrics/plugins
- [ ] Built-in vector store integrations
- [ ] Multi-language chatbot support
- [ ] Web UI for result visualization
- [ ] Automated question generation

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines.

## License

MIT
