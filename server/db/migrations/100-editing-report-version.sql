-- The version of the editing data that the current completion report produced (staff-jobs.md,
-- POST …/editing/report). A retry carrying the report's input version is answered unchanged only
-- while the editing data is still at this version, so any later mutation (a due-date-only edit
-- included) makes the retry stale. NULL when there is no report, or for a report recorded before
-- this column existed: such a report is never matched by a stale retry. Internal, never in a DTO.
ALTER TABLE editing_records
  ADD COLUMN report_version integer CHECK (report_version > 0);
