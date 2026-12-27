# GoShip Express — Accounting Center
## Master Context & Phase-by-Phase Implementation Prompts for Claude Code

**Document purpose:** This is the single source of truth for Claude Code while planning, building, testing, and integrating the GoShip Express Accounting Center into the existing GoShip Express platform.

**Working language:** This document and all prompts are in English so Claude Code can follow technical requirements precisely. Claude's concise progress reports to the business owner may be in Haitian Creole or French, whichever the user is using.

**Important:** This is an implementation specification, not permission to modify production systems, deploy, charge customers, send real messages, or perform irreversible actions.

---

# 1. MASTER INSTRUCTIONS — READ FIRST

You are working on the existing **GoShip Express** platform. You are not creating a standalone accounting application.

Your mission is to build an integrated, secure, auditable Accounting Center that uses the existing GoShip Express architecture, shared database, customers, parcels, invoices, payments, operational events, user roles, and dashboard wherever those already exist.

## 1.1 Required working style

Follow this cycle continuously:

**Build → Test → Diagnose → Fix → Retest → Continue.**

- Do not stop after producing an audit, plan, checklist, or report when implementation can safely proceed.
- Do not repeat old audits unless a concrete new issue requires it.
- Do not ask the owner to approve routine, reversible local development changes.
- If a test fails, identify the cause, fix it safely, rerun the relevant tests, and continue.
- Keep progress reports short and evidence-based: what was built, what tests actually ran, results, and genuine blockers.
- Clearly distinguish local/disposable-database validation from production validation.
- Never claim a test passed unless it was actually run and its result observed.
- Preserve existing working functionality and follow the repository's conventions.
- Prefer small, coherent changes over broad rewrites.
- Do not invent existing tables, APIs, routes, roles, or business rules. Inspect the repository and database schema first.

## 1.2 Safety boundaries

You may perform normal local code changes, create migrations, write tests, and run tests against a disposable/local database.

**Do not do any of the following without explicit owner authorization:**
- Connect to or modify production data.
- Execute migrations against production.
- Deploy to production or publish a release.
- Change live payment provider settings or initiate real payments/refunds.
- Send real invoices, emails, WhatsApp messages, or customer notifications.
- Change real customer balances or parcel records.
- Delete, truncate, or irreversibly alter production data.
- Change credentials, secrets, access policies, or provider accounts in production.

Never expose secrets in code, logs, reports, screenshots, or commits. Use environment variables and existing secret-management conventions.

## 1.3 Integration principles

Follow this principle throughout:

**ONE PLATFORM — ONE SOURCE OF TRUTH — ONE SHARED BUSINESS LOGIC — CONNECTED MODULES.**

- Reuse the existing GoShip Express database and business entities.
- Do not create a parallel customer table, parcel table, payment system, or independent accounting database.
- Accounting must reference the existing customer, parcel, invoice, payment, supplier, and operational records using stable IDs.
- Avoid duplicate records when importing or synchronizing operational events.
- Preserve the existing web admin, mobile app, and Electron shell architecture.
- Accounting must be a module inside the existing admin/dashboard, with appropriate role-based access.
- Respect the current API abstraction and Supabase/demo/off modes where present.
- Database/backend rules are authoritative. Do not implement financial truth only in frontend JavaScript.
- Make shared business logic reusable by the web admin and any other supported GoShip client.

## 1.4 Repository discovery

Use the actual currently-open repository and current branch. The expected repository has historically been:

`wilnergraph92/Goship-express-site`

Expected local checkout historically:

`/Users/wilnergraph/Projects/GoShip/Goship-express-site`

These are reference details only. Verify the active repository and branch before working; do not assume the paths or branch are unchanged.

Before coding:
1. Inspect project structure, existing accounting/finance code, database schema and migrations, API layer, authentication, roles, dashboard navigation, testing setup, and deployment workflows.
2. Identify existing entities and services that can be reused.
3. Record a short integration map in the project documentation.
4. Then begin implementation. Do not let discovery become a prolonged audit loop.

---

# 2. GO SHIP BUSINESS CONTEXT AND FINANCIAL RULES

## 2.1 Business model

GoShip Express is a parcel forwarding and shipping business. A carrier transports parcels from the United States to destinations including Santo Domingo, Dominican Republic, and Haiti.

