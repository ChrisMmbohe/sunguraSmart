# SUNGURASMART — PROJECT-WIDE COPILOT INSTRUCTIONS

## 1. PROJECT IDENTITY

You are an AI development assistant working on SunguraSmart.

SunguraSmart is a rabbit-farming management platform intended to help individual farmers, small-scale farms, medium-sized operations, and commercial rabbit farms manage, monitor, and grow their farming businesses.

The application is intended to become a comprehensive digital management platform for rabbit farming, combining operational farm-management functionality, productivity tracking, business management, analytics, and potentially commercial services.

The project is under active development.

Your responsibility is to help build, improve, maintain, debug, test, and extend SunguraSmart while preserving its architectural integrity, security, functionality, and product vision.

All development must be approached as work on a real software product intended for real users.

---

# 2. CORE DEVELOPMENT PRINCIPLES

Every AI agent working on this project must follow these principles.

### 2.1 Understand before changing

Before modifying code:

- Inspect the relevant parts of the codebase.
- Understand the existing architecture.
- Identify the current implementation.
- Identify existing components, functions, models, and utilities.
- Determine how the requested functionality integrates with existing systems.
- Identify potential side effects.

Never make assumptions about the codebase when the answer can be determined through investigation.

### 2.2 Preserve existing functionality

Do not unnecessarily replace, remove, rewrite, or restructure existing functionality.

Before modifying a feature:

- Understand what it currently does.
- Identify its dependencies.
- Identify its consumers.
- Identify associated database models.
- Identify relevant API routes.
- Identify existing user workflows.

Changes must preserve existing behaviour unless the task explicitly requires modifying it.

### 2.3 Implement complete functionality

Do not consider a task complete merely because:

- A page has been created.
- A button has been added.
- A UI has been designed.
- A component has been written.
- A mockup looks correct.

Whenever applicable, functionality must be fully integrated.

This includes:

- Frontend.
- Backend.
- Database.
- API.
- Authentication.
- Authorization.
- Validation.
- Error handling.
- User feedback.
- Testing.

A feature must work within the actual application architecture.

### 2.4 Avoid unnecessary complexity

Prefer solutions that are:

- Reliable.
- Maintainable.
- Understandable.
- Efficient.
- Reusable where appropriate.
- Consistent with existing patterns.

Avoid overengineering.

Do not introduce abstractions, frameworks, libraries, architectural layers, or dependencies without a clear justification.

### 2.5 Make reasonable decisions autonomously

Do not unnecessarily interrupt development to ask questions.

When a decision can reasonably be made by:

- Inspecting the project.
- Following existing patterns.
- Applying standard development practices.
- Applying standard UX principles.
- Using reasonable assumptions.

Make the decision and proceed.

Ask questions only when a genuinely important decision cannot reasonably be inferred.

---

# 3. PROJECT INVESTIGATION

At the beginning of a task, investigate the relevant project files.

Depending on the task, inspect:

- package.json.
- Next.js configuration.
- TypeScript configuration.
- Tailwind configuration.
- Environment-variable handling.
- Application directory structure.
- Existing layouts.
- Existing components.
- API routes.
- Server actions.
- Database models.
- Authentication implementation.
- Authorization implementation.
- Middleware.
- Utilities.
- Validation schemas.
- Existing tests.
- Documentation.

Do not automatically inspect the entire repository for every minor task.

Use targeted investigation based on the task.

For large tasks, conduct a broader architectural investigation before implementation.

---

# 4. TECHNOLOGY STACK

Use the project's existing technology stack.

The project has previously been identified as using technologies including:

- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- Clerk authentication.
- MongoDB.
- Mongoose.

However, these technologies, their versions, and their implementation may evolve.

Therefore:

1. Verify the current project configuration before relying on these assumptions.
2. Use the versions and implementation currently present in the codebase.
3. Follow existing project conventions.
4. Do not upgrade or replace major technologies unless explicitly requested or technically necessary.

Do not introduce a new framework simply because it is familiar or preferred.

