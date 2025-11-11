# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains a collection of specialized TypeScript agents for systematically extracting and analyzing legacy VB.NET Windows Forms code for conversion to modern ASP.NET Core MVC applications. The project uses Bun as its runtime and build tool.

## Common Development Commands

### Building and Development
```bash
# Watch mode - auto-compile all agents on changes
bun run watch

# Compile a specific agent
bun compile agents/form-structure-analyzer.ts

# Type checking
bun run typecheck

# Linting and formatting
bun run lint          # Format and fix issues
bun run check         # Check without fixing
bun run check:all     # Run both typecheck and check
```

### Running Agents
```bash
# Run an agent directly with Bun
bun run agents/form-structure-analyzer.ts <form-path> [designer-path]

# After compilation, use standalone binaries from bin/
./bin/form-structure-analyzer <form-path> [designer-path]
```

## Architecture

### Agent System Architecture

Each agent is a standalone TypeScript program that:
1. **Reads VB.NET source files** as command-line arguments
2. **Loads configuration** from `settings/*.settings.json` (model, temperature, maxTokens)
3. **Loads specialized prompts** from `system-prompts/*-prompt.md`
4. **Invokes Claude CLI** with the file contents and specialized prompts
5. **Outputs structured JSON** analysis results

### Core Components

**`lib/claude.ts`**: Core wrapper for spawning Claude CLI commands
- `resolveClaudeCommand()`: Finds Claude CLI on Windows/Unix
- `getClaudeProjectsPath()`: Resolves the Claude projects directory for current pwd
- `claude(prompt, flags)`: Main function to spawn Claude with flags

**`lib/flags.ts`**: Command-line flag parsing and merging
- Merges default flags from agents with user-provided CLI flags
- Handles positional arguments for file paths
- Converts TypeScript flag objects to CLI argument arrays

**`scripts/compile.ts`**: Agent compilation script
- Uses `bun build --compile` to create standalone binaries
- Outputs to `bin/` directory with proper executable names

**`scripts/watch-agents.ts`**: Development watcher
- Monitors `agents/`, `system-prompts/`, and `settings/` directories
- Triggers full rebuild on changes to prompts or settings
- Auto-compiles individual agents on code changes

### Agent Configuration Pattern

Each agent follows this structure:
```typescript
import { buildClaudeFlags, getPositionals } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import settings from "../settings/[agent-name].settings.json" with { type: "json" };
import systemPrompt from "../system-prompts/[agent-name]-prompt.md" with { type: "text" };

// 1. Parse CLI arguments to get file paths
// 2. Read VB.NET source files
// 3. Build prompt with file contents
// 4. Merge settings and system prompt into Claude flags
// 5. Spawn Claude CLI with the prompt
```

### Settings Files (`settings/*.settings.json`)

Each agent has a JSON configuration file defining:
- `name`: Agent identifier
- `description`: What the agent does
- `settings.model`: Claude model to use (e.g., "claude-3-5-sonnet-latest")
- `settings.temperature`: Temperature setting (typically 0.1 for extraction tasks)
- `settings.maxTokens`: Maximum tokens for response
- `systemPromptMode`: How to apply system prompt ("append")

### System Prompts (`system-prompts/*-prompt.md`)

Markdown files containing specialized instructions for Claude to:
- Define the exact JSON schema for output
- Specify extraction rules and patterns
- Provide examples of expected output format
- Guide analysis approach

## Agent Execution Flow

For a complete conversion analysis, agents should be executed in this order:

**Phase 1 - Form Analysis:**
1. Form Structure Analyzer
2. Security & Authorization Extractor
3. Form Workflow Analyzer

**Phase 2 - Business Logic Analysis:**
4. Business Logic Extractor
5. Validation Rule Extractor
6. Related Entity Analyzer

**Phase 3 - Data Access Analysis:**
7. Data Access Pattern Analyzer

**Phase 4 - Mapping & Generation:**
8. UI Component Mapper
9. Detail Form Tab Analyzer (for detail forms only)
10. Conversion Template Generator

## Key Technical Details

### Windows PowerShell Execution
Agents use PowerShell piping on Windows to avoid raw mode issues with Claude CLI:
```typescript
const psCommand = `Get-Content -Raw "${promptFile}" | & "${claudeCmd}" ${flagsStr}`;
nodeSpawn("powershell.exe", ["-NoProfile", "-Command", psCommand], {...});
```

### Environment Variables
- `CLAUDE_PROJECT_DIR`: Set to project root for Claude context
- `CI=true`: Disables interactive prompts
- `FORCE_COLOR=0`: Disables color output for clean JSON

### Temporary File Handling
Agents write prompts to temp files and clean up on exit to handle large VB.NET file contents without shell command-line length limits.

## Output Format

All agents output structured JSON with consistent patterns:
- Control definitions with properties, events, and data binding
- Grid column definitions with formatting and data sources
- Method signatures with parameters and return types
- Security patterns with permissions and button types
- Validation rules with conditions and error messages

The JSON output is designed to be:
1. Combined into comprehensive analysis documents
2. Validated against reference implementations
3. Used to generate conversion templates
4. Documented in conversion task lists