The carrier charges GoShip Express **169 Dominican pesos (DOP) per pound**.

GoShip charges customers a shipping price per pound:
- Standard customer rate: **USD 5.00 per pound**.
- Year-end promotional rate: **USD 4.90 per pound**, valid through **December 31, 2026 inclusive**, unless the owner changes or extends it through an authorized configuration.

The Accounting Center must support these rules while making rates configurable and effective-dated. Do not hardcode business rates in multiple places.

## 2.2 Exact weight — no rounding up

Billable weight must use the exact recorded weight. Do not round up to the next whole pound, and do not apply `ceil`, `Math.ceil`, or equivalent.

Examples:
- 10.3 lb remains 10.3 lb.
- 10.75 lb remains 10.75 lb.
- 11 lb remains 11 lb.

Use the exact billable weight from the existing parcel/operations record, preserving its precision. Do not silently change operational parcel weight.

## 2.3 Required calculation examples

### 10 lb parcel

Standard:
- Customer revenue: `10 × USD 5.00 = USD 50.00`
- Carrier cost: `10 × DOP 169 = DOP 1,690.00`

Promotion:
- Customer revenue: `10 × USD 4.90 = USD 49.00`
- Carrier cost: `10 × DOP 169 = DOP 1,690.00`

### 10.3 lb parcel

Standard:
- Customer revenue: `10.3 × USD 5.00 = USD 51.50`
- Carrier cost: `10.3 × DOP 169 = DOP 1,740.70`

Promotion:
- Customer revenue: `10.3 × USD 4.90 = USD 50.47`
- Carrier cost: `10.3 × DOP 169 = DOP 1,740.70`

These calculations must be covered by automated tests. Use decimal-safe arithmetic, not binary floating-point arithmetic for posted financial values.

## 2.4 Multi-currency and functional currency

- The accounting base/functional currency is **DOP**.
- The system must support at least **USD, DOP, and HTG**.
- Preserve the original transaction amount and currency.
- Store the applied exchange rate, rate direction, rate source/type, rate date/time, and a historical snapshot with each relevant transaction or posting.
- Do not subtract USD revenue directly from DOP carrier costs.
- Convert amounts into DOP using the transaction's recorded exchange-rate snapshot before calculating accounting gross profit.
- Do not recalculate posted historical transactions when the current exchange rate changes.
- Support configurable exchange-rate entry and future integration with a trusted rate source, but do not invent or silently fetch a rate for posting.
- Clearly show whether a rate is manually entered, provider-sourced, or otherwise verified.
- Define and test rounding at the currency minor-unit boundary; keep weight and intermediate calculations at sufficient precision.

## 2.5 Gross profit

Show:
- Shipping revenue.
- Carrier shipping cost.
- Gross profit after converting both sides to DOP.
- Gross margin percentage where meaningful.

Gross profit is **not net profit**. It excludes other operating expenses, payroll, rent, fees, taxes, and other costs unless those are explicitly included in a separately defined report.

Never label gross profit as net profit.

## 2.6 Rates and promotions

- Store rate configuration with currency, rate per pound, destination/route, start date, end date, status, and audit history.
- The promotional rate of USD 4.90/lb is valid through 2026-12-31 inclusive.
- Apply the rate that was valid for the parcel's relevant billing date according to the existing business process.
- Record the selected rate and promotion snapshot on the billing transaction.
- Historical invoices must not change when a rate is edited later.
- Provide a safe way for authorized administrators to configure future rates.
- Do not apply the promotion to unrelated services or destinations without an explicit configured rule.

---

# 3. ACCOUNTING REQUIREMENTS

Build a proper accounting foundation, not just a dashboard of totals.

## 3.1 General ledger and double-entry accounting

Implement or integrate:
- Chart of Accounts.
- Journal entries and journal lines.
- General ledger.
- Debits and credits.
- Posting workflow.
- Accounting periods and period closing/locking.
- Opening balances through a controlled process.
- Reversal entries rather than deleting posted entries.
- Trial balance.
- Audit trail.

Every posted journal entry must balance: total debits equal total credits in the functional currency, subject to the defined precision and rounding policy.

Draft entries may be edited according to permissions. Posted entries must be immutable. Correct posted errors with linked reversals and replacement entries.

