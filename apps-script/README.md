# Staged Apps Script migration — do not deploy blindly

This is a clean replacement based on the existing registration spreadsheet's column map. No old PINs, credentials, attendee records, sheet IDs or private links are in this repository. It is not installed in Google Apps Script yet.

- Handles the row in the actual form-submit event, uses a script lock, creates an opaque registration ID, and uses create-only Firestore writes to protect existing payment and attendance state.
- Uses a Google OAuth token from the trusted trigger's runtime; no public database privileges or service account keys. The executing Google account needs appropriate Google Cloud IAM permission for Firestore and the required OAuth scopes. Prefer a dedicated least-privilege automation identity. Because IAM bypasses Firestore client rules, never expose these methods through a public web app.
- Counts existing registrations for the configured edition by the legacy numeric `edition` field (verify historical records and any newer-only records first).
- Sends a registration-received email with pending payment status and an opaque QR ID. The existing third-party QR generator only receives an ID; approve its use or replace it with a vetted local QR library. The QR is not proof of payment.
- Writes synchronization and email status in newly appended, named sheet columns. No automatic deletion of Firestore registrations. Old scanner URLs remain decodable by the new scanner; the replacement web app returns generic information only.
- Email delivery is not exactly-once. If status says "Sending — review", examine sent-mail history before any manual retry.

## Deployment checklist

1. Back up the existing Apps Script source, project/trigger/deployment settings, response spreadsheet and Firestore. Confirm the form's actual column headers and response destination.
2. Use a separate copy of the Apps Script and test response sheet plus a staging Firebase project. Set script properties `GB_FIREBASE_PROJECT`, `GB_SHEET_ID`, `GB_SHEET_NAME`. Copy Code.gs and the manifest; do not expose old PINs. Configure a synthetic active edition in staging. Verify IAM and OAuth consent; use no real attendee data.
3. Run `setupTrigger` as the authorized automation identity and submit a synthetic form. Test duplicate/parallel submissions, payment status preservation, Firebase failures, closed registration, mail failures and successful QR scan. If the legacy script lives under another trigger owner, disable that owner's legacy triggers as well.
4. Only after passing staging, update production script and authorize its scopes. Verify the current event fields and edition and disable/ archive **all active old public deployments**; editing HEAD alone does not change deployed versions. Confirm old public GET and POST APIs no longer work. Rotate obsolete credentials anywhere reused.
5. Run a supervised production smoke test only with authorized synthetic data. Do not overwrite or backfill real rows automatically. Reconcile Sheet attendance manually with admin CSV until a trusted reconciliation workflow is implemented.
