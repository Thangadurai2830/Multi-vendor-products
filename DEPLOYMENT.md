# Deployment Guide

Complete guide for deploying the Multi-Vendor Product Catalog platform.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Backend Deployment](#backend-deployment)
3. [Frontend Deployment](#frontend-deployment)
4. [Database Setup](#database-setup)
5. [Environment Variables](#environment-variables)
6. [CI/CD Pipeline](#cicd-pipeline)
7. [Monitoring & Error Tracking](#monitoring--error-tracking)
8. [Backup Strategy](#backup-strategy)
9. [Security Checklist](#security-checklist)

## Prerequisites

- Node.js 18+ installed
- MongoDB Atlas account (or MongoDB instance)
- Cloudinary account (for image storage)
- Git repository
- Domain name (optional)

## Backend Deployment

### Option 1: Heroku

1. **Install Heroku CLI**

   ```bash
   npm install -g heroku
   heroku login
   ```

2. **Create Heroku App**

   ```bash
   cd server
   heroku create your-app-name
   ```

3. **Set Environment Variables**

   ```bash
   heroku config:set MONGODB_URI=your_mongodb_uri
   heroku config:set JWT_SECRET=your_jwt_secret
   heroku config:set FRONTEND_URL=https://your-frontend-url.com
   heroku config:set CLOUDINARY_CLOUD_NAME=your_cloud_name
   heroku config:set CLOUDINARY_API_KEY=your_api_key
   heroku config:set CLOUDINARY_API_SECRET=your_api_secret
   ```

4. **Deploy**

   ```bash
   git push heroku main
   ```

5. **Run Migrations**
   ```bash
   heroku run node scripts/migrate.js
   ```

### Option 2: AWS EC2

1. **Launch EC2 Instance**
   - Choose Ubuntu 22.04 LTS
   - Configure security groups (open port 5000)
   - Create key pair

2. **SSH into Instance**

   ```bash
   ssh -i your-key.pem ubuntu@your-ec2-ip
   ```

3. **Install Dependencies**

   ```bash
   sudo apt update
   sudo apt install -y nodejs npm nginx
   ```

4. **Clone Repository**

   ```bash
   git clone your-repo-url
   cd multi-vendor-products/server
   npm install --production
   ```

5. **Setup PM2**

   ```bash
   sudo npm install -g pm2
   pm2 start server.js --name api
   pm2 save
   pm2 startup
   ```

6. **Configure Nginx**

   ```nginx
   server {
       listen 80;
       server_name api.yourdomain.com;

       location / {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

7. **Setup SSL with Let's Encrypt**
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d api.yourdomain.com
   ```

### Option 3: DigitalOcean App Platform

1. **Create App**
   - Go to DigitalOcean App Platform
   - Connect your GitHub repository
   - Select server directory

2. **Configure Environment Variables**
   - Add all required environment variables in the dashboard

3. **Deploy**
   - DigitalOcean will automatically build and deploy

## Frontend Deployment

### Option 1: Vercel

1. **Install Vercel CLI**

   ```bash
   npm install -g vercel
   ```

2. **Deploy**

   ```bash
   cd client
   vercel
   ```

3. **Set Environment Variables**
   - Go to Vercel dashboard
   - Add `VITE_API_URL` environment variable

4. **Custom Domain**
   - Add your domain in Vercel dashboard
   - Update DNS records as instructed

### Option 2: Netlify

1. **Install Netlify CLI**

   ```bash
   npm install -g netlify-cli
   ```

2. **Deploy**

   ```bash
   cd client
   netlify deploy --prod
   ```

3. **Set Environment Variables**
   - Go to Netlify dashboard
   - Site settings > Environment variables
   - Add `VITE_API_URL`

4. **Custom Domain**
   - Domain settings > Add custom domain
   - Update DNS records

### Option 3: AWS S3 + CloudFront

1. **Build Application**

   ```bash
   cd client
   npm run build
   ```

2. **Create S3 Bucket**

   ```bash
   aws s3 mb s3://your-bucket-name
   aws s3 sync dist/ s3://your-bucket-name --delete
   ```

3. **Configure CloudFront**
   - Create CloudFront distribution
   - Set S3 bucket as origin
   - Configure SSL certificate

## Database Setup

### MongoDB Atlas

1. **Create Cluster**
   - Go to MongoDB Atlas
   - Create new cluster (free tier available)

2. **Configure Network Access**
   - Add your server IP or `0.0.0.0/0` for all IPs

3. **Create Database User**
   - Database Access > Add New User
   - Set username and password

4. **Get Connection String**
   - Clusters > Connect > Connect your application
   - Copy connection string
   - Replace `<password>` with your password

5. **Run Migrations**
   ```bash
   node scripts/migrate.js
   ```

## Environment Variables

### Backend (.env)

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRE=30d
FRONTEND_URL=https://your-frontend-url.com
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SENTRY_DSN=your_sentry_dsn
```

### Frontend (.env)

```env
VITE_API_URL=https://api.yourdomain.com/api
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

## CI/CD Pipeline

The project includes GitHub Actions workflow for automated testing and deployment.

### Setup

1. **Enable GitHub Actions**
   - Go to repository settings
   - Enable Actions

2. **Configure Secrets**
   - Settings > Secrets and variables > Actions
   - Add required secrets:
     - `MONGODB_URI`
     - `JWT_SECRET`
     - `VERCEL_TOKEN` (if using Vercel)
     - `NETLIFY_AUTH_TOKEN` (if using Netlify)

3. **Workflow Triggers**
   - Push to `main` branch: Deploys to production
   - Push to `develop` branch: Deploys to staging
   - Pull requests: Runs tests only

## Monitoring & Error Tracking

### Sentry Setup

1. **Create Sentry Account**
   - Go to [sentry.io](https://sentry.io)
   - Create account and project

2. **Install Sentry SDK**

   ```bash
   # Backend
   cd server
   npm install @sentry/node

   # Frontend
   cd client
   npm install @sentry/react
   ```

3. **Configure Backend**

   ```javascript
   // server.js
   const Sentry = require("@sentry/node");

   Sentry.init({
     dsn: process.env.SENTRY_DSN,
     environment: process.env.NODE_ENV,
   });
   ```

4. **Configure Frontend**

   ```javascript
   // main.jsx
   import * as Sentry from "@sentry/react";

   Sentry.init({
     dsn: import.meta.env.VITE_SENTRY_DSN,
     environment: import.meta.env.MODE,
   });
   ```

### Performance Monitoring

- **Google Analytics**: Already configured
- **Application Insights**: Optional Azure integration
- **New Relic**: Optional APM solution

## Backup Strategy

### Database Backups

1. **MongoDB Atlas Automated Backups**
   - Enable in Atlas dashboard
   - Configure backup schedule
   - Set retention period

2. **Manual Backup Script**

   ```bash
   # Create backup
   mongodump --uri="your_mongodb_uri" --out=./backups/$(date +%Y%m%d)

   # Restore backup
   mongorestore --uri="your_mongodb_uri" ./backups/20240101
   ```

### Application Backups

- **Git Repository**: All code in version control
- **Environment Variables**: Store in secure vault (1Password, LastPass)
- **File Uploads**: Cloudinary handles backups automatically

## Security Checklist

- [ ] Use HTTPS for all connections
- [ ] Set secure JWT secret (min 32 characters)
- [ ] Enable MongoDB authentication
- [ ] Configure CORS properly
- [ ] Set secure HTTP headers
- [ ] Enable rate limiting
- [ ] Regular security updates
- [ ] Use environment variables for secrets
- [ ] Enable MongoDB network access restrictions
- [ ] Set up firewall rules
- [ ] Regular security audits
- [ ] Enable 2FA for all accounts
- [ ] Use strong passwords
- [ ] Regular backup verification

## Post-Deployment

1. **Verify Deployment**
   - Check health endpoint: `https://api.yourdomain.com/health`
   - Test API endpoints
   - Verify frontend loads correctly

2. **Monitor Logs**

   ```bash
   # Heroku
   heroku logs --tail

   # PM2
   pm2 logs

   # Docker
   docker logs container-name
   ```

3. **Performance Testing**
   - Run load tests
   - Monitor response times
   - Check database performance

4. **Update Documentation**
   - Update API documentation
   - Update README with production URLs

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check MongoDB URI
   - Verify network access
   - Check firewall rules

2. **Environment Variables Not Loading**
   - Verify .env file exists
   - Check variable names
   - Restart application

3. **Build Failures**
   - Check Node.js version
   - Verify dependencies
   - Check build logs

4. **CORS Errors**
   - Verify FRONTEND_URL in backend
   - Check CORS configuration
   - Verify request headers

## Support

For deployment issues, please:

1. Check logs
2. Review error messages
3. Consult documentation
4. Open an issue on GitHub