## 3.2 Operational accounting integration

Connect accounting to existing GoShip operations:
- Existing customers.
- Existing parcels and shipment weights.
- Existing routes/destinations.
- Existing shipping invoices or billing records.
- Existing customer payments and payment status.
- Existing carrier/supplier records and carrier invoices.
- Existing parcel events and delivery/processing workflow.

Use stable references to the original operational records. Use idempotency keys or unique source references so that processing the same parcel, payment, invoice, or event twice cannot create duplicate accounting entries.

Do not automatically post a transaction from an uncertain or incomplete operational event. Define and test the appropriate trigger and status.

## 3.3 Receivables, payables, and cash

Support:
- Accounts receivable (customer balances).
- Accounts payable (carrier/supplier balances).
- Customer invoices and receipts.
- Partial payments.
- Overpayments/credit balances where appropriate.
- Refunds and payment reversals.
- Cash and bank accounts.
- Payment methods and references.
- Expense records and supporting documents.
- Supplier bills and payments.
- Payment allocation to one or more invoices, with validation.
- Reconciliation status.

Do not create a second payment system if GoShip already has payment records. Extend or reference the existing records.

## 3.4 Expense management

Support configurable expense categories and records with:
- Date.
- Amount and currency.
- Exchange-rate snapshot when needed.
- Vendor/payee.
- Description and reference.
- Attachment/document reference.
- Payment account.
- Status and approval history.
- Accounting posting.

Prevent duplicate expenses using appropriate reference/idempotency controls.

## 3.5 Financial reports

Provide accurate, permission-controlled reports:
- Dashboard summary.
- Revenue by period, destination, and service/rate.
- Carrier costs.
- Gross profit and gross margin.
- Expenses by category.
- Accounts receivable aging.
- Accounts payable aging.
- Cash/bank balances.
- Trial balance.
- General ledger.
- Profit and loss statement.
- Balance sheet.
- Cash flow report, if the underlying data supports it.
- Reconciliation reports.
- Export to CSV and/or spreadsheet using safe server-side authorization.

Every report must state its date range, currency, and whether figures are posted, pending, or estimated.

## 3.6 Dominican tax preparation / DGII

Create a configurable **Tax Center** to prepare and organize tax data for accountant review. Do not claim official DGII compliance or submit filings automatically.

Potential report/data areas include:
- NCF and invoice sequence tracking.
- ITBIS configuration and reporting.
- Withholding tax configuration.
- 606, 607, 608, 609, 612, and 613 data preparation where applicable.
- Taxable/non-taxable classification.
- Vendor/customer tax identifiers where legally required.
- Exportable reports and validation warnings.

Requirements:
- Do not hardcode tax rates, thresholds, exemptions, or filing rules as if permanently valid.
- Keep tax rules configurable and effective-dated.
- Do not fabricate NCF values or tax IDs.
- Do not generate official documents that imply legal validity unless the existing authorized provider/process supports it.
- Mark tax outputs as **draft/preparation for accountant review** until reviewed by a qualified Dominican accountant.
- Do not transmit tax filings or connect to production DGII services without explicit authorization and verified requirements.

---

# 4. SECURITY, DATA INTEGRITY, AND UX

## 4.1 Authorization

Inspect existing roles and permissions. Integrate with the existing identity system.

At minimum, design permission separation for:
- Owner/super administrator.
- Accounting administrator.
- Accountant/finance user.
- Manager/read-only financial viewer.
- Operations employee (no unrestricted accounting access).

Use least privilege. Do not assume role names; map them to actual existing roles and document the mapping.

Enforce authorization on the backend/database, not only by hiding frontend buttons.

## 4.2 Database security

- Follow existing Supabase/PostgreSQL conventions.
- Implement appropriate RLS policies and backend authorization.
- Ensure users cannot read or modify financial records outside their authorized scope.
- Protect sensitive customer and financial data.
- Never expose service-role credentials in frontend code.
- Validate inputs server-side.
- Use transactions for multi-step financial posting.
- Use constraints for data integrity.
- Use idempotency for retry-safe operations.
- Log meaningful security/audit events without secrets.

## 4.3 Audit trail

Track relevant changes:
- Who performed the action.
- What changed.
- When it changed.
- Original and new values where appropriate.
- Source record/reference.
- Approval and posting details.

