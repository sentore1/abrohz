# Admin Dashboard Visual Guide

## 🎯 Dashboard Overview

### Main Dashboard (`/admin`)

```
┌─────────────────────────────────────────────────────────────┐
│                     Admin Dashboard                          │
│                  Superadmin Control Panel                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Total Users  │  │   Active     │  │ Total Visits │      │
│  │     150      │  │ Subscriptions│  │    5,234     │      │
│  │              │  │      45      │  │              │      │
│  │  5 blocked   │  │  30% conv.   │  │  Last 30 days│      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
│  ┌──────────────┐                                            │
│  │   Unique     │                                            │
│  │  Visitors    │                                            │
│  │    1,234     │                                            │
│  │              │                                            │
│  │  Last 30 days│                                            │
│  └──────────────┘                                            │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Quick Actions                                        │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │                                                       │    │
│  │  [Manage Users]  [View Analytics]  [Manage Pricing] │    │
│  │                                                       │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Most Visited Pages                                   │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ 1. /dashboard          ████████████████  1,234      │    │
│  │ 2. /pricing            ████████████      890        │    │
│  │ 3. /                   ██████████        756        │    │
│  │ 4. /features           ████████          543        │    │
│  │ 5. /insights           ██████            432        │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## 👥 User Management (`/admin/users`)

```
┌─────────────────────────────────────────────────────────────┐
│                     User Management                          │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Filters: [All (150)] [Active (45)] [Blocked (5)]           │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ user1@example.com                    [Subscribed]   │    │
│  │ Joined: Jan 15, 2026                                │    │
│  │                                                       │    │
│  │         [Block] [View] [Delete]                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ user2@example.com  [Blocked]                        │    │
│  │ Joined: Feb 20, 2026                                │    │
│  │                                                       │    │
│  │         [Unblock] [View] [Delete]                    │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ user3@example.com                    [Premium]      │    │
│  │ Joined: Mar 10, 2026                                │    │
│  │                                                       │    │
│  │         [Block] [View] [Delete]                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### User Actions

#### Block User
```
Click [Block] → User is immediately signed out
              → User cannot sign in again
              → User cannot generate analytics
              → Button changes to [Unblock]
```

#### Unblock User
```
Click [Unblock] → User can sign in again
                → User can access site normally
                → Button changes to [Block]
```

#### Delete User
```
Click [Delete] → Confirmation dialog appears
               → If confirmed:
                 • User account deleted
                 • Subscriptions cancelled
                 • Page visits removed
                 • All data removed
```

## 📊 Analytics Dashboard (`/admin/analytics`)

```
┌─────────────────────────────────────────────────────────────┐
│                    Traffic Analytics                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Time Range: [7 Days] [30 Days] [90 Days]                   │
│                                                               │
│  ┌──────────────────────┐  ┌──────────────────────┐        │
│  │  Total Page Visits   │  │  Unique Visitors     │        │
│  │       5,234          │  │       1,234          │        │
│  │                      │  │                      │        │
│  │  Last 30 days        │  │  Last 30 days        │        │
│  └──────────────────────┘  └──────────────────────┘        │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Most Visited Pages                                   │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │                                                       │    │
│  │ 1. /dashboard          ████████████████  1,234      │    │
│  │ 2. /pricing            ████████████      890        │    │
│  │ 3. /                   ██████████        756        │    │
│  │ 4. /features           ████████          543        │    │
│  │ 5. /insights           ██████            432        │    │
│  │ 6. /howitworks         ████              321        │    │
│  │ 7. /science            ███               234        │    │
│  │ 8. /fitness            ██                156        │    │
│  │ 9. /nutrition          ██                145        │    │
│  │ 10. /ancestry          █                 123        │    │
│  │                                                       │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Recent Visits                                        │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │                                                       │    │
│  │ /dashboard                                           │    │
│  │ user@example.com                  May 3, 2026 10:30 │    │
│  │                                                       │    │
│  │ /pricing                                             │    │
│  │ Anonymous                         May 3, 2026 10:28 │    │
│  │                                                       │    │
│  │ /features                                            │    │
│  │ user2@example.com                 May 3, 2026 10:25 │    │
│  │                                                       │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Analytics Features

#### Time Range Selection
- **7 Days**: Last week's data
- **30 Days**: Last month's data (default)
- **90 Days**: Last quarter's data

#### Metrics Tracked
- Total page visits
- Unique visitors (by session)
- Top pages with visit counts
- Recent visits with user emails
- Timestamps for all visits

## 💰 Pricing Management (`/admin/pricing`)

```
┌─────────────────────────────────────────────────────────────┐
│                   Pricing Management                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ How it works                                         │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ • Pricing is automatically cached for 5 minutes     │    │
│  │ • Changes in Polar reflect within 5 minutes         │    │
│  │ • Use refresh button for immediate update           │    │
│  │ • Automatic fallback if Polar is unavailable        │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                                                       │    │
│  │        [Refresh Pricing from Polar]                  │    │
│  │                                                       │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ ✓ Pricing refreshed successfully from Polar!        │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Configuration                                        │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ Polar Organization ID:    org_xxxxx                 │    │
│  │ Cache Duration:           5 minutes                 │    │
│  │ Fallback Mode:            Enabled                   │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Managing Features in Polar                           │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ To update features displayed on the pricing page:   │    │
│  │                                                       │    │
│  │ 1. Log in to your Polar.sh dashboard                │    │
│  │ 2. Navigate to Products                              │    │
│  │ 3. Edit each product and add/remove benefits        │    │
│  │ 4. Benefits automatically appear as features         │    │
│  │ 5. Click refresh button to see changes immediately  │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Pricing Refresh Flow

