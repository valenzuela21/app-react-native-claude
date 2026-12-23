# Backend Architecture – Fleet Monitoring Platform

## 1. Overview

The mobile application communicates with a REST API developed in Go.

The backend provides services for:

- Authentication and user sessions.
- Company management.
- Vehicle management.
- Health monitoring.

**Base URL (development):**

```text
http://localhost:8080
```

**API prefix:**

```text
/api/v1
```

**Content-Type:**

```text
application/json
```

**Authentication:**

Bearer Token (JWT).

The API contract is based on `postman_collection.json`.

---

## 2. API Configuration

The API base URL must be configured using environment variables.

Example:

```env
API_BASE_URL=http://localhost:8080
API_VERSION=/api/v1
```

Do not hardcode API URLs inside features or repositories.

Centralize the HTTP client in:

```text
src/core/api/axios.ts
```

Authentication interceptors:

```text
src/core/api/interceptors.ts
```

---

## 3. Authentication

### 3.1 Register

Creates a company and its first administrator in a single transaction.

**Endpoint**

```http
POST /api/v1/auth/register
```

Authentication: Not required.

**Request**

```json
{
  "company_name": "Transportes Demo",
  "tax_id": "900123456",
  "company_email": "contacto@demo.com",
  "company_phone": "3001234567",
  "admin_name": "Ada Lovelace",
  "admin_email": "ada@demo.com",
  "password": "clave-segura-123"
}
```

**Expected status:** 201 Created.

**Documented errors:**

- 409: Tax ID or email already exists.

The response includes company information under `data.company`, including its ID.

### 3.2 Login

Authenticates an existing user.

**Endpoint**

```http
POST /api/v1/auth/login
```

Authentication: Not required.

**Request**

```json
{
  "email": "ada@demo.com",
  "password": "clave-segura-123"
}
```

**Expected status:** 200 OK.

The Postman collection accesses:

```text
data.token
data.user.company_id
data.user.role
```

The application must persist the authentication token using secure storage.

The exact complete response DTO must be verified against the backend implementation.

**Documented errors:**

- 401: Invalid credentials.
- 403: User is disabled.

### 3.3 Get authenticated user

Retrieves the authenticated user using the current token.

**Endpoint**

```http
GET /api/v1/auth/me
```

Authentication: Bearer Token.

The response represents the user associated with the supplied token.

---

## 4. Companies

### 4.1 List companies

```http
GET /api/v1/companies
```

Authentication: Bearer Token.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| page | number | Page number |
| page_size | number | Number of records |
| search | string | Search filter |
| is_active | boolean | Active status filter |

Example:

```http
GET /api/v1/companies?page=1&page_size=20
```

**Business rules:**

- Users without `platform_admin` receive only their own company.
- For those users, the total is 1 regardless of filters.

### 4.2 Create company

```http
POST /api/v1/companies
```

Authentication: Bearer Token.

Required role: `platform_admin`.

**Request**

```json
{
  "name": "Transportes Norte",
  "tax_id": "901987654",
  "email": "contacto@norte.com",
  "phone": "3012223344"
}
```

A `company_admin` receives 403 Forbidden.

### 4.3 Get company details

```http
GET /api/v1/companies/:companyId
```

Authentication: Bearer Token.

**Business rules:**

- Access is restricted according to the authenticated user.
- Requesting another company's details returns 404 instead of 403.

### 4.4 Update company

```http
PATCH /api/v1/companies/:companyId
```

Authentication: Bearer Token.

Supported fields:

- name
- email
- phone
- is_active

`is_active` can only be modified by `platform_admin`.

Example:

```json
{
  "name": "Transportes Demo SAS",
  "phone": "3009876543"
}
```

---

## 5. Vehicles

### 5.1 List vehicles

```http
GET /api/v1/vehicles
```

Authentication: Bearer Token.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| page | number | Page number |
| page_size | number | Maximum 100 |
| status | string | Vehicle status |
| plate | string | License plate filter |
| fleet_id | string | Fleet identifier |

Example:

```http
GET /api/v1/vehicles?page=1&page_size=20
```

**Business rules:**

- Results are always restricted to the company associated with the token.
- Maximum page_size: 100.

### 5.2 Create vehicle

```http
POST /api/v1/vehicles
```

Authentication: Bearer Token.

**Request**

```json
{
  "plate": "ABC123",
  "brand": "Volvo",
  "model": "FH16",
  "year": 2022,
  "vin": "YV2A1B2C3D4E5F6G7"
}
```

