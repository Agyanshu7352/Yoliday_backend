# Experiences Marketplace - Backend API

A TypeScript-based backend for an experiences marketplace with JWT authentication and role-based access control (RBAC).

## 🏗️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript (strict mode, no `any` types)
- **Database**: SQLite (better-sqlite3)
- **Authentication**: JWT + bcrypt
- **Validation**: Zod
- **Observability**: Request logging + Health check

## 📁 Project Structure

```
src/
├── config.ts                 # Environment configuration
├── types.ts                  # TypeScript type definitions
├── server.ts                 # Application entry point
├── app.ts                    # Express app setup
├── db/
│   ├── index.ts             # SQLite connection & schema
│   └── setup.ts             # Database initialization script
├── middlewares/
│   ├── auth.ts              # Authentication & authorization middleware
│   ├── validate.ts          # Request validation middleware
│   └── logger.ts            # Request logging middleware
├── routes/
│   ├── auth.routes.ts       # Authentication endpoints
│   ├── experience.routes.ts # Experience CRUD endpoints
│   ├── booking.routes.ts    # Booking endpoints
│   └── health.routes.ts     # Health check endpoint
├── services/
│   ├── auth.service.ts      # Authentication business logic
│   ├── experience.service.ts # Experience business logic
│   └── booking.service.ts   # Booking business logic
├── validators/
│   └── index.ts             # Zod validation schemas
└── utils/
    ├── errors.ts            # Error handling utilities
    └── jwt.ts               # JWT token utilities
```

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

**1. Clone the repository:**
```bash
git clone <repository-url>
cd experiences-marketplace
```

**2. Install dependencies:**
```bash
npm install
```

**3. Create environment file:**

Create `.env` file in the root directory:
```env
PORT=5000
DATABASE_URL=./database.sqlite
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development
```

**Environment Variables Explained:**
- `PORT` - Server port number (default: 5000)
- `DATABASE_URL` - Path to SQLite database file
- `JWT_SECRET` - Secret key for JWT token signing (MUST change in production)
- `NODE_ENV` - Environment mode (development/production)

**4. Database Setup:**

Initialize database with tables and seed admin user:
```bash
npm run db:setup
```

This command:
- Creates all database tables (users, experiences, bookings)
- Creates 4 performance indexes
- Enables foreign key constraints
- Seeds default admin user:
  - **Email**: `admin@example.com`
  - **Password**: `admin123`

**5. Start the server:**

Development mode (with hot reload):
```bash
npm run dev
```

Production mode:
```bash
npm run build
npm start
```

Server will start at: `http://localhost:5000`

**6. Verify server is running:**
```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2026-02-07T12:00:00.000Z",
  "database": "connected"
}
```

## 🗄️ Database Schema

### Tables with Constraints

**users**
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'host', 'user')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**experiences**
```sql
CREATE TABLE experiences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price >= 0),
  start_time DATETIME NOT NULL,
  created_by INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'blocked')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);
```

