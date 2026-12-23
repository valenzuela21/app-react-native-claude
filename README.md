# Mobile Documentation Fleet App

## 1. Overview

This directory contains the technical documentation for the Fleet Monitoring Platform mobile application.

The documentation defines the application architecture, backend integration, development standards, testing strategy, security guidelines, and technical references.

It serves as the main source of technical guidance for developers and AI coding assistants.

## 2. Documentation Structure

```text
docs/
├── README.md
│
├── architecture/
│   ├── system-architecture.md
│   └── backend-architecture.md
│
├── development/
│   ├── coding-standards.md
│   ├── testing-strategy.md
│   └── security.md
│
├── references/
│   ├── react-native.md
│   ├── typescript.md
│   ├── navigation.md
│   ├── state-management.md
│   ├── networking.md
│   ├── geolocation.md
│   ├── notifications.md
│   └── native-modules.md
│
└── requirements/
    ├── business-rules.md
    └── functional-requirements.md
```

## 3. Architecture

Documents related to the application's structure, technical decisions, and backend integration.

| Document | Description |
|---|---|
| [System Architecture](architecture/system-architecture.md) | Overall mobile application architecture and module organization. |
| [Backend Architecture](architecture/backend-architecture.md) | Backend API contracts, authentication, endpoints, and integration rules. |

## 4. Development Guidelines

Documents defining how the application should be developed, tested, and secured.

| Document | Description |
|---|---|
| [Coding Standards](docs/development/coding-standards.md) | Naming conventions, TypeScript rules, architecture, and implementation standards. |
| [Testing Strategy](docs/development/testing-strategy.md) | Unit, component, integration, and end-to-end testing guidelines. |
| [Security](docs/development/security.md) | Authentication, secure storage, authorization, data protection, and platform security. |
| [MVP Implementation Notes](docs/development/mvp-implementation.md) | What the mobile MVP actually implements, the decisions taken, and the open backend contract questions. |

## 5. Technical References

Technical references provide guidance for specific technologies and application capabilities.

| Document | Description |
|---|---|
| [React Native](references/react-native.md) | React Native development conventions and platform considerations. |
| [TypeScript](references/typescript.md) | TypeScript configuration, types, and conventions. |
| [Navigation](references/navigation.md) | Application navigation structure and routing conventions. |
| [State Management](references/state-management.md) | Application state management approach. |
| [Networking](references/networking.md) | HTTP communication, Axios configuration, and API integration. |
| [Geolocation](references/geolocation.md) | Location services and platform permission considerations. |
| [Notifications](references/notifications.md) | Push notification architecture and integration guidance. |
| [Native Modules](references/native-modules.md) | Android and iOS native integrations. |

## 6. Requirements

The `requirements/` directory contains the functional and non-functional requirements.

| Document | Description |
|---|---|
| [Business Rules](docs/requeriments/business-rules.md) | Multi-tenancy, vehicles, drivers, telemetry, monitoring, alerts, and audit rules. Initial proposal pending business validation. |
| [Functional Requirements](docs/requeriments/functional-requirements.md) | Functional modules (authentication, companies, vehicles, drivers, monitoring, telemetry, alerts, reports), implementation workflow, and feature status values. |

These documents are written in Spanish.

New requirements must be based on confirmed product specifications or approved technical decisions.

Do not create assumptions about application behavior and document them as confirmed requirements.

## 7. Documentation Rules

All documentation must follow these principles:

- Keep technical information consistent with the actual source code.
- Document confirmed behavior and technical decisions.
- Do not invent API endpoints, request parameters, or response structures.
- Update documentation when architecture or implementation changes.
- Identify pending decisions and undocumented integrations.
- Prefer clear examples over ambiguous descriptions.
- Keep documents focused on their specific responsibilities.

## 8. Source of Truth

When information differs between documents and the implementation, investigate the actual source code and confirmed backend contracts before making changes.

Use the following references:

1. Existing application source code for implemented behavior.
2. Backend API documentation and confirmed contracts for API behavior.
3. Project configuration and installed dependencies for technical compatibility.
4. Approved product requirements for functional behavior.
5. Architecture and development documentation for agreed conventions.

Do not silently replace confirmed behavior with assumptions.

## 9. AI Coding Assistants

AI coding assistants must read the relevant documentation before implementing changes.

At minimum:

- Read `CLAUDE.md` and `AGENTS.md`.
- Read the relevant architecture documentation.
- Follow the coding standards.
- Follow the testing strategy.
- Respect security guidelines.
- Inspect existing code before introducing new implementations.
- Update documentation when a technical decision changes.

When information is missing, ask for clarification or explicitly identify the missing requirement instead of inventing it.

## 10. Maintenance

Documentation should evolve together with the application.

Whenever a significant technical change is introduced:

- Update the affected document.
- Remove outdated instructions.
- Keep examples aligned with the actual implementation.
- Record unresolved decisions when necessary.

The objective is to keep this documentation accurate, useful, and aligned with the current state of the mobile application.