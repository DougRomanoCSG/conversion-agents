#!/usr/bin/env -S bun run
/**
 * related-entity-analyzer.ts — Related Entity Analyzer Agent
 *
 * Extracts related entity relationships, child collections, and management patterns.
 *
 * Usage:
 *   related-entity-analyzer <business-object-path> [form-path] [options]
 */

import { parseArgs } from "node:util";
import { spawn } from "bun";
import type { ClaudeFlags } from "../lib/claude-flags.types";
import { buildClaudeFlags, getPositionals, parsedArgs } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import relatedEntityAnalyzerSettings from "../settings/related-entity-analyzer.settings.json" with {
	type: "json",
};
import relatedEntityAnalyzerSystemPrompt from "../system-prompts/related-entity-analyzer-prompt.md" with {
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
Related Entity Analyzer — Extract related entity relationships from legacy VB.NET code

Usage:
  bun run agents/related-entity-analyzer.ts <business-object-path> [form-path] [options]

Arguments:
  business-object-path   Path to the business object .vb file
  form-path              Optional path to the form .vb file

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/related-entity-analyzer.ts Onshore.BusinessLogic/Business Objects/Location.vb
`);
}

async function main() {
	if (args.values.help) {
		showHelp();
		process.exit(0);
	}

	const positionals = getPositionals();
	if (positionals.length === 0) {
		console.error("Error: business-object-path is required");
		showHelp();
		process.exit(1);
	}

	const businessObjectPath = positionals[0];
	const formPath = positionals[1];

	const promptParts = [
		`Extract related entity relationships from: ${businessObjectPath}`,
	];
	
	if (formPath) {
		promptParts.push(`Form: ${formPath}`);
	}

	promptParts.push(
		"\nExtract:",
		"- Related entity relationships (one-to-many, etc.)",
		"- Child collection properties",
		"- CRUD methods for related entities",
		"- Grid structures for related entities",
		"- Parent-child key relationships",
		"\nOutput all related entity information in the JSON format specified in your system prompt.",
	);

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": relatedEntityAnalyzerSystemPrompt,
			settings: JSON.stringify(relatedEntityAnalyzerSettings),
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

