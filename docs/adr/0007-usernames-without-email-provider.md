# 0007. Usernames and admin set passwords, no email provider

Status: Accepted

## Context

The owner has no email sending service and does not want one. Users like `exec`, `affmanager` and
`petersage` are usernames, not mailboxes. The owner creates every user by hand.

## Decision

- Supabase Auth stores each username as an internal address on a reserved domain that can never receive
  mail. The login form accepts a username or a partner code and maps it to that address on the server.
- The super admin uses a real email address.
- Public sign up is off. Admins create users and set or reset passwords in the admin area.
- Exec and super admin users get an authenticator app (TOTP) second factor. It needs no email.

## Consequences

- There is no "forgot password" email. Users ask an admin for a reset.
- Adding an email provider later is a small change.
