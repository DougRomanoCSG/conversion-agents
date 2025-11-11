# Conversion Agents

A collection of specialized TypeScript agents for systematically extracting and analyzing legacy VB.NET Windows Forms code for conversion to modern ASP.NET Core MVC applications.

## Overview

This project provides 10 custom agents designed to extract specific details from legacy VB.NET codebases needed for conversion to ASP.NET Core MVC. Each agent focuses on a specific aspect of the conversion process, from form structure analysis to generating complete conversion templates.

## Prerequisites

### Install Bun

This project requires [Bun](https://bun.sh), a fast all-in-one JavaScript runtime. Install it using:

```bash
# macOS/Linux
curl -fsSL https://bun.sh/install | bash

# Windows (via PowerShell)
powershell -c "irm bun.sh/install.ps1 | iex"

# Or via npm/yarn if you have Node.js
npm install -g bun
```

### Install Claude CLI

Make sure you have the Claude CLI installed:

```bash
npm install -g @anthropic-ai/claude-code
```

## Quick Start

1. **Install dependencies:**
```bash
bun install
```

2. **Build all agents:**
```bash
bun run watch  # Watches and auto-compiles all agents
# OR
bun compile agents/form-structure-analyzer.ts  # Compile a specific agent
```

3. **Use an agent:**
```bash
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb
```

## Available Agents

### 1. Form Structure Analyzer
Extracts complete form structure including controls, layout, events, and UI patterns.

**Usage:**
```bash
bun run agents/form-structure-analyzer.ts <form-path> [designer-path]
```

**Example:**
```bash
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb Onshore/Forms/frmFacilitySearch.Designer.vb
```

**Output:** JSON structure with all controls, grids, dropdowns, buttons, tabs, and panels.

---

### 2. Business Logic Extractor
Extracts business rules, validation logic, and workflows from business objects.

**Usage:**
```bash
bun run agents/business-logic-extractor.ts <business-object-path> [base-class-path]
```

**Example:**
```bash
bun run agents/business-logic-extractor.ts Onshore.BusinessLogic/Business Objects/FacilityLocation.vb
```

**Output:** JSON structure with properties, business rules, validation logic, and CRUD patterns.

---

### 3. Data Access Pattern Analyzer
Extracts data access patterns, stored procedure usage, and query structures.

**Usage:**
```bash
bun run agents/data-access-pattern-analyzer.ts <list-class-path> [business-object-path]
```

**Example:**
```bash
bun run agents/data-access-pattern-analyzer.ts Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb
```

**Output:** JSON structure with stored procedures, parameters, result columns, and CRUD operations.

---

### 4. Security & Authorization Extractor
Extracts security patterns, permissions, and authorization rules.

**Usage:**
```bash
bun run agents/security-authorization-extractor.ts <form-path>
```

**Example:**
```bash
bun run agents/security-authorization-extractor.ts Onshore/Forms/frmFacilitySearch.vb
```

**Output:** JSON structure with SubSystem identifiers, permissions, button types, and grid actions.

---

### 5. UI Component Mapper
Maps legacy Windows Forms controls to modern Bootstrap/MVC equivalents.

**Usage:**
```bash
bun run agents/ui-component-mapper.ts [form-structure-file]
```

**Example:**
```bash
bun run agents/ui-component-mapper.ts form-structure.json
```

**Output:** JSON structure with mappings from legacy controls (UltraGrid, UltraCombo, etc.) to modern equivalents (DataTables, Select2, etc.).

---

### 6. Form Workflow Analyzer
Extracts form workflows, state management, and user interaction patterns.

**Usage:**
```bash
bun run agents/form-workflow-analyzer.ts <form-path>
```

**Example:**
```bash
bun run agents/form-workflow-analyzer.ts Onshore/Forms/frmFacilitySearch.vb
```

**Output:** JSON structure with initialization, search, add/edit/delete workflows, and state management patterns.

---

### 7. Detail Form Tab Analyzer
Extracts tab structure, tab content, and related entity management from detail forms.

**Usage:**
```bash
bun run agents/detail-form-tab-analyzer.ts <form-path> [designer-path]
```

**Example:**
```bash
bun run agents/detail-form-tab-analyzer.ts Onshore/Forms/frmFacilityDetail.vb
```

**Output:** JSON structure with tab definitions, controls per tab, related entity grids, and toolbar configurations.

---

### 8. Validation Rule Extractor
Extracts all validation rules from forms and business objects.

**Usage:**
```bash
bun run agents/validation-rule-extractor.ts <form-path> [business-object-path]
```

**Example:**
```bash
bun run agents/validation-rule-extractor.ts Onshore/Forms/frmFacilitySearch.vb Onshore.BusinessLogic/Business Objects/FacilityLocation.vb
```

**Output:** JSON structure with form validations, business rules, and field-level validations.

---

### 9. Related Entity Analyzer
Extracts related entity relationships, child collections, and management patterns.

**Usage:**
```bash
bun run agents/related-entity-analyzer.ts <business-object-path> [form-path]
```

**Example:**
```bash
bun run agents/related-entity-analyzer.ts Onshore.BusinessLogic/Business Objects/Location.vb
```

**Output:** JSON structure with related entities, relationships, collections, and CRUD methods.

---

### 10. Conversion Template Generator
Generates conversion templates based on extracted information and reference patterns.

**Usage:**
```bash
bun run agents/conversion-template-generator.ts [extracted-data-dir] [reference-implementation]
```

**Example:**
```bash
bun run agents/conversion-template-generator.ts .claude/analysis BoatLocation
```

**Output:** Complete conversion plan document and code templates for all MVC components.

---

## Agent Execution Order

For a complete conversion analysis, run agents in this recommended order:

### Phase 1: Form Analysis
1. **Form Structure Analyzer** - Extract UI components
2. **Security & Authorization Extractor** - Extract permissions
3. **Form Workflow Analyzer** - Extract user flows

### Phase 2: Business Logic Analysis
4. **Business Logic Extractor** - Extract rules and validation
5. **Validation Rule Extractor** - Extract all validations
6. **Related Entity Analyzer** - Extract relationships

### Phase 3: Data Access Analysis
7. **Data Access Pattern Analyzer** - Extract queries and stored procedures

### Phase 4: Mapping & Generation
8. **UI Component Mapper** - Map to modern components
9. **Detail Form Tab Analyzer** - Extract tab structure (for detail forms)
10. **Conversion Template Generator** - Generate conversion plan

---

## Project Structure

```
conversion-agents/
├── agents/                    # TypeScript agent files
│   ├── form-structure-analyzer.ts
│   ├── business-logic-extractor.ts
│   ├── data-access-pattern-analyzer.ts
│   ├── security-authorization-extractor.ts
│   ├── ui-component-mapper.ts
│   ├── form-workflow-analyzer.ts
│   ├── detail-form-tab-analyzer.ts
│   ├── validation-rule-extractor.ts
│   ├── related-entity-analyzer.ts
│   └── conversion-template-generator.ts
├── bin/                       # Compiled standalone binaries (generated)
├── lib/                       # Core utilities
│   ├── claude.ts
│   ├── flags.ts
│   └── claude-flags.types.ts
├── settings/                  # JSON configuration files for agents
│   ├── form-structure-analyzer.settings.json
│   ├── business-logic-extractor.settings.json
│   └── ...
├── system-prompts/            # System prompts for specialized behaviors
│   ├── form-structure-analyzer-prompt.md
│   ├── business-logic-extractor-prompt.md
│   └── ...
├── scripts/                   # Build and development utilities
│   ├── compile.ts
│   └── watch-agents.ts
└── README.md
```

---

## Development Commands

```bash
# Watch and auto-compile all agents
bun run watch

# Compile a specific agent
bun compile agents/[agent-name].ts

# Format and lint code
bun run lint

# Run type checking
bun run typecheck

# Run all checks
bun run check:all
```

---

## Making Agents Globally Available

After compilation, add the `bin` directory to your PATH to use agents as global commands:

```bash
# Add to your shell profile (~/.bashrc, ~/.zshrc, ~/.bash_profile, etc.)
export PATH="$PATH:/path/to/conversion-agents/bin"

# Reload your shell configuration
source ~/.zshrc  # or ~/.bashrc, depending on your shell

# Now you can use agents as commands from anywhere
form-structure-analyzer Onshore/Forms/frmFacilitySearch.vb
```

---

## Output Format

All agents output structured JSON that can be:
1. **Combined** into comprehensive analysis documents
2. **Validated** against reference implementations
3. **Used** to generate conversion templates
4. **Documented** in conversion task lists

---

## Example Workflow

For converting `frmFacilitySearch` and `frmFacilityDetail`:

```bash
# Phase 1: Extract form structure
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb > search-structure.json
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilityDetail.vb > detail-structure.json

# Extract security
bun run agents/security-authorization-extractor.ts Onshore/Forms/frmFacilitySearch.vb > security.json

# Phase 2: Extract business logic
bun run agents/business-logic-extractor.ts Onshore.BusinessLogic/Business Objects/FacilityLocation.vb > business-logic.json

# Phase 3: Extract data access
bun run agents/data-access-pattern-analyzer.ts Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb > data-access.json

# Phase 4: Generate conversion plan
bun run agents/conversion-template-generator.ts . BoatLocation
```

---

## Tips

- The watch script monitors `agents/`, `system-prompts/`, and `settings/` directories
- Changes to prompts or settings trigger a full rebuild
- Binaries are self-contained and include all dependencies
- Each agent can have its own settings and system prompts
- Use environment variables like `CLAUDE_PROJECT_DIR` to pass context to agents

---

## Reference Documentation

For detailed agent specifications and extraction rules, see:
- `.claude/tasks/ConversionAgents.md` - Complete agent specifications
- `.claude/tasks/AgentImplementationGuide.md` - Implementation guide
- `.claude/tasks/ConversionAgentSummary.md` - Quick reference

---

## License

This project is private and intended for internal use.

