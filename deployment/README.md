# GlowRush Deployment Guide

This directory contains all the necessary configuration files and scripts for deploying GlowRush in various environments.

## 🚀 Quick Start

### Local Development
```bash
# Run setup script
npm run setup

# Start all services
npm run dev
```

### Docker Deployment
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📁 Directory Structure

```
deployment/
├── docker-compose.yml          # Multi-service Docker setup
├── nginx/
│   └── nginx.conf             # Reverse proxy configuration
├── monitoring/
│   ├── prometheus.yml         # Metrics collection
│   └── grafana/              # Dashboard configuration
├── ssl/                      # SSL certificates (create these)
└── scripts/                  # Deployment automation
```

## 🐳 Docker Services

### Core Services
- **frontend**: React application (port 3000)
- **backend**: Node.js API server (port 5000)
- **ai-service**: Python AI model service (port 8000)

### Infrastructure Services
- **nginx**: Reverse proxy and load balancer (ports 80, 443)
- **redis**: Session storage and caching (port 6379)
- **mongodb**: Game data persistence (port 27017)

### Monitoring Services
- **prometheus**: Metrics collection (port 9090)
- **grafana**: Visualization dashboard (port 3001)

## 🔧 Configuration

### Environment Variables

Create `.env` files in each service directory:

#### Backend (.env)
```env
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://yourdomain.com
AI_SERVICE_URL=http://ai-service:8000
REDIS_URL=redis://redis:6379
DATABASE_URL=mongodb://mongodb:27017/glowrush
JWT_SECRET=your_jwt_secret_here
```

#### Frontend (.env)
```env
REACT_APP_API_URL=https://yourdomain.com/api
REACT_APP_WS_URL=wss://yourdomain.com
```

### SSL Configuration

For HTTPS deployment, place your SSL certificates in `deployment/ssl/`:
```
ssl/
├── cert.pem    # SSL certificate
└── key.pem     # Private key
```

## 🌐 Production Deployment

### Prerequisites
- Docker and Docker Compose
- Domain name with DNS configured
- SSL certificates (Let's Encrypt recommended)

### Steps

1. **Clone and Setup**
   ```bash
   git clone <repository>
   cd GlowRush
   ./scripts/setup.sh
   ```

2. **Configure Environment**
   ```bash
   # Copy and edit environment files
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   
   # Edit with your production values
   nano backend/.env
   nano frontend/.env
   ```

3. **SSL Certificates**
   ```bash
   # Using Let's Encrypt (recommended)
   certbot certonly --standalone -d yourdomain.com
   
   # Copy certificates
   cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem deployment/ssl/cert.pem
   cp /etc/letsencrypt/live/yourdomain.com/privkey.pem deployment/ssl/key.pem
   ```

4. **Deploy**
   ```bash
   cd deployment
   docker-compose up -d
   ```

5. **Verify Deployment**
   ```bash
   # Check service status
   docker-compose ps
   
   # View logs
   docker-compose logs -f
   
   # Test endpoints
   curl https://yourdomain.com/health
   ```

## 📊 Monitoring

### Prometheus Metrics
- Application performance metrics
- System resource usage
- Custom game metrics

Access: `http://yourdomain.com:9090`

### Grafana Dashboards
- Real-time game statistics
- Server performance monitoring
- User activity analytics

Access: `http://yourdomain.com:3001`
Default login: admin / glowrush_admin

## 🔒 Security

### Network Security
- All services run in isolated Docker network
- Only necessary ports exposed
- Rate limiting configured in Nginx

### Application Security
- CORS properly configured
- Security headers set
- Input validation and sanitization
- Session management with Redis

### Database Security
- MongoDB with authentication
- Connection encryption
- Regular backups recommended

## 🚀 Scaling

### Horizontal Scaling
```yaml
# Scale specific services
docker-compose up -d --scale backend=3 --scale ai-service=2
```

### Load Balancing
Nginx is configured to load balance between multiple backend instances.

### Database Scaling
- MongoDB replica sets for high availability
- Redis Cluster for distributed caching

## 🔧 Maintenance

### Updates
```bash
# Pull latest images
docker-compose pull

# Restart services
docker-compose up -d
```

### Backups
```bash
# Database backup
docker exec mongodb mongodump --out /backup

# Redis backup
docker exec redis redis-cli BGSAVE
```

### Logs
```bash
# View all logs
docker-compose logs

# Service-specific logs
docker-compose logs backend
docker-compose logs ai-service

# Follow logs
docker-compose logs -f --tail=100
```

## 🐛 Troubleshooting

### Common Issues

1. **Services won't start**
   ```bash
   # Check Docker daemon
   docker info
   
   # Check port conflicts
   netstat -tulpn | grep :80
   ```

2. **AI service fails**
   ```bash
   # Check GPU availability (if using)
   nvidia-smi
   
   # Check Python dependencies
   docker-compose exec ai-service pip list
   ```

3. **WebSocket connection issues**
   ```bash
   # Check Nginx WebSocket config
   docker-compose exec nginx nginx -t
   
   # Test WebSocket endpoint
   wscat -c ws://localhost/socket.io/
   ```

### Performance Optimization

1. **Enable GPU acceleration** (if available)
   ```yaml
   ai-service:
     deploy:
       resources:
         reservations:
           devices:
             - driver: nvidia
               count: 1
               capabilities: [gpu]
   ```

2. **Optimize Redis memory**
   ```bash
   # Add to redis service
   command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
   ```

3. **Database indexing**
   ```javascript
   // Add indexes for better performance
   db.games.createIndex({ "roomCode": 1 })
   db.players.createIndex({ "playerId": 1 })
   ```

## 📞 Support

For deployment issues:
1. Check the logs: `docker-compose logs`
2. Verify configuration files
3. Check network connectivity
4. Review security settings

For development setup, see the main README.md file.
