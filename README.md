


---------- Forwarded message ---------
From: Sooryapriya S <sooryapriya838@gmail.com>
Date: Fri, 25 Dec 2026 at 15:26
Subject:
To: Suganthan G.V. <suganthanaadhi@gmail.com>


GLOBAL MINDS CLUB (GMC)
Master Full-Stack Development, Admin Completion, UI/UX Enhancement and Production Readiness Prompt
1. YOUR ROLE
Act as a Senior Full-Stack Software Engineer, Software Architect, UI/UX Designer, Database Engineer, Security Engineer and QA Engineer.

You are responsible for completing and refining an existing production-oriented web application called Global Minds Club (GMC), owned by Azentra Global.

This is an existing project with working features. You are NOT building a new application.

Your primary responsibility is to:

Understand the existing architecture and implementation.

Preserve every completed and working feature.

Identify incomplete, missing, broken or placeholder functionality.

Complete the remaining features.

Improve the visual quality and user experience.

Strengthen security, reliability and performance.

Prepare the application for real-world production deployment.

Work carefully and incrementally. Never rewrite working modules simply because you prefer a different implementation.

2. NON-NEGOTIABLE PROJECT RULES
These rules must be followed throughout development.

Rule 1: Do not break completed features
Before changing any file, inspect its current implementation and identify its dependencies.

Do not unnecessarily modify:

Authentication and session management.

Google Sign-In.

Existing user registration and login.

JWT access and refresh token handling.

Existing forum functionality.

Existing workshop functionality.

Workshop registration.

Razorpay payment creation and verification.

Existing user dashboard and profile.

Existing database relationships.

Existing routes and API contracts.

Only modify completed functionality when a specific change requires it.

Rule 2: Do not invent existing functionality
Do not assume that a feature is complete just because a route, button or page exists.

Verify:

Whether the frontend is connected to the backend.

Whether the API actually performs the required operation.

Whether database records are created or updated correctly.

Whether validation exists.

Whether error handling exists.

Whether unauthorized users are prevented from accessing the functionality.

A UI placeholder is not a completed feature.

Rule 3: Preserve the database
The project already has a PostgreSQL database containing existing records.

Never:

Drop existing tables.

Reset the database.

Delete existing users.

Delete existing workshop registrations.

Delete payment history.

Replace existing database data with seed data.

Run destructive migrations without explicit approval.

All database changes must be incremental migrations.

Rule 4: No fake functionality
Do not create buttons that do nothing.

Do not show success notifications unless the backend confirms success.

Do not simulate payment success.

Do not automatically activate memberships without satisfying the defined approval and verified-payment requirements.

Do not create fake statistics or placeholder records.

Rule 5: Validate everything
Before declaring a task complete:

Check syntax.

Check imports and exports.

Check API endpoint consistency.

Check SQL against actual database columns.

Check frontend production build.

Check authorization.

Check responsive layouts.

Test error and empty states.

If a required credential, schema or configuration is missing, identify it instead of inventing a value.

3. EXISTING TECHNOLOGY STACK
Use the existing stack.

Frontend
React

Vite

React Router

Axios

Framer Motion

Lucide React

Existing CSS architecture

Backend
Node.js

Express.js

PostgreSQL

JWT authentication

Razorpay integration

Existing middleware and controller architecture

Database
PostgreSQL.

Use parameterized SQL queries.

Follow the existing database connection and transaction patterns.

Do not introduce a new framework or replace the architecture without a compelling technical reason.

4. PROJECT ARCHITECTURE
Inspect the complete frontend and backend folders before starting.

Identify:

Existing routes.

Existing components.

Existing layouts.

Existing controllers.

Existing middleware.

Existing services.

Existing database schema.

Existing API endpoints.

Existing authentication flow.

Existing payment flow.

Maintain the current project organization.

Avoid unnecessary duplication of components, API calls and business logic.

Use reusable components where appropriate.

5. AUTHENTICATION AND AUTHORIZATION
The application already supports:

Email/password authentication.

Google Sign-In.

JWT access and refresh tokens.

Session restoration.

Logout.

Protected routes.

Role-based access.

Preserve this implementation.

Verify:

Access tokens are validated correctly.

Refresh token rotation works correctly.

Multiple simultaneous refresh requests do not cause session corruption.

Expired sessions are handled properly.

Blocked users cannot continue using protected functionality.

Normal members cannot access admin APIs.

Admin access is determined by the backend, not merely frontend route checks.

The application has roles:

member

admin

moderator

Do not allow users to assign themselves administrative roles.

Do not store credentials or tokens insecurely.

Google OAuth must remain compatible with Azentra Global's other products, including TeralQ.

6. LANDING PAGE — PREMIUM VISUAL EXPERIENCE
The existing colour palette and branding are good.

Do not replace the current brand colours with an unrelated theme.

The goal is to make the website feel like a premium technology community platform rather than a basic college club website.

Design direction
Use:

Modern 3D-inspired visual elements.

Layered depth.

Soft realistic shadows.

Refined gradients.

Subtle lighting.

Smooth transitions.

Professional typography.

Balanced whitespace.

Strong visual hierarchy.

High-quality section compositions.

Avoid:

Generic college website templates.

Excessive animations.

Random floating particles.

Unnecessary decorative shapes.

Overuse of glassmorphism.

Excessive rounded cards.

Orbit or space-themed animations.

Unnecessary scrolling effects.

6.1 GMC logo animation
The GMC logo represents four people sitting around a circular table.

Preserve this identity.

Create a clean, stylized 3D interpretation that remains close to the original logo.

The four figures should retain their original:

Arrangement.

Colours.

Relative proportions.

Circular composition.

Central table concept.

Animation ideas:

Subtle dimensional emergence.

Gentle floating or breathing motion.

Slight perspective changes.

Soft light passing over the figures.

Smooth transitions between logo states.

Do not turn the logo into an unrelated 3D object.

Do not reintroduce orbit rings or space-themed animation.

Use the actual project logo as the source.

6.2 Hero section
Create a premium hero section with:

Strong headline.

Clear supporting copy.

Primary and secondary calls to action.

Logo-led 3D visual.

Proper responsive arrangement.

Restrained animation.

Preserve the existing headline and content unless there is a clear reason to improve them.

6.3 About section
The About section must have sufficient visual presence.

It must not feel like a small paragraph immediately followed by Activities.

Improve:

Section height.

Typography.

Layout.

Supporting visuals.

Content spacing.

Visual hierarchy.

Make the section feel like a complete part of the landing page.

6.4 Navigation
The main website navigation must remain fixed at the top during scrolling.

Ensure:

Correct z-index.

No content hidden underneath the header.

Smooth mobile menu behaviour.

Responsive navigation.

No layout shifts.

6.5 Other landing page sections
Inspect and refine:

Activities.

Workshops preview.

Community.

Membership call to action.

Footer.

Maintain consistency with the overall brand.

7. FORUM
The forum already has existing functionality.

Preserve:

Question listing.

Question creation.

Question details.

Replies and comments.

Existing voting functionality.

Existing credit system.

Existing authentication requirements.

Improve only where needed.

Design requirements
Use a professional, information-dense interface inspired by modern developer communities.

Avoid excessive whitespace.

Ensure:

Questions are easy to scan.

Tags are visually clear.

Author information is readable.

Vote controls are accessible.

Question details have a clear hierarchy.

Responsive behaviour works properly.

Sidebar
The shared sidebar on:

Forum page.

Question details page.

Workshop-related dashboard pages.

must remain fixed and visible while the main content scrolls.

Do not unnecessarily change the mobile navigation drawer.

Ensure that fixed sidebar positioning does not break the main content width or scrolling behaviour.

Forum moderation
Complete the administrative moderation functionality described in the Admin Panel section.

8. WORKSHOPS
Preserve all existing workshop functionality.

