# CMS

For projects with a CMS, build navigation as a hamburger-triggered drawer
from the start. Use `docs/MEDIA.md` for uploads and `docs/DESIGN_AND_CODE.md`
for shared interaction and caching guidance.

## CMS sign-in

Use a slider CAPTCHA dialog with an image puzzle matching the project.
Support mouse, touch, and keyboard; verify automatically on slider release
or equivalent keyboard completion, without a separate Verify button.
Keep focus and status feedback accessible, with an accessible alternative
for users unable to use the puzzle.

Validate short-lived, single-use challenges server-side, bound to the
sign-in attempt; require successful verification before granting access.
Apply login rate limits alongside the CAPTCHA, choosing challenge lifetime
and limits to suit the project.

## User accounts

Build an easy-to-use, safe account-management page at `/cms/users` with
profile images and these roles:

- Dev: create, edit, delete, and reset passwords for any account. Only Dev
  may manage Dev accounts.
- Admin: create, edit, delete, and reset passwords for Admin and Operator
  accounts.
- Operator: no access to `/cms/users` or its management actions.

Apply these role boundaries to role changes, restoration, and permanent
deletion; Admin cannot assign Dev. Prevent self-deletion for every role,
including permanent deletion. Deleted accounts enter unified Trash;
immediately block their access and revoke their sessions. Ensure password
resets and permission changes take effect for existing sessions.

Securely provision the initial `dev` account with the Dev role, without
hardcoded credentials or overwriting an existing account.

Edit accounts in an accessible dialog, with a Reset Password button opening
a separate dialog. Usernames cannot change after account creation, for any
role. Show them as read-only when editing and reject changes server-side.

## Logs

Build append-only logging suited to the project. Retain entries for one year
from creation, then permanently remove them automatically. No user,
including Dev or Admin, may edit or manually delete logs; enforce this in
application and storage access controls. Logs bypass Trash and survive
related record deletion; retention expiry is their only deletion path.
Never log credentials or other secrets.

## Trash

Send deleted items from all application entity types except logs to one
Trash view, with search and filters where useful. Adapt deletion, restoration,
dependency handling, and permissions to each data type and the project.
Exclude trashed items from active lists and public content.

Recovery expires 30 days after deletion; show the expiry date even if
permanent cleanup is delayed. Restore items and relationships without
overwriting newer data or reactivating revoked account sessions. Preserve
records and files needed by active or recoverable items.

Limit manual permanent deletion from Trash to Dev and Admin, subject to
the account-management permissions above. Confirm the action and clearly
explain its impact. Automatically purge expired items through trusted system
cleanup when dependencies permit, retaining protected shared assets. Keep
blocked or failed deletions visible with safe retry options.

## Usage monitoring

Provide `/cms/usage` for Vercel, MongoDB, and Cloudinary monitoring, with
access limited to Dev and Admin. Show used amounts, provider allowances,
remaining capacity, reporting periods, and reading dates.

Read MongoDB and Cloudinary usage automatically; use saved Vercel readings
or an optional API connection. Label reading sources and freshness, and
show unavailable values as unknown rather than zero. Cache readings and
limit automatic and manual refresh requests to avoid excessive calls.
Give the Refresh button a 10-second cooldown after each manual refresh
attempt; disable it and show the remaining time. Enforce the cooldown
server-side as well.

Allow adjustable monitoring limits, clearly separate from provider
allowances; changing them must not change provider plans or billing. Use
neutral plan wording without the word `Free`.

## Homepage slides

Provide `/cms/slides` to add, replace, remove, enable/disable, and reorder
banner images, with editable Thai and English image descriptions. Use
preview cards with drag-and-drop and keyboard reordering, showing desktop
and mobile crops. Allow rotation intervals of 2–15 seconds, defaulting to
3 seconds.

Stage all changes, including removals, for one Save action using the shared
upload workflow. After a successful save,
publish only enabled slides in their saved order and refresh affected
public data/caches so the website updates immediately. Preserve unsaved
edits until successfully saved or explicitly discarded.

## Contact settings

Manage contact channels in CMS settings with easy adding, editing, removal,
reordering, and enable/disable controls. Support enquiries, phone, email,
office map, LINE, WhatsApp, and future services. Keep contact details,
action destinations, and Thai/English labels editable. Allow new services
without redesigning the contact menu.
