// e2e/helpers/index.ts — E2E test helpers (re-exports integration helpers)
// E2E tests validate full API flows matching the backend integration tests
// and frontend route flows per TASKS.md §9.
export {
  authHeader,
  authedJson,
  jsonBody,
  jsonHeaders,
  registerUser,
  registerUserWithPartner,
} from "../../apps/server/__integration__/helpers/seed";
export {
  createTestServer,
  type TestServer,
} from "../../apps/server/__integration__/helpers/test-server";
