## 12. Offline-First Architecture

The mobile application must support an Offline-First architecture for critical fleet monitoring operations, especially GPS location tracking and telemetry collection.

The application must continue collecting and storing location data when network connectivity is unavailable.

Connectivity must not be a requirement for capturing and persisting GPS coordinates.

### 12.1 Main Objectives

- Collect GPS coordinates without an active internet connection.
- Persist location data locally.
- Prevent data loss when the application loses connectivity.
- Synchronize pending records automatically when connectivity is restored.
- Support batch synchronization with the backend.
- Avoid duplicate location records.
- Maintain data integrity during interrupted synchronization.
- Optimize battery consumption and network usage.

### 12.2 Recommended Technologies

Evaluate the following technologies:

| Technology | Purpose |
|---|---|
| SQLite | Local relational persistence. |
| WatermelonDB | Reactive local database designed for large datasets and synchronization workflows. |
| React Native SQLite | Direct SQLite integration. |
| NetInfo | Network connectivity monitoring. |
| Axios | Backend communication and synchronization requests. |

Official documentation:

- SQLite: https://www.sqlite.org/docs.html
- WatermelonDB: https://watermelondb.dev/
- React Native NetInfo: https://github.com/react-native-netinfo/react-native-netinfo
- React Native: https://reactnative.dev/docs/architecture

The final database implementation must be selected according to project requirements, expected data volume, query complexity, and compatibility with the installed React Native architecture.

Do not introduce multiple local database engines without a justified technical requirement.

### 12.3 Offline-First Data Flow

The application must follow this general workflow:

```text
GPS Location Provider
        |
        v
Location Tracking Service
        |
        v
Validate Location Data
        |
        v
Local Persistence (SQLite)
        |
        v
Pending Synchronization Queue
        |
        v
Check Network Connectivity
        |
        +----------------------+
        |                      |
        v                      v
    Offline                 Online
        |                      |
        v                      v
 Keep Data Locally       Batch Synchronization
                               |
                               v
                         Backend API
                               |
                               v
                        Confirm Response
                               |
                               v
                      Mark Records as Synced
```

Local persistence must happen before attempting network synchronization.

The application must never discard a valid location record simply because the backend is unavailable.

### 12.4 Local Database Structure

Location records must be persisted locally before synchronization.

Suggested structure:

```text
core/
├── database/
│   ├── database.ts
│   ├── migrations/
│   └── schemas/
│
└── synchronization/
    ├── sync.service.ts
    ├── sync.queue.ts
    ├── sync.scheduler.ts
    ├── sync.types.ts
    └── sync.utils.ts
```

Suggested location record:

```ts
export type SyncStatus =
  | 'pending'
  | 'syncing'
  | 'synced'
  | 'failed';

export interface LocationRecord {
  id: string;
  vehicleId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  recordedAt: string;
  createdAt: string;
  syncStatus: SyncStatus;
  retryCount: number;
}
```

Requirements:

- Every record must have a unique identifier generated locally.
- Store the original GPS capture timestamp.
- Preserve the order of location records.
- Track synchronization status.
- Keep retry information.
- Associate records with the correct vehicle and authenticated account.
- Use database migrations when the schema changes.

The backend must define how locally generated identifiers are handled during ingestion.

### 12.5 Batch Synchronization

When connectivity becomes available, the synchronization service must identify pending location records and send them to the backend in batches.

Example payload:

```json
{
  "locations": [
    {
      "id": "location-001",
      "vehicleId": "vehicle-123",
      "latitude": 4.711,
      "longitude": -74.0721,
      "recordedAt": "2026-12-23T14:30:00Z"
    },
    {
      "id": "location-002",
      "vehicleId": "vehicle-123",
      "latitude": 4.712,
      "longitude": -74.0731,
      "recordedAt": "2026-12-23T14:31:00Z"
    }
  ]
}
```

The payload is illustrative. The actual request contract must follow the backend API specification.

Synchronization requirements:

1. Retrieve pending records from the local database.
2. Group records into configurable batches.
3. Mark records as syncing.
4. Send the batch to the backend.
5. Process the backend response.
6. Mark confirmed records as synced.
7. Return unsuccessful records to a retryable state.
8. Preserve records that have not been acknowledged.
9. Continue processing remaining batches.

Do not mark an entire batch as synchronized if the backend only confirms some records.

### 12.6 Idempotency and Duplicate Prevention

Synchronization must be idempotent.

The same location record may be transmitted multiple times because of network interruptions, timeouts, or application restarts.

Requirements:

- Use stable client-generated record identifiers.
- The backend must support duplicate detection or idempotent ingestion.
- Avoid generating new identifiers when retrying an existing record.
- Preserve the original capture timestamp.
- Handle partial batch acknowledgements.
- Do not delete local records before backend confirmation.

The mobile application and backend must agree on the idempotency contract.

### 12.7 Network Connectivity

