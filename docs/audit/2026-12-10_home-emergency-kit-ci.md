# Homepage and NFC gallery CI repair

2026-12-10T18:02:52Z

- Reproduced the failing homepage composition test with Jest before a build. The new section imported icons directly into the application shell.
- Moved the section into a landing component. Updated the NFC gallery tests to cover six products and retain the original exhibit image checks.
- Suppressed dotenv's informational output in the shared Jest setup. The clean Jest run passed with 1,757 tests and 101 skipped.
