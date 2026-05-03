# Setup Webhook for Local Development

## Problem
Polar webhooks can't reach `http://localhost:3000` because it's not publicly accessible.

## Solution: Use ngrok

### 1. Install ngrok
```bash
# Download from: https://ngrok.com/download
# Or use chocolatey on Windows:
choco install ngrok
```

### 2. Start ngrok tunnel
```bash
ngrok http 3000
```

You'll see output like:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

### 3. Configure Polar Webhook

1. Go to: https://sandbox.polar.sh/dashboard
2. Navigate to: Settings → Webhooks
3. Click: "Add Webhook"
4. Enter URL: `https://abc123.ngrok.io/api/polar-webhook`
5. Select events:
   - ✅ subscription.created
   - ✅ subscription.active
   - ✅ subscription.updated
   - ✅ subscription.canceled
   - ✅ checkout.created
6. Copy the webhook secret
7. Add to `.env.local`:
   ```
   POLAR_WEBHOOK_SECRET=polar_whs_xxxxx
   ```

### 4. Test the Webhook

1. In Polar Dashboard, click "Test Webhook"
2. Check your terminal for webhook logs
3. Check database: `node check-webhook-logs.js`

### 5. Test Full Flow

1. Create a new test subscription
2. Complete payment
3. Webhook should fire automatically
4. Check database for new subscription
5. User should be able to access dashboard

## For Production

Replace ngrok URL with your production domain:
```
https://yourdomain.com/api/polar-webhook
```

## Troubleshooting

If webhooks still don't work:

1. **Check ngrok is running**: Terminal should show requests
2. **Check webhook secret**: Must match in Polar and .env.local
3. **Check logs**: `node check-webhook-logs.js`
4. **Check Polar Dashboard**: Webhooks → Delivery Logs
