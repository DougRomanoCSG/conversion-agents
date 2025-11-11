#!/usr/bin/env -S bun run
/**
 * form-workflow-analyzer.ts — Form Workflow Analyzer Agent
 *
 * Extracts form workflows, state management, and user interaction patterns.
 *
 * Usage:
 *   form-workflow-analyzer <form-path> [options]
 */

import { parseArgs } from "node:util";
import { spawn } from "bun";
import type { ClaudeFlags } from "../lib/claude-flags.types";
import { buildClaudeFlags, getPositionals, parsedArgs } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import formWorkflowAnalyzerSettings from "../settings/form-workflow-analyzer.settings.json" with {
	type: "json",
};
import formWorkflowAnalyzerSystemPrompt from "../system-prompts/form-workflow-analyzer-prompt.md" with {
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
Form Workflow Analyzer — Extract workflows from legacy VB.NET forms

Usage:
  bun run agents/form-workflow-analyzer.ts <form-path> [options]

Arguments:
  form-path              Path to the form .vb file

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/form-workflow-analyzer.ts Onshore/Forms/frmFacilitySearch.vb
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
		`Extract form workflows from: ${formPath}`,
		"\nExtract:",
		"- Form initialization workflows (FormatControls, PopulateDropdowns, etc.)",
		"- Search workflows (btnFind_Click, AreFieldsValid, RefreshList)",
		"- Add/Edit/Delete workflows (ItemAdd, ItemModify, ItemRemove)",
		"- State management patterns (grid settings save/restore)",
		"- Event handler chains",
		"- Form lifecycle methods",
		"\nOutput the complete workflow patterns in the JSON format specified in your system prompt.",
	];

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": formWorkflowAnalyzerSystemPrompt,
			settings: JSON.stringify(formWorkflowAnalyzerSettings),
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

