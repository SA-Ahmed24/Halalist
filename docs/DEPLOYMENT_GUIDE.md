# Halalist Deployment Guide

This guide provides step-by-step instructions for deploying Halalist to production.

## Table of Contents
1. [Backend Deployment](#backend-deployment)
2. [Frontend Deployment](#frontend-deployment)
3. [Post-Deployment Verification](#post-deployment-verification)

---

## Backend Deployment

### Prerequisites
- Python 3.10+
- PostgreSQL 12+
- Virtual environment set up
- All dependencies installed from requirements.txt

### Step 1: Prepare Environment Variables

Create a production `.env` file (do not commit this to version control):

```bash
# Django Settings
DJANGO_SECRET_KEY=your-very-long-random-secret-key-here
DJANGO_SETTINGS_MODULE=halalist.settings_prod
DJANGO_ALLOWED_HOSTS=yourdomain.com,api.yourdomain.com
DJANGO_LOG_LEVEL=INFO

# Database Configuration (PostgreSQL)
DATABASE_NAME=halalist_prod
DATABASE_USER=halalist_user
DATABASE_PASSWORD=your-secure-database-password
DATABASE_HOST=your-db-server.com
DATABASE_PORT=5432

# CORS Configuration
CORS_ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com

# Security Settings
SECURE_SSL_REDIRECT=True
SECURE_HSTS_SECONDS=31536000

# Google Cloud Vision (if using image analysis)
GOOGLE_CLOUD_CREDENTIALS=/path/to/credentials.json
```

### Step 2: Create Database

```bash
# Using PostgreSQL
createdb halalist_prod
createuser halalist_user
# Set password and grant privileges in psql:
# ALTER USER halalist_user WITH PASSWORD 'password';
# GRANT ALL PRIVILEGES ON DATABASE halalist_prod TO halalist_user;
```

### Step 3: Set Environment and Migrate

```bash
cd /path/to/halalist/backend

# Activate virtual environment
source venv/bin/activate

# Load environment variables
export $(cat .env | xargs)

# Run migrations
./venv/bin/python manage.py migrate

# Create superuser (for admin access)
./venv/bin/python manage.py createsuperuser
```

### Step 4: Collect Static Files

```bash
./venv/bin/python manage.py collectstatic --noinput
```

### Step 5: Seed Data (Optional)

```bash
./venv/bin/python manage.py seed_restaurants
```

### Step 6: Run Tests

```bash
./venv/bin/python manage.py test -v2
```

### Step 7: Deploy

Using Gunicorn and Nginx:

```bash
# Install Gunicorn
pip install gunicorn

# Run Gunicorn
gunicorn halalist.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers 4 \
  --worker-class sync \
  --timeout 120 \
  --access-logfile - \
  --error-logfile -
```

### Step 8: Configure Nginx

Example nginx configuration:

```nginx
upstream halalist_backend {
    server localhost:8000;
}

server {
    listen 80;
    server_name api.yourdomain.com;
    client_max_body_size 5M;

    location / {
        proxy_pass http://halalist_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /static/ {
        alias /path/to/halalist/backend/staticfiles/;
    }

    location /media/ {
        alias /path/to/halalist/backend/media/;
    }
}
```

---

## Frontend Deployment

### Prerequisites
- Node.js 18+
- Expo CLI
- EAS CLI
- Apple Developer Account (for iOS)
- Google Play Developer Account (for Android)

### Step 1: Install EAS CLI

```bash
npm install -g eas-cli
```

### Step 2: Configure EAS

In the mobile directory:

```bash
cd /path/to/halalist/mobile

# Login to EAS
eas login

# Configure project
eas init
```

This will create/update `eas.json` with your project ID.

### Step 3: Create Production .env File

```bash
# .env.local
EXPO_PUBLIC_API_URL=https://api.yourdomain.com/api
EXPO_PUBLIC_GOOGLE_PLACES_KEY=your-google-places-api-key
NODE_ENV=production
```

### Step 4: Update Credentials

#### For iOS:
1. Update Apple ID in `eas.json`
2. Generate provisioning profiles in Apple Developer Portal
3. Configure signing certificates

#### For Android:
1. Create/download google-services.json from Google Play Console
2. Place in mobile directory or configure in eas.json

### Step 5: Build for iOS

```bash
# Development build (for testing)
eas build --platform ios --profile development

# Preview build (shareable internal)
eas build --platform ios --profile preview

# Production build (for App Store)
eas build --platform ios --profile production
```

### Step 6: Build for Android

```bash
# Development build
eas build --platform android --profile development

# Preview build
eas build --platform android --profile preview

# Production build (for Google Play)
eas build --platform android --profile production
```

### Step 7: Submit to App Stores (Optional - EAS can do this)

```bash
# Submit iOS to App Store
eas submit --platform ios --latest

# Submit Android to Google Play
eas submit --platform android --latest
```

Or submit manually:
- **iOS:** Use Xcode or Apple Transporter
- **Android:** Use Google Play Console

---

## Post-Deployment Verification

### Backend Verification

```bash
# Test API endpoint
curl -X GET https://api.yourdomain.com/api/restaurants/ \
  -H "Content-Type: application/json"

# Check health endpoint (if implemented)
curl -X GET https://api.yourdomain.com/api/health/ \
  -H "Content-Type: application/json"

# Test authentication
curl -X POST https://api.yourdomain.com/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}'
```

### Frontend Verification

1. Download and install the app from the app store
2. Test login and authentication
3. Verify API connectivity
4. Test all major features:
   - Restaurant discovery
   - Quick pick
   - Groups functionality
   - Billing/split bill
   - Social features
5. Check app performance and crashes

### Monitoring Setup

Recommended services:
- **Error Tracking:** Sentry (add EXPO_PUBLIC_SENTRY_DSN to frontend)
- **Analytics:** Firebase or Amplitude
- **Uptime Monitoring:** Pingdom or UptimeRobot
- **Logs:** ELK Stack or CloudWatch

### Security Verification

```bash
# Check security headers
curl -i https://api.yourdomain.com/

# Verify HTTPS/SSL
echo | openssl s_client -servername api.yourdomain.com \
  -connect api.yourdomain.com:443 2>/dev/null | \
  openssl x509 -noout -dates

# Test CORS headers
curl -i -X OPTIONS https://api.yourdomain.com/api/ \
  -H "Origin: https://yourdomain.com" \
  -H "Access-Control-Request-Method: GET"
```

---

## Troubleshooting

### Backend Issues

**Issue:** Database connection fails
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -h localhost -U halalist_user -d halalist_prod
```

**Issue:** Static files not loading
```bash
# Recollect static files
./venv/bin/python manage.py collectstatic --noinput --clear

# Check permissions
ls -la /path/to/staticfiles/
```

**Issue:** CORS errors
```bash
# Verify CORS_ALLOWED_ORIGINS in settings_prod.py
# Make sure frontend domain is included
# Test with curl:
curl -i -H "Origin: https://yourdomain.com" \
  https://api.yourdomain.com/api/restaurants/
```

### Frontend Issues

**Issue:** App won't connect to API
- Verify EXPO_PUBLIC_API_URL is correct
- Check backend is running and accessible
- Verify CORS is configured properly
- Check SSL certificates are valid

**Issue:** Build fails
```bash
# Clean build
eas build --platform ios --profile production --clear-cache

# Check logs
eas build:list
eas build:view <build-id>
```

**Issue:** App crashes on startup
- Check console logs: `eas logs --platform ios`
- Verify all environment variables are set
- Check TypeScript compilation: `npx tsc --noEmit`

---

## Maintenance

### Regular Tasks

**Daily:**
- Monitor error tracking (Sentry)
- Check uptime monitoring alerts
- Review application logs

**Weekly:**
- Review analytics
- Check for security updates
- Monitor database size
- Test backup/restore procedures

**Monthly:**
- Update dependencies
- Review performance metrics
- Security audit
- Database optimization

**Before each release:**
- Run full test suite: `./venv/bin/python manage.py test`
- Check TypeScript: `npx tsc --noEmit`
- Security review
- Load testing

### Updates

```bash
# Backend updates
cd backend
pip install --upgrade -r requirements.txt
./venv/bin/python manage.py migrate
./venv/bin/python manage.py test

# Frontend updates
cd mobile
npm update
npx tsc --noEmit
eas build --profile production
```

---

## Rollback Procedures

### Backend Rollback

```bash
# Revert to previous version
git checkout <previous-commit>
source venv/bin/activate
pip install -r requirements.txt
./venv/bin/python manage.py migrate

# Restart application
systemctl restart halalist
```

### Frontend Rollback

```bash
# Submit previous build
eas submit --platform ios --id <previous-build-id>
eas submit --platform android --id <previous-build-id>
```

---

## Support

For issues or questions:
1. Check logs: Backend logs in `/logs/` directory
2. Review error tracking in Sentry
3. Check API documentation
4. Review GitHub issues
5. Contact development team
