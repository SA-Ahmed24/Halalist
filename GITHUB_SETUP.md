# GitHub Setup Guide

Your repository is now ready to be pushed to GitHub! Follow these steps:

## Step 1: Create a GitHub Repository

1. Go to [GitHub.com](https://github.com) and sign in
2. Click the **"+"** icon in the top right corner
3. Select **"New repository"**
4. Fill in the details:
   - **Repository name**: `Halalist` (or your preferred name)
   - **Description**: "AI-powered halal restaurant discovery mobile app"
   - **Visibility**: Choose **Private** (recommended) or **Public**
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
5. Click **"Create repository"**

## Step 2: Connect and Push to GitHub

After creating the repository, GitHub will show you commands. Use these commands in your terminal:

```bash
cd /Users/abd/Desktop/Halalist

# Add the remote repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/Halalist.git
#or
git remote set-url origin https://PASTE_YOUR_TOKEN_HERE@github.com/SA-Ahmed24/Halalist.git

# Rename branch to main (if needed)
git branch -M main

# Push your code to GitHub
git push -u origin main
```

**Note**: If you're using SSH instead of HTTPS, the URL will be:
```bash
git remote add origin git@github.com:YOUR_USERNAME/Halalist.git
```

## Step 3: Authentication

If prompted for credentials:
- **Username**: Your GitHub username
- **Password**: Use a **Personal Access Token** (not your GitHub password)
  - Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
  - Generate a new token with `repo` permissions
  - Use this token as your password

## Step 4: Verify

After pushing, refresh your GitHub repository page. You should see all your files!

## Future Updates

To push future changes:

```bash
git add .
git commit -m "Your commit message"
git push
```

## What's Included

✅ All backend code (Django)
✅ All frontend code (React Native/Expo)
✅ Documentation files
✅ Configuration files
✅ .gitignore files (properly configured)

## What's Excluded (by .gitignore)

❌ `node_modules/` - Dependencies (install with `npm install`)
❌ `venv/` - Python virtual environment (create with `python -m venv venv`)
❌ `__pycache__/` - Python cache files
❌ `.expo/` - Expo build files
❌ `db.sqlite3` - Local database (will be recreated)
❌ `.env` files - Environment variables (create your own)
❌ `.DS_Store` - macOS system files

## Important Notes

1. **Environment Variables**: Create a `.env` file in the `backend/` directory with:
   ```
   SECRET_KEY=your-secret-key-here
   DEBUG=True
   ALLOWED_HOSTS=*
   ```

2. **Database**: The SQLite database (`db.sqlite3`) is excluded. You'll need to run migrations again:
   ```bash
   cd backend
   python manage.py migrate
   python manage.py seed_restaurants
   ```

3. **Dependencies**: After cloning, install dependencies:
   ```bash
   # Backend
   pip install -r requirements.txt
   
   # Frontend
   cd halalist-mobile
   npm install
   ```

## Repository Structure

Your repository includes:
- Complete Django backend with all apps
- Complete React Native frontend
- Comprehensive documentation
- Setup guides and testing documentation
- Business plan and research documents

Happy coding! 🚀

