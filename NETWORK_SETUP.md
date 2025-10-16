# 🌐 GlowRush Network Setup Guide

## 🎯 Problem Solved
- ✅ Room code loading issue fixed
- ✅ Network access configured for multiplayer gaming
- ✅ CORS and firewall settings updated

## 🔗 Access URLs

### For You (Host)
- **Game**: http://localhost:3000
- **Game (Network)**: http://192.168.1.48:3000
- **Backend API**: http://localhost:5000 or http://192.168.1.48:5000
- **AI Service**: http://localhost:8000 or http://192.168.1.48:8000

### For Your Friend (Same Network)
- **Game**: http://192.168.1.48:3000

## 🚀 Quick Start Instructions

### 1. Start the Servers
```cmd
npm run dev
```

### 2. Share with Friend
Send your friend this URL: **http://192.168.1.48:3000**

### 3. Create/Join Game
1. You create a room and get a 6-digit code
2. Share the room code with your friend
3. Your friend visits the URL and enters the code
4. Start playing!

## 🔧 What Was Fixed

### Frontend Changes
- ✅ Added room code event listeners (`roomCreated`, `roomJoined`)
- ✅ Dynamic socket URL based on hostname
- ✅ React dev server configured to accept external connections

### Backend Changes
- ✅ CORS updated to allow network IP (192.168.1.48)
- ✅ Server listening on all interfaces (0.0.0.0)
- ✅ Socket.IO configured for network access

## 🛠 Troubleshooting

### If Friend Can't Connect
1. **Check Windows Firewall**:
   - Go to Windows Security > Firewall & network protection
   - Allow Node.js through firewall
   - Or temporarily disable firewall for testing

2. **Check Router Settings**:
   - Ensure devices are on same WiFi network
   - Check if router blocks device-to-device communication

3. **Verify IP Address**:
   ```cmd
   ipconfig
   ```
   Look for your current IP address (might change if router restarts)

### If Room Code Still Shows "LOADING"
1. Check browser console for errors (F12)
2. Verify backend server is running on port 5000
3. Check network connectivity between frontend and backend

## 🌍 For Internet Access (Advanced)

If you want friends from different networks to join:

### Option 1: ngrok (Recommended)
```cmd
# Install ngrok
npm install -g ngrok

# Expose frontend
ngrok http 3000

# Share the ngrok URL with friends
```

### Option 2: Router Port Forwarding
1. Access router admin panel (usually 192.168.1.1)
2. Forward ports 3000 and 5000 to your computer
3. Share your public IP address

## 📱 Mobile Access
The game works on mobile browsers too! Just share the same URL:
- **http://192.168.1.48:3000**

## 🎮 Game Features Ready
- ✅ Real-time multiplayer drawing
- ✅ AI-powered drawing evaluation  
- ✅ Cyberpunk neon interface
- ✅ Room-based gameplay
- ✅ Cross-platform compatibility

## 🔥 Performance Tips
- Use Chrome or Firefox for best performance
- Ensure stable WiFi connection
- Close unnecessary browser tabs
- For best AI performance, keep drawings clear and simple

---
**Ready to GlowRush! 🎨⚡**
