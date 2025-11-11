/**
 * Wrapper for spawning Claude CLI commands
 */

import { homedir } from "node:os";
import { join, normalize } from "node:path";
import { $ } from "bun";
import { getPositionals, buildClaudeFlags } from "./flags"
import type { ClaudeFlags } from "./claude-flags.types"

/**
 * Resolve the Claude CLI command path
 * On Windows, tries to find claude.cmd or claude.exe
 * @returns The command to use for spawning Claude
 */
export async function resolveClaudeCommand(): Promise<string> {
  if (process.platform === 'win32') {
    try {
      // Try to find claude using where.exe
      const result = await $`where.exe claude`.quiet().text();
      const paths = result.trim().split('\n').filter(p => p.trim());
      if (paths.length > 0) {
        // Prefer .cmd over .exe if both exist
        const cmdPath = paths.find(p => p.endsWith('.cmd'));
        if (cmdPath) return cmdPath.trim();
        return paths[0].trim();
      }
    } catch {
      // where.exe failed, try common variations
    }
    // Fallback: try claude.cmd directly (Windows will resolve it via PATH)
    return 'claude.cmd';
  }
  return 'claude';
}

/**
 * Get the Claude projects path for the current working directory
 * @returns The path to the Claude project directory for the current pwd
 */
export async function getClaudeProjectsPath(): Promise<string> {
  const pwd = process.platform === 'win32'
    ? await $`cd`.quiet().text()
    : await $`pwd`.quiet().text();

  // Normalize the path first, then replace separators and dots
  const normalizedPwd = normalize(pwd.trim());
  const dasherizedPwd = normalizedPwd.replace(/[/\\.]/g, "-");

  const projectPath = join(
    homedir(),
    ".claude",
    "projects",
    dasherizedPwd,
  );

  return projectPath;
}

/**
 * Spawn Claude with given default flags and wait for completion
 * Automatically includes positionals from command line and merges with user flags
 * @param defaultFlags - Default flags object (see ClaudeFlags for available options)
 * @returns Exit code from the Claude process
 */
export async function claude(prompt: string = "", defaultFlags: ClaudeFlags = {}) {
  // Build flags, merging defaults with user-provided flags
  const flags = buildClaudeFlags(defaultFlags)
  const claudeCmd = await resolveClaudeCommand();

  const proc = Bun.spawn([claudeCmd, ...flags, prompt], {
    stdio: ['inherit', 'inherit', 'inherit']
  })

  return await proc.exited
}

