# GoShip AI

## Master Project Context, Objectives, Architecture, Phases, and Execution Rules

**Project:** GoShip AI\
**Company:** GoShip Express\
**Document type:** Master implementation brief for Claude Code\
**Status:** Project specification / implementation roadmap\
**Version:** 1.0\
**Date:** December 15, 2026\
**Primary language of this document:** English

------------------------------------------------------------------------

# 1. Executive Summary

GoShip AI is a centralized artificial-intelligence assistance platform
integrated into the existing GoShip Express ecosystem.

It is not intended to be a basic FAQ chatbot. It must become a reliable,
permission-aware assistant that understands the actual GoShip Express
business, its operational rules, its software modules, its
documentation, and its verified system changes.

GoShip AI will provide two distinct user experiences powered by one
governed AI architecture:

1.  **Customer Assistant** --- available on the public website and
    mobile application. It answers customer questions about GoShip
    Express and escalates requests requiring human intervention.
2.  **Internal Assistant** --- available inside the administrative
    dashboard. It answers questions about the entire system, reads
    authorized real business data, guides employees through procedures,
    and acts as an interactive employee-training resource.

Both assistants must use a centrally governed knowledge foundation while
maintaining separate access rules, contexts, and data permissions.

A core requirement is that GoShip AI evolves with GoShip Express.
Relevant changes to modules, interfaces, APIs, database structures,
business rules, and approved procedures must trigger controlled
knowledge review and synchronization. The AI must not continue
presenting obsolete instructions as current.

**The system must remain strictly non-operational: GoShip AI may
explain, guide, retrieve authorized information, and analyze data, but
it must never independently execute business operations or mutate
operational records.**

------------------------------------------------------------------------

# 2. Business Context and Existing-System Constraints

Claude Code must inspect the actual repositories and implementation
before making assumptions. The following context is provided to guide
the work.

## 2.1 GoShip Express architecture principle

The company's intended platform principle is:

> ONE PLATFORM --- ONE SOURCE OF TRUTH --- ONE SHARED BUSINESS LOGIC ---
> INTERCONNECTED MODULES.

GoShip Express should use shared business data and consistent business
rules across its modules rather than isolated module-specific systems.

GoShip AI must respect and integrate with this existing architecture. It
must not introduce a second source of truth or duplicate operational
databases unnecessarily.

## 2.2 Existing modules and capabilities

The audit must discover the actual modules and their implementation.
Areas expected to be relevant include, but are not limited to:

-   Main dashboard.
-   Customers.
-   Packages / parcels.
-   Tracking.
-   Pre-alerts.
-   Shipping and delivery workflows.
-   Billing and invoicing.
-   Accounting.
-   Communication Center.
-   Analytics and reporting.
-   User management.
-   Roles and permissions.
-   Configuration and business settings.
-   Legal, fiscal, and compliance-related information where present.

This list is a discovery guide, not permission to assume that every
listed feature has the same name or implementation in the current
codebase.

## 2.3 Important existing capabilities

-   The GoShip Express accounting module is already completed and
    operational. Treat it as an existing capability. Do not rebuild or
    replace it. Only propose narrowly scoped integration, configuration,
    or verification work when justified by the audit.
-   The Communication Center already has an implementation and prior
    validation work. Audit its current state before integrating human
    escalation. Reuse existing capabilities where appropriate; do not
    assume every communication provider is configured.
-   The existing system uses Supabase in its current architecture. Audit
    the actual project configuration, database, policies, APIs, and plan
    constraints before proposing additional infrastructure.
-   The website, mobile application, and administrative dashboard may
    use separate repositories or deployment paths. Discover their actual
    structure and integration points.
-   Development, test, demo, staging, and production environments must
    be identified and kept separate.

## 2.4 Preserve existing systems

GoShip AI is an integration project, not an authorization to rebuild
GoShip Express.

Do not: - Rebuild working modules. - Replace the accounting system. -
Duplicate existing customer, parcel, invoice, or communication
records. - Change established business rules without authorization. -
Break existing application workflows. - Perform unapproved production
migrations. - Access or modify production data without explicit
authorization.

Reuse existing APIs, services, authentication, permissions, UI
conventions, and infrastructure when technically sound.

------------------------------------------------------------------------

# 3. Project Vision

**GoShip AI --- The Intelligence Behind GoShip Express**

The platform should provide:

-   Reliable customer support at any time.
-   A virtual expert who understands the complete GoShip system.
-   A digital trainer for new and existing employees.
-   Read-only access to authorized real-time business information.
-   Clear, evidence-based answers.
-   Controlled synchronization with verified system changes.
-   Human escalation when automation is insufficient.
-   Multilingual communication.
-   Strong privacy, security, and operational boundaries.

The long-term goal is for GoShip AI to grow alongside the company
without becoming an autonomous operator.

------------------------------------------------------------------------

# 4. Main Objectives

## Objective A --- Customer assistance

Provide a customer-facing assistant on: - The GoShip Express public
website. - The GoShip Express mobile application.

The assistant should answer verified questions about: - Company
information. - Services and shipping destinations. - Current approved
shipping rates and fees. - Account creation and customer registration. -
Miami warehouse delivery instructions, when verified. - Package
pre-alert procedures. - Parcel tracking and status. - Package reception
and delivery procedures. - Billing information and customer-facing
invoice questions. - Contact information and customer support. -
Frequently asked questions.

Authenticated customers may retrieve only their own authorized
information. Unauthenticated visitors may receive public information
only.

## Objective B --- Internal system expert

Provide an assistant inside the administrative dashboard that can answer
questions about the entire GoShip Express system.

It must understand: - All existing modules. - Module purposes and
relationships. - Navigation and interface elements. - Buttons and
features. - Business rules. - Operational workflows. - User roles and
permissions. - Current approved procedures. - Common errors and
troubleshooting steps.

Employees should be able to ask questions in natural language, including
questions that are not listed in a predefined FAQ.

## Objective C --- Employee training

The Internal Assistant must also function as a virtual training
platform.

It must: - Explain modules and terminology. - Teach procedures step by
step. - Explain why each step matters. - Adapt instructions to the
employee's role and permissions. - Support onboarding for new
employees. - Generate learning exercises and realistic scenarios. -
Provide quizzes and assessments. - Track training progress and results
through a separate, appropriately secured training capability. -
Identify knowledge gaps and recommend further learning.

Training records must never alter operational business records.

## Objective D --- Read-only business intelligence

The Internal Assistant must read and analyze authorized real data across
the existing GoShip modules.

Examples of questions: - How many active customers are there? - How many
parcels were received today or this month? - How many parcels are
pending delivery? - Which parcels are delayed? - What invoices remain
unpaid? - What is the revenue for a selected period? - What do the
existing accounting reports show? - How does this month compare with the
previous month? - What operational events occurred during a selected
period?

The assistant must use actual authorized data and existing business
logic. It must not invent figures or make unsupported conclusions.

Every data-based response should identify, where applicable: - Source or
module. - Reporting period. - Data retrieval timestamp. - Filters or
assumptions. - Missing, delayed, or incomplete data.

The assistant must respect the requesting user's existing permissions.
It must not expose financial or confidential information to users who
are not authorized to see it.

## Objective E --- Continuous evolution

GoShip AI must remain aligned with the actual GoShip Express system.

Relevant changes to application code, modules, interface elements, APIs,
database schema, business rules, rates, permissions, and approved
procedures must be detected and assessed.

The system must: - Identify affected knowledge. - Generate proposed
documentation changes. - Test retrieval and answer consistency. -
Preserve previous knowledge versions. - Mark obsolete procedures as
deprecated. - Publish new knowledge only after the relevant validation
and release conditions are met.

This is controlled knowledge synchronization, not unrestricted model
self-training.

## Objective F --- Human escalation

When a customer or employee needs human assistance, GoShip AI must
create or initiate an appropriate escalation workflow using the existing
support and communication infrastructure where possible.

It must preserve context and notify authorized personnel. It must never
claim that a human has received or accepted a case unless the system
confirms that event.

------------------------------------------------------------------------

# 5. Two Assistants, One Governed AI Foundation

## 5.1 Customer Assistant

**Channels:** Public website and mobile application.

**Primary purpose:** Customer information and support.

Capabilities: - Answer verified public questions. - Respond in the
customer's language. - Retrieve the authenticated customer's own
permitted information. - Explain customer procedures. - Recognize
uncertainty and unresolved issues. - Initiate human escalation. -
Preserve conversation history according to approved retention and
privacy rules.