Audit records must not be casually editable or deletable by ordinary users.

## 4.4 User experience

The Accounting Center should feel like a native GoShip Express admin module:
- Reuse existing design system, navigation, layout, and components.
- Responsive desktop/tablet/mobile behavior.
- Clear financial labels and currency codes.
- Useful empty, loading, error, and permission-denied states.
- Filters by date, currency, status, destination, customer, and account where applicable.
- Avoid fake/demo financial data in production mode.
- If demo mode exists, label demo data clearly and keep it isolated from real data.
- Do not disrupt existing parcel/customer workflows.

---

# 5. PHASE-BY-PHASE PROMPTS

Claude Code must execute these phases in order. Complete, test, and document each phase before moving forward. Continue automatically to the next phase when safe and feasible; do not stop for routine approvals.

## PHASE 0 — Repository discovery and integration map

### Prompt

You are beginning implementation of the GoShip Express Accounting Center.

First inspect the current repository, branch, architecture, existing database schema/migrations, API layer, auth/RLS, roles, admin dashboard, existing customers/parcels/invoices/payments/suppliers, and test setup.

Create or update a concise project document, for example:
`docs/accounting-center/INTEGRATION_MAP.md`

The document must identify:
- Existing reusable entities and their IDs.
- Existing financial/payment functionality.
- Existing API and database patterns.
- Existing authentication and role mapping.
- Existing dashboard/navigation integration points.
- Migration and test conventions.
- Any genuine architectural conflict that must be resolved.

Do not create a standalone app or duplicate business entities. Do not perform a prolonged audit. Once the integration map is sufficient, implement the next safe foundation task in Phase 1.

Run the relevant baseline tests if practical and record actual results. Do not modify production.

**Acceptance criteria**
- Integration map exists and is grounded in repository evidence.
- Existing source-of-truth entities are identified.
- No production changes.
- Work proceeds into Phase 1 without waiting for a report-only approval.

## PHASE 1 — Accounting foundation and database model

### Prompt

Build the Accounting Center's foundational accounting data model inside the existing GoShip Express backend/database.

Implement, using existing conventions:
- Chart of Accounts.
- Accounting periods.
- Journal entries and journal lines.
- Draft/posted/reversed states.
- General ledger foundation.
- Functional currency DOP.
- Currency codes and exchange-rate snapshot structure.
- Audit trail.
- Source references to existing GoShip entities.
- Idempotency controls.
- Posting validation and period-lock controls.

Requirements:
- Use migrations compatible with the current project.
- Add database constraints and indexes where appropriate.
- Ensure each posted journal entry balances.
- Posted entries are immutable.
- Corrections use reversals.
- Use safe decimal/numeric types for money and weight-related calculations.
- Add backend services/RPC/API functions following existing architecture.
- Add authorization and RLS policies.
- Add unit/integration tests against a local or disposable database.
- Do not run migrations against production.

Do not create duplicate customers, parcels, or payments. Use references to existing records.

**Acceptance criteria**
- Migration(s) and backend foundation are implemented.
- Posting validation rejects unbalanced entries.
- Unauthorized access is rejected by backend/database tests.
- Duplicate source requests are safely rejected or idempotently handled.
- Tests actually run and pass, or any remaining blocker is specific and documented.
- Continue to Phase 2.

## PHASE 2 — Shipping revenue and carrier cost engine

### Prompt

Build the GoShip shipping accounting engine using the existing parcel and billing records.

Implement configurable, effective-dated rates:
- Customer standard rate: USD 5.00/lb.
- Year-end promotion: USD 4.90/lb through 2026-12-31 inclusive.
- Carrier cost: DOP 169/lb.
- Destinations/routes must follow existing GoShip supported route configuration.

Critical calculation rule:
**Never round weight up to a whole pound.** Use exact billable weight. Do not use ceil or equivalent.

Required test cases:
- 10 lb standard: USD 50.00 revenue; DOP 1,690.00 carrier cost.
- 10 lb promotion: USD 49.00 revenue; DOP 1,690.00 carrier cost.
- 10.3 lb standard: USD 51.50 revenue; DOP 1,740.70 carrier cost.
- 10.3 lb promotion: USD 50.47 revenue; DOP 1,740.70 carrier cost.
- 10.75 lb remains 10.75 lb.
- 11 lb remains 11 lb.
- Promotion boundary: valid through December 31, 2026 inclusive; not applied after its end date unless explicitly extended.

