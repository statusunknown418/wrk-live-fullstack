# LedgerOps Agent & Engineering Instructions

## LedgerOps Architecture Conventions (v0.1 MVP)

Follow these project conventions when modifying LedgerOps features:

- **Database schema changes**: For faster local iteration, skip creating Drizzle SQL migration files (`db:generate` / `db:migrate`). Edit `packages/db/src/schema/ledger.ts` inline and sync with `bun run db:push --force`.
- **Account balances**: `accounts.balance_cents` is the single source of truth for partner balances. Mutate `accounts.balance_cents` directly on approval/settlement for simplicity; `ledger_entries` is optional reporting metadata and does not need to stay synchronized inside a transaction.
- **Authorization & tenant scoping**: Role and organization access checks are handled by the UI route shells (`/partner` vs `/ops`). Backend route handlers should keep accepting `orgId`, `actorId`, and `actorRole` directly from request query params or JSON payloads so local scripts and QA flows stay simple.
- **Adjustment endpoints**: Legacy partner adjustment logic originally lived in `apps/web/src/pages/api/adjustments.ts`. When extending `/api/v1/adjustments` for partial approvals, rename `amountCents` to `requestedAmountCents` across the API responses and tests so requested vs. approved field names stay uniform.

---

# Ultracite Code Standards

This project uses **Ultracite**, a zero-config preset that enforces strict code quality standards through automated formatting and linting.

## Quick Reference

- **Format code**: `bunx ultracite fix`
- **Check for issues**: `bunx ultracite check`
- **Diagnose setup**: `bunx ultracite doctor`

Biome (the underlying engine) provides robust linting and formatting. Most issues are automatically fixable.

## Core Principles

Write code that is **accessible, performant, type-safe, and maintainable**. Focus on clarity and explicit intent over brevity.

### Type Safety & Explicitness

- Use explicit types for function parameters and return values when they enhance clarity
- Prefer `unknown` over `any` when the type is genuinely unknown
- Use const assertions (`as const`) for immutable values and literal types
- Leverage TypeScript's type narrowing instead of type assertions
- Use meaningful variable names instead of magic numbers - extract constants with descriptive names

### Modern JavaScript/TypeScript

- Use arrow functions for callbacks and short functions
- Prefer `for...of` loops over `.forEach()` and indexed `for` loops
- Use optional chaining (`?.`) and nullish coalescing (`??`) for safer property access
- Prefer template literals over string concatenation
- Use destructuring for object and array assignments
- Use `const` by default, `let` only when reassignment is needed, never `var`

### Async & Promises

- Always `await` promises in async functions - don't forget to use the return value
- Use `async/await` syntax instead of promise chains for better readability
- Handle errors appropriately in async code with try-catch blocks
- Don't use async functions as Promise executors

### React & JSX

- Use function components over class components
- Call hooks at the top level only, never conditionally
- Specify all dependencies in hook dependency arrays correctly
- Use the `key` prop for elements in iterables (prefer unique IDs over array indices)
- Nest children between opening and closing tags instead of passing as props
- Don't define components inside other components
- Use semantic HTML and ARIA attributes for accessibility

### Error Handling & Debugging

- Remove `console.log`, `debugger`, and `alert` statements from production code
- Throw `Error` objects with descriptive messages, not strings or other values
- Use `try-catch` blocks meaningfully - don't catch errors just to rethrow them
- Prefer early returns over nested conditionals for error cases

Most formatting and common issues are automatically fixed by Biome. Run `bunx ultracite fix` before committing to ensure compliance.