Restrictions: - No access to internal dashboard data. - No access to
another customer's private records. - No disclosure of internal policies
or confidential company information. - No operational mutations. - No
independent financial, delivery, or account actions.

## 5.2 Internal Assistant

**Channel:** Administrative dashboard.

**Primary purpose:** System expertise, employee training, procedural
guidance, and read-only business intelligence.

Capabilities: - Answer questions about all verified system modules. -
Explain current dashboard functionality. - Guide employees step by
step. - Adapt guidance to user role and permissions. - Read authorized
real-time business data. - Analyze and compare permitted data. - Explain
errors and troubleshooting procedures. - Provide employee onboarding,
exercises, quizzes, and assessments. - Identify when documentation is
missing or contradictory. - Escalate unresolved issues to authorized
human teams.

Restrictions: - Strictly read-only for operational systems. - No
creating, editing, deleting, approving, sending, paying, configuring, or
executing operational actions. - No permission bypass. - No arbitrary
SQL execution. - No unrestricted database credentials. - No autonomous
deployment or production changes.

## 5.3 Shared foundation with isolated permissions

The assistants may share: - Approved company knowledge. - Versioned
documentation. - Verified public business rules. - Language support. -
AI orchestration infrastructure. - Monitoring and quality processes.

They must not share unrestricted data access. Each assistant must have a
separate authorization context and only receive information appropriate
to its purpose.

------------------------------------------------------------------------

# 6. Non-Negotiable Security and Operational Rules

These rules apply to every phase and every implementation decision.

## 6.1 Strict read-only rule

The Internal Assistant must never execute operational mutations.

At the database and service layers, enforce read-only access through
technical controls, not merely through prompt instructions.

Block unauthorized: - INSERT. - UPDATE. - DELETE. - DDL and schema
changes. - Payment operations. - Message sending. - Record creation. -
Record approval. - Configuration changes. - Operational RPCs or service
actions that mutate business state.

Use a dedicated read-only identity or an equivalently enforceable
architecture. Verify actual database privileges and server-side
enforcement.

Do not rely on the language model to police its own permissions.

## 6.2 No arbitrary SQL execution

Do not let the AI generate arbitrary SQL and execute it against the
database.

Use a controlled catalog of approved, parameterized, read-only data
services, views, or narrowly scoped functions. Verify that each
permitted operation is genuinely read-only.

Apply: - Authentication. - Authorization. - Row-level security where
applicable. - Module-level permissions. - Query limits. - Timeouts. -
Audit logging. - Data minimization.

## 6.3 Credential protection

Never expose: - Supabase service-role keys. - Database passwords. -
Administrative tokens. - Private API secrets. - Unrestricted
credentials.

Secrets must remain server-side and use the existing secure
configuration practices.

## 6.4 Existing permissions remain authoritative

The assistant must not become a way to bypass GoShip permissions.

A user may receive an explanation of a module without being allowed to
see its confidential records. The assistant must not reveal data merely
because the user asks a question.

## 6.5 Human authority

AI-generated guidance does not approve or execute a business decision.

Human-dependent operations must remain with authorized employees.

## 6.6 Production protection

No production deployment, production data mutation, production schema
change, or production configuration change without explicit CEO
authorization.

Use development and test environments for implementation and validation.

------------------------------------------------------------------------

# 7. Language Requirements

Both assistants must support:

1.  Haitian Creole.
2.  Spanish.
3.  French.
4.  English.

Requirements: - Detect the language of the user's message
automatically. - Respond in the same language by default. - Allow a user
to change language. - Preserve meaning and GoShip-specific
terminology. - Avoid translating legal, financial, or operational terms
in ways that change their meaning. - Use approved translations for
customer-facing business rules where available.

------------------------------------------------------------------------

# 8. Central Knowledge Governance

The knowledge system is a critical part of GoShip AI.

## 8.1 Authoritative sources

Discover and use verified sources such as: - Current application
behavior. - Approved backend business logic. - Current database schema
and documented relationships. - Approved API specifications. - Official
operational procedures. - Approved company policies. - Verified pricing
and fee configuration. - Current role and permission definitions. -
Maintained technical documentation.

A source hierarchy must be defined during implementation. Conflicts must
be surfaced for human resolution rather than silently resolved through
AI assumptions.

## 8.2 Knowledge record metadata

