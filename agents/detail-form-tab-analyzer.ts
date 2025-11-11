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

	const promptParts = [
		`Extract tab structure from detail form: ${formPath}`,
	];
	
	if (designerPath) {
		promptParts.push(`Designer file: ${designerPath}`);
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