Use NetInfo or the project's established connectivity library to observe network changes.

Connectivity state must not be treated as proof that the backend is reachable.

The synchronization service must also handle:

- DNS failures.
- Request timeouts.
- Backend unavailability.
- Interrupted uploads.
- Authentication expiration.
- Partial responses.
- Network changes during synchronization.

A failed request must not result in data loss.

### 12.8 Retry Strategy

Implement a controlled retry mechanism.

Recommended behavior:

- Retry transient network failures.
- Use exponential backoff with jitter.
- Limit retry frequency.
- Preserve failed records.
- Distinguish temporary failures from permanent validation errors.
- Resume synchronization after application restarts.

Example retry delays:

```text
First retry:       5 seconds
Second retry:     15 seconds
Third retry:      30 seconds
Fourth retry:     60 seconds
Subsequent:       Exponential backoff with a maximum delay
```

These values are initial configuration examples and must be adjusted according to backend and operational requirements.

### 12.9 Synchronization Triggers

Synchronization may be triggered by:

- Network connectivity restoration.
- Application startup.
- Application foreground activation.
- A configurable periodic background task.
- Manual retry initiated by the user.

Background synchronization is subject to Android and iOS operating system restrictions.

Do not assume background tasks execute at exact intervals.

For critical tracking requirements, evaluate native background execution capabilities separately.

### 12.10 Data Retention and Cleanup

Local location records must be retained until successful backend acknowledgement.

After successful synchronization:

- Mark records as synchronized.
- Apply the configured retention policy.
- Remove old synchronized records only when safe.
- Never automatically delete unacknowledged records.
- Protect local databases containing sensitive location information.

Define storage limits and retention policies to prevent unbounded local database growth.

### 12.11 Offline-First Security

- Protect local database access.
- Avoid storing authentication tokens inside ordinary location records.
- Associate records with the correct user and vehicle.
- Prevent unauthorized synchronization.
- Use HTTPS for backend communication.
- Handle logout and account changes without mixing data between accounts.
- Define an explicit policy for pending records when a user logs out.

### 12.12 Rules for AI Assistants

1. Always persist location records before network transmission.
2. Never depend exclusively on network availability to capture coordinates.
3. Never discard unacknowledged records.
4. Implement batch synchronization.
5. Preserve unique record identifiers across retries.
6. Support partial synchronization responses.
7. Implement retry and backoff mechanisms.
8. Avoid duplicate synchronization workers.
9. Consider database migrations and local storage limits.
10. Verify background execution behavior on physical Android and iOS devices.
11. Follow the confirmed backend ingestion contract.
12. Add tests for offline capture, reconnection, retries, partial batches, and application restarts.

## 13. Mobile CI/CD and Deployment

The mobile application must implement a Continuous Integration and Continuous Delivery (CI/CD) pipeline to automate quality checks, testing, application builds, signing, and distribution.

The deployment process must support Android and iOS.

### 13.1 Main Objectives

- Automate code validation.
- Execute linting and TypeScript checks.
- Run automated tests.
- Build Android and iOS applications.
- Manage application signing securely.
- Distribute development and testing builds.
- Support staging and production environments.
- Reduce manual deployment operations.
- Maintain reproducible application builds.

### 13.2 Recommended Technologies

| Technology | Responsibility |
|---|---|
| GitHub Actions | CI/CD pipeline orchestration. |
| Fastlane | Native application build, signing, and distribution automation. |
| Gradle | Android build system. |
| Xcode | iOS build system. |
| CocoaPods | iOS native dependency management when applicable. |
| Firebase App Distribution | Android and iOS testing distribution. |
| TestFlight | iOS beta distribution. |
| Google Play Console | Android application distribution. |
| App Store Connect | iOS application distribution. |

Official documentation:

- GitHub Actions: https://docs.github.com/en/actions
- Fastlane: https://docs.fastlane.tools/
- Android Gradle: https://developer.android.com/build
- Apple Developer: https://developer.apple.com/
- TestFlight: https://developer.apple.com/testflight/
- Firebase App Distribution: https://firebase.google.com/docs/app-distribution

### 13.3 CI/CD Architecture

The pipeline must follow this general workflow:

```text
Developer
    |
    v
Git Push / Pull Request
    |
    v
GitHub Actions
    |
    v
Install Dependencies
    |
    v
Code Quality Checks
    |
    +----------------------+
    |                      |
    v                      v
 TypeScript             ESLint
    |                      |
    +----------+-----------+
               |
               v
        Automated Tests
               |
               v
        Build Validation
               |
               v
       Platform Selection
          /         \
         v           v
      Android       iOS
         |           |
         v           v
      Gradle        Xcode
         |           |
         v           v
      Signing      Signing
         |           |
         v           v
    Distribution  Distribution
```

### 13.4 Recommended Directory Structure

Automation configuration should remain outside the application source code.