```
Admin clicks "Refresh Pricing"
        ↓
Clear pricing cache
        ↓
Fetch fresh data from Polar API
        ↓
Revalidate /pricing page
        ↓
Show success message
        ↓
Pricing page updates immediately
```

## 🔄 Common Workflows

### Workflow 1: Block Abusive User

```
1. Go to /admin/users
2. Find the user by email
3. Click [Block] button
4. User is immediately signed out
5. User cannot sign in again
6. Verify in analytics that user stops generating visits
```

### Workflow 2: Update Pricing

```
1. Log in to Polar.sh
2. Edit product pricing or benefits
3. Go to /admin/pricing
4. Click "Refresh Pricing from Polar"
5. Wait for success message
6. Visit /pricing to verify changes
```

### Workflow 3: View User Activity

```
1. Go to /admin/analytics
2. Select time range (7, 30, or 90 days)
3. View top pages
4. Scroll to "Recent Visits"
5. See which pages user visited and when
```

### Workflow 4: Delete Inactive User

```
1. Go to /admin/users
2. Find the user
3. Click [Delete] button
4. Confirm deletion in dialog
5. User and all data removed
6. Subscriptions automatically cancelled
```

## 🎨 UI Elements

### Status Badges
- **[Subscribed]** - Green badge, user has active subscription
- **[Blocked]** - Red badge, user is blocked
- **[Premium]** - Blue badge, user has premium plan
- **[Basic]** - Gray badge, user has basic plan

### Action Buttons
- **[Block]** - Red outline, blocks user
- **[Unblock]** - Green outline, unblocks user
- **[Delete]** - Red solid, deletes user
- **[View]** - Blue outline, views user details

### Filter Buttons
- **[All]** - Shows all users
- **[Active]** - Shows users with active subscriptions
- **[Blocked]** - Shows blocked users only

## 📱 Responsive Design

All admin pages are responsive and work on:
- Desktop (optimal experience)
- Tablet (good experience)
- Mobile (basic functionality)

## 🔐 Access Control

### Who Can Access
- Only users with `is_superadmin = true`
- Currently: `abdousentore@gmail.com`

### What Happens If Non-Admin Tries
```
User visits /admin
        ↓
Middleware checks is_superadmin
        ↓
If false → Redirect to /dashboard
        ↓
User sees their normal dashboard
```

## 💡 Tips & Best Practices

### User Management
- ✅ Block users instead of deleting (reversible)
- ✅ Review user activity before blocking
- ✅ Document reason for blocking
- ❌ Don't delete users with active subscriptions without cancelling first

### Analytics
- ✅ Check analytics weekly
- ✅ Identify popular pages
- ✅ Monitor traffic trends
- ✅ Use data to improve UX

### Pricing
- ✅ Test pricing changes in sandbox first
- ✅ Refresh pricing after Polar changes
- ✅ Verify features display correctly
- ✅ Monitor conversion rates

## 🚨 Important Notes

1. **User Blocking is Immediate**
   - Blocked users are signed out instantly
   - They cannot sign in again
   - All their sessions are invalidated

2. **User Deletion is Permanent**
   - Cannot be undone
   - All data is removed
   - Subscriptions are cancelled

3. **Pricing Cache**
   - Updates every 5 minutes automatically
   - Use refresh button for immediate update
   - Fallback pricing always available

4. **Analytics Tracking**
   - Tracks all page visits
   - Includes anonymous visitors
   - Blocked users cannot generate visits

---

**For More Information**:
- [Admin Features Guide](ADMIN_FEATURES_GUIDE.md)
- [Quick Start Guide](QUICK_START.md)
- [Architecture Overview](ARCHITECTURE.md)