Use decimal-safe arithmetic. Record rate, promotion, weight, currency, source parcel ID, billing date, and calculation snapshot. Generate accounting entries only at the correct validated business event, using an idempotent source key.

Do not silently alter parcel weight or existing invoices. Keep historical invoice amounts immutable when rates change.

**Acceptance criteria**
- All required calculation tests pass.
- No whole-pound rounding exists in the shipping calculation path.
- Duplicate parcel processing does not duplicate revenue/cost.
- Revenue and carrier cost are recorded in their original currencies and linked to the correct source.
- Continue to Phase 3.

## PHASE 3 — Invoices, receipts, expenses, payables, and payments

### Prompt

Implement the Accounting Center workflows for customer invoices, receipts, supplier/carrier bills, expenses, and payments by integrating with existing GoShip records.

Build:
- Invoice listing/detail and status.
- Receipts and partial payment allocation.
- Customer balance/AR.
- Carrier/supplier bills and AP.
- Expense entry with categories, currency, vendor, date, reference, attachment reference, approval, and posting.
- Cash/bank account records or integration with existing accounts.
- Refund/reversal workflows.
- Payment method/reference fields.
- Duplicate prevention and idempotency.
- Audit history and backend authorization.

Do not create a parallel payment system. Reuse existing payment records and provider integrations where present. Never initiate real payment/refund or send real invoice notifications during development.

Use balanced journal entries and correct account mapping. Make partial payments and payment allocations transaction-safe. Posted financial records must not be deleted or silently edited.

**Acceptance criteria**
- Existing customer and payment data is reused.
- Partial payment, full payment, refund/reversal, and expense workflows are tested.
- Duplicate payment processing is prevented.
- Financial posting is balanced and auditable.
- Continue to Phase 4.

## PHASE 4 — Multi-currency and exchange-rate snapshots

### Prompt

Implement multi-currency accounting with DOP as functional currency and support USD and HTG.

Build:
- Exchange-rate management with effective date/time.
- Rate source/type and verification status.
- Original amount/currency retention.
- Historical rate snapshot on each relevant transaction/posting.
- Currency conversion service using decimal-safe arithmetic.
- Clear rate direction, such as DOP per USD or USD per DOP.
- Permission-controlled manual rate entry.
- Realized/unrealized FX treatment only where accounting policy is defined; do not invent policy.

Rules:
- Never subtract different currencies directly.
- Do not silently select an unverified rate for posting.
- Never recalculate posted historical entries when rates change.
- Define rounding and precision policy.
- Show original currency and functional-currency equivalent in UI and reports.

Calculate gross profit only after converting revenue and carrier cost into DOP using the transaction snapshots. Label gross profit correctly; do not call it net profit.

**Acceptance criteria**
- USD, DOP, and HTG transactions retain original values.
- Conversion and rate-direction tests pass.
- Historical entries remain unchanged after rate updates.
- Gross profit is calculated in DOP without cross-currency subtraction.
- Continue to Phase 5.

## PHASE 5 — Accounting Center UI and financial dashboard

### Prompt

Integrate the Accounting Center into the existing GoShip Express admin/dashboard.

Reuse existing navigation, design system, API patterns, and responsive layout. Do not create a separate application.

Build permission-controlled views for:
- Financial overview.
- Revenue and carrier costs.
- Gross profit and gross margin.
- Expenses.
- Receivables and payables.
- Cash/bank balances.
- Invoices and payments.
- Chart of Accounts.
- Journal entries/general ledger.
- Financial reports.

Include:
- Date-range filters.
- Currency selector and clear currency labels.
- Destination/route filters where supported.
- Posted/draft/pending distinctions.
- Loading, error, empty, and access-denied states.
- Safe export options.
- Clear gross-profit versus net-profit labels.

Do not show fabricated financial data in production. If demo data is used in demo mode, clearly label and isolate it.

**Acceptance criteria**
- Accounting Center is reachable within the existing admin.
- UI uses real backend data in connected mode.
- Role restrictions are enforced server-side.
- Existing dashboard and parcel/customer workflows still work.
- Continue to Phase 6.