**Business rules:**

- Only `plate` is mandatory.
- Plate length: 4–20 characters.
- Plate must be unique within the company.
- New vehicles are created with `active` status.
- The client must not send `status` during creation.

**Documented error:**

- 409: Duplicate plate.

### 5.3 Get vehicle details

```http
GET /api/v1/vehicles/:vehicleId
```

Authentication: Bearer Token.

The vehicle ID must be supplied as a path parameter.

### 5.4 Update vehicle

```http
PATCH /api/v1/vehicles/:vehicleId
```

Authentication: Bearer Token.

Supported status values:

- active
- inactive
- maintenance

Example:

```json
{
  "status": "maintenance",
  "model": "FH16 Globetrotter"
}
```

Updates are partial.

### 5.5 Delete vehicle

```http
DELETE /api/v1/vehicles/:vehicleId
```

Authentication: Bearer Token.

Required roles:

- company_admin
- platform_admin

**Response:** 204 No Content.

An `operator` receives 403 Forbidden.

---

## 6. Authentication and Authorization

All protected requests must include:

```http
Authorization: Bearer <access_token>
```

The token is obtained through:

```http
POST /api/v1/auth/login
```

The mobile application must:

1. Authenticate the user.
2. Store the token securely.
3. Attach the token to protected requests.
4. Handle authentication errors centrally.
5. Clear the session when the user logs out.
6. Prevent unauthorized access to protected screens.

Do not assume a token expiration time or refresh-token mechanism until confirmed by the backend.

### Roles

The collection documents these roles:

| Role | Documented permissions |
|---|---|
| platform_admin | Create companies, manage company activation and perform privileged operations |
| company_admin | Manage company resources and delete vehicles |
| operator | Restricted operations; cannot delete vehicles |

Do not implement additional permissions without backend confirmation.

---

## 7. Multi-Tenant Architecture

The backend uses company-based data isolation.

The authenticated token determines the company context.

Important rules:

- Never trust a company ID supplied by the mobile client as authorization.
- Do not assume that changing a company ID grants access.
- Respect backend authorization responses.
- Do not expose information belonging to other companies.
- Keep company-specific information isolated in application state.

The backend remains responsible for enforcing tenant isolation.

---

## 8. Health Checks

### Liveness

```http
GET /health
```

No authentication required.

Returns HTTP 200 when the service responds.

Does not query PostgreSQL.

### Readiness

```http
GET /health/ready
```

No authentication required.

Performs a real PostgreSQL connectivity check.

Returns HTTP 503 with a hint when the database connection is unavailable.

These endpoints are intended for service availability monitoring.

---

## 9. React Native Integration

The application must follow the existing feature architecture.

### Auth

```text
features/auth/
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

### Companies

Company API integrations should be placed in a dedicated feature if company management is implemented in the mobile application.

### Vehicles

```text
features/vehicles/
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

### API Client

All features must consume the centralized HTTP client.

```text
src/core/api/axios.ts
src/core/api/interceptors.ts
```

Do not instantiate independent Axios clients inside individual features.

---

## 10. API Error Handling

The application must centralize HTTP error handling.

Documented status codes include:

| HTTP | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 204 | Successful deletion without response body |
| 401 | Authentication failed |
| 403 | Insufficient permissions or disabled user |
| 404 | Resource not found or inaccessible |
| 409 | Resource conflict |
| 503 | Service or database unavailable |

Do not assume an undocumented JSON error response structure.

The exact error DTO must be verified against the Go backend.

---

## 11. API Documentation Limitations

The current Postman collection does not provide example response bodies for most endpoints.

The following information still needs backend confirmation:

- Complete user response DTO.
- Complete company response DTO.
- Complete vehicle response DTO.
- Pagination response structure.
- Standardized error response structure.
- JWT expiration and refresh mechanism.
- Exact date and timestamp formats.
- Tracking and GPS endpoints.
- Geolocation ingestion.
- Alerts endpoints.
- Trips endpoints.
- Vehicle telemetry endpoints.

Do not invent these contracts.

Update this document when the backend API evolves.

---

## 12. Source of Truth

The following file is the source of truth for the documented API requests:

```text
postman_collection.json
```

If the API implementation and Postman collection differ, inspect the actual backend implementation and report the discrepancy before changing mobile integrations.

All API changes must be reflected in this document.
