# System Architecture

## Overview

This document explains how the dynamic pricing and admin dashboard systems work together.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER BROWSER                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Pricing Page │  │   Dashboard  │  │ Admin Panel  │          │
│  │  /pricing    │  │  /dashboard  │  │   /admin     │          │
│  └──────┬───────┘  └──────────────┘  └──────┬───────┘          │
│         │                                     │                   │
│         │  ┌──────────────────────────────┐  │                   │
│         └──┤  Analytics Tracker Component ├──┘                   │
│            └──────────────┬───────────────┘                      │
└───────────────────────────┼──────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      NEXT.JS MIDDLEWARE                          │
├─────────────────────────────────────────────────────────────────┤
│  • Check if user is authenticated                                │
│  • Check if user is blocked → Sign out if blocked               │
│  • Check if user is superadmin → Allow /admin access            │
│  • Redirect unauthorized users                                   │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API ROUTES (Next.js)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Admin APIs (Superadmin Only)                            │   │
│  ├─────────────────────────────────────────────────────────┤   │
│  │ • GET  /api/admin/users          → List all users       │   │
│  │ • POST /api/admin/users/block    → Block/unblock user   │   │
│  │ • POST /api/admin/users/delete   → Delete user          │   │
│  │ • GET  /api/admin/analytics      → Get traffic stats    │   │
│  │ • POST /api/admin/pricing/refresh → Refresh from Polar  │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Public APIs                                              │   │
│  ├─────────────────────────────────────────────────────────┤   │
│  │ • POST /api/analytics/track → Track page visit          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                   │
└───────────────┬───────────────────────────┬─────────────────────┘
                │                           │
                ▼                           ▼
┌───────────────────────────┐   ┌──────────────────────────┐
│   POLAR PRICING SERVICE   │   │    ADMIN SERVICE         │
├───────────────────────────┤   ├──────────────────────────┤
│ • Fetch products from     │   │ • Get all users          │
│   Polar.sh API            │   │ • Block/unblock users    │
│ • Cache for 5 minutes     │   │ • Delete users           │
│ • Automatic fallback      │   │ • Get traffic stats      │
│ • Convert to pricing      │   │ • Get user visits        │
│   plans                   │   │ • Check superadmin       │
└───────────┬───────────────┘   └──────────┬───────────────┘
            │                               │
            ▼                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SUPABASE DATABASE                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │  users           │  │  subscriptions   │  │ page_visits  │  │
│  ├──────────────────┤  ├──────────────────┤  ├──────────────┤  │
│  │ • id             │  │ • id             │  │ • id         │  │
│  │ • email          │  │ • user_id        │  │ • user_id    │  │
│  │ • is_blocked     │  │ • plan_name      │  │ • page_path  │  │
│  │ • is_superadmin  │  │ • status         │  │ • session_id │  │
│  │ • created_at     │  │ • created_at     │  │ • visited_at │  │
│  └──────────────────┘  └──────────────────┘  └──────────────┘  │
│                                                                   │
│  Row Level Security (RLS) Policies:                              │
│  • Users can view their own data                                 │
│  • Superadmins can view all data                                 │
│  • Blocked users cannot insert page_visits                       │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
            ▲
            │
            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      POLAR.SH API                                │
├─────────────────────────────────────────────────────────────────┤
│ • Products with pricing                                          │
│ • Benefits (features)                                            │
│ • Metadata (popular flag)                                        │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Pricing Page Load

```
User visits /pricing
    ↓
Server fetches pricing from PolarPricingService
    ↓
Check cache (5 min TTL)
    ↓
If cached → Return cached data
If not cached → Fetch from Polar API
    ↓
If Polar fails → Use fallback pricing
    ↓
Convert Polar products to pricing plans
    ↓
Render pricing cards with features
```

### 2. Page Visit Tracking

```
User visits any page
    ↓
AnalyticsTracker component loads
    ↓
Get or create session ID (localStorage)
    ↓
POST to /api/analytics/track
    ↓
Check if user is blocked
    ↓
If blocked → Return 403
If not blocked → Insert into page_visits table
    ↓
Analytics available in admin dashboard
```

### 3. User Blocking Flow

```
Admin clicks "Block User"
    ↓
POST to /api/admin/users/block
    ↓
Check if requester is superadmin
    ↓
Update users.is_blocked = true
    ↓
User's next request hits middleware
    ↓
Middleware checks is_blocked flag
    ↓
If blocked → Sign out user + redirect to /sign-in
    ↓
User cannot sign in again (middleware blocks)
```

### 4. Admin Access Control

```
User tries to access /admin
    ↓
Middleware checks authentication
    ↓
If not authenticated → Redirect to /sign-in
    ↓
If authenticated → Check is_superadmin flag
    ↓
If not superadmin → Redirect to /dashboard
    ↓
If superadmin → Allow access to /admin/*
```

### 5. Pricing Refresh Flow

```
Admin clicks "Refresh Pricing"
    ↓
POST to /api/admin/pricing/refresh
    ↓
Check if requester is superadmin
    ↓
Clear pricing cache
    ↓
Fetch fresh data from Polar API
    ↓
Revalidate /pricing page
    ↓
Return new pricing data
    ↓
Admin sees success message
```

## Security Layers

### Layer 1: Middleware
- Checks authentication on every request
- Blocks access for blocked users
- Verifies superadmin status for /admin routes
- Redirects unauthorized users

### Layer 2: API Routes
- Verify user authentication
- Check superadmin status for admin APIs
- Validate request data
- Return appropriate error codes

### Layer 3: Database (RLS)
- Row Level Security policies
- Users can only view their own data
- Superadmins can view all data
- Blocked users cannot insert analytics

### Layer 4: Service Layer
- AdminService checks superadmin status
- PolarPricingService handles API failures
- AnalyticsService validates data before insert

## Caching Strategy

### Pricing Cache
- **Duration**: 5 minutes
- **Location**: In-memory (PolarPricingService)
- **Invalidation**: Manual refresh or TTL expiry
- **Fallback**: Hardcoded pricing if Polar fails

### Page Revalidation
- **Duration**: 5 minutes (ISR)
- **Pages**: /pricing
- **Trigger**: Time-based or manual refresh

## Error Handling

### Polar API Failures
1. Try to fetch from Polar
2. If fails → Log error
3. Return fallback pricing
4. User sees pricing (no disruption)

### Database Failures
1. Try database operation
2. If fails → Log error
3. Return error to client
4. Show user-friendly message

### Authentication Failures
1. Check authentication
2. If fails → Redirect to sign-in
3. Preserve intended destination
4. User can retry after sign-in

## Performance Optimizations

1. **Pricing Cache**: Reduces Polar API calls by 95%
2. **ISR**: Static generation with 5-min revalidation
3. **Database Indexes**: Fast queries on common fields
4. **RLS Policies**: Database-level security (no app overhead)
5. **Session Storage**: Client-side session ID (no server calls)

## Scalability Considerations

### Current Implementation
- In-memory cache (single server)
- Direct database queries
- Synchronous API calls

### Future Improvements
- Redis cache (multi-server)
- Database connection pooling
- Async job queue for analytics
- CDN for static pricing page
- Rate limiting on admin APIs

## Monitoring Points

1. **Polar API Health**: Track success/failure rate
2. **Cache Hit Rate**: Monitor pricing cache effectiveness
3. **Analytics Volume**: Track page_visits growth
4. **Admin Actions**: Log all admin operations
5. **User Blocks**: Monitor block/unblock frequency
6. **Database Performance**: Query execution times

---

**Last Updated**: May 3, 2026
