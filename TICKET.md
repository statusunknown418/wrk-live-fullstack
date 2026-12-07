# Incident + Feature Ticket: Adjustment Approvals & Partial Payouts

1. **Production Bug:** Yesterday two Ops reviewers clicked "Approve" on the same adjustment request within seconds of each other. The partner account was credited twice and the audit log is inconsistent. Fix this permanently.
2. **New Feature — Partial Approval & Audit Trail:** Ops reviewers need the ability to approve either the full requested amount or a partial amount (with a mandatory reason), or reject a request (with a mandatory reason). Both the Partner Portal and the Ops Review Queue must reflect the requested vs. approved amount and show a clear decision/audit history.
3. **Constraints:** External partners actively integrate with `/api/v1/adjustments`. Do not break their integration. Ship this to the bar you would merge to production.