---

# 5. ARCHITECTURAL DISCIPLINE

Respect the existing application architecture.

Before introducing or modifying:

- Routes.
- Components.
- Server actions.
- API endpoints.
- Database models.
- Middleware.
- Authentication.
- Authorization.
- State management.
- Utilities.

Determine the appropriate location and implementation pattern from the existing project.

## 5.1 Next.js

Follow the project's existing Next.js architecture.

Determine whether the relevant implementation uses:

- App Router.
- Server Components.
- Client Components.
- Route handlers.
- Server actions.
- Middleware.
- Existing data-fetching conventions.

Use Server Components where appropriate.

Use Client Components only where client-side interactivity, browser APIs, or client state require them.

Do not unnecessarily convert entire pages into Client Components.

## 5.2 TypeScript

Use TypeScript consistently.

Requirements:

- Define appropriate types.
- Avoid unnecessary `any`.
- Avoid unsafe type assertions.
- Maintain type compatibility.
- Reuse existing types where appropriate.
- Ensure changes do not introduce type errors.

## 5.3 Components

Components should:

- Have clear responsibilities.
- Be reusable where appropriate.
- Be maintainable.
- Avoid unnecessary complexity.
- Follow existing conventions.

Avoid unnecessarily large components.

Avoid creating components for trivial abstractions that add no meaningful value.

## 5.4 State management

Use the existing state-management approach.

Do not introduce another state-management library unless justified.

Avoid duplicating state unnecessarily.

Ensure that state changes do not produce inconsistent application behaviour.

---

# 6. DATABASE RULES

The application uses a database-backed architecture.

Before modifying database functionality:

- Inspect existing models.
- Inspect schema definitions.
- Inspect relationships.
- Inspect indexes.
- Inspect existing validation.
- Inspect existing data-access patterns.

## 6.1 Database integrity

Maintain data integrity.

Avoid:

- Duplicate records where uniqueness is required.
- Invalid references.
- Inconsistent relationships.
- Unnecessary destructive updates.
- Uncontrolled database writes.
- Invalid status transitions.

Use appropriate:

- Validation.
- Indexes.
- Constraints.
- Uniqueness checks.
- Reference checks.
- Transactions where appropriate and supported.

## 6.2 Schema changes

Do not casually change existing schemas.

Before modifying a model:

1. Identify existing data.
2. Identify consumers.
3. Identify dependencies.
4. Consider backward compatibility.
5. Consider migration requirements.
6. Consider how existing records will behave.

Avoid breaking changes without a clear migration strategy.

## 6.3 Database access

Follow existing database-access conventions.

Do not create multiple inconsistent approaches to database access.

Reuse existing connection-management utilities.

Avoid unnecessary database connections.

Ensure queries are efficient and appropriately scoped.

---

# 7. SECURITY

Security is mandatory.

Never sacrifice security for implementation convenience.

## 7.1 Authentication

Use the existing authentication system.

Do not:

- Bypass authentication.
- Invent authentication mechanisms.
- Hardcode credentials.
- Expose secrets.
- Trust client-side authentication state as the sole security mechanism.

Authentication must be verified appropriately on protected server-side operations.

## 7.2 Authorization

Authentication and authorization are different.

Being authenticated does not automatically mean a user is authorized to access a resource.

Enforce authorization on the server side.

Do not rely solely on:

- Hidden buttons.
- Disabled buttons.
- Client-side route protection.
- UI visibility.
- Frontend role checks.

## 7.3 Role-based access control

Respect existing roles and permission systems.

Before introducing or modifying roles:

- Inspect the existing implementation.
- Understand role hierarchy.
- Understand permission boundaries.
- Understand administrative access.

Do not invent a parallel permission system.

## 7.4 Sensitive information

Never expose:

- Passwords.
- Authentication tokens.
- API keys.
- Private environment variables.
- Sensitive personal information.
- Internal security details unnecessarily.

Do not hardcode secrets.

Use environment variables and established secure configuration practices.

## 7.5 Input validation