**bookings**
```sql
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  experience_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  seats INTEGER NOT NULL CHECK(seats >= 1),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (experience_id) REFERENCES experiences(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Database Indexes

**1. idx_experiences_location_time** on `experiences(location, start_time)`
- **Why**: Optimizes the most common query pattern - filtering and sorting published experiences by location and time range. Without this index, queries like "find yoga classes in New York next week" would require full table scans.

**2. idx_bookings_user_experience** on `bookings(user_id, experience_id)`
- **Why**: Speeds up duplicate booking checks and user booking lookups. Essential for preventing race conditions when multiple users try to book the same experience simultaneously.

**3. idx_experiences_status** on `experiences(status)`
- **Why**: Improves performance when filtering by status (e.g., fetching only published experiences for the public listing). This is the most frequently executed query in the application.

**4. idx_unique_confirmed_booking** (UNIQUE) on `bookings(user_id, experience_id) WHERE status = 'confirmed'`
- **Why**: Enforces business rule at database level - prevents duplicate confirmed bookings. Partial unique index only applies when status is 'confirmed', allowing multiple cancelled bookings for the same user-experience pair.

### Constraints Summary
- ✅ `email` UNIQUE constraint
- ✅ `seats >= 1` CHECK constraint
- ✅ `price >= 0` CHECK constraint
- ✅ Foreign key constraints enforced
- ✅ Role ENUM validation via CHECK
- ✅ Status ENUM validation via CHECK

## 🔐 RBAC Rules Implemented

- **Admin cannot be self-assigned**: Only `user` or `host` roles allowed during signup. Admin accounts must be created manually via database seeding.

- **Create Experience**: Only `host` or `admin` roles can create experiences. New experiences default to `draft` status.

- **Publish Experience**: Only the owner (host who created it) OR `admin` can publish. Changes status from `draft` to `published`.

- **Block Experience**: Only `admin` role can block experiences for moderation purposes. Changes status to `blocked`.

- **Book Experience**: Only `user` or `admin` roles can book. Hosts cannot book their own experiences. Only `published` experiences can be booked.

- **List Experiences**: Public endpoint (no authentication required). Returns only experiences with `published` status.

- **Duplicate Booking Prevention**: Database-level unique constraint prevents users from booking the same experience twice while status is `confirmed`.

## 📡 API Endpoints with Examples

### Authentication

#### Signup
**Endpoint:** `POST /auth/signup`

**Request:**
```bash
curl -X POST http://localhost:5000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "host@example.com",
    "password": "password123",
    "role": "host"
  }'
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 2,
    "role": "host"
  }
}
```

**Notes:**
- Allowed roles: `user` or `host` only
- Admin role cannot be self-assigned
- Password must be at least 6 characters

---

#### Login
**Endpoint:** `POST /auth/login`

**Request:**
```bash
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "host@example.com",
    "password": "password123"
  }'
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 2,
    "role": "host"
  }
}
```

---

### Experiences

#### Create Experience
**Endpoint:** `POST /experiences`

**Authorization:** Requires `host` or `admin` role

**Request:**
```bash
curl -X POST http://localhost:5000/experiences \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_HOST_TOKEN" \
  -d '{
    "title": "Sunset Yoga Session",
    "description": "A relaxing yoga session at the beach during sunset",
    "location": "Malibu Beach",
    "price": 5000,
    "start_time": "2026-03-15T18:00:00.000Z"
  }'
```

**Response:**
```json
{
  "id": 1,
  "status": "draft"
}
```

**Notes:**
- New experiences default to `draft` status
- `created_by` is automatically set to authenticated user's ID

---

#### Publish Experience
**Endpoint:** `PATCH /experiences/:id/publish`

**Authorization:** Requires owner (host who created it) OR `admin` role

**Request:**
```bash
curl -X PATCH http://localhost:5000/experiences/1/publish \
  -H "Authorization: Bearer YOUR_HOST_TOKEN"
```

**Response:**
```json
{
  "message": "Experience published successfully"
}
```

**Notes:**
- Changes status from `draft` to `published`
- Only owner or admin can publish

---

#### Block Experience (Admin Only)
**Endpoint:** `PATCH /experiences/:id/block`

**Authorization:** Requires `admin` role only

**Request:**
```bash
curl -X PATCH http://localhost:5000/experiences/1/block \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

**Response:**
```json
{
  "message": "Experience blocked successfully"
}
```

**Notes:**
- Admin-only endpoint for moderation
- Changes status to `blocked`

---

#### List Published Experiences
**Endpoint:** `GET /experiences`

**Authorization:** None required (public endpoint)

**Basic Request:**
```bash
curl http://localhost:5000/experiences
```