Where appropriate, each knowledge item should include: - Unique
identifier. - Title. - Content. - Related module. - Language. - Source
reference. - Version. - Status. - Created and updated timestamps. - Last
verified timestamp. - Effective date. - Approval information. -
Superseded or deprecated version reference.

## 8.3 Knowledge statuses

Use at least these statuses:

-   **VERIFIED:** Approved, current information that assistants may use.
-   **PENDING VALIDATION:** Detected or proposed information that must
    not be presented as established current instructions.
-   **DEPRECATED:** Superseded information that must not be recommended
    as current.

Historical versions must remain available for audit and controlled
rollback.

## 8.4 Answer quality

When the assistant cannot find a verified answer: - Say that the
information is unavailable or needs confirmation. - Do not invent a
policy, price, procedure, feature, or result. - Identify the missing
information or responsible team. - Escalate when appropriate.

Answers should cite or identify the relevant internal source or module
when the interface supports it.

------------------------------------------------------------------------

# 9. Continuous Synchronization and Evolution

GoShip AI must evolve with GoShip Express.

## 9.1 Relevant change categories

Detect and assess changes to: - New or removed modules. - New, renamed,
or modified buttons and interface features. - Frontend workflows. -
Backend services and APIs. - Database schema and relationships. -
Business rules. - Shipping rates and fees. - Permissions and roles. -
Customer-facing services. - Operational procedures. - Technical
documentation.

Not every code change requires a knowledge update. The change analysis
must identify whether user-facing or operational knowledge is affected.

## 9.2 Synchronization workflow

The intended workflow is:

1.  Detect a relevant change in the development or release process.
2.  Identify affected modules and knowledge items.
3.  Generate a proposed documentation or knowledge update.
4.  Check the proposal against actual code, approved business rules, and
    existing documentation.
5.  Run retrieval, consistency, security, and regression tests.
6.  Require human validation for sensitive business rules, rates,
    permissions, legal content, and security-sensitive changes.
7.  Publish verified knowledge only when the corresponding system change
    is approved and available in the relevant environment.
8.  Preserve version history and rollback capability.
9.  Monitor for stale or conflicting knowledge.

## 9.3 No unrestricted self-learning

Do not treat conversations, user guesses, generated content, or
unverified code changes as authoritative business rules.

AI may propose knowledge updates, but must not silently promote its own
assumptions to VERIFIED status.

## 9.4 Release alignment

The assistant must not teach employees to use an unfinished feature that
is not yet officially available to them.

Knowledge activation must account for environment, release status, user
permissions, and effective date.

------------------------------------------------------------------------

# 10. Human Escalation Requirements

## 10.1 Customer escalation triggers

Examples: - Customer explicitly requests a human. - Complaint or
unresolved issue. - Delivery dispute. - Payment dispute. - Account
problem requiring verification. - Conflicting or missing tracking
information. - Assistant cannot provide a verified answer. - Request
requires a human decision.

## 10.2 Internal escalation triggers

Examples: - Technical incident. - Conflicting business rules. - Missing
documentation. - Permission issue. - Potential security incident. -
Question requiring management approval. - Unresolved operational
exception.

## 10.3 Escalation case information

Where available and appropriate, preserve: - Case identifier. - Customer
or employee identity. - Relevant parcel or record reference. -
Conversation transcript or relevant context. - Escalation reason. -
Priority. - Creation timestamp. - Assigned team or agent. - Current case
status. - Human intervention and resolution history.

Apply role-based access to cases and transcripts.

## 10.4 Communication Center integration

Audit the current GoShip Communication Center and reuse it where
appropriate.

Verify provider configuration and actual delivery capability. Do not
assume WhatsApp Cloud, email, or any other provider is active merely
because an integration exists in code.

Do not create duplicate notification infrastructure without a
demonstrated need.

------------------------------------------------------------------------

# 11. User Experience Requirements

## 11.1 Customer chat

Provide a responsive, accessible chat interface on the website and
mobile application.

Expected features: - Clear assistant identity. - Conversation history,
subject to privacy and retention rules. - Automatic language
detection. - Ability to change language. - Clear and concise answers. -
Suggested questions. - Secure authenticated customer context. -
Human-support handoff. - Honest indication of escalation status. - Error
and unavailable-service handling.

## 11.2 Dashboard chat

Integrate a professional assistant interface into the existing dashboard
design.