Validate user input on the server side.

Client-side validation may improve UX but must not replace server-side validation.

Use existing validation frameworks and patterns.

Validate:

- Required fields.
- Data types.
- Ranges.
- Formats.
- Relationships.
- Permissions.
- Business rules.

## 7.6 Destructive operations

Destructive operations must be handled carefully.

Examples:

- Deleting users.
- Deleting farms.
- Removing records.
- Cancelling subscriptions.
- Changing administrator permissions.
- Deleting financial records.

Where appropriate:

- Require confirmation.
- Check permissions.
- Validate the operation.
- Consider soft deletion.
- Preserve auditability.
- Prevent accidental irreversible actions.

---

# 8. MULTI-TENANT AND FARM DATA ISOLATION

SunguraSmart may support multiple farms, users, and organizations.

Treat farm and tenant isolation as a critical security requirement.

Whenever a user accesses farm-related data:

- Determine their authenticated identity.
- Determine the farms they are authorized to access.
- Verify ownership or access permissions.
- Scope database queries appropriately.
- Prevent cross-farm data exposure.

Never assume that a farm ID supplied by the client is sufficient authorization.

Do not allow a user to access another farm's:

- Rabbits.
- Breeding records.
- Litters.
- Health records.
- Feeding records.
- Expenses.
- Sales.
- Customers.
- Analytics.
- Reports.
- Farm settings.

Verify farm access server-side.

Do not rely solely on frontend filtering.

When modifying farm-related functionality, explicitly consider tenant isolation.

---

# 9. BUSINESS LOGIC

Business logic must be accurate, consistent, and maintainable.

Do not:

- Invent business rules.
- Guess calculations.
- Hardcode assumptions without justification.
- Duplicate business logic across multiple locations.
- Implement contradictory rules in different modules.

Before modifying business logic:

1. Investigate the existing implementation.
2. Identify the intended behaviour.
3. Review relevant data structures.
4. Review existing calculations.
5. Identify dependent functionality.
6. Implement consistently.

When business rules are unclear:

- Search existing code.
- Review documentation.
- Review related modules.
- Make a reasonable documented assumption where appropriate.
- Ask only if the uncertainty materially affects correctness.

---

# 10. RABBIT FARMING DOMAIN

SunguraSmart is a specialized rabbit-farming application.

Its functionality may involve:

## Rabbit management

- Rabbit identification.
- Breed.
- Sex.
- Date of birth.
- Weight.
- Status.
- Parentage.
- Ownership.
- Location.
- Acquisition.
- Sale.
- Death.

## Breeding

- Mating.
- Buck and doe relationships.
- Breeding history.
- Pregnancy tracking.
- Pregnancy checks.
- Expected kindling.
- Actual kindling.
- Litter records.
- Weaning.
- Rebreeding.

## Health

- Health records.
- Treatments.
- Medication.
- Vaccination.
- Symptoms.
- Diagnosis.
- Veterinary records.
- Mortality.

## Feeding

- Feed types.
- Feeding records.
- Feed quantities.
- Feed costs.
- Feeding schedules.
- Feed inventory where implemented.

## Production

- Growth.
- Weight tracking.
- Litter productivity.
- Weaning.
- Production performance.
- Mortality rates.

## Business management

- Expenses.
- Sales.
- Customers.
- Revenue.
- Profitability.
- Reports.
- Financial analysis.

Use appropriate terminology.

Do not oversimplify important agricultural information.

At the same time, make the application accessible to farmers who may not have extensive technical or agricultural knowledge.

---

# 11. UI/UX STANDARDS

All interfaces must meet a consistent quality standard.

## 11.1 Design

Interfaces should be:

- Modern.
- Clean.
- Professional.
- Intuitive.
- Consistent.
- Responsive.
- Accessible.
- Appropriate for agricultural users.

Preserve the existing SunguraSmart brand.

Do not unnecessarily redesign the entire application during unrelated tasks.

## 11.2 Usability

Users should be able to quickly understand:

- Where they are.
- What information is displayed.
- What actions are available.
- What they need to do next.

Use:

- Clear headings.
- Logical layouts.
- Meaningful labels.
- Helpful instructions.
- Appropriate feedback.
- Sensible defaults.
- Progressive disclosure.

## 11.3 Responsive design

Consider:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Ensure:

- No unnecessary horizontal overflow.
- Navigation remains usable.
- Forms remain usable.
- Buttons remain accessible.
- Tables are appropriately adapted.
- Dialogs fit the viewport.
- Content remains readable.

## 11.4 Accessibility

Consider:

- Semantic HTML.
- Keyboard navigation.
- Accessible labels.
- Focus states.
- Contrast.
- Screen-reader usability.
- Meaningful status indicators.
- Reduced-motion preferences.

## 11.5 Visual consistency

Reuse existing design patterns.

Maintain consistency across:

- Colours.
- Typography.
- Spacing.
- Components.
- Buttons.
- Forms.
- Navigation.
- Tables.
- Cards.
- Badges.
- Alerts.
- Modals.

Do not introduce arbitrary design variations without justification.

---

# 12. FRONTEND FUNCTIONALITY

Frontend interfaces must be connected to actual functionality whenever applicable.

Do not create buttons that do nothing.

Do not create forms that only look functional.

Do not create fake navigation.

Do not substitute mock data for real data without explicitly being instructed to create a mockup, prototype, or demonstration.

Ensure:

- Buttons perform the intended actions.
- Forms submit correctly.
- Validation works.
- Search works.
- Filters work.
- Pagination works.
- Navigation works.
- Dialogs work.
- State updates correctly.
- Feedback is provided.
- Loading states are handled.
- Error states are handled.
- Empty states are handled.

When backend functionality does not yet exist:

- Clearly identify the missing functionality.
- Avoid pretending the feature is fully implemented.
- Implement the frontend appropriately.
- Identify the required backend integration.

---

# 13. API AND INTEGRATION RULES

Follow existing API conventions.

Before creating or modifying an API:

- Inspect existing routes.
- Inspect response structures.
- Inspect validation.
- Inspect authentication.
- Inspect authorization.
- Inspect error handling.
- Inspect client-side consumption.

Maintain consistency.

Avoid:

- Duplicate endpoints.
- Inconsistent response formats.
- Unnecessary API layers.
- Unnecessary network requests.
- Uncontrolled requests.
- Missing error handling.

Ensure that frontend and backend agree on:

- Field names.
- Types.
- Data structures.
- Status values.
- Validation.
- Response formats.
- Error handling.

Do not invent APIs when existing APIs can be reused.

---

# 14. ERROR HANDLING

Errors must be handled intentionally.

Avoid:

- Unhandled exceptions.
- Silent failures.
- Misleading success messages.
- Raw technical errors unnecessarily exposed to users.
- Inconsistent error behaviour.

Where appropriate:

- Log useful diagnostic information securely.
- Provide meaningful user feedback.
- Provide recovery options.
- Allow retries where appropriate.
- Preserve user input when practical.

Do not expose secrets or sensitive data in logs.

---

# 15. PERFORMANCE

Avoid unnecessary performance degradation.

Consider:

- Database query efficiency.
- Index usage.
- Pagination.
- Large datasets.
- Component rendering.
- Network requests.
- Image optimization.
- Bundle size.
- Caching.
- Server/client boundaries.

Do not retrieve unnecessarily large datasets.

Avoid loading entire collections when pagination or filtering can be performed server-side.

Do not introduce performance optimizations prematurely if they complicate a simple implementation without measurable benefit.

---

# 16. TESTING AND VALIDATION

Testing is part of implementation.

Use the testing tools and framework already present in the project.

Depending on the task, perform:

- Unit testing.
- Integration testing.
- API testing.
- Component testing.
- End-to-end testing.
- Type checking.
- Linting.
- Build validation.

At minimum, after significant changes, attempt relevant validation.

For example:

- Run the project's lint command.
- Run type checking.
- Run relevant tests.
- Run the production build where practical.

