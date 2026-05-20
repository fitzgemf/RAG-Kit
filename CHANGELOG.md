# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-05-20

### Added
- Initial release of ragkit
- `init` command to scaffold RAG projects
- `crawl` command with BFS web crawling, deduplication, and chunking
- `eval` command with LLM-as-judge evaluation
- `diff` command to compare evaluation runs
- Support for Anthropic and OpenAI LLM providers
- CLI and HTTP chatbot invocation modes
- Zod-based configuration validation
- Plain JSON storage for all outputs
- Example mock chatbot for testing
- Comprehensive documentation

### Features
- Zero mandatory cloud dependencies
- Black-box chatbot evaluation
- Config-driven operation
- Multiple chunking strategies (character, sentence, paragraph)
- Robots.txt support for crawling
- Retry logic for failed evaluations
- Regression detection in diff output
- Colored terminal output with progress indicators

[0.1.0]: https://github.com/your-org/ragkit/releases/tag/v0.1.0
