#!/usr/bin/env -S bun run
/**
 * validation-rule-extractor.ts — Validation Rule Extractor Agent
 *
 * Extracts all validation rules from forms and business objects.
 *
 * Usage:
 *   validation-rule-extractor <form-path> [business-object-path] [options]
 */

import { parseArgs } from "node:util";
import { spawn } from "bun";
import type { ClaudeFlags } from "../lib/claude-flags.types";
import { buildClaudeFlags, getPositionals, parsedArgs } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import validationRuleExtractorSettings from "../settings/validation-rule-extractor.settings.json" with {
	type: "json",
};
import validationRuleExtractorSystemPrompt from "../system-prompts/validation-rule-extractor-prompt.md" with {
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
Validation Rule Extractor — Extract validation rules from legacy VB.NET code

Usage:
  bun run agents/validation-rule-extractor.ts <form-path> [business-object-path] [options]

Arguments:
  form-path              Path to the form .vb file
  business-object-path   Optional path to the business object .vb file

Options:
  -h, --help            Show this help message

Examples:
  bun run agents/validation-rule-extractor.ts Onshore/Forms/frmFacilitySearch.vb Onshore.BusinessLogic/Business Objects/FacilityLocation.vb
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
	const businessObjectPath = positionals[1];

	const promptParts = [
		`Extract validation rules from: ${formPath}`,
	];
	
	if (businessObjectPath) {
		promptParts.push(`Business object: ${businessObjectPath}`);
	}

	promptParts.push(
		"\nExtract:",
		"- Form validation methods (AreFieldsValid, etc.)",
		"- Business rule validations from CheckBusinessRules",
		"- Field-level validations",
		"- Error messages",
		"- Validation triggers",
		"\nOutput all validation rules in the JSON format specified in your system prompt.",
	);

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": validationRuleExtractorSystemPrompt,
			settings: JSON.stringify(validationRuleExtractorSettings),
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

