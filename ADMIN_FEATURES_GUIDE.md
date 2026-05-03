# Admin Features & Dynamic Pricing Guide

## Overview

This guide covers the new superadmin dashboard and dynamic pricing system integrated with Polar.sh.

## Features Implemented

### 1. Dynamic Pricing from Polar

#### How It Works
- Pricing is automatically fetched from Polar.sh API
- Cached for 5 minutes to reduce API calls
- Automatic fallback to hardcoded pricing if Polar is unavailable
- Features are dynamically pulled from Polar product benefits

#### Configuration
Add these to your `.env.local`:
```env
POLAR_ACCESS_TOKEN=polar_oat_xxxxx
POLAR_ORGANIZATION_ID=org_xxxxx
POLAR_SERVER=sandbox  # or production
```

#### Managing Pricing in Polar
1. Log in to [Polar.sh Dashboard](https://polar.sh)
2. Navigate to **Products**
3. Create or edit products with:
   - Monthly and yearly pricing
   - Benefits (these become features on your pricing page)
   - Metadata: Add `popular: "true"` to mark a plan as popular
4. Changes reflect automatically within 5 minutes
5. Or use the admin refresh button for immediate updates

#### Fallback Pricing
If Polar is unavailable, the system uses these defaults:
- **Basic**: $40/month
- **Premium**: $99/month (marked as popular)
- **Enterprise**: $6000/month

### 2. Superadmin Dashboard

#### Superadmin Email
The email `abdousentore@gmail.com` is automatically set as superadmin.

#### Access
Navigate to: `https://yourdomain.com/admin`

#### Dashboard Features

##### Main Dashboard (`/admin`)
- Total users count
- Active subscriptions
- Total page visits (last 30 days)
- Unique visitors
- Most visited pages
- Quick access to all admin sections

##### User Management (`/admin/users`)
- View all users with subscription status
- Filter by: All, Active, Blocked
- **Block/Unblock users**: Blocked users are automatically signed out
- **Delete users**: Removes user and all associated data
- **View user details**: See individual user activity

##### Traffic Analytics (`/admin/analytics`)
- View traffic for 7, 30, or 90 days
- Total page visits
- Unique visitors count
- Top 10 most visited pages with visual bars
- Recent 50 page visits with timestamps
- User email tracking (for logged-in users)
- Anonymous visitor tracking

##### Pricing Management (`/admin/pricing`)
- Force refresh pricing from Polar
- View configuration status
- Instructions for managing features in Polar
- Cache status and duration

### 3. Analytics Tracking

#### Automatic Tracking
Every page visit is automatically tracked with:
- User ID (if logged in)
- Page path
- Session ID (unique per browser session)
- User agent
- Referrer
- Timestamp

#### Privacy
- Anonymous visitors are tracked by session only
- No personal data is collected beyond email for logged-in users
- Blocked users cannot generate new page visits

### 4. User Blocking System

#### How It Works
1. Admin blocks user from `/admin/users`
2. User's `is_blocked` flag is set to `true`
3. Middleware checks on every request
4. Blocked users are automatically signed out
5. Blocked users cannot sign in again
6. Blocked users cannot generate analytics events

## Database Schema

### New Tables

#### `page_visits`
```sql
CREATE TABLE page_visits (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  page_path TEXT NOT NULL,
  session_id TEXT NOT NULL,
  user_agent TEXT,
  referrer TEXT,
  visited_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE
);
```

### New Columns

#### `users` table
```sql
ALTER TABLE users ADD COLUMN is_blocked BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN is_superadmin BOOLEAN DEFAULT FALSE;
```

## Setup Instructions

### 1. Run Database Migration

Execute the migration file:
```bash
# If using Supabase CLI
supabase db push

# Or run the SQL directly in Supabase Dashboard
# Navigate to SQL Editor and run: supabase/migrations/20260503_admin_features.sql
```

### 2. Configure Polar

1. Sign up at [Polar.sh](https://polar.sh)
2. Create an organization
3. Get your credentials:
   - Organization ID
   - Access Token (create in Settings > API)
   - Webhook Secret (for webhook verification)
4. Add to `.env.local`

### 3. Create Products in Polar

For each pricing tier:
1. Create a product
2. Add monthly and yearly prices
3. Add benefits (these become features)
4. Optional: Add metadata `popular: "true"` for the recommended plan

### 4. Test the System

1. Visit `/pricing` - should show Polar pricing or fallback
2. Log in as `abdousentore@gmail.com`
3. Navigate to `/admin`
4. Test each admin feature

## API Endpoints

### Admin APIs

#### Get All Users
```
GET /api/admin/users
Authorization: Superadmin only
```

#### Block/Unblock User
```
POST /api/admin/users/block
Body: { userId: string, blocked: boolean }
Authorization: Superadmin only
```

#### Delete User
```
POST /api/admin/users/delete
Body: { userId: string }
Authorization: Superadmin only
```

#### Get Analytics
```
GET /api/admin/analytics?days=30
Authorization: Superadmin only
```

#### Refresh Pricing
```
POST /api/admin/pricing/refresh
Authorization: Superadmin only
```

### Public APIs

#### Track Page Visit
```
POST /api/analytics/track
Body: {
  userId: string | null,
  pagePath: string,
  sessionId: string,
  userAgent: string,
  referrer: string
}
```

## Security Features

1. **Row Level Security (RLS)**: All tables have RLS policies
2. **Superadmin Check**: Middleware verifies superadmin status
3. **Blocked User Protection**: Middleware blocks access for blocked users
4. **API Authorization**: All admin APIs require superadmin authentication
5. **Automatic Signout**: Blocked users are signed out immediately

## Monitoring & Maintenance

### Cache Management
- Pricing cache: 5 minutes
- Clear cache: Use admin refresh button
- Automatic fallback: If Polar fails, uses hardcoded pricing

### Analytics Retention
- No automatic cleanup (implement if needed)
- Consider archiving old visits after 90 days
- Index on `visited_at` for fast queries

### User Management
- Blocked users cannot access any protected routes
- Deleting a user removes all associated data
- Subscriptions are cancelled when user is deleted

## Troubleshooting

### Pricing Not Updating
1. Check Polar credentials in `.env.local`
2. Verify organization ID is correct
3. Check Polar API status
4. Use admin refresh button
5. Check browser console for errors

### Admin Dashboard Not Accessible
1. Verify email is exactly `abdousentore@gmail.com`
2. Run database migration
3. Check `is_superadmin` flag in database
4. Clear browser cache and cookies

### Analytics Not Tracking
1. Check browser console for errors
2. Verify `page_visits` table exists
3. Check RLS policies
4. Ensure JavaScript is enabled

### User Block Not Working
1. Verify middleware is running
2. Check `is_blocked` flag in database
3. Clear user's cookies
4. Check middleware logs

## Future Enhancements

Consider adding:
- [ ] Multiple superadmin support
- [ ] Email notifications for admin actions
- [ ] Export analytics to CSV
- [ ] Advanced filtering and search
- [ ] User activity timeline
- [ ] Subscription revenue analytics
- [ ] A/B testing for pricing
- [ ] Custom pricing tiers
- [ ] Discount codes management
- [ ] Refund processing

## Support

For issues or questions:
1. Check this guide first
2. Review Polar.sh documentation
3. Check Supabase logs
4. Review browser console errors
5. Contact development team

---

**Last Updated**: May 3, 2026
**Version**: 1.0.0
