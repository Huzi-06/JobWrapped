# Statistic definitions

The source is a list of structured `JobApplication` records with recruitment events. Phase 2 uses fictional records; imported emails are not supported yet. `calculateStatistics` selects applications whose `submittedAt` date, or earliest confirmation date when submission is absent, falls within the requested local date range. Events after `asOf` are ignored. Counts are per application unless explicitly described as event counts. Repeated application IDs and events with the same email ID, type, and timestamp are deduplicated. Invalid or missing timestamps cannot establish a date and are excluded from time calculations.

The selected timezone determines calendar days, weekdays, months, and displayed times. An email confirmation timestamp is a proxy when actual submission time is unknown. This distinction remains visible in the story.

| Statistic | Definition |
| --- | --- |
| Applications | Selected distinct application IDs with a usable start date. |
| Companies | Distinct `normalizedCompany` values among selected applications. Display names are the most frequent original names, with alphabetical ties. |
| Rejections, interview invitations, assessment invitations, offers, accepted offers | Applications containing at least one event of the corresponding type. Final-round invitations also count as interviews. An offer is not an acceptance. |
| Applications without detected follow-ups | Applications at least 30 days old by default that have no detected rejection, assessment, interview, scheduling, progress, offer, acceptance, or withdrawal event. The rate divides by applications old enough to qualify. This is not a confirmed rejection or proof of ghosting. |
| Top companies and job titles | Application counts by normalized company and by nonempty job title. Ties sort alphabetically. |
| Activity by month, weekday, hour; most active day and month; weekends | Counts by application start timestamp in the selected timezone. Ties use the earliest date or alphabetical label as applicable. |
| Longest activity streak | Longest run of consecutive local calendar dates with at least one selected application. |
| Fastest confirmed rejection | Shortest nonnegative duration from application start to a detected rejection. |
| Response times | Time from application start to its first detected follow-up at or after the start. Average and median use only applications with such a response; longest is the largest of those durations. Missing values remain absent. |
| Interview and offer conversion | Applications with a detected invitation or offer divided by selected applications. Zero applications yield a zero rate. |
| Rejection phrases and most played phrase | Counts of supported phrases in the evidence of each application's first detected rejection. These are only phrases actually present in structured evidence. |
| Highest rejection day | Largest number of applications with a detected rejection on the same local date. |
| Most stages and biggest heartbreak | Distinct detected stage types per application. Biggest heartbreak requires a rejection and at least three distinct detected stages. These are detected stages, not proof that an interview was attended. |
| Applications after rejection | Selected applications started after the first detected rejection in the selected set. |
| Rejections before first offer | Selected applications with a rejection dated before the earliest detected offer. |
| Late-night confirmations | Selected applications with a confirmation email between midnight and 4:59 AM local time. The displayed time is the latest clock time in that window, not necessarily the latest email chronologically. |
| Ongoing processes | Applications with a follow-up but no detected rejection, accepted offer, or withdrawal. A received offer may still be ongoing. |
| Top-company offers | Selected applications at the highest-ranked company containing an offer event. |

Relationship status, personality, aura, love language, toxic trait, and achievements are deterministic labels based on these statistics. They are playful descriptions of detected recruitment activity, not assessments of a person. The slide generator omits chapters whose supporting data is absent or insufficient. Demo history is marked complete because it is generated in full; future imports should indicate when email history may be incomplete.
