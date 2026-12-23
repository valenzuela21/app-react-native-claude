# Security Guidelines

## 1. Purpose

This document defines security guidelines for the Fleet Monitoring Platform mobile application.

The application handles authentication credentials, company information, vehicle information, and potentially sensitive operational and location data.

Security must be considered throughout development, testing, deployment, and maintenance.

## 2. Security Principles

- Never expose credentials, tokens, or secrets.
- Apply the principle of least privilege.
- Protect sensitive information at rest and in transit.
- Validate data received from external sources.
- Avoid exposing internal implementation details.
- Respect company-level data isolation enforced by the backend.
- Do not rely exclusively on frontend validation for authorization.

## 3. Authentication

The backend uses Bearer token authentication.

The mobile application must:

- Authenticate through the documented login endpoint.
- Store authentication tokens using an appropriate secure storage mechanism.
- Include the Bearer token in authenticated API requests.
- Avoid storing tokens in plain-text storage.
- Never hardcode credentials or authentication tokens.
- Clear the local session when the user logs out.
- Handle unauthorized responses consistently.

Do not implement a refresh-token flow unless the backend explicitly supports it.

## 4. Secure Storage

Sensitive values must not be stored in plain-text storage.

Use an appropriate platform-backed secure storage solution for:

- Authentication tokens.
- Sensitive session information.
- Other credentials when required.

Before selecting or adding a secure storage library:

1. Inspect existing project dependencies.
2. Verify compatibility with the installed React Native version.
3. Confirm Android and iOS support.
4. Evaluate the library's security and maintenance status.

AsyncStorage must not be used as the storage mechanism for JWT or other sensitive authentication credentials.

Non-sensitive preferences may use ordinary application storage when appropriate.

## 5. API Communication

All API requests must use the centralized Axios configuration.

Security requirements:

- Use HTTPS in production.
- Never disable TLS certificate validation in production.
- Attach authentication headers through the centralized networking layer.
- Do not log authorization headers.
- Avoid exposing sensitive request or response payloads.
- Use environment-based configuration for API URLs.
- Do not include secrets in frontend environment variables.

Important: values bundled into a mobile application must be considered accessible to someone who can inspect the application package. Environment variables do not make embedded secrets secure.

## 6. Authorization and Roles

The backend defines these roles:

- `platform_admin`
- `company_admin`
- `operator`

The mobile application may use role information to adapt navigation and user interface behavior.

However:

- The backend is the source of truth for authorization.
- Frontend role checks are not a security boundary.
- Every protected operation must be validated by the backend.
- The application must not assume that hiding a button prevents unauthorized access.

The backend is responsible for enforcing company isolation and resource permissions.

## 7. Multi-Tenancy and Data Isolation

The platform supports multiple companies.

The mobile application must:

- Use the authenticated session associated with the current user.
- Avoid mixing data between company sessions.
- Clear or invalidate company-specific cached data when the session changes.
- Avoid trusting client-supplied company identifiers as proof of access.
- Handle backend authorization failures without exposing other companies' information.

The backend must enforce tenant isolation on every relevant operation.

## 8. Sensitive Data and Logging

Never log:

- Passwords.
- Bearer tokens.
- Authentication headers.
- Sensitive personal information.
- Confidential company information.
- Precise location data unless explicitly required and safely handled.

Production logs should contain only the minimum information required for diagnostics.

Error messages displayed to users must not reveal:

- Stack traces.
- Internal server details.
- Database queries.
- Infrastructure credentials.
- Sensitive API payloads.

## 9. Input Validation

Validate user input before submitting it to the backend.

Examples:

- Required fields.
- Email format.
- Password requirements defined by the backend.
- Vehicle plate format according to confirmed business rules.
- Numeric ranges where applicable.

Client-side validation improves usability but does not replace backend validation.

Do not invent validation rules that have not been established by product or backend requirements.

## 10. Geolocation and Permissions

Geolocation data can be sensitive.

When tracking functionality is implemented:

- Request location permissions only when necessary.
- Explain the purpose of location access to the user.
- Respect Android and iOS permission requirements.
- Handle denied and restricted permissions.
- Avoid collecting location data without a defined product requirement.
- Do not expose precise coordinates in logs or analytics.
- Define retention and transmission behavior with the backend and product requirements.

Background location collection must only be implemented when explicitly required and supported by the platform configuration.

## 11. Environment Configuration

- Keep local environment files out of version control.
- Maintain an example environment file without real secrets.
- Never commit passwords, tokens, private keys, or certificates.
- Separate development, staging, and production configurations.
- Validate required configuration during application startup.

Example:

```text
.env
.env.example
```

The example file may contain non-sensitive configuration placeholders, but must never contain real credentials.

## 12. Dependency Security

Before adding or upgrading a dependency:

- Verify its source and maintenance status.
- Review known security issues.
- Check compatibility with the React Native version.
- Avoid unnecessary native dependencies.
- Keep dependencies updated through a controlled process.

Do not introduce packages that are unmaintained or have unresolved critical security issues without explicit technical approval.

## 13. Error and Session Handling

- Handle expired or invalid authentication sessions consistently.
- Do not expose backend stack traces.
- Clear sensitive local session information during logout.
- Prevent stale user data from being displayed after account changes.
- Avoid infinite retry loops for unauthorized requests.
- Ensure that errors do not leak sensitive information.

A token refresh mechanism must not be assumed unless documented by the backend.

## 14. Platform Security

Android and iOS security configurations must be reviewed before release.

Consider:

- Secure storage implementation.
- Application permissions.
- Network security configuration.
- Debug-only configuration.
- Release build configuration.
- Protection of signing credentials.
- Safe handling of deep links and external navigation.

Native security configuration must be verified against the actual Android and iOS project files.

## 15. Security Review Checklist

Before releasing a feature, verify:

- [ ] No hardcoded credentials or secrets.
- [ ] Authentication tokens use secure storage.
- [ ] Sensitive information is not written to logs.
- [ ] API communication uses the correct environment.
- [ ] Production requests use HTTPS.
- [ ] Backend authorization is respected.
- [ ] Company-specific data is not reused across sessions.
- [ ] Input validation is implemented where appropriate.
- [ ] Permissions are requested only when necessary.
- [ ] No sensitive information is exposed in error messages.
- [ ] Dependencies have been reviewed.

## 16. Security Responsibility

Security is a shared responsibility between the mobile application, backend services, infrastructure, and development team.

The mobile application must implement secure client-side practices, but authentication, authorization, tenant isolation, and protected resource access must ultimately be enforced by the backend.