Expected features: - Persistent or easily accessible chat entry point. -
Conversation history. - Current module awareness. - User role
awareness. - Step-by-step instructions. - References to relevant
dashboard modules. - Suggested questions. - Learn, Guide, and Train
modes. - Read-only data answers. - Feedback mechanism. - Clear source
and data timestamp for live-data answers. - Human escalation where
appropriate.

Do not redesign the entire dashboard merely to add the assistant. Follow
existing UI conventions.

## 11.3 Training experience

The training experience should include: - Module-based learning. -
Employee onboarding. - Explanations and examples. - Practical
scenarios. - Quizzes. - Assessment scores. - Training progress. -
Knowledge-gap identification.

Any training-progress storage must be separate from operational records
and appropriately secured.

------------------------------------------------------------------------

# 12. Implementation Roadmap --- Phase by Phase

Claude Code must execute the phases in order. Each phase has its own
acceptance criteria and deliverables.

Do not skip a phase because a later feature appears easy to implement.

## PHASE 0 --- Complete Audit and Architecture Assessment

**Goal:** Understand the existing GoShip Express ecosystem before
implementation.

Tasks: 1. Inspect all relevant repositories and project structures. 2.
Map website, mobile application, dashboard, backend, database,
authentication, and APIs. 3. Inventory existing modules and features. 4.
Map roles, permissions, and row-level security. 5. Identify existing
documentation and knowledge sources. 6. Audit the Communication Center
and notification infrastructure. 7. Confirm the accounting module's
current implementation and preserve it. 8. Identify environment
boundaries and deployment processes. 9. Identify infrastructure
constraints, costs, and dependencies. 10. Produce an implementation
architecture and risk assessment.

Deliverables: - `GOSHIP-AI-PHASE-0-AUDIT.md` -
`GOSHIP-AI-ARCHITECTURE-ASSESSMENT.md` -
`GOSHIP-AI-IMPLEMENTATION-ROADMAP.md` - `GOSHIP-AI-RISK-REGISTER.md`

**Acceptance criteria:** The current architecture, reusable components,
missing dependencies, security constraints, and proposed integration
points are documented with evidence. No implementation or production
changes in this phase.

## PHASE 1 --- Central AI Core Architecture

**Goal:** Build the shared, secure foundation for both assistants.

Tasks: 1. Implement central AI orchestration. 2. Separate customer and
internal assistant contexts. 3. Integrate authentication and
authorization. 4. Create secure server-side API boundaries. 5. Implement
conversation management. 6. Implement language detection and language
handling. 7. Establish knowledge retrieval interfaces. 8. Add logging,
monitoring, rate limiting, and error handling. 9. Keep all secrets
server-side. 10. Reuse existing infrastructure when appropriate.

Deliverables: - `GOSHIP-AI-ARCHITECTURE.md` -
`GOSHIP-AI-SECURITY-MODEL.md` - `GOSHIP-AI-API-SPECIFICATION.md`

**Acceptance criteria:** Both assistant contexts can use the central
foundation in development, with separate authorization and no
operational write capability.

## PHASE 2 --- Central Knowledge Base and Documentation

**Goal:** Give GoShip AI a governed, verifiable understanding of GoShip
Express.

Tasks: 1. Inventory authoritative knowledge sources. 2. Document
existing modules and their real functionality. 3. Collect approved
business rules, customer procedures, and employee procedures. 4.
Organize content by module, audience, language, and version. 5.
Implement metadata and source references. 6. Implement VERIFIED, PENDING
VALIDATION, and DEPRECATED states. 7. Implement secure retrieval and
relevance filtering. 8. Detect conflicting or missing documentation. 9.
Preserve historical versions. 10. Test answer grounding and retrieval
accuracy.

Deliverables: - `GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md` -
`GOSHIP-AI-KNOWLEDGE-INVENTORY.md` - `GOSHIP-AI-KNOWLEDGE-GOVERNANCE.md`

**Acceptance criteria:** The AI can retrieve current approved
information and distinguish it from pending or deprecated information.
It must not invent missing rules.

## PHASE 3 --- Read-Only Real-Time Business Intelligence

**Goal:** Allow authorized internal users to ask questions about real
GoShip data.

Tasks: 1. Map the real database schema and existing business logic. 2.
Identify useful read-only data services. 3. Build a controlled query
catalog. 4. Enforce role, module, and row-level access. 5. Prevent
arbitrary SQL generation and execution. 6. Enforce read-only privileges
at the technical layer. 7. Support relevant operational and financial
questions according to permissions. 8. Include reporting periods, source
information, and retrieval timestamps. 9. Handle missing, stale, or
incomplete data honestly. 10. Test unauthorized access and attempted
mutations.

