#!/usr/bin/env -S bun run
/**
 * ui-component-mapper.ts — UI Component Mapper Agent
 *
 * Maps legacy Windows Forms controls to modern Bootstrap/MVC equivalents.
 *
 * Usage:
 *   ui-component-mapper [form-structure-file] [options]
 */

import { parseArgs } from "node:util";
import { spawn } from "bun";
import type { ClaudeFlags } from "../lib/claude-flags.types";
import { buildClaudeFlags, getPositionals, parsedArgs } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import uiComponentMapperSettings from "../settings/ui-component-mapper.settings.json" with {
	type: "json",
};
import uiComponentMapperSystemPrompt from "../system-prompts/ui-component-mapper-prompt.md" with {
	type: "text",
};

function resolvePath(relativeFromThisFile: string): string {
	const url = new URL(relativeFromThisFile, import.meta.url);
	return url.pathname;
}

const projectRoot = resolvePath("../");

const args = parseArgs({
	allowPositionals: true,
	options: {
		help: {
			type: "boolean",
			short: "h",
			default: false,
		},
	},
	strict: false,
});

function showHelp() {
	console.log(`
UI Component Mapper — Map legacy Windows Forms controls to modern Bootstrap/MVC equivalents

Usage:
  bun run agents/ui-component-mapper.ts [form-structure-file] [options]

Arguments:
  form-structure-file    Optional JSON file with extracted form structure

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/ui-component-mapper.ts
  bun run agents/ui-component-mapper.ts form-structure.json
`);
}

async function main() {
	if (args.values.help) {
		showHelp();
		process.exit(0);
	}

	const positionals = getPositionals();
	const formStructureFile = positionals[0];

	const promptParts = [
		"Map legacy Windows Forms controls to modern Bootstrap/MVC equivalents.",
	];
	
	if (formStructureFile) {
		promptParts.push(`\nUse the form structure from: ${formStructureFile}`);
	} else {
		promptParts.push("\nAnalyze the current codebase to identify legacy controls that need mapping.");
	}

	promptParts.push(
		"\nMap:",
		"- UltraGrid → DataTables",
		"- UltraCombo → Select2",
		"- UltraPanel → Bootstrap Card",
		"- UltraTabControl → Bootstrap Nav Tabs",
		"- TextBox → Bootstrap Form Input",
		"- CheckBox → Bootstrap Form Check",
		"- Button → Bootstrap Button",
		"\nOutput the complete mappings in the JSON format specified in your system prompt.",
	);

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": uiComponentMapperSystemPrompt,
			settings: JSON.stringify(uiComponentMapperSettings),
		},
		parsedArgs.values as ClaudeFlags,
	);
	const finalArgs = fullPrompt ? [...flags, fullPrompt] : [...flags];
	const claudeCmd = await resolveClaudeCommand();

	const child = spawn([claudeCmd, ...finalArgs], {
		stdin: "inherit",
		stdout: "inherit",
		stderr: "inherit",
		env: {
			...process.env,
			CLAUDE_PROJECT_DIR: projectRoot,
		},
	});

	const onExit = () => {
		try {
			child.kill("SIGTERM");
		} catch {}
	};

	process.on("SIGINT", onExit);
	process.on("SIGTERM", onExit);

	await child.exited;
	process.exit(child.exitCode ?? 0);
}

await main();

