# Testing Strategy

## 1. Purpose

This document defines the testing strategy for the Fleet Monitoring Platform mobile application.

The objective is to detect regressions, validate business logic, verify API integration, and maintain application reliability across Android and iOS.

## 2. Testing Principles

- Tests should validate observable behavior.
- Business logic should be testable independently of the UI.
- Critical functionality must have appropriate test coverage.
- Tests should be deterministic and repeatable.
- Avoid testing implementation details unnecessarily.
- Do not depend on production services or real user data.
- Every bug fix should include a regression test when practical.

## 3. Testing Tools

The initial testing strategy uses:

| Tool | Purpose |
|---|---|
| Jest | Test runner and assertions |
| React Native Testing Library | Component and screen testing |
| Jest mocks | Isolate dependencies and external services |

Before installing or configuring testing dependencies, inspect `package.json` and the current project configuration.

Do not introduce another testing framework without a documented reason.

## 4. Testing Levels

### 4.1 Unit Tests

Unit tests validate isolated business logic.

Recommended targets:

- Domain entities.
- Use cases.
- Data transformations.
- Utility functions.
- Validators.
- Custom hooks where appropriate.

Example structure:

```text
features/
└── vehicles/
    ├── domain/
    │   └── usecases/
    │       └── getVehicles.ts
    └── __tests__/
        └── getVehicles.test.ts
```

Unit tests should cover:

- Expected results.
- Invalid inputs.
- Empty values.
- Error scenarios.
- Boundary conditions.

### 4.2 Component Tests

Component tests validate UI behavior using React Native Testing Library.

Recommended targets:

- Reusable components.
- Forms.
- Buttons.
- Lists.
- Loading indicators.
- Error messages.
- Feature screens.

Verify:

- Correct rendering.
- User interactions.
- Input validation.
- Loading and error states.
- Empty states.
- Conditional rendering.

Avoid testing internal implementation details when user-visible behavior is sufficient.

### 4.3 Integration Tests

Integration tests validate interactions between application layers.

Examples:

- Use cases interacting with repository implementations.
- Repositories interacting with mocked API data sources.
- Authentication flows.
- Vehicle listing and detail retrieval.
- Error propagation from API responses.

External dependencies should be mocked or isolated.

Do not require a production backend to execute the regular automated test suite.

### 4.4 End-to-End Tests

End-to-end testing can be introduced for critical application flows when the project has an established E2E framework and environment.

Potential scenarios:

- User login.
- Session restoration.
- Vehicle listing.
- Vehicle detail navigation.
- User logout.

Do not introduce an E2E framework until its compatibility and maintenance requirements have been evaluated.

## 5. Feature Testing Requirements

### Authentication

Test:

- Valid login.
- Invalid credentials.
- Empty form fields.
- Loading state.
- API errors.
- Authenticated session handling.
- Logout behavior.

### Companies

Test:

- Company information retrieval.
- Company details rendering.
- Empty and error states.
- Permissions-dependent UI behavior when applicable.

### Vehicles

Test:

- Vehicle listing.
- Pagination behavior.
- Vehicle details.
- Status display.
- Filtering by supported parameters.
- API errors.
- Empty results.

### Tracking and Geolocation

Tracking and geolocation tests must be based on confirmed backend and product requirements.

Once their contracts are available, test:

- Permission handling.
- Location availability.
- Location updates.
- Invalid or unavailable location data.
- Network failures during transmission.

Do not create tests that assume unimplemented endpoints or undocumented business rules.

## 6. API Testing

API integration tests should validate the application against the documented backend contract.

The current API documentation is based on the Postman collection.

Confirmed API areas:

- Health checks.
- Authentication.
- Companies.
- Vehicles.

Tracking, alerts, trips, and telemetry API tests remain pending until their backend contracts are defined.

For API tests:

- Mock successful responses.
- Mock documented error status codes.
- Verify request methods and paths.
- Verify authentication headers.
- Verify supported query parameters.
- Avoid assuming undocumented response fields.

## 7. Test Data and Mocking

- Use predictable test data.
- Avoid personal or production data.
- Mock network requests when testing isolated application logic.
- Keep reusable mocks and fixtures organized.
- Reset mocks between tests when necessary.
- Avoid shared mutable state between test cases.

Example:

```typescript
export const mockVehicle = {
  id: 'vehicle-001',
  plate: 'ABC123',
  brand: 'Volvo',
  model: 'FH16',
  year: 2022,
  status: 'active' as const,
};
```

The mock represents a test fixture and must be aligned with the actual domain model.

## 8. Test Organization

Recommended structure:

```text
src/
└── features/
    └── vehicles/
        ├── data/
        ├── domain/
        ├── presentation/
        └── __tests__/
            ├── getVehicles.test.ts
            └── VehicleCard.test.tsx

__tests__/
├── setup/
├── mocks/
└── fixtures/
```

Keep tests close to their feature when practical.

Use the root `__tests__` directory for shared test configuration, mocks, and fixtures.

## 9. Test Naming

Use descriptive names that explain the expected behavior.

Example:

```typescript
describe('GetVehiclesUseCase', () => {
  it('should return vehicles when the repository succeeds', async () => {
    // Test implementation
  });

  it('should propagate the repository error', async () => {
    // Test implementation
  });
});
```

Avoid vague names such as `test 1`, `works`, or `should work correctly`.

## 10. Execution and Validation

Before completing a task:

1. Run the relevant unit tests.
2. Run component tests affected by the changes.
3. Run the project's configured TypeScript checks.
4. Run linting when configured.
5. Validate Android or iOS builds when the change affects native configuration.
6. Review failures and distinguish existing failures from regressions.

Use the actual scripts defined in `package.json`. Do not assume command names or configuration that do not exist.

## 11. Coverage

Coverage should help identify untested critical behavior, not become a target that encourages meaningless tests.

Prioritize:

- Authentication and session handling.
- Business rules.
- Data transformations.
- API integration.
- Permission handling.
- Critical user flows.

## 12. Definition of Done

A development task is considered complete when:

- Relevant tests have been created or updated.
- Tests pass, or existing failures are documented.
- TypeScript checks pass when configured.
- No unintended regressions are identified.
- The implementation follows the documented architecture.
- Any testing limitations are reported.