Deliverables: - `GOSHIP-AI-READ-ONLY-ARCHITECTURE.md` -
`GOSHIP-AI-DATA-PERMISSIONS.md` - `GOSHIP-AI-QUERY-CATALOG.md`

**Acceptance criteria:** Authorized users can retrieve supported real
data. Unauthorized access and every attempted operational mutation are
blocked by backend and database controls.

## PHASE 4 --- Internal Assistant and Employee Training

**Goal:** Build the dashboard assistant as a system expert and virtual
employee trainer.

Tasks: 1. Integrate the chat interface into the existing dashboard. 2.
Provide answers about all verified modules and system functionality. 3.
Explain buttons, fields, features, terminology, and workflows. 4.
Implement Learn mode. 5. Implement Guide mode with step-by-step
instructions. 6. Implement Train mode with scenarios and assessments. 7.
Make guidance aware of the current module and user role. 8. Use the
read-only intelligence layer for authorized data questions. 9. Support
the four required languages. 10. Store training progress separately from
operational records. 11. Escalate missing or conflicting knowledge
appropriately.

Deliverables: - `GOSHIP-AI-INTERNAL-ASSISTANT.md` -
`GOSHIP-AI-EMPLOYEE-TRAINING.md` - `GOSHIP-AI-TRAINING-TESTS.md`

**Acceptance criteria:** Employees can ask broad system questions,
receive grounded explanations, learn procedures, and complete training
without the assistant executing operations.

## PHASE 5 --- Customer Assistant

**Goal:** Deploy customer support chat experiences on the website and
mobile application.

Tasks: 1. Integrate the assistant into the public website. 2. Integrate
it into the mobile application. 3. Answer approved questions about
GoShip services and procedures. 4. Retrieve customer-specific
information only for authenticated and authorized customers. 5. Keep
public and private information separated. 6. Support the four required
languages. 7. Implement human escalation. 8. Preserve relevant
conversation context. 9. Apply customer privacy and retention rules. 10.
Test on supported devices and application environments.

Deliverables: - `GOSHIP-AI-CUSTOMER-ASSISTANT.md` -
`GOSHIP-AI-HUMAN-ESCALATION.md` - `GOSHIP-AI-CUSTOMER-SECURITY.md`

**Acceptance criteria:** Both customer channels work, answers are
grounded in approved information, customer data is isolated, and
unresolved cases can be escalated correctly.

## PHASE 6 --- Continuous System Synchronization

**Goal:** Keep GoShip AI aligned with verified GoShip system changes.

Tasks: 1. Integrate relevant change detection into the development and
release workflow. 2. Detect changes to modules, interfaces, APIs,
schema, business rules, rates, permissions, and procedures. 3. Identify
affected knowledge and training content. 4. Generate proposed
documentation updates. 5. Run consistency and retrieval tests. 6.
Require human validation for sensitive changes. 7. Publish verified
knowledge in alignment with the relevant release. 8. Preserve history
and rollback capability. 9. Mark obsolete instructions as deprecated.
10. Monitor for stale, missing, or conflicting knowledge.

Deliverables: - `GOSHIP-AI-CONTINUOUS-SYNC.md` -
`GOSHIP-AI-KNOWLEDGE-VERSIONING.md` - `GOSHIP-AI-CHANGE-DETECTION.md` -
`GOSHIP-AI-ROLLBACK-PROCEDURE.md`

**Acceptance criteria:** Simulated system changes produce traceable
knowledge proposals. Only validated and release-aligned knowledge
becomes active. The process does not grant additional operational
permissions.

## PHASE 7 --- Human Support and Alert Management

**Goal:** Connect AI escalations to authorized human support teams.

Tasks: 1. Audit and reuse the existing Communication Center where
appropriate. 2. Define customer and internal escalation triggers. 3.
Create support cases with relevant context. 4. Implement priority and
routing rules. 5. Notify authorized personnel through verified channels.
6. Preserve conversation and intervention history. 7. Track case status
accurately. 8. Enforce case-level permissions. 9. Handle provider
failures and notification retries safely. 10. Avoid duplicate cases and
duplicate notifications where possible.

