# Google Calendar OAuth 2.0 Setup Guide

## Current Error

You're getting an "OAuth 2 parameters can only have a single value: state" error because the state parameter was being added twice to the authorization URL.

## Fixed Issues

1. ✅ **State Parameter Duplication**: Fixed the double state parameter issue
2. ✅ **Redirect URI**: Set to correct backend endpoint (`http://localhost:3000/api/calendar/callback`)

## Google Cloud Console Setup Required

### 1. Go to Google Cloud Console

Visit: https://console.cloud.google.com/

### 2. Create or Select Project

- Create a new project or select existing "EventsSphare" project

### 3. Enable Calendar API

- Go to **APIs & Services** > **Library**
- Search for "Google Calendar API"
- Click **Enable**

### 4. Configure OAuth Consent Screen

- Go to **APIs & Services** > **OAuth consent screen**
- Choose **External** user type
- Fill required fields:
  - App name: `EventsSphare`
  - User support email: Your email
  - Developer contact: Your email
- Add scope: `https://www.googleapis.com/auth/calendar`

### 5. Create OAuth 2.0 Credentials

- Go to **APIs & Services** > **Credentials**
- Click **+ CREATE CREDENTIALS** > **OAuth 2.0 Client IDs**
- Application type: **Web application**
- Name: `EventsSphare Calendar Integration`
- **Authorized redirect URIs**: Add these URLs:
  - `http://localhost:3000/api/calendar/callback`
  - `http://127.0.0.1:3000/api/calendar/callback`

### 6. Update Environment Variables

Add to your `.env` file:

```env
CALENDAR_CLIENTID=your_client_id_here
CALENDAR_CLIENT_SECRET=your_client_secret_here
FRONTEND_URL=http://localhost:3000
```

## Test the Setup

1. Restart your backend server
2. Try the calendar authorization again
3. Check console logs for any errors

## Troubleshooting

- Make sure redirect URI in Google Console exactly matches backend URL
- Ensure Calendar API is enabled
- Verify OAuth consent screen is properly configured
- Check that client ID and secret are correctly set in .env
