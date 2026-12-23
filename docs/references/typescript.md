# TypeScript – Technical Reference

## 1. Purpose

Define TypeScript coding standards, type safety rules, interfaces, generics, DTOs, and data modeling conventions.

TypeScript must be used throughout the React Native application.

## 2. Strict Typing

Enable strict TypeScript configuration.

Recommended configuration:

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

Do not disable strict options to avoid fixing type errors.

## 3. Interfaces and Types

Use interfaces for extensible object contracts and types for unions, intersections, and utility types.

Example:

```ts
export interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  status: VehicleStatus;
}

export type VehicleStatus =
  | 'active'
  | 'inactive'
  | 'maintenance'
  | 'offline';
```

## 4. Avoid Any

Avoid `any`.

Use `unknown` when the type is not known and validate it before accessing its properties.

```ts
function handleResponse(data: unknown): void {
  if (typeof data === 'string') {
    console.log(data);
  }
}
```

## 5. DTOs

Separate API response models from domain entities.

```ts
export interface VehicleResponseDto {
  id: string;
  license_plate: string;
  vehicle_brand: string;
  vehicle_model: string;
  current_status: string;
}
```

Domain model:

```ts
export interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  status: VehicleStatus;
}
```

Use mappers to convert API responses into domain entities.

## 6. Generics

Use generics for reusable, type-safe structures.

```ts
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}
```

## 7. Utility Types

Use built-in utility types when appropriate:

- `Partial<T>`
- `Required<T>`
- `Pick<T, K>`
- `Omit<T, K>`
- `Record<K, T>`
- `Readonly<T>`
- `ReturnType<T>`
- `Parameters<T>`

Example:

```ts
export type UpdateVehicleInput = Partial<
  Pick<Vehicle, 'brand' | 'model' | 'status'>
>;
```

## 8. Enums and Unions

Prefer string literal unions for simple fixed sets of values.

```ts
export type TrackingStatus =
  | 'idle'
  | 'tracking'
  | 'paused'
  | 'error';
```

## 9. Naming Conventions

- Interfaces: PascalCase.
- Types: PascalCase.
- Variables: camelCase.
- Functions: camelCase.
- Constants: UPPER_SNAKE_CASE for global constants.
- Components: PascalCase.
- Files: follow the project's existing naming convention.

## 10. Null Safety

Use optional chaining and nullish coalescing when appropriate.

```ts
const driverName = vehicle.driver?.name ?? 'Unassigned';
```

Do not use non-null assertions without a clear guarantee.

## 11. Type Guards

Use type guards to validate external data.

```ts
function isVehicleStatus(value: unknown): value is VehicleStatus {
  return (
    typeof value === 'string' &&
    ['active', 'inactive', 'maintenance', 'offline'].includes(value)
  );
}
```

## 12. Rules for Claude Code

- Never introduce unnecessary `any`.
- Keep DTOs separate from domain entities.
- Explicitly type public function parameters and return values.
- Use generics for reusable structures.
- Validate external data.
- Prefer immutable data transformations.
- Avoid duplicated type definitions.
- Reuse shared types when appropriate.