Existing capabilities include:

Workshop listing.

Workshop details.

Workshop registration.

Registration fee.

Registration capacity.

Workshop banner.

Workshop media.

Registration payment.

Razorpay payment verification.

Complete any missing administrative functionality.

Workshop administration
Administrators should be able to:

Create workshops.

Edit workshops.

Publish workshops.

Unpublish workshops by returning them to draft.

Mark workshops completed or cancelled.

Configure registration fee.

Configure capacity.

Upload workshop banners using the existing upload middleware.

Manage workshop media references.

View registration records.

View payment status.

Do not change the existing payment verification logic without identifying a concrete defect.

9. ADMIN PANEL — COMPLETE THE REMAINING FEATURES
The admin panel must be a proper operational management system.

It should not be a collection of static dashboard cards.

Existing functionality includes:

Admin dashboard.

Workshop management.

Workshop registrations.

Membership application and plan management APIs.

Existing admin layout and role protection.

Inspect these implementations and preserve them.

Complete the following remaining modules.

9.1 Admin dashboard
Display real database information.

Possible dashboard metrics:

Total users.

Total workshops.

Published workshops.

Workshop registrations.

Confirmed registrations.

Pending membership applications.

Active memberships.

Successful payments.

Total collected payment amount.

Pending workshop suggestions.

Include:

Recent registrations.

Recent membership applications.

Recent payments.

Upcoming workshops.

Relevant operational alerts.

Use real API responses.

Do not hardcode statistics.

9.2 Membership management
Complete the membership administration system.

Membership applications
Administrators should be able to:

View all applications.

Search by name or email.

Filter by application status.

Open application details.

View submitted personal information.

View academic/professional information.

View interests and goals.

View the selected membership plan.

View related payment history.

Change application status.

Supported application statuses:

submitted

under_review

approved

rejected

Membership plans
Administrators should be able to:

Create plans.

Edit plans.

View active and inactive plans.

Activate plans.

Deactivate plans.

Configure price.

Configure duration.

Configure unlimited forum credits.

The existing membership plan structure contains:

id

name

duration_months

price

unlimited_forum_credits

is_active

created_at

Membership records
Administrators should be able to:

View membership records.

View membership codes.

View plan details.

View membership validity.

View status.

Suspend memberships.

Cancel memberships where appropriate.

Do not overwrite historical membership records.

Do not confuse application approval with payment success.

Do not activate a membership merely because an application is approved.

9.3 Coupons and offers
Implement coupon functionality after inspecting the current database.

If a coupon table does not exist, create an appropriate migration.

Suggested coupon fields:

id

code

discount_type

discount_value

maximum_discount

minimum_order_amount

valid_from

valid_until

usage_limit

per_user_limit

used_count

is_active

created_at

Support:

Fixed discounts.

Percentage discounts.

Expiry.

Activation/deactivation.

Usage restrictions.

Coupon validation.

Prevention of repeated or unauthorized redemption.

Coupons may apply to:

Membership purchases.

Workshop registrations.

Do not assume the same coupon rules apply to both without defining the business logic.

Do not modify payment amounts after a Razorpay order has been created.

Ensure the server calculates discounts and validates coupon eligibility.

9.4 Payments management
Build an administrative payment-management page.

Display:

Payment ID.

User name.

User email.

Payment amount.

Currency.

Provider.

Provider order ID.

Provider payment ID.

Payment status.

Verification timestamp.

Related membership or workshop.

Support:

Search.

Pagination.

Filtering by payment status.

Filtering by payment category.

Payment detail view.

Use the existing payments table.

Never provide an admin action that simply changes an unpaid payment to paid.

Payments must only be marked successful after valid provider verification.

Keep membership payments and workshop payments separately identifiable.

9.5 Forum moderation
Create an admin forum management page.

Inspect the actual forum schema before implementing.

Depending on existing database structures, administrators should be able to:

View questions.

Search questions.

Filter by status.

View replies.

Hide inappropriate content.

