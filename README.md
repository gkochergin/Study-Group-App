# Study-Group-App
App Created for Framingham State University class CSCI 362

## Account registration

Account credentials are managed by Supabase Auth. To also create a profile in
the public `User` table when someone registers, run
[`database/account_registration.sql`](database/account_registration.sql) in the
Supabase SQL Editor. The trigger stores the Auth user ID and name; it does not
store passwords in the profile table.
