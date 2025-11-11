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
import { readFile, writeFile, unlink } from "fs/promises";
import { resolve, join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";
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
		// Resolve file path relative to current working directory
		const resolvedFormStructureFile = resolve(process.cwd(), formStructureFile);
		
		// Read file contents
		let formStructureContent: string;
		try {
			formStructureContent = await readFile(resolvedFormStructureFile, "utf-8");
			promptParts.push(`\nUse the form structure from: ${formStructureFile}`);
			promptParts.push("\nForm structure JSON:");
			promptParts.push("```json");
			promptParts.push(formStructureContent);
			promptParts.push("```");
		} catch (error) {
			console.error(`Error reading form structure file ${formStructureFile}:`, error instanceof Error ? error.message : error);
			process.exit(1);
		}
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
			print: true,
			"output-format": "text",
		},
		parsedArgs.values as ClaudeFlags,
	);
	const claudeCmd = await resolveClaudeCommand();

	// Write prompt to temp file
	const promptFile = join(tmpdir(), `ui-component-mapper-prompt-${randomUUID()}.txt`);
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