Deliverables: - `GOSHIP-AI-SUPPORT-WORKFLOW.md` -
`GOSHIP-AI-NOTIFICATION-ARCHITECTURE.md` -
`GOSHIP-AI-ESCALATION-SECURITY.md`

**Acceptance criteria:** Escalations are traceable, notifications are
verifiable, and the assistant never falsely claims that a human has
accepted a case.

## PHASE 8 --- Complete QA, Security Audit, and Deployment Readiness

**Goal:** Prove that GoShip AI is safe, accurate, integrated, and ready
for controlled release.

Tasks: 1. Run functional tests for both assistants and all channels. 2.
Test all four languages. 3. Test read-only access and mutation blocking.
4. Test role-based and customer-level data isolation. 5. Test prompt
injection and sensitive-data leakage protections. 6. Test knowledge
accuracy and source grounding. 7. Test deprecated and pending knowledge
handling. 8. Test simulated synchronization events. 9. Test human
escalation and notification failures. 10. Run performance and
reliability tests. 11. Run regression tests against existing GoShip
modules. 12. Verify accounting and Communication Center integrations
without rebuilding them. 13. Prepare deployment and rollback procedures.
14. Verify backups and environment configuration. 15. Present a
production readiness report for CEO review.

Deliverables: - `GOSHIP-AI-FINAL-QA-REPORT.md` -
`GOSHIP-AI-SECURITY-AUDIT.md` - `GOSHIP-AI-DEPLOYMENT-PLAN.md` -
`GOSHIP-AI-OPERATIONS-MANUAL.md`

**Acceptance criteria:** All required tests have evidence-based results.
Critical security failures and production blockers must be resolved
before a deployment recommendation. Production deployment requires
explicit CEO authorization.

------------------------------------------------------------------------

# 13. Required Testing Strategy

Testing must be continuous, not postponed until the final phase.

## 13.1 Functional tests

Test: - Customer questions. - Internal system questions. -
Module-specific instructions. - Employee training. - Live data
retrieval. - Language handling. - Conversation history. - Human
escalation. - Knowledge version selection. - Synchronization workflows.

## 13.2 Security tests

Test: - Customer A cannot access Customer B's data. - Employees cannot
access unauthorized modules or records. - Unauthorized users cannot
retrieve financial information. - The AI cannot write operational
data. - The AI cannot execute arbitrary SQL. - The AI cannot obtain
service-role credentials. - Prompt injection cannot bypass server-side
permissions. - Conversation content cannot authorize privileged
actions. - Training storage cannot mutate operational records. -
Knowledge updates cannot change permissions.

## 13.3 Accuracy tests

Test whether the assistant: - Uses current approved sources. -
Distinguishes verified from pending information. - Avoids deprecated
procedures. - States when information is missing. - Uses actual rates
and business rules from authoritative sources. - Reports the correct
period and timestamp for live data. - Avoids unsupported claims. -
Escalates appropriately.

## 13.4 Regression tests

Ensure GoShip AI does not break: - Existing website functionality. -
Existing mobile application functionality. - Existing dashboard
functionality. - Authentication and permissions. - Customer workflows. -
Parcel and tracking workflows. - Billing and invoicing. - The
operational accounting module. - Communication Center. - Analytics and
reporting. - Existing database behavior.

------------------------------------------------------------------------

# 14. Project Execution Protocol for Claude Code

Follow this protocol throughout the project.

## 14.1 Work one phase at a time

-   Start with Phase 0.
-   Do not start implementation before the Phase 0 audit is complete.
-   Execute phases in the specified order.
-   Do not silently skip acceptance criteria.
-   Do not declare a phase complete based only on code generation.

## 14.2 Build, test, fix, continue

For each phase: 1. Inspect the relevant implementation. 2. Confirm
dependencies and prerequisites. 3. Implement the smallest coherent
increment. 4. Run relevant automated tests. 5. Review security
implications. 6. Fix failures. 7. Run regression tests. 8. Update
documentation. 9. Record evidence. 10. Report the result and remaining
blockers.

Continue through safe, independent tasks without repeatedly asking for
approval for every minor implementation decision.

Ask for clarification or approval only when a material business
decision, sensitive policy, external cost, production action, or
irreversible change requires it.

## 14.3 No false completion claims

