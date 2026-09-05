---
name: code-quality
description: Use when writing, editing, refactoring, or reviewing application code in the world-art-timeline project to enforce its code quality, Tailwind, state modeling, and component structure conventions.
---

# Code Quality

Apply these conventions to all application code created, edited, refactored, or reviewed in this
project. Preserve established project patterns when they impose a stricter requirement.

## Comments

- Avoid code comments.
- Prefer clear names and straightforward structure that make comments unnecessary.
- Add a comment only when it explains a non-obvious constraint or decision that the code cannot
  communicate by itself.

## Styling

- Prefer Tailwind utility classes for styling.
- When a class attribute would exceed approximately 200 characters, create a local semantic class
  and compose its utilities with `@apply`.
- When the same group of utilities is repeated multiple times in one component, extract it to a
  shared class in that component and use `@apply`.
- Keep extracted classes local to the component unless they are genuinely shared across the
  application.

## Related State

- Prefer one object for values that belong to the same context instead of several disconnected
  variables.
- Keep frequently changing values separate when rebuilding an object repeatedly would create
  unnecessary updates or measurable performance cost.
- Replace mutually exclusive boolean flags with one discriminated value.

Prefer:

```ts
type UserType = 'admin' | 'owner' | null;

const user = {
	type: 'admin' as UserType,
	isLoggedIn: true
};
```

Avoid:

```ts
const user = {
	isAdmin: true,
	isOwner: false,
	isLoggedIn: true
};
```

Use separate booleans only when the states are truly independent and may coexist.

## Component Structure

Group a component and its directly related files in a dedicated directory:

```text
my-component/
├── ComponentName.svelte
├── ComponentName.spec.ts
└── ComponentName.ts
```

- Use PascalCase for component filenames.
- Keep component-specific tests, types, helpers, and state beside the component.
- Create only the files needed by the component; the example is a placement convention, not a
  requirement to create all three files.

## Review Checklist

Before completing a code change, verify that:

- Comments are limited to genuinely non-obvious constraints.
- Tailwind is preferred and long or repeated utility groups are extracted with `@apply`.
- Related values are modeled together where appropriate.
- Mutually exclusive states do not use multiple boolean flags.
- Component-specific files follow the colocated directory structure.