```text
project/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── android-build.yml
│       ├── ios-build.yml
│       └── release.yml
│
├── fastlane/
│   ├── Appfile
│   ├── Fastfile
│   └── Matchfile
│
├── android/
├── ios/
├── src/
├── references/
├── package.json
└── Gemfile
```

The actual files must reflect the project's React Native configuration.

### 13.5 Continuous Integration

Every pull request and relevant branch update must execute automated validation.

Required checks:

- Dependency installation.
- TypeScript compilation.
- ESLint.
- Unit tests.
- Relevant integration tests.
- Build validation when appropriate.

Example validation commands:

```bash
npm ci
npx tsc --noEmit
npm run lint
npm test -- --runInBand
```

Adapt commands to the scripts and package manager actually configured in `package.json`.

A pull request should not be approved when required quality checks fail.

### 13.6 Android Build Automation

Use Gradle and Fastlane to automate Android builds.

Supported build variants may include:

- Development.
- Staging.
- Production.

Example Fastlane configuration:

```ruby
default_platform(:android)

platform :android do

  desc "Build Android staging APK"

  lane :staging do
    gradle(
      task: "assemble",
      flavor: "staging",
      build_type: "Release"
    )
  end

  desc "Build Android production bundle"

  lane :production do
    gradle(
      task: "bundle",
      flavor: "production",
      build_type: "Release"
    )
  end

end
```

The flavor names are examples. They must match the actual Gradle product flavors configured in the project.

Production builds must use secure signing credentials.

### 13.7 iOS Build Automation

Use Xcode and Fastlane to automate iOS builds.

Example Fastlane configuration:

```ruby
default_platform(:ios)

platform :ios do

  desc "Build iOS application"

  lane :staging do
    build_app(
      scheme: "FleetApp-Staging",
      export_method: "app-store"
    )
  end

  desc "Build and upload production application"

  lane :production do
    build_app(
      scheme: "FleetApp",
      export_method: "app-store"
    )

    upload_to_testflight
  end

end
```

The schemes and signing configuration must match the actual iOS project.

Use App Store Connect API keys for automated distribution when appropriate.

### 13.8 Distribution Environments

The pipeline must support different distribution environments.

**Development**

- Internal development builds.
- Debugging and integration validation.
- Developer testing.

**Staging**

- QA and acceptance testing.
- Backend staging integration.
- Internal distribution.
- Pre-production validation.

**Production**

- Release builds.
- Production API configuration.
- Store submission.
- Controlled release process.

Production releases must require explicit approval or an authorized release event.

### 13.9 Application Signing and Secrets

Signing credentials must never be committed to Git.

Sensitive configuration must be managed using GitHub Actions Secrets or another approved secrets manager.

Android secrets may include:

- Android keystore.
- Keystore password.
- Key alias.
- Key password.

iOS secrets may include:

- App Store Connect API credentials.
- Signing certificates.
- Provisioning profiles.
- Match repository credentials, if using Fastlane Match.

Requirements:

- Never expose secrets in logs.
- Never hardcode credentials in workflows.
- Restrict secret access by environment.
- Use least-privilege permissions.
- Separate staging and production credentials where appropriate.
- Rotate credentials when required.

### 13.10 GitHub Actions Workflow Standards

Workflows must:

- Use explicit permissions.
- Pin third-party actions to reviewed versions or commit SHAs.
- Avoid exposing secrets to untrusted pull requests.
- Use dependency caching appropriately.
- Support controlled concurrency.
- Fail when required validation steps fail.
- Preserve build artifacts when needed.
- Separate validation from production deployment.
- Use protected environments for production releases.

iOS builds require a macOS runner with compatible Xcode tooling.

Android builds may run on Linux runners.

### 13.11 Build Versioning

Maintain consistent application versioning.

The release process must manage:

- Application version.
- Android versionCode.
- iOS build number.
- Release environment.
- Git commit reference.

Every distributed build should be traceable to a specific source revision.

### 13.12 Release Process

The production release process should follow:

1. Validate the release branch.
2. Execute quality checks.
3. Run automated tests.
4. Build Android and iOS applications.
5. Sign the applications.
6. Generate release artifacts.
7. Distribute to the appropriate testing or production channel.
8. Validate the distributed build.
9. Approve production release.
10. Record release metadata.

Store publication should be a controlled process rather than an automatic consequence of every Git push.

### 13.13 Rules for AI Assistants

1. Inspect the existing CI/CD configuration before making changes.
2. Reuse existing GitHub Actions workflows.
3. Do not duplicate build or release processes.
4. Verify Android and iOS build configurations.
5. Never commit signing credentials or secrets.
6. Verify Fastlane compatibility with the installed native tooling.
7. Do not assume application flavors or schemes exist.
8. Separate development, staging, and production.
9. Ensure builds can be traced to Git commits.
10. Execute validation before proposing production deployment.
11. Never trigger production publication without explicit authorization.
12. Document required secrets and environment variables without exposing their values.