For every reported completion, provide: - Files changed. - Components
implemented. - Tests executed. - Test results. - Security checks. -
Known limitations. - Remaining dependencies. - Evidence supporting the
status.

Use accurate statuses such as: - Not started. - In progress. -
Implemented, not yet tested. - Tested in development. - Blocked. - Ready
for review. - Approved for release. - Deployed (only when verified).

## 14.4 Environment safety

-   Work in the correct repository and branch.
-   Confirm the current environment before running commands.
-   Use development or test databases.
-   Do not assume a local environment is isolated; verify it.
-   Never use production credentials in tests.
-   Never run destructive migrations against production.
-   Do not modify production data.
-   Do not deploy without explicit authorization.
-   Do not expose secrets in reports or logs.

## 14.5 Scope control

If an existing GoShip module already performs the required function: -
Reuse it. - Integrate through approved interfaces. - Do not rebuild
it. - Do not duplicate its database or business logic. - Propose only
targeted changes when necessary.

If a dependency is unavailable: - Document it. - Continue with safe
independent work. - Do not fake an integration or claim it works.

## 14.6 Communication style

Provide concise, concrete progress reports.

Each phase report should state: - What was inspected. - What was
implemented. - What tests passed or failed. - What remains. - Whether
the next phase can safely begin.

Do not repeatedly produce broad audits after a phase has already been
adequately audited. Keep reports evidence-based and focused on new work.

------------------------------------------------------------------------

# 15. Global Definition of Done

GoShip AI is not complete merely because a chat interface is visible.

The project is complete only when all applicable criteria below are
verified:

## Customer experience

-   [ ] Website Customer Assistant works.
-   [ ] Mobile application Customer Assistant works.
-   [ ] Public and authenticated information are separated.
-   [ ] Customer-specific data is isolated.
-   [ ] Four languages are supported.
-   [ ] Human escalation works and is traceable.

## Internal experience

-   [ ] Dashboard Internal Assistant works.
-   [ ] It answers questions about all verified system modules.
-   [ ] It explains current features and procedures.
-   [ ] It adapts to role and permissions.
-   [ ] Learn, Guide, and Train modes work.
-   [ ] Training progress and assessments work safely.
-   [ ] It can retrieve authorized real-time business data.
-   [ ] It provides source and timestamp context for data answers.

## Knowledge and evolution

-   [ ] Central knowledge governance works.
-   [ ] Verified, pending, and deprecated states work.
-   [ ] Knowledge history and versioning work.
-   [ ] Relevant system changes are detected.
-   [ ] Proposed updates are tested.
-   [ ] Sensitive changes require appropriate validation.
-   [ ] Published knowledge matches the released system.
-   [ ] Rollback is documented and tested.

## Security

-   [ ] Internal Assistant is technically read-only.
-   [ ] No arbitrary SQL execution is possible.
-   [ ] No service-role credentials are exposed.
-   [ ] Existing permissions are enforced server-side.
-   [ ] Customer data isolation is tested.
-   [ ] Sensitive information is protected.
-   [ ] Prompt injection protections are tested.
-   [ ] No unauthorized operational execution is possible.

## Reliability and release

-   [ ] Human escalation is traceable.
-   [ ] Monitoring and error handling work.
-   [ ] Regression tests pass.
-   [ ] Existing GoShip modules remain functional.
-   [ ] Accounting remains intact.
-   [ ] Communication Center integration is verified.
-   [ ] Backup and rollback procedures are ready.
-   [ ] CEO has explicitly authorized any production deployment.

------------------------------------------------------------------------

# 16. First Instruction to Claude Code

Begin with **PHASE 0 ONLY**.

First, confirm the active repository, branch, working tree state, and
environment. Then inspect the existing GoShip Express architecture and
produce the Phase 0 audit deliverables.

Do not implement GoShip AI yet.

Do not modify production, production data, production configuration, or
existing operational modules.

At the end of Phase 0: 1. Present the audit findings. 2. Identify
existing components that should be reused. 3. Identify missing
components and dependencies. 4. Present the proposed architecture. 5.
Identify security risks and production boundaries. 6. State whether
Phase 1 can safely begin.

Wait for the project owner to review the Phase 0 findings and authorize
the next phase.

**The governing principle for the entire project is:**

> GoShip AI must understand, explain, guide, train, analyze authorized
> information, and evolve with the verified GoShip Express system ---
> but it must never take operational control away from authorized
> humans.
