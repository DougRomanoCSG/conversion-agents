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
import { readFile, writeFile, unlink } from "fs/promises";
import { resolve, join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";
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

	// Resolve file paths relative to current working directory
	const resolvedListClassPath = resolve(process.cwd(), listClassPath);
	let resolvedBusinessObjectPath: string | undefined;
	if (businessObjectPath) {
		resolvedBusinessObjectPath = resolve(process.cwd(), businessObjectPath);
	}

	// Read file contents
	let listClassContent: string;
	try {
		listClassContent = await readFile(resolvedListClassPath, "utf-8");
	} catch (error) {
		console.error(`Error reading list class file ${listClassPath}:`, error instanceof Error ? error.message : error);
		process.exit(1);
	}

	let businessObjectContent: string | undefined;
	if (resolvedBusinessObjectPath) {
		try {
			businessObjectContent = await readFile(resolvedBusinessObjectPath, "utf-8");
		} catch (error) {
			console.error(`Error reading business object file ${businessObjectPath}:`, error instanceof Error ? error.message : error);
			process.exit(1);
		}
	}

	// Build the prompt with file contents
	const promptParts = [
		`Analyze data access patterns in: ${listClassPath}`,
		"\nList class code:",
		"```vb",
		listClassContent,
		"```",
	];
	
	if (businessObjectContent) {
		promptParts.push(
			`\nBusiness object: ${businessObjectPath}`,
			"```vb",
			businessObjectContent,
			"```",
		);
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
			print: true,
			"output-format": "text",
		},
		parsedArgs.values as ClaudeFlags,
	);
	const claudeCmd = await resolveClaudeCommand();

	// Write prompt to temp file
	const promptFile = join(tmpdir(), `data-access-analyzer-prompt-${randomUUID()}.txt`);
	await writeFile(promptFile, fullPrompt, "utf-8");

	// Use Node.js child_process with PowerShell to pipe the file content
	const { spawn: nodeSpawn } = await import("node:child_process");

	// Build the command string for PowerShell
	const flagsStr = flags.map(f => {
		// Escape quotes and wrap in quotes if contains spaces
		const escaped = f.replace(/"/g, '`"');
		return escaped.includes(" ") ? `"${escaped}"` : escaped;
	}).join(" ");

	const psCommand = `Get-Content -Raw "${promptFile.replace(/\\/g, '\\\\')}" | & "${claudeCmd}" ${flagsStr}`;

	// Spawn PowerShell with the piped command
	const child = nodeSpawn("powershell.exe", ["-NoProfile", "-Command", psCommand], {
		stdio: ["ignore", "inherit", "inherit"],
		env: {
			...process.env,
			CLAUDE_PROJECT_DIR: projectRoot,
			CI: "true",
			FORCE_COLOR: "0",
		},
		shell: false,
		windowsHide: false,
	});

	const cleanup = async () => {
		try {
			await unlink(promptFile);
		} catch {
			// Ignore cleanup errors
		}
	};

	const onExit = () => {
		try {
			child.kill("SIGTERM");
		} catch {}
		cleanup();
	};

	process.on("SIGINT", onExit);
	process.on("SIGTERM", onExit);

	// Wait for child to exit
	await new Promise<void>((resolve) => {
		child.on("exit", () => resolve());
	});

	await cleanup();
	process.exit(child.exitCode ?? 0);
}

await main();

