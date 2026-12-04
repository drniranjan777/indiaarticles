import { AGENTS } from './agents';

/**
 * Phase 1 skeleton entrypoint.
 *
 * This process will host the BullMQ workers for the AI agents (Phase 2+).
 * For now it only prints the agent catalogue and exits cleanly, so the
 * container has a valid, non-destructive command to run.
 */
function main(): void {
  // eslint-disable-next-line no-console
  console.log('India Articles AI engine — Phase 1 skeleton. Registered agents:');
  for (const agent of AGENTS) {
    // eslint-disable-next-line no-console
    console.log(`  [phase ${agent.phase}] ${agent.key} — ${agent.name}`);
  }
  // eslint-disable-next-line no-console
  console.log('No workers are started yet; BullMQ workers are wired in Phase 2.');
}

main();
