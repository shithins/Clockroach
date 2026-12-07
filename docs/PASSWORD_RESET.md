# Password reset — why the link failed and how to fix it

The extension calls Supabase’s recovery endpoint:
`POST <workspace>/auth/v1/recover`.

Supabase then sends an email whose link redirects to the project’s **Site URL**.
If the Site URL is unset (defaults to `http://localhost:3000`), the link opens a
blank page and the employee cannot reset the password. That is almost certainly
what happened.

Production Supabase also needs **custom SMTP**; the built-in email service is
rate-limited and not meant for customer email.

## 1. Configure Supabase Auth URLs

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL**: `https://clockroach.work`
- **Redirect URLs** — add both:
  - `https://clockroach.work/reset-password.html`
  - `https://clockroach.work/reset-password.html?*`

## 2. Configure SMTP (Resend)

Supabase Dashboard → **Authentication → Emails → SMTP Settings**:

| Field | Value |
|---|---|
| Host | `smtp.resend.com` |
| Port | `465` (SSL) or `587` (STARTTLS) |
| Username | `resend` |
| Password | your Resend API key |
| Sender email | a verified domain address, e.g. `noreply@clockroach.work` |
| Sender name | Clockroach |

Then use **Send test email** to confirm delivery.

Resend requires the `clockroach.work` domain to be verified (SPF/DKIM) in Resend.

## 3. Deploy the reset page

Upload `site/reset-password.html` to the website root so it is reachable at:

```
https://clockroach.work/reset-password.html
```

The page:

- reads the recovery token from the link,
- asks for the workspace invite code only when the email came from the **old**
  extension (new extension links include the workspace automatically),
- updates the password through the workspace’s own Supabase project.

## 4. Extension change (already done in 2.0)

`SupabaseAPI.resetPassword()` now sends `redirect_to` with the workspace URL and
anon key, so the reset page knows which Supabase project to update:

```
https://clockroach.work/reset-password.html?u=<url>&k=<key>
```

## 5. Test

1. Use a **test account** (not a real employee yet).
2. In Clockroach 2.0, click **Forgot?**, enter the email.
3. Open the email, click the link → reset page.
4. Set a new password, then sign in from the extension.
5. Check Supabase **Authentication → Logs** if the email does not arrive.

## 6. Unblock the current employee now

Until the extension is updated and the reset page is live, use the Supabase
dashboard:

1. **Authentication → Users**, find the employee.
2. Use **Send password recovery** (after step 1 + 2 above), or set a temporary
   password from the user detail page if available.
3. Ask the employee to sign in and change the password after 2.0 is installed.

If the dashboard has no direct password field, use the Admin API with the
service-role key on your machine (never in the extension):

```bash
curl -X PUT "$SUPABASE_URL/auth/v1/admin/users/<USER_ID>" \
  -H "apikey: $SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"password":"temporary-password"}'
```

Then ask them to change it once the reset flow works.
