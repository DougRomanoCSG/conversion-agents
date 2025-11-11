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
**Purpose:** Extracts complete form structure including controls, layout, events, and UI patterns from legacy VB.NET Windows Forms.

**What it extracts:**
- All controls (textboxes, dropdowns, buttons, grids, panels, tabs)
- Grid column definitions from `FormatGridColumns` method
- Event handlers and their mappings
- Validation methods and rules
- Dropdown population methods
- Security and permission patterns from `SetButtonTypes`
- Layout and positioning information

**Usage:**
```bash
bun run agents/form-structure-analyzer.ts <form-path> [designer-path] [options]
```

**Arguments:**
- `form-path` - Path to the form .vb file (required)
- `designer-path` - Optional path to the Designer .vb file

**Options:**
- `-h, --help` - Show help message
- `-j, --json` - Output JSON format
- `-o, --output <file>` - Save output to file

**Examples:**
```bash
# Basic usage
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb

# With Designer file
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb Onshore/Forms/frmFacilitySearch.Designer.vb

# Windows paths (backslashes work fine)
bun run agents/form-structure-analyzer.ts "C:\source\OnShore\apps\Onshore\Forms\frmFacilitySearch.vb"

# Save to file
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb > output.json
```

**Output:** JSON structure with all controls, grids, dropdowns, buttons, tabs, panels, event handlers, and validation methods.

---

### 2. Business Logic Extractor
**Purpose:** Extracts business rules, validation logic, and workflows from legacy VB.NET business objects.

**What it extracts:**
- All properties with types and access modifiers
- Business rules from `CheckBusinessRules` method
- Validation logic and error messages
- Initialization patterns
- Factory methods
- CRUD operation patterns

**Usage:**
```bash
bun run agents/business-logic-extractor.ts <business-object-path> [base-class-path] [options]
```

**Arguments:**
- `business-object-path` - Path to the business object .vb file (required)
- `base-class-path` - Optional path to the base class .vb file

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Basic usage
bun run agents/business-logic-extractor.ts Onshore.BusinessLogic/Business Objects/FacilityLocation.vb

# With base class
bun run agents/business-logic-extractor.ts Onshore.BusinessLogic/Business Objects/FacilityLocation.vb Onshore.BusinessLogic/Business Objects/Base Classes/FacilityLocationBase.vb
```

**Output:** JSON structure with properties, business rules, validation logic, initialization patterns, and CRUD operations.

---

### 3. Data Access Pattern Analyzer
**Purpose:** Extracts data access patterns, stored procedure usage, and query structures from list/search classes.

**What it extracts:**
- Stored procedure name and parameters
- Search criteria mapping from `AddFetchParameters`
- Result column mapping from `ReadRow` or `SetListColumns`
- Data formatting logic (dates, decimals, nulls)
- CRUD operation patterns

**Usage:**
```bash
bun run agents/data-access-pattern-analyzer.ts <list-class-path> [business-object-path] [options]
```

**Arguments:**
- `list-class-path` - Path to the list/search class .vb file (required)
- `business-object-path` - Optional path to the business object .vb file for CRUD operations

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Basic usage
bun run agents/data-access-pattern-analyzer.ts Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb

# With business object for CRUD patterns
bun run agents/data-access-pattern-analyzer.ts Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb Onshore.BusinessLogic/Business Objects/FacilityLocation.vb
```

**Output:** JSON structure with stored procedures, parameters, result columns, data formatting rules, and CRUD operations.

---

### 4. Security & Authorization Extractor
**Purpose:** Extracts security patterns, permissions, and authorization rules from forms.

**What it extracts:**
- SubSystem identifier from `InitializeBase` call
- Permission requirements from `SetButtonTypes`
- Button type mappings and security levels
- Grid action permissions (ItemAdd, ItemModify, ItemRemove)
- Access type configurations

**Usage:**
```bash
bun run agents/security-authorization-extractor.ts <form-path> [options]
```

**Arguments:**
- `form-path` - Path to the form .vb file (required)

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Basic usage
bun run agents/security-authorization-extractor.ts Onshore/Forms/frmFacilitySearch.vb

# Save to file
bun run agents/security-authorization-extractor.ts Onshore/Forms/frmFacilitySearch.vb > security.json
```

**Output:** JSON structure with SubSystem identifiers, permissions, button types, grid action permissions, and access type configurations.

---

### 5. UI Component Mapper
**Purpose:** Maps legacy Windows Forms controls to modern Bootstrap/MVC equivalents.

**What it extracts:**
- Mappings from legacy controls (UltraGrid, UltraCombo, etc.) to modern equivalents
- Bootstrap component recommendations
- JavaScript library suggestions (DataTables, Select2, etc.)
- Responsive design considerations

**Usage:**
```bash
bun run agents/ui-component-mapper.ts [form-structure-file] [options]
```

**Arguments:**
- `form-structure-file` - Optional JSON file with extracted form structure

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Without input file (uses context)
bun run agents/ui-component-mapper.ts

# With form structure JSON
bun run agents/ui-component-mapper.ts form-structure.json
```

