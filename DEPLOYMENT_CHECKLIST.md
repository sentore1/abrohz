# Deployment Checklist

## Pre-Deployment

### 1. Database Setup ✓
- [ ] Run `QUICK_SETUP.sql` in Supabase SQL Editor
- [ ] Verify `users` table has `is_blocked` and `is_superadmin` columns
- [ ] Verify `page_visits` table exists
- [ ] Check all indexes are created
- [ ] Verify RLS policies are active
- [ ] Test superadmin trigger works

### 2. Environment Variables ✓
- [ ] `POLAR_ACCESS_TOKEN` is set (production token)
- [ ] `POLAR_ORGANIZATION_ID` is set
- [ ] `POLAR_SERVER` is set to "production"
- [ ] `SUPABASE_URL` is set
- [ ] `SUPABASE_ANON_KEY` is set
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is set
- [ ] All other required env vars are set

### 3. Polar Configuration ✓
- [ ] Products created in Polar
- [ ] Monthly and yearly prices set
- [ ] Benefits added to each product
- [ ] Metadata `popular: "true"` set on recommended plan
- [ ] Webhook configured (if using webhooks)
- [ ] Test checkout flow works

### 4. Code Review ✓
- [ ] All TypeScript errors resolved
- [ ] No console.errors in production code
- [ ] All API routes have proper error handling
- [ ] All database queries have error handling
- [ ] Middleware logic tested
- [ ] RLS policies tested

### 5. Testing ✓
- [ ] Pricing page loads correctly
- [ ] Pricing shows Polar data (not fallback)
- [ ] Features display from Polar benefits
- [ ] Admin dashboard accessible
- [ ] User blocking works
- [ ] User deletion works
- [ ] Analytics tracking works
- [ ] Pricing refresh works
- [ ] Blocked users cannot access site
- [ ] Non-superadmins cannot access admin

## Deployment Steps

### 1. Build Test
```bash
npm run build
```
- [ ] Build completes without errors
- [ ] No TypeScript errors
- [ ] No missing dependencies

### 2. Deploy to Production
```bash
# Your deployment command (e.g., Vercel)
vercel --prod
# or
npm run deploy
```
- [ ] Deployment successful
- [ ] No build errors
- [ ] Environment variables loaded

### 3. Post-Deployment Verification

#### Test Pricing
- [ ] Visit `https://yourdomain.com/pricing`
- [ ] Verify pricing loads from Polar
- [ ] Check features display correctly
- [ ] Test checkout flow

#### Test Admin Access
- [ ] Sign in as `abdousentore@gmail.com`
- [ ] Visit `https://yourdomain.com/admin`
- [ ] Verify dashboard loads
- [ ] Check all stats display

#### Test User Management
- [ ] Create a test user
- [ ] Block the test user
- [ ] Verify user is signed out
- [ ] Verify user cannot sign in
- [ ] Unblock the test user
- [ ] Verify user can sign in again

#### Test Analytics
- [ ] Visit several pages
- [ ] Check `/admin/analytics`
- [ ] Verify visits are tracked
- [ ] Check top pages display
- [ ] Verify recent visits show

#### Test Pricing Refresh
- [ ] Go to `/admin/pricing`
- [ ] Click "Refresh Pricing"
- [ ] Verify success message
- [ ] Check pricing page updates

## Production Monitoring

### 1. Set Up Monitoring
- [ ] Configure error tracking (e.g., Sentry)
- [ ] Set up uptime monitoring
- [ ] Configure database alerts
- [ ] Set up API rate limit monitoring

### 2. Monitor Key Metrics
- [ ] Polar API success rate
- [ ] Pricing cache hit rate
- [ ] Page visit volume
- [ ] Admin action logs
- [ ] User block frequency
- [ ] Database query performance

### 3. Set Up Alerts
- [ ] Polar API failures
- [ ] Database connection issues
- [ ] High error rates
- [ ] Unusual admin activity
- [ ] High traffic spikes

## Security Checklist

### 1. Access Control ✓
- [ ] Only `abdousentore@gmail.com` has superadmin
- [ ] Middleware blocks unauthorized admin access
- [ ] RLS policies prevent data leaks
- [ ] API routes verify authentication

### 2. Data Protection ✓
- [ ] Sensitive data not logged
- [ ] API keys not exposed to client
- [ ] User data encrypted at rest
- [ ] HTTPS enforced

### 3. Rate Limiting
- [ ] Consider adding rate limits to admin APIs
- [ ] Monitor for abuse
- [ ] Set up IP blocking if needed

## Backup & Recovery

### 1. Database Backups
- [ ] Enable automatic Supabase backups
- [ ] Test backup restoration
- [ ] Document recovery procedures

### 2. Configuration Backups
- [ ] Backup environment variables
- [ ] Document Polar configuration
- [ ] Save RLS policies

## Documentation

### 1. Team Documentation
- [ ] Share `ADMIN_FEATURES_GUIDE.md` with team
- [ ] Document admin procedures
- [ ] Create runbook for common issues

### 2. User Documentation
- [ ] Update user-facing docs (if needed)
- [ ] Document new features
- [ ] Update FAQ

## Rollback Plan

### If Issues Occur:
1. **Pricing Issues**
   - Fallback pricing will activate automatically
   - No action needed unless fallback is wrong

2. **Admin Access Issues**
   - Check database for `is_superadmin` flag
   - Manually update if needed:
     ```sql
     UPDATE users SET is_superadmin = TRUE WHERE email = 'abdousentore@gmail.com';
     ```

3. **Analytics Issues**
   - Analytics are non-critical
   - Can be fixed without rollback
   - Check `page_visits` table and RLS policies

4. **Critical Issues**
   - Revert to previous deployment
   - Investigate issues in staging
   - Fix and redeploy

## Post-Deployment Tasks

### Week 1
- [ ] Monitor error rates daily
- [ ] Check analytics data quality
- [ ] Verify pricing updates correctly
- [ ] Test admin features regularly

### Week 2-4
- [ ] Review analytics insights
- [ ] Optimize slow queries
- [ ] Adjust cache duration if needed
- [ ] Gather user feedback

### Monthly
- [ ] Review admin action logs
- [ ] Check database growth
- [ ] Optimize analytics queries
- [ ] Update documentation

## Support Contacts

- **Supabase Issues**: [Supabase Support](https://supabase.com/support)
- **Polar Issues**: [Polar Support](https://polar.sh/support)
- **Deployment Issues**: Your hosting provider support

## Success Criteria

✅ Deployment is successful when:
- [ ] Pricing page loads with Polar data
- [ ] Admin dashboard is accessible
- [ ] User management works correctly
- [ ] Analytics tracking is active
- [ ] No critical errors in logs
- [ ] All tests pass
- [ ] Monitoring is active

---

**Deployment Date**: _____________
**Deployed By**: _____________
**Version**: 1.0.0
**Status**: ⬜ Not Started | ⬜ In Progress | ⬜ Complete
