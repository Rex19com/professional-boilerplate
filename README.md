Professional Boilerplate: JWT Authentication, Email Verification & Password Reset

A Node.js, Express 5, TypeScript, TypeORM, and MySQL REST API boilerplate with JWT authentication, email verification, and password reset. Emails are sent through the SendGrid HTTPS API.

Author: Rex Hipolito

Live Deployment
Backend (Render): https://professional-boilerplate-njrk.onrender.com
Frontend (Vercel): https://auth-frontend-weld-five.vercel.app

The backend runs on Render's free plan, so the first request after a period of inactivity can take up to a minute while the instance wakes up.

Tech Stack
Runtime & Language: Node.js, TypeScript
Web Framework: Express 5
ORM & Database: TypeORM, MySQL
Authentication & Security: jsonwebtoken, bcrypt, crypto, helmet, cors, express-rate-limit
Email: SendGrid (HTTPS API, called with fetch)
Validation & Logging: joi, custom logger and error handlers
Features
JWT login and protected routes
Registration with a verification email
Login blocked until the email is verified
Forgot password and reset password by email
Secure random tokens with expiry (24 hours for verification, 1 hour for reset)
One-time tokens that are cleared after use
The verification token is never returned in an API response
Email failures are logged, and registration still succeeds (the user can request a new email with resend-verification)
Joi validation on all endpoints
Project Structure
text
src/
├── config/
│   ├── data-source.ts            # TypeORM MySQL DataSource
│   └── env.ts                    # Joi env validation (JWT, database, frontend URL, email)
├── controllers/
│   ├── authController.ts         # Login and /me handlers
│   ├── userController.ts         # User CRUD handlers
│   └── verificationController.ts # Register, verify, resend, forgot/reset password
├── dto/
│   ├── auth.dto.ts               # Login validation
│   ├── user.dto.ts               # User validation
│   └── verification.dto.ts       # Register, email, reset password validation
├── entities/
│   └── User.ts                   # User entity (with verification and reset fields)
├── middleware/                   # auth, errorHandler, requestLogger, validate
├── migrations/                   # Initial schema + AddEmailVerificationFields
├── routes/
│   ├── authRoutes.ts             # /login, /me, and mounts verification routes
│   ├── healthRoutes.ts
│   ├── userRoutes.ts             # Protected with authMiddleware
│   └── verificationRoutes.ts     # Register, verify-email, resend, forgot/reset
├── services/
│   ├── authService.ts            # Login (checks isVerified), JWT logic
│   ├── emailService.ts           # SendGrid API + HTML email templates
│   ├── userService.ts
│   └── verificationService.ts    # Verification and reset business logic
├── utils/                        # asyncHandler, errors, logger, response
└── index.ts
Setup
npm install
Start MySQL and create the database: CREATE DATABASE boilerplate_db;
Copy .env.example to .env and fill in your values
Set up SendGrid (see the next section)
npm run migration:run
npm run dev
SendGrid Setup
Create an account at https://sendgrid.com.
Go to Settings → Sender Authentication → Single Sender Verification and create a sender with the address you will use as EMAIL_FROM. Open the verification email SendGrid sends you and click the link. The sender must show as Verified, or SendGrid rejects every email.
Go to Settings → API Keys → Create API Key. Give it Mail Send permission (or Full Access), then copy the key right away because SendGrid shows it only once.
Put the key in SENDGRID_API_KEY.
Environment Variables
env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your-db-password
DB_DATABASE=boilerplate_db
FRONTEND_URL=http://localhost:4200
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=24h

# Email (SendGrid)
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=your-verified-sender@example.com
EMAIL_FROM_NAME=Your App

# Legacy variables: not used for sending email, but src/config/env.ts still
# validates them. Set any placeholder value. If the app fails to start with an
# "is required" error, add the variable it names with a placeholder.
MAILJET_API_KEY=unused
MAILJET_SECRET_KEY=unused

Never commit real keys. .env is ignored by Git, and on Render these values are set in the service's Environment tab.

Why SendGrid and not SMTP?

Render's free web services block outbound SMTP ports (25, 465 and 587), so Nodemailer or Gmail SMTP time out in production. SendGrid is called over HTTPS (port 443), which is not blocked.

Authentication Flow
Register: the user is saved as unverified and a verification email is sent. The API does not return the verification token.
Login before verifying: rejected with 401.
Verify email: the user clicks the link in the email (/verify-email?token=... on the frontend). The frontend sends the token to the API, the user becomes verified, and the token is cleared.
Login: returns a JWT.
Forgot password: a reset email is sent (the response is always the same message). The link opens /auth/reset-password?token=... on the frontend.
Reset password: the token and new password are sent. The password changes and the token is cleared.
Login with the new password: returns a JWT.
How to Test the Emails
Make sure SENDGRID_API_KEY and EMAIL_FROM are set and the sender is verified in SendGrid.
Register a user with an email address you can open (or use forgot-password for a verified account).
Check the server logs for SENDGRID OK: 202. If you see SENDGRID ERROR, the message explains why (for example an unverified sender or a wrong key).
Open the inbox. Check the Spam folder: the sender is a Gmail address sent through SendGrid, so Gmail often marks it as spam.
Click the link in the email, or copy the part after token= and send it to the API (port 3000, not the frontend).
You can also see every message and its status in SendGrid under Activity.
API Endpoints
Method	Endpoint	Body / Query	Auth	Description
POST	/api/auth/register	{ name, email, password, age? }	No	Register and send verification email
GET	/api/auth/verify-email?token=...	query token	No	Verify email
POST	/api/auth/resend-verification	{ email }	No	Send a new verification email
POST	/api/auth/login	{ email, password }	No	Login (verified users only)
POST	/api/auth/forgot-password	{ email }	No	Send password reset email
POST	/api/auth/reset-password	{ token, newPassword }	No	Set a new password
GET	/api/auth/me	none	Bearer token	Get current user
GET	/api/users	none	Bearer token	List users (protected)
GET	/health	none	No	Health check
Examples