**With Filters:**
```bash
# Filter by location
curl "http://localhost:5000/experiences?location=Malibu%20Beach"

# Filter by time range
curl "http://localhost:5000/experiences?from=2026-03-01T00:00:00.000Z&to=2026-03-31T23:59:59.000Z"

# With pagination and sorting
curl "http://localhost:5000/experiences?page=1&limit=10&sort=asc"

# Combined filters
curl "http://localhost:5000/experiences?location=Malibu%20Beach&page=1&limit=5&sort=desc"
```

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "title": "Sunset Yoga Session",
      "description": "A relaxing yoga session at the beach during sunset",
      "location": "Malibu Beach",
      "price": 5000,
      "start_time": "2026-03-15T18:00:00.000Z",
      "created_by": 2,
      "status": "published",
      "created_at": "2026-02-06T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1
  }
}
```

**Query Parameters:**
- `location` - Filter by location (exact match)
- `from` - Start time filter (ISO 8601 datetime)
- `to` - End time filter (ISO 8601 datetime)
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `sort` - Sort order: `asc` or `desc` (default: asc)

**Notes:**
- Returns only `published` experiences
- Draft and blocked experiences are excluded

---

### Bookings

#### Book Experience
**Endpoint:** `POST /experiences/:id/book`

**Authorization:** Requires `user` or `admin` role

**Request:**
```bash
curl -X POST http://localhost:5000/experiences/1/book \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "seats": 2
  }'
```

**Response:**
```json
{
  "id": 1
}
```

**Booking Rules:**
- Only `published` experiences can be booked
- Hosts cannot book their own experiences
- Duplicate confirmed bookings are prevented
- Seats must be >= 1

**Error Cases:**

Experience not published (403):
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Cannot book unpublished experience",
    "details": []
  }
}
```

Duplicate booking (409):
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "You already have a confirmed booking for this experience",
    "details": []
  }
}
```

Host trying to book own experience (403):
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Hosts cannot book their own experiences",
    "details": []
  }
}
```

---

### Health Check

**Endpoint:** `GET /health`

**Authorization:** None required

**Request:**
```bash
curl http://localhost:5000/health
```

**Response (Healthy):**
```json
{
  "status": "healthy",
  "timestamp": "2026-02-07T12:00:00.000Z",
  "database": "connected"
}
```

**Response (Unhealthy):**
```json
{
  "status": "unhealthy",
  "timestamp": "2026-02-07T12:00:00.000Z",
  "database": "disconnected"
}
```

---

## 🔒 Error Response Format

All errors follow a consistent structure:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": ["Additional context if applicable"]
  }
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Validation Error (invalid input)
- `401` - Unauthorized (missing or invalid JWT token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `409` - Conflict (duplicate entry, e.g., email or booking)
- `500` - Internal Server Error

### Common Error Examples

**Validation Error (400):**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      "email: Invalid email format",
      "password: Password must be at least 6 characters"
    ]
  }
}
```

**Unauthorized (401):**
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "details": []
  }
}
```

**Forbidden (403):**
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "This action requires one of the following roles: host, admin",
    "details": []
  }
}
```

---

## 🧪 Manual Testing with Postman

### Complete Testing Flow

**1. Signup as Host:**

```
POST http://localhost:5000/auth/signup
Headers: Content-Type: application/json
Body:
{
  "email": "host@test.com",
  "password": "password123",
  "role": "host"
}
```
**Save the token from response**

---

**2. Create Experience:**

```
POST http://localhost:5000/experiences
Headers: 
  Content-Type: application/json
  Authorization: Bearer <YOUR_HOST_TOKEN>
Body:
{
  "title": "Beach Yoga",
  "description": "Morning yoga session",
  "location": "Santa Monica",
  "price": 5000,
  "start_time": "2026-03-20T08:00:00.000Z"
}
```
**Save the experience ID from response**

---

**3. Publish Experience:**

```
PATCH http://localhost:5000/experiences/1/publish
Headers: 
  Authorization: Bearer <YOUR_HOST_TOKEN>
```

---

**4. List Published Experiences (No Auth Required):**

```
GET http://localhost:5000/experiences
```

---

**5. Signup as User:**

```
POST http://localhost:5000/auth/signup
Headers: Content-Type: application/json
Body:
{
  "email": "user@test.com",
  "password": "password123",
  "role": "user"
}
```
**Save the token from response**

---

**6. Book Experience:**

```
POST http://localhost:5000/experiences/1/book
Headers: 
  Content-Type: application/json
  Authorization: Bearer <YOUR_USER_TOKEN>
