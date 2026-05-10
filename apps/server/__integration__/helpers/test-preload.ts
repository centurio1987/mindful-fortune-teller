// apps/server/__integration__/helpers/test-preload.ts
// Loaded by `bun test` via bunfig.toml [test].preload.
//
// (1) Force NODE_ENV=test so fire-and-forget background tasks (fortune pre-generate,
//     journal keyword tree extraction) are skipped — they would otherwise outlive
//     individual test cases and try to use closed in-memory DBs.
// (2) Clear ANTHROPIC_API_KEY so Claude calls fail fast inside tests instead of
//     hanging on a real network round-trip and tripping the 5s test timeout.
//     Tests asserting on Claude responses already accept either 201 or 500.
process.env.NODE_ENV = "test";
process.env.ANTHROPIC_API_KEY = "";
