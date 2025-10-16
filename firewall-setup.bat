@echo off
echo Setting up Windows Firewall rules for GlowRush...

REM Add firewall rules for Node.js ports
netsh advfirewall firewall add rule name="GlowRush Frontend" dir=in action=allow protocol=TCP localport=3000
netsh advfirewall firewall add rule name="GlowRush Backend" dir=in action=allow protocol=TCP localport=5000
netsh advfirewall firewall add rule name="GlowRush AI Service" dir=in action=allow protocol=TCP localport=8000

echo Firewall rules added successfully!
echo Your friends should now be able to connect to:
echo http://192.168.1.48:3000
pause