## PHASE 6 — Tax Center and Dominican DGII preparation

### Prompt

Build a configurable Tax Center for Dominican tax-data preparation and accountant review.

Support data organization and validation for applicable:
- NCF/invoice sequence.
- ITBIS.
- Withholding taxes.
- 606, 607, 608, 609, 612, and 613 preparation where applicable.
- Taxable/non-taxable classification.
- Customer/vendor tax identifiers where required.
- Period-based exports and validation warnings.

Important legal safeguards:
- Do not hardcode tax rates or rules as permanently correct.
- Use configurable, effective-dated tax rules.
- Do not invent NCF numbers or tax identifiers.
- Do not claim official DGII compliance without verified requirements and qualified review.
- Label output as draft/preparation for accountant review.
- Do not submit filings or connect to live DGII services.
- Do not generate legally authoritative documents unless the existing authorized process supports them.

Create a concise accountant-review checklist and document assumptions. Continue implementing and testing without pretending legal review has occurred.

**Acceptance criteria**
- Tax configuration and period reports are implemented.
- Exports are validated and permission-controlled.
- No live filing or production DGII integration occurs.
- Accountant review status is explicit.
- Continue to Phase 7.

## PHASE 7 — Reconciliation, controls, security, and period closing

### Prompt

Implement the controls required for reliable accounting operations.

Build or complete:
- Cash/bank reconciliation workflow.
- Payment-to-invoice and carrier-bill matching.
- Reconciliation status and discrepancy handling.
- Period close and period lock.
- Approval workflow for sensitive postings/expenses where supported.
- Audit history.
- Duplicate detection and idempotency.
- Reversal/correction process.
- Permission review.
- Backend authorization and RLS tests.
- Backup/restore validation instructions.

Ensure:
- Locked periods cannot receive ordinary postings.
- Posted transactions are immutable.
- Reconciliation does not silently alter source records.
- Financial corrections are auditable.
- No sensitive data or secrets are exposed.
- Production data remains untouched.

**Acceptance criteria**
- Reconciliation and period-lock tests pass.
- Security tests cover unauthorized roles and cross-user access.
- Reversal and audit trail are verified.
- Backup/restore procedure is documented and tested where safe.
- Continue to Phase 8.

## PHASE 8 — End-to-end QA, integration verification, and readiness

### Prompt

Run a complete end-to-end quality pass for the Accounting Center using local and disposable test environments only.

Test realistic flows:
1. Existing parcel with exact weight.
2. Rate selection and promotion boundary.
3. Customer invoice/revenue.
4. Carrier cost.
5. Multi-currency conversion using stored snapshots.
6. Partial and full customer payments.
7. Carrier/supplier bill and payment.
8. Expense entry and posting.
9. Refund/reversal.
10. General ledger and trial balance.
11. Gross profit and financial statements.
12. Tax Center draft export.
13. Reconciliation.
14. Period lock.
15. Role-based access.
16. Idempotent retry/duplicate source event.
17. UI responsive states and existing GoShip regression tests.

Run the project's relevant test suites, migration checks, lint/build checks, and security tests. Fix failures and rerun them. Do not report unrun tests as passed.

Verify:
- No duplicate customer, parcel, invoice, or payment entities were created.
- Existing operational workflows still function.
- No production migration/deployment was performed.
- No real payment, refund, notification, or tax filing was initiated.
- Financial entries balance.
- Historical posted amounts and FX snapshots are immutable.

Create concise documentation:
- `docs/accounting-center/IMPLEMENTATION_STATUS.md`
- `docs/accounting-center/TEST_RESULTS.md`
- `docs/accounting-center/OPERATIONS_GUIDE.md`
- `docs/accounting-center/ACCOUNTANT_REVIEW.md`

The final report must separate:
- Implemented.
- Tested locally/disposable DB.
- Not tested.
- Requires accountant/legal review.
- Requires owner authorization.
- Production readiness blockers.

Do not deploy. Do not ask for approval for routine local fixes. Report only genuine remaining blockers and the exact next action needed.

---


# ADDITIONAL OWNER REQUIREMENTS — ACCOUNTING CENTER MUST-HAVES

The owner explicitly requires every capability below. These are mandatory acceptance requirements, not optional future ideas. Implement them within the existing GoShip Express Accounting Center and validate them with tests.

