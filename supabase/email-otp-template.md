# Use a 6-digit code (OTP) instead of a magic link

`signInWithOtp` sends whatever your **Magic Link** email template contains.

If the template uses `{{ .ConfirmationURL }}`, users get a **Sign in** button (link).  
If it uses `{{ .Token }}`, users get a **6-digit code** for the app.

## Steps in Supabase Dashboard

1. Open your project → **Authentication** → **Email Templates**.
2. Select **Magic link** (this is the template used for `signInWithOtp`).
3. Replace the body with something like:

**Subject:** `Your Run3D login code`

**Body (HTML):**

```html
<h2>Your login code</h2>
<p>Enter this 6-digit code in the Run3D app:</p>
<p style="font-size: 32px; font-weight: bold; letter-spacing: 8px;">{{ .Token }}</p>
<p>This code expires shortly and can only be used once.</p>
<p>If you did not request this, you can ignore this email.</p>
```

4. **Remove** any `{{ .ConfirmationURL }}` or “Sign in” link from the template.
5. Click **Save**.

## Optional: plain-text only

```
Your Run3D login code: {{ .Token }}

Enter this code in the app. It expires shortly.
```

## Test

1. Restart Expo: `npx expo start -c`
2. Sign in with your email again.
3. You should receive **123456** (example), not a link.

## Still getting a link?

- Confirm you edited **Magic link**, not only “Confirm signup”.
- Check **Authentication → Providers → Email** is enabled.
- Wait 1–2 minutes after saving the template (cache).
- Try a different email address in case an old email is still in the inbox.
