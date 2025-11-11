#!/usr/bin/env -S bun run
/**
 * detail-form-tab-analyzer.ts — Detail Form Tab Analyzer Agent
 *
 * Extracts tab structure, tab content, and related entity management from detail forms.
 *
 * Usage:
 *   detail-form-tab-analyzer <form-path> [designer-path] [options]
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
import detailFormTabAnalyzerSettings from "../settings/detail-form-tab-analyzer.settings.json" with {
	type: "json",
};
import detailFormTabAnalyzerSystemPrompt from "../system-prompts/detail-form-tab-analyzer-prompt.md" with {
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
Detail Form Tab Analyzer — Extract tab structure from legacy VB.NET detail forms

Usage:
  bun run agents/detail-form-tab-analyzer.ts <form-path> [designer-path] [options]

Arguments:
  form-path              Path to the detail form .vb file
  designer-path          Optional path to the Designer .vb file

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/detail-form-tab-analyzer.ts Onshore/Forms/frmFacilityDetail.vb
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
		`Extract tab structure from detail form: ${formPath}`,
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
		"- Tab structure and organization",
		"- Controls per tab",
		"- Related entity grids",
		"- Toolbar button configurations",
		"- Shared controls (submit/cancel)",
		"- Tab-specific validation rules",
		"\nOutput the complete tab structure in the JSON format specified in your system prompt.",
	);

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": detailFormTabAnalyzerSystemPrompt,
			settings: JSON.stringify(detailFormTabAnalyzerSettings),
			print: true,
			"output-format": "text",
		},
		parsedArgs.values as ClaudeFlags,
	);
	const claudeCmd = await resolveClaudeCommand();

	// Write prompt to temp file
	const promptFile = join(tmpdir(), `detail-tab-analyzer-prompt-${randomUUID()}.txt`);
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

