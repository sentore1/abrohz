# Admin Access Guide

## Who Can Access Admin Pages?

### Superadmin Access
**Only ONE email address has superadmin access:**

```
abdousentore@gmail.com
```

This is hardcoded in `src/lib/admin.ts` and cannot be changed without modifying the code.

## Admin Pages & Routes

All pages under `/admin/*` require superadmin access:

- `/admin` - Admin Dashboard
- `/admin/ai-settings` - AI Provider Configuration
- `/admin/users` - User Management
- `/admin/analytics` - Traffic Analytics
- `/admin/pricing` - Pricing Management
- `/admin/seo` - SEO Settings

## Access Control Flow

1. **User must be logged in**
   - If not logged in → Redirected to `/sign-in`

2. **User email must match superadmin email**
   - If email ≠ `abdousentore@gmail.com` → Redirected to `/dashboard`

3. **Access granted**
   - User can access all admin pages and API routes

## How to Change Superadmin Email

If you need to change the superadmin email, edit this file:

**File:** `src/lib/admin.ts`

```typescript
// Line 8
export const SUPERADMIN_EMAIL = "your-new-email@example.com";
```

Then restart your development server.

## How to Add Multiple Admins

If you want multiple people to have admin access, you have two options:

### Option 1: Multiple Hardcoded Emails (Simple)

Edit `src/lib/admin.ts`:

```typescript
export const SUPERADMIN_EMAILS = [
  "abdousentore@gmail.com",
  "admin2@example.com",
  "admin3@example.com",
];

export class AdminService {
  static async isSuperAdmin(email: string): Promise<boolean> {
    return SUPERADMIN_EMAILS.includes(email);
  }
  // ... rest of the code
}
```

### Option 2: Database-Based Admin System (Advanced)

Use the `profiles.is_admin` field in the database:

1. **Update AdminService** in `src/lib/admin.ts`:

```typescript
export class AdminService {
  static async isSuperAdmin(email: string): Promise<boolean> {
    // Keep hardcoded superadmin
    if (email === SUPERADMIN_EMAIL) return true;
    
    // Check database for other admins
    const supabase = await createClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("email", email)
      .single();
    
    return profile?.is_admin === true;
  }
}
```

2. **Set users as admin in database:**

```sql
UPDATE profiles 
SET is_admin = true 
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'new-admin@example.com'
);
```

## Testing Admin Access

### As Superadmin (abdousentore@gmail.com)
1. Log in with `abdousentore@gmail.com`
2. Visit http://localhost:3000/admin
3. You should see the admin dashboard
4. Visit http://localhost:3000/admin/ai-settings
5. You should see the AI settings page

### As Regular User
1. Log in with any other email
2. Try to visit http://localhost:3000/admin
3. You will be redirected to `/dashboard`
4. You cannot access any admin pages

### Not Logged In
1. Visit http://localhost:3000/admin
2. You will be redirected to `/sign-in`

## Security Notes

1. **Superadmin email is hardcoded** - This is secure but inflexible
2. **No password bypass** - User must still log in with correct password
3. **Server-side checks** - All checks happen on the server, cannot be bypassed from browser
4. **API routes protected** - Both frontend pages and API routes check for superadmin access

## Troubleshooting

### "Forbidden" Error
- You are logged in but not with the superadmin email
- Check that you're using `abdousentore@gmail.com`

### Redirected to Dashboard
- Your email doesn't match the superadmin email
- Check `src/lib/admin.ts` for the correct email

### Redirected to Sign In
- You are not logged in
- Log in first, then try accessing admin pages

### API Returns 403 Error
- Your email doesn't match superadmin email
- Check browser console for error details

## Current Configuration

**Superadmin Email:** `abdousentore@gmail.com`

**Protected Routes:**
- All pages under `/admin/*`
- All API routes under `/api/admin/*`

**Access Method:** Email-based (hardcoded)

**Database Field:** `profiles.is_admin` (not currently used, but available)

## Recommendation

For production, consider:
1. Using environment variable for superadmin email
2. Adding database-based admin system for multiple admins
3. Adding admin activity logging
4. Adding 2FA for admin accounts
