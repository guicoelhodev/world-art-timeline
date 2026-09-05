---
name: code-quality
description: Use when writing, editing, refactoring, or reviewing application code in the world-art-timeline project to enforce its code quality, Tailwind, state modeling, reuse, and component structure conventions.
---

# Code Quality

Apply these conventions when writing, editing, refactoring, or reviewing application code in this
project.

## Comments

- Avoid code comments.
- Prefer clear names and straightforward structures.
- Add comments only when they explain a non-obvious constraint that the code cannot communicate by
  itself.

## Styling

- Prefer Tailwind utility classes.
- When a class attribute exceeds approximately 200 characters, create a local semantic class using
  `@apply`.
- When the same utility group is repeated within a component, extract it to a shared local class
  using `@apply`.
- Keep extracted classes local unless they are genuinely shared across the application.

## Related State

- Group values only when they share the same rule, invariant, or lifecycle.
- Represent mutually exclusive states with one discriminated value instead of multiple boolean
  flags.
- Keep independent or frequently updated values separate.
- Do not create an object solely to reduce the number of variables.

## Reuse and Shared Utilities

- Before creating a function, search the project and `src/lib/utils/helpers` for equivalent
  behavior.
- Reuse or extend an existing helper when its responsibility and contract match.
- Keep a function close to its consumer while it is used in only one place.
- When a function is reused by multiple modules, move it to
  `src/lib/utils/helpers/my-function.ts`.
- Name helper files after their primary export using kebab-case.
- Prefer pure helpers with explicit inputs and outputs.
- Centralize calculations, constants, and rules that must remain synchronized across modules.
- Avoid generic files such as `utils.ts`, `helpers.ts`, or `misc.ts`.
- Do not create an abstraction only because two small implementations look similar.

## Responsibility and Cohesion

- Give each component or module one primary responsibility.
- Keep orchestration close to the component and move reusable calculations or transformations to
  pure functions.
- Separate code when its parts can change independently for different reasons.
- Do not split cohesive code based only on file length.
- Do not extract single-use logic unless doing so clearly improves readability or testability.

## Component Structure

Group a component and its directly related files in a dedicated directory:

```text
my-component/
├── ComponentName.svelte
└── ComponentName.ts
```

- Use PascalCase for component filenames.
- Keep component-specific types, helpers, and state beside the component.
- Create only the files needed by the component; the example is a placement convention, not a
  requirement to create every file shown.
- Move reused helpers to `src/lib/utils/helpers`.

## Unit Tests

- Create unit tests for services and shared helper functions.
- Test public behavior, outputs, errors, and relevant boundary cases.
- Keep tests beside the file they cover using the `*.spec.ts` suffix.
- Mock external dependencies at their boundaries instead of reproducing their implementation.
- Do not test component rendering, markup structure, CSS classes, or visual details.
- When UI code contains nontrivial rules or calculations, extract them to a pure helper and test the
  helper instead of the rendered component.
- Update the corresponding unit tests whenever service or helper behavior changes.
- Run the affected unit tests before completing a change.

## Review Checklist

Before completing a code change, verify that:

- Comments are limited to genuinely non-obvious constraints.
- Tailwind is preferred and long or repeated utility groups are extracted with `@apply`.
- Related state is modeled without unnecessary objects or overlapping boolean flags.
- Existing helpers were checked before introducing reusable logic.
- Repeated cross-module behavior has a single source of truth.
- Components and modules maintain a cohesive primary responsibility.
- Services and shared helpers have focused unit tests.
- Tests cover behavior and boundary cases rather than component rendering.
- Component-specific files follow the colocated directory structure.
- Relevant unit tests pass.
