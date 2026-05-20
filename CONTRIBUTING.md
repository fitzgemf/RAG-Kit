# Contributing to RagKit

Thank you for your interest in contributing to RagKit!

## Development Setup

1. Clone the repository
```bash
git clone <repo-url>
cd ragkit
```

2. Install dependencies
```bash
npm install
```

3. Build the project
```bash
npm run build
```

4. Link for local testing
```bash
npm link
```

## Project Structure

```
ragkit/
├── src/
│   ├── cli.ts              # CLI entry point
│   ├── commands/           # Command implementations
│   │   ├── init.ts
│   │   ├── crawl.ts
│   │   ├── eval.ts
│   │   └── diff.ts
│   ├── lib/                # Shared utilities
│   │   ├── chatbot.ts      # Chatbot invocation
│   │   ├── chunker.ts      # Text chunking
│   │   ├── config.ts       # Config loading
│   │   ├── crawler.ts      # Web crawler
│   │   ├── hash.ts         # Hashing utilities
│   │   ├── judge.ts        # LLM-as-judge
│   │   └── logger.ts       # Logging
│   └── types.ts            # Zod schemas and types
├── templates/              # Project templates
├── examples/               # Example scripts
└── dist/                   # Compiled output
```

## Making Changes

1. Create a feature branch
```bash
git checkout -b feature/my-feature
```

2. Make your changes and test
```bash
npm run build
```

3. Commit with conventional commits
```bash
git commit -m "feat: add new feature"
```

Commit types:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `refactor:` Code refactoring
- `test:` Test changes
- `chore:` Build/tooling changes

## Testing

Currently, testing is manual. To test:

1. Initialize a test project:
```bash
mkdir test && cd test
ragkit init
```

2. Test each command:
```bash
ragkit crawl
ragkit eval
ragkit diff eval/results/file1.json eval/results/file2.json
```

## Code Style

- Use TypeScript strict mode
- Prefer async/await over callbacks
- Use meaningful variable names
- Add JSDoc comments for public APIs
- Keep functions small and focused

## Adding New Commands

1. Create command file in `src/commands/`
2. Import and register in `src/cli.ts`
3. Export from `src/index.ts` for programmatic use
4. Add documentation to README.md

## Pull Requests

1. Update documentation if needed
2. Ensure the build succeeds
3. Describe your changes clearly
4. Reference any related issues

## Questions?

Open an issue for discussion before making large changes.