Body:
{
  "seats": 2
}
```

---

**7. Try to Book Again (Should Fail - 409 Conflict):**

```
POST http://localhost:5000/experiences/1/book
Headers: 
  Content-Type: application/json
  Authorization: Bearer <YOUR_USER_TOKEN>
Body:
{
  "seats": 1
}
```

---

**8. Login as Admin:**

```
POST http://localhost:5000/auth/login
Headers: Content-Type: application/json
Body:
{
  "email": "admin@example.com",
  "password": "admin123"
}
```
**Save the token from response**

---

**9. Block Experience (Admin Only):**

```
PATCH http://localhost:5000/experiences/1/block
Headers: 
  Authorization: Bearer <YOUR_ADMIN_TOKEN>
```

---

**10. Try to Block as User (Should Fail - 403 Forbidden):**

```
PATCH http://localhost:5000/experiences/1/block
Headers: 
  Authorization: Bearer <YOUR_USER_TOKEN>
```

---

### Postman Collection Setup Tips

**Environment Variables:**
Create a Postman environment with:
- `base_url`: `http://localhost:5000`
- `host_token`: (set after host signup)
- `user_token`: (set after user signup)
- `admin_token`: (set after admin login)
- `experience_id`: (set after creating experience)

**Usage in Requests:**
- URL: `{{base_url}}/auth/signup`
- Authorization: `Bearer {{host_token}}`

---

## 🔍 Observability (Part H - Chosen Implementation)

### Request Logging Middleware

Every HTTP request is automatically logged with:
- **Timestamp** - ISO 8601 format
- **HTTP Method** - GET, POST, PATCH, etc.
- **Request Path** - /auth/signup, /experiences, etc.
- **Status Code** - 200, 201, 400, 401, 403, etc.
- **Response Time** - Latency in milliseconds

**Example Console Output:**
```
[2026-02-07T12:00:00.123Z] POST /auth/signup - 201 - 145ms
[2026-02-07T12:00:05.456Z] GET /experiences - 200 - 23ms
[2026-02-07T12:00:10.789Z] POST /experiences/1/book - 409 - 67ms
```

**Implementation:** `src/middlewares/logger.ts`

---

### Health Check Endpoint

**Purpose:** Monitor application and database health

**Endpoint:** `GET /health`

**Features:**
- Database connectivity verification
- Returns HTTP 200 when healthy
- Returns HTTP 503 when database is disconnected
- Provides timestamp for monitoring

**Usage:**
```bash
curl http://localhost:5000/health
```

**Implementation:** `src/routes/health.routes.ts`

**Why This Matters:**
- Essential for production monitoring
- Enables automated health checks
- Quick verification that application is working
- Database connection validation before requests

---

## 🔑 Key Implementation Highlights

### 1. Type Safety
- Strict TypeScript configuration
- No `any` types used anywhere
- Comprehensive type definitions for all entities

### 2. RBAC Middleware
- `requireAuth` - Validates JWT tokens
- `requireRole(...roles)` - Enforces role-based permissions  
- `requireOwnerOrAdmin` - Checks resource ownership

### 3. Validation
- Zod schemas for all request validation
- Comprehensive input sanitization
- Detailed validation error messages

### 4. Security
- Password hashing with bcrypt (10 rounds)
- JWT tokens with 7-day expiration
- SQL injection prevention (parameterized queries)
- Foreign key constraints enforced at database level

### 5. Database Optimization
- Strategic indexes for common query patterns
- Unique constraints for business rules
- Efficient pagination implementation

### 6. Observability
- Request logging middleware (method, path, status, latency)
- Health check endpoint with database connectivity
- Structured error responses

---

## 📝 Notes

- Database file (`database.sqlite`) is created automatically on first run
- Admin credentials are logged during database setup
- JWT secret MUST be changed in production
- All timestamps are in ISO 8601 format
- Foreign keys are enabled by default

---