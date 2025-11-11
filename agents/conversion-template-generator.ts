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
import { readFile, writeFile, unlink, readdir } from "fs/promises";
import { resolve, join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";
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

	// Support environment variables to avoid Windows command line length limits
	const positionals = getPositionals();
	const extractedDataDir = process.env.CONVERSION_ANALYSIS_PATH || positionals[0];
	const referenceImplementation = process.env.CONVERSION_ENTITY_NAME || positionals[1];

	console.log(`Starting conversion template generator...`);
	console.log(`  Analysis Path: ${extractedDataDir || '(not set)'}`);
	console.log(`  Entity Name: ${referenceImplementation || '(not set)'}`);
	console.log('');

	if (!extractedDataDir) {
		console.error('Error: extractedDataDir is required');
		console.error('Set CONVERSION_ANALYSIS_PATH environment variable');
		console.error('Or pass as argument: bun run script.ts <analysisPath> [entityName]');
		process.exit(1);
	}

	const promptParts = [
		"Generate conversion templates based on extracted information.",
	];
	
	if (extractedDataDir) {
		// Resolve directory path relative to current working directory
		const resolvedExtractedDataDir = resolve(process.cwd(), extractedDataDir);
		
		try {
			// Read all JSON files from the directory
			const files = await readdir(resolvedExtractedDataDir);
			const jsonFiles = files.filter(f => f.endsWith(".json"));
			
			if (jsonFiles.length > 0) {
				promptParts.push(`\nUse extracted data from: ${extractedDataDir}`);
				promptParts.push("\nExtracted data files:");
				
				for (const jsonFile of jsonFiles) {
					const filePath = join(resolvedExtractedDataDir, jsonFile);
					try {
						const content = await readFile(filePath, "utf-8");
						promptParts.push(`\n### ${jsonFile}`);
						promptParts.push("```json");
						promptParts.push(content);
						promptParts.push("```");
					} catch (error) {
						console.warn(`Warning: Could not read ${jsonFile}:`, error instanceof Error ? error.message : error);
					}
				}
			} else {
				promptParts.push(`\nNo JSON files found in: ${extractedDataDir}`);
			}
		} catch (error) {
			console.error(`Error reading extracted data directory ${extractedDataDir}:`, error instanceof Error ? error.message : error);
			process.exit(1);
		}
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

	// Prepend system prompt to the user prompt to avoid passing it as a command-line argument
	// This avoids Windows command line length limitations
	const fullPromptWithSystemPrompt = `<system_instructions>
${conversionTemplateGeneratorSystemPrompt}
</system_instructions>

${promptParts.join("\n")}`;

	// Write settings to a temp file to avoid command line length limits
	const settingsFile = join(tmpdir(), `conversion-template-generator-settings-${randomUUID()}.json`);
	await writeFile(settingsFile, JSON.stringify(conversionTemplateGeneratorSettings), "utf-8");

	const flags = buildClaudeFlags(
		{
			// Don't pass system prompt as a flag to avoid command line length limits
			// Instead, we prepend it to the user prompt above
			settings: settingsFile,  // Pass file path instead of JSON string
			print: true,
			"output-format": "text",
		},
		parsedArgs.values as ClaudeFlags,
	);
	const claudeCmd = await resolveClaudeCommand();

	// Write prompt to temp file (includes system prompt prepended)
	const promptFile = join(tmpdir(), `conversion-template-generator-prompt-${randomUUID()}.txt`);
	await writeFile(promptFile, fullPromptWithSystemPrompt, "utf-8");

	// Write flags to a response file to avoid command line length limits
	const flagsFile = join(tmpdir(), `conversion-template-generator-flags-${randomUUID()}.txt`);
	await writeFile(flagsFile, flags.join("\n"), "utf-8");

	// Create a PowerShell script file to avoid command line length limits entirely
	const psScriptFile = join(tmpdir(), `conversion-template-generator-script-${randomUUID()}.ps1`);
	const psScriptContent = `
		$ErrorActionPreference = 'Stop'
		Write-Host "Reading flags from: ${flagsFile.replace(/\\/g, '\\')}" -ForegroundColor Yellow
		$flags = Get-Content -Path "${flagsFile.replace(/\\/g, '\\')}"
		Write-Host "Read $($flags.Count) flags" -ForegroundColor Yellow
		Write-Host "Reading prompt from: ${promptFile.replace(/\\/g, '\\')}" -ForegroundColor Yellow
		$prompt = Get-Content -Raw -Path "${promptFile.replace(/\\/g, '\\')}"
		Write-Host "Prompt length: $($prompt.Length) characters" -ForegroundColor Yellow
		Write-Host "Executing: ${claudeCmd.replace(/\\/g, '\\')}" -ForegroundColor Yellow
		$prompt | & "${claudeCmd.replace(/\\/g, '\\')}" @flags
		exit $LASTEXITCODE
	`.trim();
	await writeFile(psScriptFile, psScriptContent, "utf-8");

	// Use Node.js child_process with PowerShell to execute the script file
	const { spawn: nodeSpawn } = await import("node:child_process");

	// Spawn PowerShell with the script file
	const child = nodeSpawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", psScriptFile], {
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
		try {
			await unlink(flagsFile);
		} catch {
			// Ignore cleanup errors
		}
		try {
			await unlink(psScriptFile);
		} catch {
			// Ignore cleanup errors
		}
		try {
			await unlink(settingsFile);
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

