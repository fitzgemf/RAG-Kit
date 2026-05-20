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

### `ragkit crawl`

Crawls URLs from `ragkit.config.json`, performs BFS with configurable depth, deduplicates via MD5, and outputs chunked text.

### `ragkit eval`

Evaluates your chatbot using questions from `eval/questions.json`. Uses LLM-as-judge to score:
- Correctness (1-5)
- Citation quality (1-5)

### `ragkit diff`

Compares two evaluation result files and shows:
- Per-question score changes
- Overall delta
- Regressions

## Configuration

See `ragkit.config.json` after running `init` for all options.

## License

MIT
