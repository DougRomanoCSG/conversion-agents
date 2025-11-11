#!/usr/bin/env bun

import { $ } from "bun";
import { watch } from "fs";
import { join, basename } from "path";
import { readdir, unlink, rename } from "fs/promises";
import { existsSync } from "fs";

const agentsDir = join(process.cwd(), "agents");
const promptsDir = join(process.cwd(), "prompts");
const systemPromptsDir = join(process.cwd(), "system-prompts");
const settingsDir = join(process.cwd(), "settings");
const binDir = join(process.cwd(), "bin");

console.log(
  `Watching agents, prompts, system-prompts, settings for changes...`,
);
console.log("Will rebuild ALL agents on any change in these directories");

// Track existing agent files
let knownAgents = new Set<string>();

// Function to get current agent files
async function getCurrentAgents(): Promise<Set<string>> {
  try {
    const agents = await readdir(agentsDir);
    return new Set(agents.filter(file => file.endsWith(".ts") || file.endsWith(".tsx")));
  } catch (error) {
    console.error("Failed to read agents directory:", error);
    return new Set();
  }
}

// Function to compile all agents and handle deletions
async function compileAllAgents() {
  console.log("Rebuilding all agents...");

  try {
    const currentAgents = await getCurrentAgents();

    // Check for deleted agents
    for (const knownAgent of knownAgents) {
      if (!currentAgents.has(knownAgent)) {
        // Agent was deleted, remove corresponding bin file
        const agentName = basename(knownAgent, ".ts").replace(".tsx", "");
        const binPath = join(binDir, agentName);

        try {
          await unlink(binPath);
          console.log(`  ✓ Removed ${agentName} from bin directory`);
        } catch (error) {
          // File might already be gone or never existed
          if (error instanceof Error) {
            console.log(`  ℹ Could not remove ${agentName} from bin directory:`, error.message);
          } else {
            console.log(`  ℹ Could not remove ${agentName} from bin directory:`, error);
          }
        }
      }
    }

    // Update known agents
    knownAgents = currentAgents;

    if (currentAgents.size === 0) {
      console.log("No TypeScript files found in agents directory");
      return;
    }

    console.log(`Found ${currentAgents.size} agent(s) to compile`);

    // Compile all agents
    for (const file of currentAgents) {
      const agentName = basename(file, ".ts").replace(".tsx", "");
      const filePath = join(agentsDir, file);
      const outputPath = `./bin/${agentName}`;
      const exePath = process.platform === 'win32' ? `${outputPath}.exe` : outputPath;

      console.log(`  Compiling ${agentName}...`);

      try {
        // On Windows, try to delete/rename the old executable first to avoid EPERM errors
        if (process.platform === 'win32' && existsSync(exePath)) {
          try {
            // Try to delete the old executable
            await unlink(exePath);
          } catch (deleteError) {
            // If delete fails (file is locked), try renaming it
            try {
              const oldExePath = `${exePath}.old`;
              await rename(exePath, oldExePath);
              console.log(`  ℹ Renamed locked executable, will clean up after compilation`);
            } catch (renameError) {
              console.warn(`  ⚠ Could not remove old executable ${exePath}, it may be in use`);
              console.warn(`     You may need to close any running instances of ${agentName}`);
            }
          }
        }

        await $`bun build --compile ${filePath} --outfile ${outputPath}`;
        console.log(`  ✓ Compiled ${agentName}`);

        // Clean up old renamed file if it exists
        if (process.platform === 'win32') {
          const oldExePath = `${exePath}.old`;
          if (existsSync(oldExePath)) {
            try {
              await unlink(oldExePath);
            } catch {
              // Ignore cleanup errors
            }
          }
        }
      } catch (error) {
        console.error(`  ✗ Failed to compile ${agentName}:`, error);
        if (error instanceof Error && error.message.includes('EPERM')) {
          console.error(`     The executable may be locked. Try closing any running instances.`);
        }
      }
    }

    console.log("All agents rebuilt!");
  } catch (error) {
    console.error("Failed to rebuild agents:", error);
  }
}

// Debounce function to prevent multiple rapid rebuilds
let rebuildTimeout: NodeJS.Timeout | null = null;
function debouncedRebuild(dir: string, filename?: string) {
  console.log(`Change detected in ${dir}: ${filename || 'unknown'}`);

  if (rebuildTimeout) {
    clearTimeout(rebuildTimeout);
  }

  rebuildTimeout = setTimeout(() => {
    compileAllAgents();
  }, 100); // Wait 100ms after last change
}

// Create watchers only for directories that exist
const watchers: Array<{ name: string; watcher: ReturnType<typeof watch> }> = [];

if (existsSync(agentsDir)) {
  const watcher = watch(agentsDir, { recursive: true }, (event, filename) => {
    if (filename && (filename.endsWith('.ts') || filename.endsWith('.tsx'))) {
      debouncedRebuild('agents', filename);
    }
  });
  watchers.push({ name: 'agents', watcher });
  console.log(`  ✓ Watching ${agentsDir}`);
} else {
  console.warn(`  ⚠ Directory not found: ${agentsDir}`);
}

if (existsSync(promptsDir)) {
  const watcher = watch(
    promptsDir,
    { recursive: true },
    (event, filename) => {
      if (filename && filename.endsWith('.md')) {
        debouncedRebuild('prompts', filename);
      }
    },
  );
  watchers.push({ name: 'prompts', watcher });
  console.log(`  ✓ Watching ${promptsDir}`);
} else {
  console.log(`  ℹ Skipping ${promptsDir} (directory does not exist)`);
}

if (existsSync(systemPromptsDir)) {
  const watcher = watch(
    systemPromptsDir,
    { recursive: true },
    (event, filename) => {
      if (filename && filename.endsWith('.md')) {
        debouncedRebuild('system-prompts', filename);
      }
    },
  );
  watchers.push({ name: 'system-prompts', watcher });
  console.log(`  ✓ Watching ${systemPromptsDir}`);
} else {
  console.warn(`  ⚠ Directory not found: ${systemPromptsDir}`);
}

if (existsSync(settingsDir)) {
  const watcher = watch(
    settingsDir,
    { recursive: true },
    (event, filename) => {
      if (filename && (filename.endsWith('.json'))) {
        debouncedRebuild('settings', filename);
      }
    },
  );
  watchers.push({ name: 'settings', watcher });
  console.log(`  ✓ Watching ${settingsDir}`);
} else {
  console.warn(`  ⚠ Directory not found: ${settingsDir}`);
}

// Handle process termination
process.on("SIGINT", () => {
  console.log("\nStopping watchers...");
  for (const { name, watcher } of watchers) {
    watcher.close();
    console.log(`  ✓ Stopped watching ${name}`);
  }
  process.exit(0);
});

// Initialize known agents before first build
knownAgents = await getCurrentAgents();

// Do an initial build
console.log("Performing initial build...");
await compileAllAgents();

// Keep the process running
console.log("\nWatching for changes... Press Ctrl+C to stop.");