**Output:** JSON structure with mappings from legacy controls to modern Bootstrap/MVC components and JavaScript libraries.

---

### 6. Form Workflow Analyzer
**Purpose:** Extracts form workflows, state management, and user interaction patterns.

**What it extracts:**
- Form initialization workflows (`FormatControls`, `PopulateDropdowns`, etc.)
- Search workflows (`btnFind_Click`, `AreFieldsValid`, `RefreshList`)
- Add/Edit/Delete workflows (`ItemAdd`, `ItemModify`, `ItemRemove`)
- State management patterns (grid settings save/restore)
- Event handler chains
- Form lifecycle methods

**Usage:**
```bash
bun run agents/form-workflow-analyzer.ts <form-path> [options]
```

**Arguments:**
- `form-path` - Path to the form .vb file (required)

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Basic usage
bun run agents/form-workflow-analyzer.ts Onshore/Forms/frmFacilitySearch.vb

# Save to file
bun run agents/form-workflow-analyzer.ts Onshore/Forms/frmFacilitySearch.vb > workflow.json
```

**Output:** JSON structure with initialization, search, add/edit/delete workflows, state management patterns, and event handler chains.

---

### 7. Detail Form Tab Analyzer
**Purpose:** Extracts tab structure, tab content, and related entity management from detail forms.

**What it extracts:**
- Tab structure and organization
- Controls per tab
- Related entity grids
- Toolbar button configurations
- Shared controls (submit/cancel)
- Tab-specific validation rules

**Usage:**
```bash
bun run agents/detail-form-tab-analyzer.ts <form-path> [designer-path] [options]
```

**Arguments:**
- `form-path` - Path to the detail form .vb file (required)
- `designer-path` - Optional path to the Designer .vb file

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Basic usage
bun run agents/detail-form-tab-analyzer.ts Onshore/Forms/frmFacilityDetail.vb

# With Designer file
bun run agents/detail-form-tab-analyzer.ts Onshore/Forms/frmFacilityDetail.vb Onshore/Forms/frmFacilityDetail.Designer.vb
```

**Output:** JSON structure with tab definitions, controls per tab, related entity grids, toolbar configurations, and tab-specific validation rules.

---

### 8. Validation Rule Extractor
**Purpose:** Extracts all validation rules from forms and business objects.

**What it extracts:**
- Form validation methods (`AreFieldsValid`, etc.)
- Business rule validations from `CheckBusinessRules`
- Field-level validations
- Error messages
- Validation triggers

**Usage:**
```bash
bun run agents/validation-rule-extractor.ts <form-path> [business-object-path] [options]
```

**Arguments:**
- `form-path` - Path to the form .vb file (required)
- `business-object-path` - Optional path to the business object .vb file

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Form only
bun run agents/validation-rule-extractor.ts Onshore/Forms/frmFacilitySearch.vb

# Form and business object
bun run agents/validation-rule-extractor.ts Onshore/Forms/frmFacilitySearch.vb Onshore.BusinessLogic/Business Objects/FacilityLocation.vb
```

**Output:** JSON structure with form validations, business rules, field-level validations, error messages, and validation triggers.

---

### 9. Related Entity Analyzer
**Purpose:** Extracts related entity relationships, child collections, and management patterns.

**What it extracts:**
- Related entity relationships
- Child collections and their management
- CRUD methods for related entities
- Navigation properties
- Collection initialization patterns

**Usage:**
```bash
bun run agents/related-entity-analyzer.ts <business-object-path> [form-path] [options]
```

**Arguments:**
- `business-object-path` - Path to the business object .vb file (required)
- `form-path` - Optional path to the form .vb file

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Business object only
bun run agents/related-entity-analyzer.ts Onshore.BusinessLogic/Business Objects/Location.vb

# With form for UI management patterns
bun run agents/related-entity-analyzer.ts Onshore.BusinessLogic/Business Objects/Location.vb Onshore/Forms/frmFacilityDetail.vb
```

**Output:** JSON structure with related entities, relationships, collections, CRUD methods, and navigation patterns.

---

### 10. Conversion Template Generator
**Purpose:** Generates conversion templates based on extracted information and reference patterns.

