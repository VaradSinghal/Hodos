# Backend Architecture Documentation

## Table of Contents
1. [Backend Architecture](#backend-architecture)
2. [Scoring Theory](#scoring-theory)
3. [Authentication & Authorization](#authentication--authorization)

---

## Backend Architecture

### Framework Choice: Express.js

**Why Express.js?**
- **Mature & Stable**: Express is the most widely-used Node.js web framework with extensive community support and documentation
- **Minimal & Flexible**: Provides a thin layer of abstraction over Node.js, allowing fine-grained control without unnecessary complexity
- **Middleware Ecosystem**: Rich ecosystem of middleware for authentication, validation, error handling, and more
- **Performance**: Lightweight and performant, suitable for production workloads
- **Industry Standard**: Widely adopted in production environments, making it easier to find developers and resources
- **RESTful API Design**: Excellent support for building REST APIs with clean route definitions

**Alternatives Considered:**
- **Fastify**: Faster but less mature ecosystem
- **Koa**: More modern but requires more boilerplate
- **NestJS**: Too opinionated and heavyweight for this use case

### Directory Structure

```
src/
├── config/
│   └── database.js          # MongoDB connection configuration
├── models/
│   ├── User.js              # User schema with authentication fields
│   └── Response.js          # Career test response schema
├── controllers/
│   ├── authController.js    # Authentication logic (register, login)
│   └── responseController.js # Response CRUD operations and scoring
├── routes/
│   ├── authRoutes.js        # Authentication endpoints
│   └── responseRoutes.js    # Response management endpoints
├── middlewares/
│   ├── auth.js              # JWT token verification
│   ├── authorize.js         # Role-based access control
│   └── errorHandler.js      # Centralized error handling
├── utils/
│   └── scoring.js           # Custom scoring engine logic
├── app.js                    # Express app configuration
└── server.js                 # Server entry point
```

**Design Principles:**
- **Separation of Concerns**: Each layer has a single responsibility
- **Modularity**: Controllers, routes, and models are decoupled
- **Scalability**: Easy to add new features without modifying existing code
- **Maintainability**: Clear structure makes code easy to navigate and understand

### Database Design

**Technology: MongoDB with Mongoose ODM**

**Why MongoDB?**
- **Schema Flexibility**: Career test responses may evolve over time; MongoDB's flexible schema accommodates changes
- **Document-Based**: Natural fit for nested data structures (profile, preferences, answers)
- **Performance**: Excellent for read-heavy workloads like retrieving and scoring responses
- **Scalability**: Horizontal scaling capabilities for future growth
- **JSON-Like Structure**: Seamless integration with Node.js/Express

#### Schema Design

**User Collection**
```javascript
{
  _id: ObjectId,
  email: String (unique, lowercase, required),
  password: String (hashed, minlength: 6),
  role: String (enum: ['USER', 'ADMIN'], default: 'USER'),
  createdAt: Date,
  updatedAt: Date
}
```

**Key Features:**
- Email uniqueness enforced at database level
- Password hashing via Mongoose pre-save hook
- Automatic timestamps for audit trail
- Role-based access control support

**Response Collection**
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: 'User', required),
  profile: {
    name: String (required),
    educationStage: String (required),
    age: Number (min: 1, required)
  },
  likertAnswers: [Number] (length: 13, each: 1-5, required),
  preferences: {
    environment: String (required),
    taskType: String (required)
  },
  createdAt: Date,
  updatedAt: Date
}
```

**Key Features:**
- User reference for ownership tracking
- Array validation ensures exactly 13 Likert answers
- Nested objects for logical grouping
- Automatic timestamps for response tracking

**Indexes:**
- `User.email`: Unique index for fast lookups
- `Response.userId`: Index for efficient user-based queries
- `Response.createdAt`: Index for pagination and sorting

### API Design & Endpoints

**RESTful Principles:**
- Resource-based URLs (`/responses/:id`)
- HTTP methods map to operations (GET, POST, PUT, DELETE)
- Status codes indicate operation results
- JSON for request/response bodies

#### Authentication Endpoints

**POST /auth/register**
- **Purpose**: Create new user account
- **Request Body**: `{ email, password, role? }`
- **Response**: `{ message, token, user: { id, email, role } }`
- **Status Codes**: 201 (Created), 409 (Conflict), 400 (Validation Error)

**POST /auth/login**
- **Purpose**: Authenticate user and receive JWT token
- **Request Body**: `{ email, password }`
- **Response**: `{ message, token, user: { id, email, role } }`
- **Status Codes**: 200 (Success), 401 (Unauthorized), 400 (Bad Request)

#### Response Management Endpoints

**POST /responses**
- **Purpose**: Create new career test response
- **Auth**: USER or ADMIN
- **Request Body**: `{ profile: { name, educationStage, age }, likertAnswers: [13 numbers], preferences: { environment, taskType } }`
- **Response**: Full response object with `_id` and timestamps
- **Status Codes**: 201 (Created), 400 (Validation Error), 401 (Unauthorized)

**GET /responses/:id**
- **Purpose**: Retrieve specific response
- **Auth**: USER (own only) or ADMIN (all)
- **Response**: Full response object
- **Status Codes**: 200 (Success), 404 (Not Found), 403 (Forbidden)

**PUT /responses/:id**
- **Purpose**: Update existing response
- **Auth**: USER (own only) or ADMIN (all)
- **Request Body**: Partial update (profile, likertAnswers, preferences)
- **Response**: Updated response object
- **Status Codes**: 200 (Success), 404 (Not Found), 403 (Forbidden)

**DELETE /responses/:id**
- **Purpose**: Delete response
- **Auth**: ADMIN only
- **Response**: `{ message: 'Response deleted successfully' }`
- **Status Codes**: 200 (Success), 404 (Not Found), 403 (Forbidden)

**GET /responses?page=&limit=**
- **Purpose**: Paginated list of all responses
- **Auth**: ADMIN only
- **Query Params**: `page` (default: 1), `limit` (default: 10)
- **Response**: `{ data: [responses], pagination: { page, limit, total, pages } }`
- **Status Codes**: 200 (Success), 401 (Unauthorized)

**GET /responses/:id/score**
- **Purpose**: Calculate and return scoring results
- **Auth**: USER (own only) or ADMIN (all)
- **Response**: `{ responseId, traits: { analytical, creativity, social, leadership }, compositeIndices: { techFit, peopleFit, leadershipPotential, creativePotential, careerAlignment } }`
- **Status Codes**: 200 (Success), 404 (Not Found), 403 (Forbidden)

**Health Check**
- **GET /health**
- **Purpose**: Server health monitoring
- **Response**: `{ status: 'OK', timestamp: ISO string }`

### Error Handling Approach

**Centralized Error Middleware**
- Single error handler at application level (`app.use(errorHandler)`)
- Catches all errors from routes and controllers
- Consistent error response format across all endpoints

**Error Types Handled:**

1. **Validation Errors** (Mongoose ValidationError)
   - Status: 400
   - Response: `{ error: 'Validation error', details: [array of field errors] }`

2. **Cast Errors** (Invalid ObjectId format)
   - Status: 400
   - Response: `{ error: 'Invalid ID format' }`

3. **Duplicate Entry** (MongoDB unique constraint violation)
   - Status: 409
   - Response: `{ error: 'Duplicate entry' }`

4. **JWT Errors** (Invalid/expired tokens)
   - Status: 401
   - Response: `{ error: 'Invalid or expired token' }`

5. **Generic Errors**
   - Status: 500 (or custom statusCode)
   - Response: `{ error: message }`
   - Stack trace included in development mode only

**Error Flow:**
1. Controller catches error → calls `next(error)`
2. Middleware catches error → calls `next(error)`
3. Error handler middleware processes error
4. Consistent JSON response sent to client

**Benefits:**
- No duplicate error handling code
- Consistent API error format
- Security: Stack traces hidden in production
- Debugging: Detailed errors in development

---

## Scoring Theory

### Overview
The scoring system evaluates career aptitude by analyzing 13 Likert-scale responses (1-5) and preference indicators to generate trait scores and composite career indices.

### Core Traits Computed

#### 1. Analytical Thinking (Questions 1-4)
**Purpose**: Measures logical reasoning, data-driven decision making, and systematic problem-solving ability.

**Calculation**: 
- Sum of answers for Q1-Q4 (range: 4-20)
- Score = (sum / 20) × 100
- Result: 0-100 scale (rounded to integer)

**Career Relevance**: High scores indicate suitability for technical roles, data analysis, engineering, research, and quantitative fields.

#### 2. Creative Expression (Questions 5-7)
**Purpose**: Assesses innovation, artistic thinking, ideation, and non-linear problem-solving approaches.

**Calculation**:
- Sum of answers for Q5-Q7 (range: 3-15)
- Score = (sum / 15) × 100
- Result: 0-100 scale (rounded to integer)

**Career Relevance**: High scores suggest alignment with design, marketing, creative industries, entrepreneurship, and roles requiring innovation.

#### 3. Social Orientation (Questions 8-10)
**Purpose**: Evaluates teamwork capability, communication skills, empathy, and preference for collaborative environments.

**Calculation**:
- Sum of answers for Q8-Q10 (range: 3-15)
- Score = (sum / 15) × 100
- Result: 0-100 scale (rounded to integer)

**Career Relevance**: High scores indicate fit for customer-facing roles, management, HR, sales, teaching, and team-based positions.

#### 4. Leadership Drive (Questions 11-13)
**Purpose**: Measures initiative, decision-making confidence, influence, and willingness to take responsibility.

**Calculation**:
- Sum of answers for Q11-Q13 (range: 3-15)
- Score = (sum / 15) × 100
- Result: 0-100 scale (rounded to integer)

**Career Relevance**: High scores suggest potential for management tracks, executive roles, project leadership, and positions requiring strategic direction.

### How 13 Questions Influence Traits

**Question Mapping:**
- **Q1-Q4** → Analytical Thinking (4 questions, max 20 points)
- **Q5-Q7** → Creative Expression (3 questions, max 15 points)
- **Q8-Q10** → Social Orientation (3 questions, max 15 points)
- **Q11-Q13** → Leadership Drive (3 questions, max 15 points)

**Influence Mechanism:**
Each question contributes equally to its trait. The sum of answers within a trait group is normalized to a 0-100 percentage scale, ensuring:
- Fair weighting across different trait group sizes
- Consistent scoring methodology
- Easy interpretation (percentage-based)

**Example:**
If Q1=5, Q2=4, Q3=5, Q4=4:
- Sum = 18
- Max possible = 20
- Analytical Score = (18/20) × 100 = 90

### Converting Responses into Meaningful Scores

**Step 1: Trait Calculation**
1. Extract answers for each trait group from `likertAnswers` array
2. Sum the values within each group
3. Calculate percentage: `(sum / maxPossible) × 100`
4. Round to nearest integer

**Step 2: Preference Modifiers**
- Extract `taskType` and `environment` from preferences
- Apply boosts based on alignment:
  - Technical task preference: +20 points for TechFit
  - Creative task preference: +25 points for CreativePotential
  - People environment: +20 points for PeopleFit
  - Independent environment: -10 points penalty for PeopleFit (misalignment)

**Step 3: Composite Index Calculation**
- **TechFit**: `(Analytical × 0.7) + (TaskTypeBoost × 0.3)` → clamped 0-100
- **PeopleFit**: `(Social × 0.7) + (EnvironmentBoost × 0.3)` → clamped 0-100
- **LeadershipPotential**: Direct mapping from Leadership trait
- **CreativePotential**: `(Creativity × 0.6) + (CreativeTaskBoost × 0.4)` → clamped 0-100
- **CareerAlignment**: Weighted average with alignment bonuses

**Step 4: Alignment Bonuses**
Additional points added to CareerAlignment when preferences align with strong traits:
- Technical preference + High Analytical (≥60): +10
- Creative preference + High Creativity (≥60): +10
- People environment + High Social (≥60): +10
- Independent environment + Low Social (<40): +5

### Composite Indices Created

#### 1. TechFit
**Formula**: `(Analytical × 0.7) + (TaskTypeBoost × 0.3)`

**Why**: Predicts alignment with technology-focused careers. Combines natural analytical ability (70% weight) with expressed interest in technical work (30% weight). This dual-factor approach ensures both aptitude and interest are considered.

**Use Case**: Identifying candidates for engineering, data science, software development, and technical problem-solving roles.

#### 2. PeopleFit
**Formula**: `(Social × 0.7) + (EnvironmentBoost × 0.3)`

**Why**: Evaluates suitability for people-oriented roles. Social trait provides base capability (70%), while environment preference indicates actual desire to work with others (30%). Penalty for independent preference ensures honest assessment.

**Use Case**: Customer service, sales, HR, teaching, team management, and collaborative roles.

#### 3. LeadershipPotential
**Formula**: Direct mapping from Leadership trait score

**Why**: Leadership is a direct trait that doesn't require preference modification. The score directly reflects self-reported leadership behaviors and confidence.

**Use Case**: Management track identification, executive development, project leadership roles.

#### 4. CreativePotential
**Formula**: `(Creativity × 0.6) + (CreativeTaskBoost × 0.4)`

**Why**: Creative roles require both natural creativity (60%) and active interest in creative work (40%). Higher preference weight reflects that creative careers often require passion and engagement.

**Use Case**: Design, marketing, content creation, advertising, and innovation-driven careers.

#### 5. CareerAlignment
**Formula**: `Weighted average + alignment bonuses`

**Why**: Provides holistic career fit assessment. Combines all traits with preference alignment to give overall suitability score. Alignment bonuses reward candidates whose preferences match their strengths.

**Use Case**: Overall career recommendation, general aptitude assessment, identifying well-rounded candidates.

**Weight Distribution:**
- Analytical: 25% (foundational skill)
- Creativity: 20% (specialized skill)
- Social: 25% (interpersonal skill)
- Leadership: 30% (highest weight - leadership is valuable across roles)

---

## Authentication & Authorization

### Authentication Method: JWT (JSON Web Tokens)

**Why JWT?**
- **Stateless**: No server-side session storage required, making the API scalable and horizontally distributable
- **Self-Contained**: Token includes all necessary user information (userId, role), reducing database queries
- **Industry Standard**: Widely adopted, well-documented, and supported by all modern frameworks
- **Cross-Domain**: Works seamlessly with CORS and microservices architectures
- **Security**: Signed tokens prevent tampering; expiration ensures limited exposure window
- **Performance**: Faster than session-based auth (no session lookup on each request)

**Alternatives Considered:**
- **Session-Based**: Requires server-side storage, not ideal for distributed systems
- **OAuth 2.0**: Overkill for internal API; adds complexity without benefit
- **API Keys**: Less secure, no expiration mechanism, harder to revoke

### How Routes Are Protected

**Middleware Chain:**
1. **Authentication Middleware** (`authenticate`)
   - Extracts token from `Authorization: Bearer <token>` header
   - Verifies token signature using `JWT_SECRET`
   - Checks token expiration
   - Fetches user from database to ensure user still exists
   - Attaches `req.user = { userId, role }` to request object
   - Returns 401 if token missing, invalid, or expired

2. **Authorization Middleware** (`authorize`)
   - Checks if user role matches required roles
   - Returns 403 if insufficient permissions
   - Only called on routes that require specific roles

**Route Protection Examples:**

```javascript
// Public route (no auth)
router.post('/auth/register', register);

// Protected route (any authenticated user)
router.get('/responses/:id', authenticate, getResponse);

// Role-restricted route (ADMIN only)
router.delete('/responses/:id', authenticate, authorize('ADMIN'), deleteResponse);

// Multi-role route (USER or ADMIN)
router.post('/responses', authenticate, authorize('USER', 'ADMIN'), createResponse);
```

**Implementation Details:**
- Token extraction: `req.headers.authorization?.split(' ')[1]`
- Token verification: `jwt.verify(token, process.env.JWT_SECRET)`
- User lookup: `User.findById(decoded.userId).select('-password')`
- Error handling: Specific error messages for missing, invalid, or expired tokens

### How User vs Admin is Detected

**Role Storage:**
- Role stored in User document: `role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' }`
- Role included in JWT payload: `{ userId, role }`
- Role attached to request: `req.user.role` after authentication

**Detection Flow:**
1. User logs in → JWT token generated with `{ userId, role }`
2. Request arrives → Authentication middleware extracts role from token
3. Authorization middleware checks: `allowedRoles.includes(req.user.role)`
4. Access granted or denied based on role match

**Role-Based Access Control:**

**USER Role:**
- Can create their own responses
- Can read/update their own responses only
- Can view scores for their own responses
- Cannot delete responses
- Cannot view all responses (paginated list)

**ADMIN Role:**
- Full access to all responses (create, read, update, delete)
- Can view all users' responses
- Can access paginated response list
- Can delete any response

**Implementation in Controllers:**
```javascript
// Check ownership for USER, allow all for ADMIN
if (req.user.role !== 'ADMIN' && response.userId.toString() !== req.user.userId) {
  return res.status(403).json({ error: 'Access denied' });
}
```

### How Passwords Are Stored (Hashed)

**Hashing Library: bcrypt**
- Industry-standard password hashing algorithm
- Uses salt rounds (10 rounds) to prevent rainbow table attacks
- One-way hashing: passwords cannot be reversed
- Slow by design: prevents brute-force attacks

**Implementation:**

1. **Pre-Save Hook** (Mongoose middleware):
```javascript
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});
```

2. **Hashing Process:**
   - Salt generation: `bcrypt.genSalt(10)` creates unique salt per password
   - Hashing: `bcrypt.hash(password, salt)` creates irreversible hash
   - Storage: Only hash stored in database, never plain text

3. **Password Verification:**
```javascript
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};
```

**Security Features:**
- Automatic hashing on password creation/update
- Salt prevents identical passwords from having same hash
- 10 salt rounds balance security and performance
- Password never stored in plain text
- Comparison uses constant-time algorithm to prevent timing attacks

### Token Expiry & Refresh Handling

**Token Expiry Configuration:**
- **Expiry Time**: 15 minutes (configurable via `JWT_EXPIRY` environment variable)
- **Expiry Setting**: `{ expiresIn: process.env.JWT_EXPIRY || '15m' }`
- **Short Expiry Rationale**: Reduces risk if token is compromised; forces periodic re-authentication

**Expiry Detection:**
```javascript
try {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  // Token valid
} catch (error) {
  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}
```

**Token Refresh Strategy:**
- **Current Implementation**: No refresh tokens (stateless design)
- **User Experience**: Users must re-authenticate after 15 minutes
- **Alternative Approach** (not implemented): Could add refresh token endpoint:
  - Long-lived refresh token (7-30 days)
  - Short-lived access token (15 minutes)
  - `/auth/refresh` endpoint to exchange refresh token for new access token

**Why 15 Minutes?**
- Balance between security and usability
- Short enough to limit exposure if compromised
- Long enough to avoid frequent re-authentication during active use
- Industry standard for access tokens

**Token Payload:**
```javascript
{
  userId: ObjectId (string),
  role: 'USER' | 'ADMIN',
  iat: issued at timestamp,
  exp: expiration timestamp
}
```

**Expiry Handling Flow:**
1. Client sends request with token
2. Authentication middleware verifies token
3. If expired: `jwt.verify()` throws `TokenExpiredError`
4. Middleware catches error → returns 401 with "Invalid or expired token"
5. Client must call `/auth/login` to obtain new token

**Future Enhancement Options:**
- Implement refresh token mechanism for better UX
- Add token blacklist for immediate revocation
- Implement sliding expiration (extend on activity)
- Add remember-me functionality with longer expiry

---

## Summary

This backend architecture provides a production-ready, scalable foundation for career test response collection and evaluation. The system emphasizes security (JWT + bcrypt), maintainability (clean structure), and extensibility (modular design). The custom scoring engine transforms raw responses into actionable career insights through a well-defined trait and composite index system.