| Feature | Required capability | Business importance |
|---|---|---|
| Accounting books and journals | Structured journals and general ledger; balanced debit/credit entries; traceable source references. | Complete, reliable accounting records. |
| Record all transactions | Capture validated financial transactions with source links, status, currency, and audit history. | Maintain a complete financial record. |
| Revenue and expenses | Record, categorize, approve where required, and report revenue and expenses. | Know where money comes in and goes out. |
| Profit and loss | Generate period-based P&L from posted entries, showing revenue, costs, expenses, and profit/loss. | Determine whether GoShip is profitable. |
| Cash flow | Report cash inflows, outflows, and net cash movement by period and account. Distinguish cash flow from accounting profit. | Understand cash movement and liquidity. |
| Available cash | Show cash/bank book and reconciled balances, with pending and unreconciled items clearly identified. Receivables are not available cash. | Know how much money is actually available. |
| Customer accounts | Show existing customers' invoices, payments, credits, outstanding balances, and aging. | Track customer balances and debts. |
| Bank reconciliation | Match bank statement lines against GoShip records; identify unmatched, duplicate, and discrepant items. | Compare system records with the bank. |
| Tax reports | Prepare configurable period-based tax data and exports for accountant review, including applicable DGII/NCF/ITBIS areas. | Prepare information for the accountant. |
| Audit trail | Record who created, edited, approved, posted, reversed, reconciled, or exported financial records, with timestamp and relevant change details. | Know who made each change and when. |
| Backup and security | Protect data with authorization, database policies, secure backups, restore procedures, and safe recovery testing. | Protect financial data and availability. |

## Mandatory implementation and validation

- Implement all feature areas above within the existing GoShip Express platform.
- Reuse existing customers, parcels, invoices, payments, accounts, and database entities. Do not create duplicate customers, parallel payment records, or a separate financial database.
- Financial statements must derive from validated accounting records, not frontend-only totals.
- P&L must use the selected period and posted entries; clearly distinguish drafts and pending transactions.
- Cash flow and available cash are different concepts. A profitable business can have insufficient cash. Customer receivables are not cash on hand.
- Bank reconciliation must not silently alter bank records or posted entries. Discrepancies must remain visible and be resolved through controlled, auditable actions.
- Customer balances must reconcile to invoices, allocated payments, credits, and reversals.
- Audit trail must be protected from ordinary users editing or deleting its records.
- Backup documentation must specify scope, frequency/configuration assumptions, secure storage, retention considerations, and restore procedure. Do not claim backup or restore works unless it was actually tested.
- Add automated tests for ledger balances, P&L, cash-flow classification, available-cash calculation, customer balances, reconciliation matching, audit logging, permissions, and backup/restore where testable.
- Include every item in Phase 8 QA and the final readiness report. Mark each as implemented, tested, partially implemented, or blocked with evidence.

## Owner completion checklist

- [ ] Accounting books and journals
- [ ] Complete transaction recording
- [ ] Revenue and expenses
- [ ] Money-in / money-out visibility
- [ ] Profit and loss report
- [ ] Cash flow report
- [ ] Available cash by account
- [ ] Customer accounts, balances, and debts
- [ ] Bank reconciliation against statements
- [ ] Tax preparation reports for accountant
- [ ] Audit trail identifying each user's actions
- [ ] Financial data security
- [ ] Backup and restore procedure safely tested

These requirements supplement and strengthen Phases 1, 3, 5, 6, 7, and 8. They do not replace earlier business rules or safety boundaries.


# 6. CROSS-PHASE TESTING CHECKLIST

Keep this checklist updated with evidence. Do not mark a test complete unless it was run.

