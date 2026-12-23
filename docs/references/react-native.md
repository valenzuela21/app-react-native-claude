# React Native – Technical Reference

## 1. Purpose

This document defines the technical standards, development guidelines, architecture principles, and best practices for React Native development in this project.

Claude Code must consult this document before implementing, modifying, or refactoring React Native components.

## 2. Core Principles

- Use TypeScript as the primary development language.
- Prefer functional components.
- Use React Hooks instead of class components.
- Keep components small, reusable, and focused on a single responsibility.
- Separate business logic from UI components.
- Avoid unnecessary dependencies.
- Follow the existing project architecture.
- Prioritize performance, maintainability, scalability, and readability.

## 3. Component Development

Use functional components with explicit prop types.

Example:

```tsx
import React from 'react';
import { Text, View } from 'react-native';

interface VehicleCardProps {
  name: string;
  plate: string;
  status: 'active' | 'inactive';
}

export function VehicleCard({
  name,
  plate,
  status,
}: VehicleCardProps) {
  return (
    <View>
      <Text>{name}</Text>
      <Text>{plate}</Text>
      <Text>{status}</Text>
    </View>
  );
}
```

### Rules

- Use named exports by default.
- Define props using interfaces or types.
- Avoid components with excessive responsibilities.
- Extract reusable UI into shared components.
- Avoid duplicating business logic.
- Do not place API requests directly inside presentational components.

## 4. React Hooks

Use hooks to manage component lifecycle and local state.

Recommended hooks:

- `useState`: Local component state.
- `useEffect`: Synchronization with external systems.
- `useMemo`: Expensive derived calculations.
- `useCallback`: Stable callback references when useful.
- `useRef`: Mutable references without triggering renders.
- Custom hooks: Reusable stateful logic.

Example:

```tsx
import { useEffect, useState } from 'react';

export function useVehicleStatus(vehicleId: string) {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        // Call the appropriate application service.
      } finally {
        if (active) setLoading(false);
      }
    }

    loadStatus();

    return () => {
      active = false;
    };
  }, [vehicleId]);

  return { status, loading };
}
```

Avoid using effects for values that can be calculated directly during rendering.

## 5. Performance

Follow these guidelines:

- Use `FlatList` or `SectionList` for large datasets.
- Provide stable keys.
- Avoid unnecessary state updates.
- Avoid creating expensive objects and functions repeatedly when profiling shows a problem.
- Use pagination for large collections.
- Optimize images and avoid loading full-resolution assets unnecessarily.
- Avoid deeply nested component trees.
- Use React Native DevTools and profiling tools to identify bottlenecks.

Example:

```tsx
import { FlatList } from 'react-native';

<FlatList
  data={vehicles}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => (
    <VehicleCard
      name={item.name}
      plate={item.plate}
      status={item.status}
    />
  )}
/>
```

## 6. Styling

- Use `StyleSheet.create` for reusable styles.
- Keep styles close to their components.
- Avoid excessive inline styling.
- Use shared design tokens for colors, spacing, typography, and borders.
- Support different screen sizes.
- Respect safe areas.
- Avoid fixed dimensions when responsive layouts are appropriate.

## 7. Error Handling

- Handle loading, success, empty, and error states.
- Do not silently ignore exceptions.
- Avoid exposing internal errors to users.
- Use centralized error handling where possible.
- Log useful diagnostic information without exposing tokens or sensitive data.

## 8. Project Architecture

Follow the project architecture:

```text
src/
├── app/
├── core/
├── shared/
└── features/
    ├── auth/
    ├── dashboard/
    ├── vehicles/
    ├── tracking/
    ├── geolocation/
    └── alerts/
```

Each feature should be independent and organized according to its responsibilities.

## 9. Accessibility

- Use accessible labels.
- Support screen readers.
- Maintain adequate touch target sizes.
- Avoid communicating status only through colors.
- Provide accessible descriptions for interactive elements.

## 10. Security

- Never hardcode credentials.
- Never store authentication tokens in plain AsyncStorage.
- Use secure storage for sensitive credentials.
- Validate external data.
- Avoid exposing sensitive vehicle or user information in logs.

## 11. Rules for Claude Code

Before implementing React Native functionality:

1. Inspect the existing component structure.
2. Reuse existing shared components.
3. Follow the established architecture.
4. Avoid unnecessary dependencies.
5. Use TypeScript strictly.
6. Handle all relevant UI states.
7. Verify compatibility with the installed React Native version.
8. Do not introduce architectural changes without justification.