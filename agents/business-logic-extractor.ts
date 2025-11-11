#!/usr/bin/env -S bun run
/**
 * business-logic-extractor.ts — Business Logic Extractor Agent
 *
 * Extracts business rules, validation logic, and workflows from legacy VB.NET business objects.
 *
 * Usage:
 *   business-logic-extractor <business-object-path> [base-class-path] [options]
 */

import { parseArgs } from "node:util";
import { spawn } from "bun";
import { readFile } from "fs/promises";
import { resolve } from "path";
import type { ClaudeFlags } from "../lib/claude-flags.types";
import { buildClaudeFlags, getPositionals, parsedArgs } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import businessLogicExtractorSettings from "../settings/business-logic-extractor.settings.json" with {
	type: "json",
};
import businessLogicExtractorSystemPrompt from "../system-prompts/business-logic-extractor-prompt.md" with {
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
Business Logic Extractor — Extract business rules from legacy VB.NET business objects

Usage:
  bun run agents/business-logic-extractor.ts <business-object-path> [base-class-path] [options]

Arguments:
  business-object-path   Path to the business object .vb file
  base-class-path        Optional path to the base class .vb file

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/business-logic-extractor.ts Onshore.BusinessLogic/Business Objects/FacilityLocation.vb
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
	const baseClassPath = positionals[1];

	// Resolve file paths relative to current working directory
	const resolvedBusinessObjectPath = resolve(process.cwd(), businessObjectPath);
	let resolvedBaseClassPath: string | undefined;
	if (baseClassPath) {
		resolvedBaseClassPath = resolve(process.cwd(), baseClassPath);
	}

	// Read file contents
	let businessObjectContent: string;
	try {
		businessObjectContent = await readFile(resolvedBusinessObjectPath, "utf-8");
	} catch (error) {
		console.error(`Error reading business object file ${businessObjectPath}:`, error instanceof Error ? error.message : error);
		process.exit(1);
	}

	let baseClassContent: string | undefined;
	if (resolvedBaseClassPath) {
		try {
			baseClassContent = await readFile(resolvedBaseClassPath, "utf-8");
		} catch (error) {
			console.error(`Error reading base class file ${baseClassPath}:`, error instanceof Error ? error.message : error);
			process.exit(1);
		}
	}

	// Build the prompt with file contents
	const promptParts = [
		`Extract business logic from: ${businessObjectPath}`,
		"\nBusiness object code:",
		"```vb",
		businessObjectContent,
		"```",
	];
	
	if (baseClassContent) {
		promptParts.push(
			`\nBase class: ${baseClassPath}`,
			"```vb",
			baseClassContent,
			"```",
		);
	}

	promptParts.push(
		"\nExtract:",
		"- All properties with types and access modifiers",
		"- Business rules from CheckBusinessRules method",
		"- Validation logic and error messages",
		"- Initialization patterns",
		"- Factory methods",
		"- CRUD operation patterns",
		"\nOutput the complete business logic in the JSON format specified in your system prompt.",
	);

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": businessLogicExtractorSystemPrompt,
			settings: JSON.stringify(businessLogicExtractorSettings),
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

