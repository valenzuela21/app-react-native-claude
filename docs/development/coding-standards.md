# Coding Standards

## 1. Purpose

This document defines the coding standards and development conventions for the Fleet Monitoring Platform mobile application.

The goal is to maintain readable, consistent, scalable, testable, and maintainable code.

All developers and AI coding assistants must follow these guidelines when creating or modifying code.

## 2. Core Principles

- Use TypeScript as the primary development language.
- Follow the existing project architecture.
- Apply Clean Architecture principles where appropriate.
- Keep business logic separate from UI components.
- Prefer reusable components over duplicated implementations.
- Follow the Single Responsibility Principle.
- Avoid unnecessary abstractions and dependencies.
- Preserve existing functionality when modifying code.
- Prefer simple, readable, and maintainable solutions.

## 3. Project Architecture

The application follows a modular, feature-based architecture.

Each feature should separate its responsibilities into three layers:

```text
features/
└── feature_name/
    ├── data/
    │   ├── datasources/
    │   ├── repositories/
    │   └── dto/
    ├── domain/
    │   ├── entities/
    │   ├── repositories/
    │   └── usecases/
    └── presentation/
        ├── screens/
        ├── components/
        └── hooks/
```

### Layer responsibilities

**Data**
- Handles API communication and external data sources.
- Contains DTOs and data transformations.
- Implements domain repository interfaces.
- Must not contain UI logic.

**Domain**
- Contains business entities and rules.
- Defines repository contracts.
- Contains use cases.
- Must not depend on React Native, Axios, or UI libraries.

**Presentation**
- Contains screens, components, and presentation hooks.
- Handles user interactions and UI state.
- Uses domain use cases rather than calling API services directly.

## 4. TypeScript Standards

- Avoid `any`. Use explicit types or `unknown` when the type is not known.
- Define interfaces or types for API requests and responses when supported by the backend contract.
- Use strict TypeScript settings whenever supported by the existing configuration.
- Avoid unnecessary type assertions.
- Use optional properties only when the value is genuinely optional.
- Keep shared types in the appropriate feature or shared directory.

Example:

```typescript
export interface Vehicle {
  id: string;
  plate: string;
  brand?: string;
  model?: string;
  year?: number;
  status: 'active' | 'inactive' | 'maintenance';
}
```

Do not invent fields or response structures that have not been confirmed by the backend.

## 5. Naming Conventions

| Element | Convention | Example |
|---|---|---|
| Components | PascalCase | `VehicleCard.tsx` |
| Screens | PascalCase | `VehicleListScreen.tsx` |
| Hooks | camelCase with `use` | `useVehicles.ts` |
| Functions | camelCase | `getVehicles()` |
| Variables | camelCase | `vehicleList` |
| Interfaces | PascalCase | `VehicleRepository` |
| Types | PascalCase | `VehicleStatus` |
| Constants | UPPER_SNAKE_CASE | `API_BASE_URL` |
| Directories | lowercase | `vehicles/` |
| Use cases | Descriptive camelCase | `getVehicles.ts` |

Names should describe the responsibility of the component, function, or variable.

Avoid generic names such as `data`, `helper`, `manager`, or `common` when a more descriptive name is possible.

## 6. React Native Components

- Use functional components and React Hooks.
- Keep components focused on a single responsibility.
- Extract reusable UI elements into `shared/components`.
- Keep feature-specific components inside their respective feature.
- Avoid placing business logic inside JSX.
- Avoid deeply nested conditional rendering.
- Use `FlatList` or another appropriate virtualized list for large collections.
- Use stable keys when rendering lists.
- Avoid unnecessary re-renders and expensive calculations.

Example:

```tsx
interface VehicleCardProps {
  plate: string;
  model?: string;
  status: 'active' | 'inactive' | 'maintenance';
}

export function VehicleCard({
  plate,
  model,
  status,
}: VehicleCardProps) {
  return (
    // Component UI
    null
  );
}
```

The example illustrates the component interface. Replace the placeholder with the actual UI implementation.

## 7. State Management

- Use local component state for isolated UI concerns.
- Use the project's established state management solution for shared application state.
- Avoid introducing another state management library without a clear technical reason.
- Keep API data state separate from temporary UI state when appropriate.
- Handle loading, success, empty, and error states explicitly.

Do not introduce a new state management approach without first inspecting the existing project.

## 8. API and Networking

- Use the centralized Axios instance in `src/core/api/axios.ts`.
- Keep interceptors in `src/core/api/interceptors.ts`.
- Do not create independent Axios instances for individual features unless there is a documented requirement.
- Keep API communication inside data sources.
- Use DTOs to represent confirmed backend contracts.
- Handle API errors consistently.
- Do not hardcode API URLs in feature components.
- Do not invent endpoints, request parameters, or response fields.

## 9. Error Handling

- Avoid silently ignoring errors.
- Do not expose internal technical details to users.
- Use the centralized error-handling approach when available.
- Keep technical logging separate from user-facing error messages.
- Handle network failures and unexpected responses appropriately.

## 10. Code Quality

- Avoid duplicated code.
- Avoid unnecessary comments that simply repeat the implementation.
- Write comments when explaining non-obvious decisions or business rules.
- Remove unused imports and variables.
- Avoid large components with multiple unrelated responsibilities.
- Prefer early returns when they improve readability.
- Do not leave temporary debugging statements in production code.

## 11. Dependencies

Before adding a dependency:

1. Check whether the functionality already exists in the project.
2. Inspect the installed React Native version.
3. Verify compatibility with Android and iOS.
4. Evaluate maintenance, security, and bundle-size impact.
5. Avoid adding a dependency for a small functionality that can be implemented safely with existing tools.

Do not upgrade existing dependencies without evaluating compatibility and potential regressions.

## 12. Git and Development Workflow

- Use descriptive commit messages.
- Keep changes focused on a single task whenever possible.
- Avoid committing secrets, environment files, generated files, or local configuration.
- Review the diff before considering a task complete.
- Do not overwrite unrelated changes.

## 13. AI Development Guidelines

AI coding assistants must:

- Read `CLAUDE.md`, `AGENTS.md`, and relevant documentation before making changes.
- Inspect the actual source code before proposing modifications.
- Follow existing naming, architecture, and implementation patterns.
- Reuse existing services and components when appropriate.
- Avoid creating unnecessary files or abstractions.
- Never assume an endpoint or API contract.
- Explain relevant architectural decisions.
- Report modified files and validation results after completing a task.