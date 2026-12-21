# U.S. Political Corruption Index

## Project overview

Build a public dashboard for exploring documented corruption and financial conflicts involving U.S. politicians. A sortable leaderboard ranks officials by the severity of documented misconduct within a defined period. Each politician’s profile connects the cases behind their rank to financial disclosures, payments, business interests, and other public records. Readers can follow the evidence from a score or financial connection back to the original source.

The initial scope is the U.S. House of Representatives. The project can expand to the Senate, executive officials, and state and local offices as comparable sources and jurisdiction-specific rules are documented.

## What counts as corruption

Political corruption is the misuse of entrusted political power to secure an improper advantage for an official, another person, an organization, or a political faction. The advantage may be financial, professional, or political. It can include preferential treatment, protection from oversight, or an unfair advantage in retaining power.

Every case should identify the authority involved, the action or inaction, the beneficiary, the basis for finding the conduct improper, and the evidence connecting each official to it.

| Form | Illustrative conduct |
| --- | --- |
| Bribery, extortion, and trading in influence | Demanding a payment, accepting a kickback, or exchanging influence for a benefit to a campaign, family member, or other third party |
| Self-dealing and misuse of information | Steering a decision toward a business the official owns or using confidential information to benefit a personal investment |
| Favoritism, nepotism, and patronage | Bypassing a competitive process for a relative or conditioning public employment on political loyalty |
| Diversion of resources | Using public staff for private work, billing taxpayers for personal expenses, or diverting campaign funds through a sham vendor |
| Abuse of enforcement or discretion | Suppressing an inquiry for an ally, withholding a required inspection, or using public authority to retaliate against a rival |
| Electoral and political finance abuse | Buying votes, concealing prohibited funding, or using government resources to entrench an incumbent |
| Policy or institutional capture | Repeatedly shaping rules, appointments, exemptions, or oversight to favor a specific interest |
| Concealment and obstruction | Deliberately falsifying disclosures, hiding a financial interest, or interfering with oversight of a scheme |

## Dashboard and scoring

- **Misconduct leaderboard.** Rank officials using qualifying court judgments and adopted ethics findings. Publish the scoring rubric, date range, coverage, and each case’s contribution. Assess the abuse of authority, public harm, duration or repetition, and the official’s role. Dollar amounts inform severity where relevant.
- **Financial relationship explorer.** Trace outside income, disclosed business interests, verified family business ties, campaign contributions and payments, congressional office expenses, lobbying relationships, and federal awards. Let readers filter by date, relationship, recipient, and record type.
- **Case and politician profiles.** Show timelines, the official’s role, current case status, relevant responses or mitigating facts, and links to the supporting records. Investigative reporting can provide attributed context and leads. Open investigations, charges, and potential conflicts appear with their evidence and status. Leaderboard points require a qualifying finding.

Score the underlying conduct once even when it appears in several reports or proceedings. Link findings to the official’s established role and update the score when a finding is reversed, vacated, or corrected. An empty record should read “No qualifying findings in the records reviewed.” Publish coverage gaps so users can judge whether comparisons are meaningful.

### Edge cases

- A contribution followed by a favorable vote establishes a sequence. To establish improper influence, look for evidence such as an agreement, an intervention, or a departure from ordinary procedure.
- A relative’s company may win a contract through ordinary competition. Verify the relationship, the official’s authority and participation, and any disclosure or recusal. Shared surnames can generate review leads.
- A gift or job may arrive after an official decision. Track when the benefit was offered or agreed to as well as when it was delivered. Apply the rules relevant to the office and jurisdiction.
- A policy can benefit the public and the official. Examine how it was shaped, whether the benefit was targeted, and what role the official played.
- A late filing can reflect an administrative error or deliberate concealment. Record the established facts, amendments, and any evidence of intent.
- A payment to a company establishes a company-level flow. Any salary, dividend, or other personal proceeds require a separate record. Preserve reported ranges and distinguish award obligations from disbursements.

## Data and evidence model

Both the financial explorer and the leaderboard use the same source-backed records.

| Record | Purpose |
| --- | --- |
| **Entity** | Represents a person, company, campaign committee, or government office, with source identifiers and aliases |
| **Source document** | Preserves a filing, transaction, judgment, report, or article with its origin, dates, and version |
| **Claim** | Records a dated relationship or event, such as company ownership or a payment, with its amount, range, or unknown value and review status |
| **Evidence** | Connects a claim to the exact page, passage, or row that supports, contradicts, or corrects it |
| **Case and outcome** | Groups related conduct and tracks each actor’s role, formal findings, and later procedural changes |
| **Score snapshot** | Records a published score, its rubric version, and the case contributions that produced it |

Track when a relationship or event was effective and when the project learned about it. This allows a later amendment to correct a historical view while preserving what the dashboard showed before the amendment.

## Automated pipeline

1. **Ingest and archive.** Start with House financial disclosures, federal campaign finance filings, House office expenditures, and official ethics and court records. Add federal awards, lobbying disclosures, and corporate filings as coverage grows. Preserve original records and track revisions so repeat imports and amendments are handled consistently.
2. **Extract claims.** Import structured fields directly. For narrative reports and disclosure documents, extract candidate facts with exact source references. Preserve uncertainty in dates, amounts, and ownership details.
3. **Resolve entities and surface overlaps.** Use official identifiers where available. Send ambiguous matches and family ties for review. Compare dates before identifying overlaps between business interests and payments.
4. **Review and publish.** Publish validated structured facts and route ambiguous matches, contested claims, and scoring changes through review. Keep the source and relevant context visible during review.
5. **Refresh affected views.** Recalculate financial connections and scores when supporting records change. Keep a dated history of material corrections and score revisions.

## First release

Use one House disclosure year and a small group of representatives to test the full workflow. Build the leaderboard, case timelines, and one financial query: **Which disclosed businesses received payments from a member’s campaign or congressional office while the member or spouse held the disclosed interest?**

The first release is ready when a reader can reproduce why a politician received a given score, open the source records behind each published financial connection, and see how an amended filing or changed finding affects the result.