Register

json
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "password": "Password123",
  "age": 30
}

Response 201:

json
{
  "success": true,
  "message": "Registration successful. Please check your email to verify your account.",
  "data": {
    "message": "Registration successful. Please check your email to verify your account.",
    "userId": 13
  }
}

The response contains no verificationToken. The token is only sent by email.

Login before verification

json
POST /api/auth/login
{ "email": "test2@example.com", "password": "Password123" }

Response 401: "Please verify your email address before logging in. Check your inbox for the verification link."

Verify email

GET /api/auth/verify-email?token=YOUR_TOKEN

Response 200: "Email verified successfully. You can now log in."

Reset password

json
POST /api/auth/reset-password
{ "token": "YOUR_RESET_TOKEN", "newPassword": "NewPassword456" }

Response 200: "Password reset successfully. You can now log in with your new password."

Security Features
Tokens generated with crypto.randomBytes(32)
Verification tokens expire in 24 hours, reset tokens in 1 hour
Tokens are one-time use and cleared after use
The verification token is only delivered by email, never in the API response, so someone cannot verify an email address they do not own
Forgot password always returns the same message (no email enumeration)
Passwords hashed with bcrypt
Login blocked until the email is verified
Token and password fields hidden from queries by default (select: false)
Joi validation with custom error messages
Secrets (database, JWT, SendGrid) kept in environment variables, never in the code or the repository
Test Results
Test	Expected	Result
Register	201, verification email sent	Pass
Login before verification	401	Pass
Verify email	200	Pass
Login after verification	200 + JWT	Pass
Forgot password	200, reset email sent	Pass
Reset password	200	Pass
Login with new password	200 + JWT	Pass
Reuse used tokens	400	Pass
Duplicate email register	409	Pass
Known Limitations
Emails may land in Spam. The sender address is a Gmail address sent through SendGrid. Gmail cannot confirm that SendGrid is allowed to send for gmail.com (SPF, DKIM and DMARC do not align), so it often filters the message. Mark it as "Not spam", or send from a domain you own after setting up Domain Authentication in SendGrid.
SendGrid trial. The SendGrid free trial allows up to 100 emails per day and lasts 60 days.
Render free plan. The instance sleeps after inactivity, so the first request can be slow.
Reflection Answers

1. Why is email verification important for security? It proves the person owns the email address. It stops people from signing up with someone else's email, creating fake accounts, and spamming. It also makes sure password reset emails go to the real owner. For the same reason, the verification token is only sent by email and is never returned in the register response. If the API returned it, anyone could register with another person's address and verify it without owning the inbox.

2. Explain the "always return success" pattern. The forgot-password endpoint returns the same message whether or not the email exists. An attacker can't use it to find out which emails are registered.

3. Verification token vs. reset token? A verification token confirms a new account. A reset token lets someone change a password, which is more dangerous if stolen, so it lasts only 1 hour. The verification token lasts 24 hours because new users may not check their email right away.

4. Why crypto.randomBytes(32) instead of Math.random() or Date.now()? Math.random() and Date.now() are predictable, so an attacker could guess the token. crypto.randomBytes uses secure randomness that can't be guessed.

5. What if a user never verifies their email? They stay unverified and can't log in. The token expires after 24 hours, and they can request a new one with the resend-verification endpoint.

6. Why are tokens cleared after use? So a token can't be used twice. If someone finds an old email or link, it no longer works. This prevents replay attacks.

7. What is email enumeration, and how is it prevented? It is when an attacker tries many emails to learn which ones have accounts. The forgot-password and resend-verification endpoints always return the same message, so the attacker learns nothing.

8. How would I add 2FA? After a correct password, I would ask for a second code, such as a TOTP from an authenticator app or a code sent by email. The user gets the JWT only after the code is verified. I would store a 2FA secret per user and offer backup codes.

9. Ethereal vs. SendGrid? Ethereal is free, needs no signup, and never delivers real emails, so it's safe for local testing. SendGrid delivers real emails with better reliability and analytics, but it needs an account, an API key and a verified sender, and it can cost money at scale. This project uses SendGrid in production. It also works over HTTPS, which matters on Render's free plan because SMTP ports are blocked there.

10. What if a user's email provider marks my emails as spam? I would set up SPF, DKIM, and DMARC on my own domain, send from a verified domain instead of a Gmail address, use a trusted email provider, keep the email content clean, and tell users to check their spam folder. I would also keep the resend option available. This happened in this project: because the sender is a Gmail address sent through SendGrid, Gmail marked the verification email as spam, and the fix is to authenticate a domain I own.