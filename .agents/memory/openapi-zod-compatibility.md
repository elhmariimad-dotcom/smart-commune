---
name: OpenAPI and Zod compatibility
description: Compatibility note for generated validation schemas in this workspace.
---

Generated Zod schemas currently target the installed Zod 3 runtime, which does not expose the newer top-level `z.int()` helper. Keep integer-like OpenAPI fields represented as numeric fields in the contract unless the workspace Zod version changes.

**Why:** Code generation succeeds but the shared library typecheck fails when generated code references an unavailable Zod API.

**How to apply:** After changing the OpenAPI contract, run codegen and the shared typecheck before wiring new routes or frontend hooks.