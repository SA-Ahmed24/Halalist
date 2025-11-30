# IP Address Guide for Mobile Testing

## Why Do We Need an IP Address?

When testing on a **physical phone**, your phone can't use `localhost` to connect to your computer. Here's why:

- `localhost` on your phone = the phone itself
- `localhost` on your computer = the computer itself
- They're different devices, so they need to communicate over the network

**Solution:** Use your computer's IP address so your phone can find it on the WiFi network.

## How to Find Your IP Address

### On macOS/Linux:
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -1
```

### On Windows:
```bash
ipconfig | findstr IPv4
```

### Quick Method:
1. Open System Settings → Network
2. Click on your WiFi connection
3. Look for "IP Address" (usually something like `192.168.x.x` or `10.x.x.x`)

## How to Update the IP Address

1. Find your current IP (use command above)
2. Open `halalist-mobile/utils/constants.ts`
3. Update line 10:
   ```typescript
   const YOUR_IP_ADDRESS = 'YOUR_NEW_IP_HERE';
   ```
4. Reload the app in Expo Go

## Important Notes

⚠️ **IP addresses can change when:**
- You disconnect and reconnect to WiFi
- Your router assigns a new IP (DHCP)
- You switch WiFi networks

✅ **Solution:** If connection fails, just check your IP again and update it!

## Starting the Backend Server

**IMPORTANT:** The server must be started with `0.0.0.0` to be accessible from other devices:

```bash
cd backend
source ../venv/bin/activate
python manage.py runserver 0.0.0.0:8000
```

NOT just `python manage.py runserver` (that only works for localhost)

## Testing Connection

From your phone's browser, try:
```
http://YOUR_IP_ADDRESS:8000/admin/
```

If you see the Django admin login page, the connection works!

## Current IP Address

Your current IP: **10.24.140.20**

Update this in `halalist-mobile/utils/constants.ts` if it changes.

