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
import { readFile, writeFile, unlink } from "fs/promises";
import { resolve, join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";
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

	// Resolve file paths relative to current working directory
	const resolvedBusinessObjectPath = resolve(process.cwd(), businessObjectPath);
	let resolvedFormPath: string | undefined;
	if (formPath) {
		resolvedFormPath = resolve(process.cwd(), formPath);
	}

	// Read file contents
	let businessObjectContent: string;
	try {
		businessObjectContent = await readFile(resolvedBusinessObjectPath, "utf-8");
	} catch (error) {
		console.error(`Error reading business object file ${businessObjectPath}:`, error instanceof Error ? error.message : error);
		process.exit(1);
	}

	let formContent: string | undefined;
	if (resolvedFormPath) {
		try {
			formContent = await readFile(resolvedFormPath, "utf-8");
		} catch (error) {
			console.error(`Error reading form file ${formPath}:`, error instanceof Error ? error.message : error);
			process.exit(1);
		}
	}

	// Build the prompt with file contents
	const promptParts = [
		`Extract related entity relationships from: ${businessObjectPath}`,
		"\nBusiness object code:",
		"```vb",
		businessObjectContent,
		"```",
	];
	
	if (formContent) {
		promptParts.push(
			`\nForm: ${formPath}`,
			"```vb",
			formContent,
			"```",
		);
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
			print: true,
			"output-format": "text",
		},
		parsedArgs.values as ClaudeFlags,
	);
	const claudeCmd = await resolveClaudeCommand();

	// Write prompt to temp file
	const promptFile = join(tmpdir(), `related-entity-analyzer-prompt-${randomUUID()}.txt`);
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

