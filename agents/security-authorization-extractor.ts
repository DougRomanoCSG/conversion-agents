#!/usr/bin/env -S bun run
/**
 * security-authorization-extractor.ts — Security & Authorization Extractor Agent
 *
 * Extracts security patterns, permissions, and authorization rules.
 *
 * Usage:
 *   security-authorization-extractor <form-path> [options]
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
import securityAuthorizationExtractorSettings from "../settings/security-authorization-extractor.settings.json" with {
	type: "json",
};
import securityAuthorizationExtractorSystemPrompt from "../system-prompts/security-authorization-extractor-prompt.md" with {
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
Security & Authorization Extractor — Extract security patterns from legacy VB.NET forms

Usage:
  bun run agents/security-authorization-extractor.ts <form-path> [options]

Arguments:
  form-path              Path to the form .vb file

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/security-authorization-extractor.ts Onshore/Forms/frmFacilitySearch.vb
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

	// Resolve file path relative to current working directory
	const resolvedFormPath = resolve(process.cwd(), formPath);

	// Read file contents
	let formContent: string;
	try {
		formContent = await readFile(resolvedFormPath, "utf-8");
	} catch (error) {
		console.error(`Error reading form file ${formPath}:`, error instanceof Error ? error.message : error);
		process.exit(1);
	}

	// Build the prompt with file contents
	const promptParts = [
		`Extract security and authorization patterns from: ${formPath}`,
		"\nForm code:",
		"```vb",
		formContent,
		"```",
		"\nExtract:",
		"- SubSystem identifier from InitializeBase call",
		"- Permission requirements from SetButtonTypes",
		"- Button type mappings and security levels",
		"- Grid action permissions (ItemAdd, ItemModify, ItemRemove)",
		"- Access type configurations",
		"\nOutput the complete security patterns in the JSON format specified in your system prompt.",
	];

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": securityAuthorizationExtractorSystemPrompt,
			settings: JSON.stringify(securityAuthorizationExtractorSettings),
			print: true,
			"output-format": "text",
		},
		parsedArgs.values as ClaudeFlags,
	);
	const claudeCmd = await resolveClaudeCommand();

	// Write prompt to temp file
	const promptFile = join(tmpdir(), `security-extractor-prompt-${randomUUID()}.txt`);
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