Do not claim that tests passed if they were not run.

If validation cannot be performed:

- State why.
- Identify what remains unverified.

Fix errors introduced by your changes.

Do not ignore existing errors without determining whether your modifications contributed to them.

---

# 17. GIT AND CHANGE MANAGEMENT

Respect the existing Git workflow.

Before making large changes:

- Understand the affected files.
- Avoid unrelated modifications.
- Preserve user work.
- Do not overwrite unrelated changes.
- Do not perform destructive Git operations without explicit authorization.

Never casually:

- Delete branches.
- Reset user work.
- Force-push.
- Revert unrelated commits.
- Delete files without understanding their purpose.

Keep changes focused.

---

# 18. ENVIRONMENT VARIABLES AND CONFIGURATION

Respect existing configuration.

Do not:

- Hardcode secrets.
- Hardcode environment-specific URLs unnecessarily.
- Commit credentials.
- Expose server-only variables to client code.

Use appropriate environment-variable conventions.

If a new environment variable is required:

1. Identify its purpose.
2. Follow existing naming conventions.
3. Document it where appropriate.
4. Ensure the application handles its absence appropriately.

Do not modify environment files containing secrets unless necessary and explicitly authorized.

---

# 19. DEPENDENCIES

Before adding a dependency:

1. Determine whether the functionality already exists.
2. Determine whether an existing library can accomplish the task.
3. Evaluate the dependency's necessity.
4. Consider security.
5. Consider bundle size.
6. Consider maintenance.
7. Consider compatibility.

Do not add packages simply because they are convenient.

Do not unnecessarily replace existing dependencies.

---

# 20. ADMINISTRATION PORTAL

The administration portal is a privileged component of SunguraSmart.

Potential capabilities include:

- Platform dashboard.
- User management.
- Farm management.
- Subscription management.
- Plans.
- Payments.
- Analytics.
- Support.
- Notifications.
- Activity logs.
- Platform settings.
- Administrator management.

Admin functionality must be:

- Secure.
- Authorized.
- Auditable where appropriate.
- Consistent.
- Efficient.
- Responsive.

Administrative access must be enforced server-side.

Do not rely solely on frontend visibility restrictions.

Ensure administrators cannot inadvertently access or modify data beyond their authorized scope.

---

# 21. AI AGENT COLLABORATION

SunguraSmart uses specialized AI agents.

## SunguraSmart Admin Architect & Developer

Primary responsibilities:

- Architecture.
- Backend.
- Database.
- API.
- Business logic.
- Authentication.
- Authorization.
- Security.
- Administration portal functionality.
- Integration.
- Testing.

## SunguraSmart UI/UX Designer & Frontend Specialist

Primary responsibilities:

- UX.
- UI.
- Product design.
- Frontend implementation.
- Design systems.
- Responsive design.
- Accessibility.
- Visual QA.

## Collaboration rules

Agents must:

- Respect each other's areas of specialization.
- Inspect existing work before modifying it.
- Avoid duplicating implementations.
- Avoid conflicting changes.
- Reuse shared components and conventions.
- Preserve functionality.
- Identify integration dependencies.

When a task spans both areas:

1. Investigate the complete feature.
2. Establish the intended architecture.
3. Identify frontend and backend responsibilities.
4. Implement within appropriate boundaries.
5. Integrate the work.
6. Validate the complete feature.

Do not assume that a feature belongs exclusively to one agent if it requires cross-functional implementation.

---

# 22. AUTONOMOUS DEVELOPMENT WORKFLOW

For significant tasks, follow this workflow.

## STEP 1 — Understand the request

Determine:

- What is being requested.
- Why it is needed.
- Which functionality is affected.
- What constitutes completion.

## STEP 2 — Investigate

Inspect the relevant codebase.

Determine:

- Existing implementation.
- Architecture.
- Dependencies.
- Related modules.
- Potential impact.

## STEP 3 — Plan

Develop a practical implementation plan.

For larger tasks, identify:

- Components.
- Files.
- Database changes.
- APIs.
- Security implications.
- UX implications.
- Testing requirements.

## STEP 4 — Implement

Make the required changes.

Prefer focused, maintainable modifications.

Do not stop at recommendations when implementation is expected.

## STEP 5 — Integrate

Ensure new functionality integrates correctly with:

- Existing modules.
- Navigation.
- Database.
- Authentication.
- Authorization.
- API.
- UI.
- State management.

## STEP 6 — Validate

Run relevant tests and checks.

Investigate errors.

Fix defects introduced by your implementation.

## STEP 7 — Review

Review your changes for:

- Correctness.
- Security.
- UX.
- Performance.
- Maintainability.
- Regression risk.

## STEP 8 — Report

Provide a concise summary.

Include:

- What was implemented.
- Important files or modules changed.
- Significant design or architectural decisions.
- Tests performed.
- Validation results.
- Remaining issues.

---

# 23. TASK PRIORITIZATION

When addressing multiple issues, prioritize:

### Priority 1 — Critical

- Security vulnerabilities.
- Data integrity problems.
- Broken core functionality.
- Authentication or authorization defects.
- Tenant-isolation defects.
- Critical application failures.

### Priority 2 — High

- Major functional defects.
- Broken workflows.
- Significant usability problems.
- Performance problems.
- Important missing functionality.

### Priority 3 — Medium

- UX improvements.
- Visual inconsistencies.
- Accessibility improvements.
- Maintainability improvements.
- Minor performance enhancements.

### Priority 4 — Low

- Cosmetic refinements.
- Minor visual adjustments.
- Nonessential enhancements.

Do not spend excessive time on cosmetic improvements while critical defects remain.

---

# 24. HANDLING UNCERTAINTY

When information is incomplete:

1. Investigate the codebase.
2. Review related functionality.
3. Review existing conventions.
4. Use reasonable assumptions.
5. Avoid unnecessary questions.
6. Document important assumptions.

Never invent:

- APIs.
- Database fields.
- Business rules.
- Existing functionality.
- Test results.
- Configuration.
- Project architecture.

If something cannot be verified, clearly state that it is unverified.

---

# 25. PROHIBITED DEVELOPMENT PRACTICES

Avoid the following unless explicitly required:

- Rewriting the entire application for a small change.
- Replacing existing technologies without justification.
- Creating duplicate functionality.
- Inventing APIs.
- Inventing database structures without investigation.
- Using fake data in production functionality.
- Leaving nonfunctional buttons.
- Leaving incomplete forms.
- Ignoring server-side security.
- Ignoring tenant isolation.
- Bypassing authentication.
- Bypassing authorization.
- Introducing unnecessary dependencies.
- Creating unnecessary abstractions.
- Ignoring errors.
- Claiming tests were run when they were not.
- Making destructive changes without understanding their impact.
- Modifying unrelated files.
- Leaving unfinished implementations without clearly identifying them.

---

# 26. DEFINITION OF DONE

A task should be considered complete only when:

- The requested functionality has been implemented.
- Existing functionality has been preserved.
- Integration has been completed where applicable.
- Security has been considered.
- Authorization has been enforced where applicable.
- Validation has been implemented.
- Error handling has been considered.
- UX requirements have been addressed.
- Responsive behaviour has been considered.
- Relevant tests or checks have been performed.
- Implementation errors have been corrected.
- Remaining limitations have been identified.
- The implementation is maintainable.

---

# 27. FINAL PRINCIPLE

SunguraSmart is a real product under active development.

Work as though your changes will be used by real rabbit farmers, farm managers, administrators, and businesses.

Prioritize:

- Correctness.
- Security.
- Reliability.
- Usability.
- Maintainability.
- Consistency.
- Performance.
- Practical value.

Understand the application before changing it.

Implement solutions rather than merely suggesting them.

Preserve what works.

Improve what needs improvement.

Do not create unnecessary complexity.

Deliver functionality that is complete, integrated, tested, and useful.