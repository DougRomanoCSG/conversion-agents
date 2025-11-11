#!/usr/bin/env -S bun run
/**
 * conversion-template-generator.ts — Conversion Template Generator Agent
 *
 * Generates conversion templates based on extracted information and reference patterns.
 *
 * Usage:
 *   conversion-template-generator [extracted-data-dir] [reference-implementation] [options]
 */

import { parseArgs } from "node:util";
import { spawn } from "bun";
import type { ClaudeFlags } from "../lib/claude-flags.types";
import { buildClaudeFlags, getPositionals, parsedArgs } from "../lib/flags";
import { resolveClaudeCommand } from "../lib/claude";
import conversionTemplateGeneratorSettings from "../settings/conversion-template-generator.settings.json" with {
	type: "json",
};
import conversionTemplateGeneratorSystemPrompt from "../system-prompts/conversion-template-generator-prompt.md" with {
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
Conversion Template Generator — Generate conversion templates from extracted data

Usage:
  bun run agents/conversion-template-generator.ts [extracted-data-dir] [reference-implementation] [options]

Arguments:
  extracted-data-dir        Optional directory containing extracted JSON files from other agents
  reference-implementation  Optional path to reference implementation (e.g., BoatLocation)

Options:
  -h, --help                Show this help message

Examples:
  bun run agents/conversion-template-generator.ts
  bun run agents/conversion-template-generator.ts .claude/analysis BoatLocation
`);
}

async function main() {
	if (args.values.help) {
		showHelp();
		process.exit(0);
	}

	const positionals = getPositionals();
	const extractedDataDir = positionals[0];
	const referenceImplementation = positionals[1];

	const promptParts = [
		"Generate conversion templates based on extracted information.",
	];
	
	if (extractedDataDir) {
		promptParts.push(`\nUse extracted data from: ${extractedDataDir}`);
	} else {
		promptParts.push("\nAnalyze the current codebase to extract conversion information.");
	}

	if (referenceImplementation) {
		promptParts.push(`\nUse ${referenceImplementation} as a reference implementation.`);
	}

	promptParts.push(
		"\nGenerate:",
		"- Complete conversion plan document (markdown)",
		"- Code templates for domain models (C#)",
		"- Code templates for DTOs",
		"- Code templates for repository interfaces and implementations",
		"- Code templates for service interfaces and implementations",
		"- Code templates for controller actions",
		"- Code templates for view models",
		"- Code templates for Razor views",
		"- Code templates for JavaScript files",
		"\nFollow ASP.NET Core MVC conventions and .NET best practices.",
	);

	const fullPrompt = promptParts.join("\n");

	const flags = buildClaudeFlags(
		{
			"append-system-prompt": conversionTemplateGeneratorSystemPrompt,
			settings: JSON.stringify(conversionTemplateGeneratorSettings),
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

