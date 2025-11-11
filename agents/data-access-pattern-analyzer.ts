#!/usr/bin/env -S bun run
/**
 * data-access-pattern-analyzer.ts — Data Access Pattern Analyzer Agent
 *
 * Extracts data access patterns, stored procedure usage, and query structures.
 *
 * Usage:
 *   data-access-pattern-analyzer <list-class-path> [business-object-path] [options]
 */

import { parseArgs } from "node:util";
import { spawn } from "bun";
import type { ClaudeFlags } from "../lib/claude-flags.types";
import { buildClaudeFlags, getPositionals, parsedArgs } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import dataAccessPatternAnalyzerSettings from "../settings/data-access-pattern-analyzer.settings.json" with {
	type: "json",
};
import dataAccessPatternAnalyzerSystemPrompt from "../system-prompts/data-access-pattern-analyzer-prompt.md" with {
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
Data Access Pattern Analyzer — Extract data access patterns from legacy VB.NET code

Usage:
  bun run agents/data-access-pattern-analyzer.ts <list-class-path> [business-object-path] [options]

Arguments:
  list-class-path        Path to the list/search class .vb file
  business-object-path   Optional path to the business object .vb file for CRUD operations

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/data-access-pattern-analyzer.ts Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb
`);
}

async function main() {
	if (args.values.help) {
		showHelp();
		process.exit(0);
	}

	const positionals = getPositionals();
	if (positionals.length === 0) {
		console.error("Error: list-class-path is required");
		showHelp();
		process.exit(1);
	}

	const listClassPath = positionals[0];
	const businessObjectPath = positionals[1];

	const promptParts = [
		`Analyze data access patterns in: ${listClassPath}`,
	];
	
	if (businessObjectPath) {
		promptParts.push(`Business object: ${businessObjectPath}`);
	}

	promptParts.push(
		"\nExtract:",
		"- Stored procedure name and parameters",
		"- Search criteria mapping from AddFetchParameters",
		"- Result column mapping from ReadRow or SetListColumns",
		"- Data formatting logic (dates, decimals, nulls)",
		"- CRUD operation patterns",
		"\nOutput the complete data access patterns in the JSON format specified in your system prompt.",
	);

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": dataAccessPatternAnalyzerSystemPrompt,
			settings: JSON.stringify(dataAccessPatternAnalyzerSettings),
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