**What it generates:**
- Complete conversion plan document (markdown)
- Code templates for domain models (C#)
- Code templates for DTOs
- Code templates for repository interfaces and implementations
- Code templates for service interfaces and implementations
- Code templates for controller actions
- Code templates for view models
- Code templates for Razor views
- Code templates for JavaScript files

**Usage:**
```bash
bun run agents/conversion-template-generator.ts [extracted-data-dir] [reference-implementation] [options]
```

**Arguments:**
- `extracted-data-dir` - Optional directory containing extracted JSON files from other agents
- `reference-implementation` - Optional path to reference implementation (e.g., BoatLocation)

**Options:**
- `-h, --help` - Show help message

**Examples:**
```bash
# Generate from context
bun run agents/conversion-template-generator.ts

# With extracted data directory
bun run agents/conversion-template-generator.ts .claude/analysis

# With reference implementation
bun run agents/conversion-template-generator.ts .claude/analysis BoatLocation
```

**Output:** Complete conversion plan document and code templates for all MVC components following ASP.NET Core MVC conventions and .NET best practices.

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
# Phase 1: Form Analysis
# Extract search form structure
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb Onshore/Forms/frmFacilitySearch.Designer.vb > search-structure.json

# Extract detail form structure
bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilityDetail.vb Onshore/Forms/frmFacilityDetail.Designer.vb > detail-structure.json

# Extract tab structure for detail form
bun run agents/detail-form-tab-analyzer.ts Onshore/Forms/frmFacilityDetail.vb > detail-tabs.json

# Extract security patterns
bun run agents/security-authorization-extractor.ts Onshore/Forms/frmFacilitySearch.vb > search-security.json
bun run agents/security-authorization-extractor.ts Onshore/Forms/frmFacilityDetail.vb > detail-security.json

# Extract workflows
bun run agents/form-workflow-analyzer.ts Onshore/Forms/frmFacilitySearch.vb > search-workflow.json
bun run agents/form-workflow-analyzer.ts Onshore/Forms/frmFacilityDetail.vb > detail-workflow.json

# Phase 2: Business Logic Analysis
# Extract business logic
bun run agents/business-logic-extractor.ts Onshore.BusinessLogic/Business Objects/FacilityLocation.vb > business-logic.json

# Extract validation rules
bun run agents/validation-rule-extractor.ts Onshore/Forms/frmFacilitySearch.vb Onshore.BusinessLogic/Business Objects/FacilityLocation.vb > validation-rules.json

# Extract related entities
bun run agents/related-entity-analyzer.ts Onshore.BusinessLogic/Business Objects/Location.vb Onshore/Forms/frmFacilityDetail.vb > related-entities.json

# Phase 3: Data Access Analysis
# Extract data access patterns
bun run agents/data-access-pattern-analyzer.ts Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb Onshore.BusinessLogic/Business Objects/FacilityLocation.vb > data-access.json

# Phase 4: Mapping & Generation
# Map to modern components
bun run agents/ui-component-mapper.ts search-structure.json > component-mappings.json

# Generate conversion plan
bun run agents/conversion-template-generator.ts .claude/analysis BoatLocation
```

### Organizing Output

Create a directory structure for your extracted data:

```bash
mkdir -p .claude/analysis/frmFacilitySearch
mkdir -p .claude/analysis/frmFacilityDetail
mkdir -p .claude/analysis/FacilityLocation

# Move outputs to organized directories
mv search-*.json .claude/analysis/frmFacilitySearch/
mv detail-*.json .claude/analysis/frmFacilityDetail/
mv business-logic.json .claude/analysis/FacilityLocation/
mv data-access.json .claude/analysis/FacilityLocation/
```

---

## Tips

### General Usage
- The watch script monitors `agents/`, `system-prompts/`, and `settings/` directories
- Changes to prompts or settings trigger a full rebuild
- Binaries are self-contained and include all dependencies
- Each agent can have its own settings and system prompts
- Use environment variables like `CLAUDE_PROJECT_DIR` to pass context to agents

### Windows-Specific Notes
- File paths can use either forward slashes (`/`) or backslashes (`\`) - both work
- Paths are resolved relative to your current working directory
- If an executable is locked during compilation, the watch script will rename it and retry
- Agents use PowerShell piping to avoid stdin raw mode issues on Windows

### Best Practices
- **Start with Form Structure**: Understanding the UI is the foundation for conversion
- **Follow Data Flow**: Trace from UI → Business Logic → Data Access
- **Extract in Phases**: Follow the recommended execution order for best results
- **Save Output**: Redirect agent output to JSON files for later analysis
- **Use Reference Implementations**: Compare with existing conversions (e.g., BoatLocation) for patterns

---

## Reference Documentation

For detailed agent specifications and extraction rules, see:
- `.claude/tasks/ConversionAgents.md` - Complete agent specifications
- `.claude/tasks/AgentImplementationGuide.md` - Implementation guide
- `.claude/tasks/ConversionAgentSummary.md` - Quick reference

---

## License

This project is private and intended for internal use.

