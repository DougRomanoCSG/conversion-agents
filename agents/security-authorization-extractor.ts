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

	const promptParts = [
		`Extract security and authorization patterns from: ${formPath}`,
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