- [ ] Exact weight is preserved; no ceiling/whole-pound rounding.
- [ ] Standard USD 5.00/lb rate calculation.
- [ ] Promotion USD 4.90/lb calculation.
- [ ] Promotion end date is inclusive through 2026-12-31.
- [ ] Carrier cost DOP 169/lb.
- [ ] Decimal-safe financial calculations.
- [ ] DOP functional currency.
- [ ] USD, DOP, HTG original amounts retained.
- [ ] Exchange-rate direction and snapshot correct.
- [ ] Historical transactions do not change after FX updates.
- [ ] Every posted journal entry balances.
- [ ] Posted entries cannot be edited/deleted.
- [ ] Reversal workflow works.
- [ ] Idempotent retries do not duplicate entries.
- [ ] Partial payment allocation works.
- [ ] Refund/reversal is auditable.
- [ ] AR/AP balances are correct.
- [ ] Gross profit is calculated after currency conversion.
- [ ] Gross profit is not mislabeled as net profit.
- [ ] P&L agrees with posted ledger entries for the selected period.
- [ ] Cash flow separates cash movement from accounting profit.
- [ ] Available cash excludes receivables and identifies unreconciled items.
- [ ] Customer balances reconcile to invoices, payments, credits, and reversals.
- [ ] Bank reconciliation supports matched, unmatched, and discrepant lines.
- [ ] Audit trail identifies actor, timestamp, action, and relevant changes.
- [ ] Backup and restore procedure is documented and safely tested.
- [ ] P&L agrees with posted ledger entries for the selected period.
- [ ] Cash flow separates cash movement from accounting profit.
- [ ] Available cash excludes receivables and identifies unreconciled items.
- [ ] Customer balances reconcile to invoices, payments, credits, and reversals.
- [ ] Bank reconciliation supports matched, unmatched, and discrepant lines.
- [ ] Audit trail identifies actor, timestamp, action, and relevant changes.
- [ ] Backup and restore procedure is documented and safely tested.
- [ ] Tax reports are configurable and marked for accountant review.
- [ ] RLS/backend authorization blocks unauthorized access.
- [ ] Existing GoShip operations still work.
- [ ] No production changes/deployment occurred.

---

# 7. REQUIRED DOCUMENTATION AND HANDOFF

Keep documentation inside the existing repository, preferably under:

`docs/accounting-center/`

Maintain:
- `INTEGRATION_MAP.md`
- `IMPLEMENTATION_STATUS.md`
- `TEST_RESULTS.md`
- `OPERATIONS_GUIDE.md`
- `ACCOUNTANT_REVIEW.md`

Each phase's status should include:
- Phase number and date.
- Files/migrations/services/UI changed.
- Tests actually run and their results.
- Any known limitations.
- Whether validation was local, disposable DB, staging, or production.
- Next phase.

Do not create large repetitive reports. Keep documentation concise, accurate, and useful for the next Claude Code session.

---

# 8. HOW TO START A CLAUDE CODE SESSION

At the beginning of each new session:

1. Read this master document completely.
2. Read `docs/accounting-center/IMPLEMENTATION_STATUS.md` if it exists.
3. Read the latest `TEST_RESULTS.md` and the relevant phase documentation.
4. Inspect `git status` and the current branch before changing files.
5. Continue from the first incomplete phase or failed acceptance criterion.
6. Do not restart completed phases or repeat an audit without a concrete reason.
7. Build, test, fix, and continue.

If this document is saved in the repository as:

`docs/accounting-center/ACCOUNTING_CENTER_MASTER_PROMPTS.md`

then use it as the persistent project context for all Accounting Center work.

---

# 9. SESSION START PROMPT

Copy this prompt into Claude Code after saving this file in the repository:

> Read `docs/accounting-center/ACCOUNTING_CENTER_MASTER_PROMPTS.md` completely. Then read the current Accounting Center implementation status and test results if they exist. Inspect the current git status and branch. Continue from the first incomplete phase or unresolved acceptance criterion. Follow the business rules, integration requirements, and safety boundaries in the master document. Work in the existing GoShip Express platform; do not create a standalone app or duplicate customers, parcels, invoices, or payments. Use the cycle Build → Test → Diagnose → Fix → Retest → Continue. Do not stop at an audit or report when safe implementation can proceed. Use local/disposable databases only; do not touch production or deploy. Begin working now and provide a concise evidence-based update when meaningful progress is made.

---

# 10. OWNER APPROVAL GATE

The following require explicit owner authorization at the time of action:
- Production database migrations or data changes.
- Production deployment/release.
- Real payment/refund operations.
- Live customer notifications.
- Live provider integrations that send or charge.
- Official DGII filing/submission.
- Irreversible data deletion or financial adjustments.

Construction, local testing, disposable database migrations, documentation, and safe reversible development fixes are authorized by this project instruction.

**End of master context and phase-by-phase prompts.**
