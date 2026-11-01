# Data Retention and Deletion

Reviewed 2026-11-01. Seelia does not automatically expire local records.

| Record | Retention | Caregiver deletion path | Limitations |
|---|---|---|---|
| Cards and their metadata | Until individually deleted or all learning data is deleted | Card detail → Delete card; Settings → Delete all learning data | Database deletion is not forensic secure erasure |
| App-managed photo copy | Until its card is deleted or all learning data is deleted | Same as the card deletion controls | Filesystem deletion is attempted after database deletion; a failure is reported and may leave an orphan |
| Collections and memberships | Until the collection or all learning data is deleted | Collections → collection management; Settings → Delete all learning data | Removing a collection does not remove cards |
| Activity session summaries | Until manually cleared or all learning data is deleted | Settings/Activity history → Clear activity history | No individual incorrect-answer history is retained |
| Caregiver preferences and onboarding flag | Until reset or app data is removed | Settings → Reset learning settings | Full learning-data deletion intentionally preserves these preferences |
| Temporary picker/provider files | Governed by the operating system and picker implementation | Not controlled by Seelia | Seelia copies the selected item; it does not claim to erase picker/provider caches |

Deleting all learning data is caregiver-confirmed and transactionally deletes session, membership, collection, and card rows. Managed photo cleanup follows the successful database transaction. If the transaction fails, photo cleanup is not attempted. If an individual photo deletion fails, the UI reports that failure. Operating-system backup copies may persist according to device backup settings; Seelia cannot remotely erase them.

Uninstalling or clearing app storage may remove local application data according to OS behavior. This is not a substitute for secure/forensic deletion.