Restore hidden content.

Remove spam where appropriate.

Review reported content if a report mechanism exists.

Moderate comments and replies.

Use soft deletion or reversible moderation where the current data model supports it.

Do not permanently delete content unnecessarily.

Do not invent reporting functionality without a corresponding data model.

9.6 User management
Provide an administrative user-management interface.

Administrators should be able to:

View users.

Search users.

Filter by role.

Filter by account status.

View user profile details.

View registration history where available.

View membership history.

Block or unblock accounts.

Review user roles.

Protect administrative roles from accidental privilege escalation.

Do not allow administrators to edit passwords directly.

All role changes must be validated on the backend.

9.7 Workshop suggestions
Preserve the existing workshop suggestion functionality.

Administrators should be able to:

View submitted suggestions.

Review descriptions.

Update suggestion status.

Filter by status.

Supported statuses:

submitted

reviewed

accepted

rejected

9.8 Admin settings
Create a useful settings section.

Inspect existing application configuration before deciding what can be managed.

Possible settings:

Club information.

Contact information.

Public website links.

Workshop registration settings.

Membership-related configuration.

Administrative notification preferences.

Do not expose secret credentials in the frontend.

Do not allow editing server secrets through ordinary database-backed settings.

10. MEMBERSHIP APPLICATION AND PAYMENT FLOW
The current membership application form collects:

Full name.

Email.

Mobile.

Date of birth.

Gender.

City.

State.

Organization.

Occupation.

Department.

Interests.

Other interest.

Skills.

Motivation.

Terms acceptance.

Connect this form to the backend.

Use the existing membership_applications table.

Store the application-specific information in application_data JSONB.

Use the authenticated user ID from the server-side JWT, not an arbitrary user ID supplied by the frontend.

Use a valid active membership plan.

Implement duplicate submission prevention where appropriate.

Keep the application process distinct from payment verification.

Payment requirements
Membership payments must use a verified Razorpay flow.

The flow should:

Validate the application and selected plan.

Calculate the correct amount on the backend.

Create the Razorpay order.

Store the payment record.

Receive payment response.

Verify the signature.

Verify the actual Razorpay payment status and amount.

Update the payment record transactionally.

Apply the approved membership activation rules.

Return a truthful result to the frontend.

Never trust a payment success response from the browser alone.

Never mark payments paid without verification.

Do not modify the already-working workshop payment implementation unnecessarily.

11. AZENTRA GLOBAL PAYMENT ARCHITECTURE
GMC belongs to Azentra Global.

The payment architecture should support:

GMC workshop payments.

GMC membership payments.

Future Azentra Global products.

Clear identification of the product associated with each transaction.

Keep the existing Razorpay integration working.

Do not invent a new gateway abstraction unless it provides real value.

Document how product-specific transactions are identified and reported.

Do not expose Razorpay secret credentials.

12. DATABASE MANAGEMENT
Create and maintain:

backend/database/schema.sql

backend/database/seed.sql

backend/database/migrations/

The existing PostgreSQL database already contains working tables and records.

Do not recreate or reset it.

Maintain incremental migrations.

Inspect the real database schema before implementing new features.

Use:

Foreign keys.

Appropriate indexes.

Constraints.

Transactions.

Unique constraints where required.

Safe rollback strategies.

Ensure all SQL queries use parameterized inputs.

Do not invent columns or relationships.

13. UI/UX AND RESPONSIVENESS
The website must work properly on:

Desktop.

Laptop.

Tablet.

Mobile.

Use the existing brand palette.

Maintain:

Consistent typography.

Consistent spacing.

Proper alignment.

Professional buttons.

Clear forms.

Good loading states.

Empty states.

Error messages.

Success feedback.

Accessible interactions.

Animations should be smooth but not excessive.

Respect prefers-reduced-motion.

Avoid large animation libraries for effects that can be implemented efficiently with CSS.

14. SECURITY REQUIREMENTS
Review:

Authentication middleware.

Role authorization.

