#!/usr/bin/env -S bun run
/**
 * form-structure-analyzer.ts — Form Structure Analyzer Agent
 *
 * Extracts complete form structure including controls, layout, events, and UI patterns
 * from legacy VB.NET Windows Forms code.
 *
 * Usage:
 *   form-structure-analyzer <form-path> [designer-path] [options]
 *
 * Options:
 *   -h, --help           Show help
 *   --json               Output JSON format
 *   --output <file>      Save output to file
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
import formStructureAnalyzerSettings from "../settings/form-structure-analyzer.settings.json" with {
	type: "json",
};
import formStructureAnalyzerSystemPrompt from "../system-prompts/form-structure-analyzer-prompt.md" with {
	type: "text",
};

function resolvePath(relativeFromThisFile: string): string {
	const url = new URL(relativeFromThisFile, import.meta.url);
	return url.pathname;
}

const projectRoot = resolvePath("../");

// Parse arguments
const args = parseArgs({
	allowPositionals: true,
	options: {
		json: {
			type: "boolean",
			short: "j",
			default: false,
		},
		output: {
			type: "string",
			short: "o",
		},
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
Form Structure Analyzer — Extract form structure from legacy VB.NET Windows Forms

Usage:
  bun run agents/form-structure-analyzer.ts <form-path> [designer-path] [options]

Arguments:
  form-path              Path to the form .vb file (e.g., Onshore/Forms/frmFacilitySearch.vb)
  designer-path          Optional path to the Designer .vb file

Options:
  -j, --json            Output JSON format
  -o, --output <file>   Save output to file
  -h, --help            Show this help message

Examples:
  bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb
  bun run agents/form-structure-analyzer.ts Onshore/Forms/frmFacilitySearch.vb Onshore/Forms/frmFacilitySearch.Designer.vb --json
`);
}

async function main() {
	if (args.values.help) {
		showHelp();
		process.exit(0);
	}

	const positionals = getPositionals();
	if (positionals.length === 0) {
		console.error("Error: form-path is required");
		showHelp();
		process.exit(1);
	}

	const formPath = positionals[0];
	const designerPath = positionals[1];

	// Resolve file paths relative to current working directory
	const resolvedFormPath = resolve(process.cwd(), formPath);
	let resolvedDesignerPath: string | undefined;
	if (designerPath) {
		resolvedDesignerPath = resolve(process.cwd(), designerPath);
	}

	// Read file contents
	let formContent: string;
	try {
		formContent = await readFile(resolvedFormPath, "utf-8");
	} catch (error) {
		console.error(`Error reading form file ${formPath}:`, error instanceof Error ? error.message : error);
		process.exit(1);
	}

	let designerContent: string | undefined;
	if (resolvedDesignerPath) {
		try {
			designerContent = await readFile(resolvedDesignerPath, "utf-8");
		} catch (error) {
			console.error(`Error reading designer file ${designerPath}:`, error instanceof Error ? error.message : error);
			process.exit(1);
		}
	}

	// Build the prompt with file contents
	const promptParts = [
		`Analyze the form structure of: ${formPath}`,
		"\nForm code:",
		"```vb",
		formContent,
		"```",
	];
	
	if (designerContent) {
		promptParts.push(
			`\nDesigner file: ${designerPath}`,
			"```vb",
			designerContent,
			"```",
		);
	}

	promptParts.push(
		"\nExtract:",
		"- All controls (textboxes, dropdowns, buttons, grids, panels, tabs)",
		"- Grid column definitions from FormatGridColumns method",
		"- Event handlers and their mappings",
		"- Validation methods and rules",
		"- Dropdown population methods",
		"- Security and permission patterns from SetButtonTypes",
		"- Layout and positioning information",
		"\nOutput the complete structure in the JSON format specified in your system prompt.",
	);

	const fullPrompt = promptParts.join("\n");

	// Merge user-provided flags with our defaults
	const flags = buildClaudeFlags(
		{
			"append-system-prompt": formStructureAnalyzerSystemPrompt,
			settings: JSON.stringify(formStructureAnalyzerSettings),
			print: true,
			"output-format": "text",
		},
		parsedArgs.values as ClaudeFlags,
	);
	const claudeCmd = await resolveClaudeCommand();

	// Write prompt to temp file
	const promptFile = join(tmpdir(), `form-analyzer-prompt-${randomUUID()}.txt`);
	await writeFile(promptFile, fullPrompt, "utf-8");

	// Use Node.js child_process with PowerShell to pipe the file content
	// This avoids the raw mode issue by using shell piping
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