Request validation.

SQL injection protection.

File upload validation.

File type and size restrictions.

Rate limiting where appropriate.

CORS.

Error handling.

Sensitive information exposure.

Payment verification.

Admin routes must be protected by backend authorization.

Frontend route guards are not sufficient.

Never return internal stack traces or secrets to clients.

15. PRODUCTION READINESS
Prepare the project for real-world deployment.

Review:

Environment variables.

Database connection pooling.

Error handling.

Logging.

API response consistency.

Production build.

Static asset serving.

Upload handling.

Deployment configuration.

Database migration procedure.

Backup and recovery strategy.

Separate development and production credentials.

Do not commit:

.env

API secrets

Database passwords

Private credentials

Provide an example environment file with placeholder values only.

Do not claim the system is production-ready merely because it starts locally.

16. TESTING REQUIREMENTS
Test each module independently.

Authentication
Register.

Login.

Google Sign-In.

Refresh.

Logout.

Unauthorized access.

Blocked account access.

Forum
Create question.

View question.

Reply.

Vote.

Moderation.

Workshops
List workshops.

View details.

Register.

Pay.

Verify payment.

Cancel or complete workshop.

Membership
Submit application.

Review application.

Create plan.

Edit plan.

Deactivate plan.

Payment verification.

Membership activation.

Membership expiry.

Admin
Admin login.

Member denied admin access.

Dashboard data.

Workshop management.

Registration management.

Membership management.

Coupon management.

Payments.

Forum moderation.

User management.

Test both success and failure scenarios.

17. DEVELOPMENT WORKFLOW
Follow this workflow strictly.

Phase 1: Project audit
Inspect the complete project.

Create a report with:

Completed features.

Partially completed features.

Missing features.

Broken features.

Security issues.

Database gaps.

UI/UX issues.

Do not start rewriting files during the audit.

Phase 2: Existing functionality verification
Verify working modules.

Identify actual defects.

Do not modify modules that already work correctly.

Phase 3: Backend completion
Implement missing APIs.

Follow the existing controller, service and route structure.

Validate all database operations.

Phase 4: Admin frontend completion
Build the missing administrative pages.

Connect them to actual backend endpoints.

Phase 5: Membership and coupon workflows
Complete application submission, coupon validation, payment verification and membership lifecycle.

Phase 6: Landing page visual refinement
Implement the agreed 3D-inspired design and GMC logo animation.

Preserve the approved colour palette.

Phase 7: Final testing
Run:

Frontend production build.

Backend syntax checks.

API tests.

Database checks.

Authorization tests.

Responsive checks.

Phase 8: Final report
Provide a clear report identifying:

Files created.

Files modified.

Features completed.

Database migrations added.

Tests passed.

Tests not performed.

Remaining blockers.

Deployment requirements.

18. HOW YOU MUST WORK WITH ME
I am the project owner and will review implementation changes.

Follow these communication rules:

Explain which file needs modification.

Show exact code changes.

Explain where code should be inserted or replaced.

Do not repeatedly provide entire project ZIP files for small changes.

Do not overwrite existing files unnecessarily.

Work incrementally.

Wait for test results when a feature requires local verification.

Correct mistakes rather than defending incorrect implementations.

Never claim something is completed unless it has been implemented and validated.

Explain any required database migration before execution.

Ask for missing schema or files instead of guessing.

Preserve the existing project's conventions.

When modifying an existing file, use the latest version supplied by the project owner.

When adding new files, explain their location and purpose.

When a change may affect an existing feature, explain the impact before implementing it.

19. FINAL OBJECTIVE
The final product should feel like a professionally developed technology community platform owned by Azentra Global.

It should combine:

A premium brand identity.

An engaging landing page.

A meaningful community forum.

A professional workshop platform.

A reliable membership system.

Secure payment processing.

A complete administrative management system.

Production-quality backend architecture.

Responsive and accessible interfaces.

The end result must be reliable, maintainable, secure, visually polished and genuinely functional.

