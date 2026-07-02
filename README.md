<div align="center">

<br/>

```
██████╗ ██╗   ██╗██╗     ███████╗███████╗
██╔══██╗██║   ██║██║     ██╔════╝██╔════╝
██████╔╝██║   ██║██║     ███████╗█████╗  
██╔═══╝ ██║   ██║██║     ╚════██║██╔══╝  
██║     ╚██████╔╝███████╗███████║███████╗
╚═╝      ╚═════╝ ╚══════╝╚══════╝╚══════╝
```

### **Real-time messaging. Microservice architecture. Instant everywhere.**

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-15.x-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.x-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Redis](https://img.shields.io/badge/Redis-7.x-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io)
[![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3.x-FF6600?style=for-the-badge&logo=rabbitmq&logoColor=white)](https://rabbitmq.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)

<br/>

> **Pulse** is a production-grade, real-time chat platform engineered with a **4-microservice architecture**, built for developers who refuse to settle for ordinary.

<br/>

</div>

---

## ⚡ What Makes Pulse Different

Most chat apps are monoliths pretending to be scalable. **Pulse is built differently** — every concern is isolated, every service is independently deployable, and the whole system talks through an async message bus.

```mermaid
graph TD
    classDef client fill:#3178C6,stroke:#fff,stroke-width:2px,color:#fff;
    classDef svc fill:#47A248,stroke:#fff,stroke-width:2px,color:#fff;
    classDef db fill:#DC382D,stroke:#fff,stroke-width:2px,color:#fff;
    classDef broker fill:#FF6600,stroke:#fff,stroke-width:2px,color:#fff;
    
    Client["Client App (Next.js 15)"]:::client
    
    subgraph Services ["Microservices Layer"]
        UserService["User Service (:5000)"]:::svc
        ChatService["Chat Service (:5002)"]:::svc
        MailService["Mail Service (:5001)"]:::svc
    end
    
    subgraph Data ["Databases & Cache"]
        MongoDB[("MongoDB (Port 27017)")]:::db
        Redis[("Redis (Port 6379)")]:::db
    end
    
    subgraph Brokers ["Message Brokers & External CDNs"]
        RabbitMQ{{"RabbitMQ (Port 5672)"}}:::broker
        Cloudinary["Cloudinary CDN"]:::broker
    end

    Client -- "HTTP (Auth, Profile)" --> UserService
    Client -- "HTTP & WebSockets (Socket.IO)" --> ChatService
    
    UserService -- "Read/Write User Data" --> MongoDB
    UserService -- "Cache OTP & Rate Limits" --> Redis
    UserService -- "Publish 'send-otp'" --> RabbitMQ
    
    ChatService -- "Read/Write Chats & Messages" --> MongoDB
    ChatService -- "Fetch User Profile (HTTP)" --> UserService
    ChatService -- "Upload Image Media" --> Cloudinary
    
    RabbitMQ -- "Consume OTP Jobs" --> MailService
    MailService -- "Send SMTP Emails" --> SMTP[Gmail SMTP Server]
    SMTP -- "Deliver Email" --> UserInbox["User's Email Inbox"]
```


---

## 🏗️ Architecture Deep Dive

### Service Breakdown

| Service | Port | Responsibility | Database |
|---------|------|----------------|----------|
| **Frontend** | `3000` | Next.js 15 App — UI, routing, socket connection | — |
| **User Service** | `5000` | Authentication, OTP generation, JWT issuance, user registry | MongoDB + Redis |
| **Chat Service** | `5002` | Messages, conversations, image uploads, Socket.IO gateway | MongoDB + Cloudinary |
| **Mail Service** | `5001` | RabbitMQ consumer, SMTP delivery of OTP emails | — |

### Data Flow: Authentication

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as Next.js Client
    participant UserService as User Service
    participant Redis as Redis Cache
    participant RabbitMQ as RabbitMQ Queue
    participant MailService as Mail Service
    actor Gmail as SMTP Server

    User->>Frontend: Enter email on Login page
    Frontend->>UserService: POST /api/v1/user/login { email }
    
    critical Check Rate Limit & Generate OTP
        UserService->>Redis: Check/Set "otp:ratelimit:email" (TTL: 60s)
        UserService->>Redis: Store OTP "otp:email" (TTL: 300s)
        UserService->>RabbitMQ: Publish job to "send-otp" queue
    end
    
    UserService-->>Frontend: Return 200 OK (OTP Sent)
    
    par Async Processing of Mail Job
        RabbitMQ->>MailService: Deliver "send-otp" message
        MailService->>Gmail: Nodemailer sends SMTP request
        Gmail->>User: Delivers OTP email to inbox
    end
    
    User->>Frontend: Enter 6-digit OTP
    Frontend->>UserService: POST /api/v1/user/verify { email, otp }
    
    UserService->>Redis: Retrieve and delete "otp:email"
    
    alt OTP is Correct & Valid
        UserService->>UserService: Find or Create User in MongoDB
        UserService->>UserService: Generate JWT Token (15 days)
        UserService-->>Frontend: Return 200 OK with User data & JWT
        Frontend->>Frontend: Store token, establish Socket connection
        Frontend->>User: Redirect to Chat workspace
    else OTP is Invalid or Expired
        UserService-->>Frontend: Return 400 Bad Request
        Frontend->>User: Show invalid/expired code error
    end
```

### Data Flow: Real-time Messaging

```mermaid
sequenceDiagram
    autonumber
    actor UserA as Sender (User A)
    participant FrontendA as Frontend A
    participant ChatService as Chat Service
    participant Cloudinary as Cloudinary CDN
    participant MongoDB as MongoDB Database
    participant SocketIO as Socket.IO Server
    participant FrontendB as Frontend B
    actor UserB as Receiver (User B)

    UserA->>FrontendA: Send message (optional image attachment)
    
    alt Image File Attached
        FrontendA->>ChatService: POST /api/v1/chat/message (FormData)
        ChatService->>Cloudinary: Upload raw media file
        Cloudinary-->>ChatService: Return secure URL & public ID
    else Text Only
        FrontendA->>ChatService: POST /api/v1/chat/message (JSON)
    end
    
    Note over ChatService, SocketIO: Determine if Receiver is currently active in the same Chat Room
    
    alt Receiver is in Chat Room
        ChatService->>MongoDB: Save Message (seen: true, seenAt: Now)
    else Receiver is Offline/Elsewhere
        ChatService->>MongoDB: Save Message (seen: false)
    end
    
    ChatService->>MongoDB: Update Chat (latestMessage, updatedAt)
    
    par Socket Events Broadcast
        ChatService->>SocketIO: Broadcast "newMessage" to Chat Room
        SocketIO-->>FrontendA: Event: "newMessage" (Render Sent status)
        SocketIO-->>FrontendB: Event: "newMessage" (Render Message / Play notification)
    end
    
    opt Receiver is Active in Chat Room
        ChatService->>SocketIO: Emit "messagesSeen" to Sender (User A)
        SocketIO-->>FrontendA: Event: "messagesSeen" (Render blue double-check mark)
    end
```

---

## ✨ Feature Showcase

### 🔐 Passwordless Auth
No passwords. Ever. Enter your email → get a 6-digit OTP → verify → you're in. JWTs are signed and stored in cookies for 15 days. OTPs live in Redis with TTL.

### ⚡ Real-Time Everything
- **Messages** delivered via Socket.IO rooms — no polling
- **Typing indicators** with automatic stop-typing detection
- **Online/offline** presence tracked per socket connection
- **Read receipts** with `seen` timestamps per message

### 🖼️ Rich Media
Images upload directly to **Cloudinary CDN** — optimized, fast, globally cached. Preview before sending, remove with one click.

### 🏢 Microservices
Four independent services, each with its own `package.json`, `tsconfig.json`, and `.env`. Kill and restart any one service without touching the others. Scale horizontally. Ship independently.

---

## 🛠️ Tech Stack

### Frontend
| Tech | Role |
|------|------|
| **Next.js 15** | App Router, SSR, optimized builds |
| **React 19** | Component model, hooks |
| **TypeScript** | End-to-end type safety |
| **Tailwind CSS v4** | Utility-first styling with JIT |
| **Socket.IO Client** | Real-time WebSocket connection |
| **Axios** | HTTP client with interceptors |
| **Lucide React** | Crisp, consistent icon library |
| **Plus Jakarta Sans** | Premium Google Font |

### Backend
| Tech | Role |
|------|------|
| **Node.js + Express** | REST API servers |
| **TypeScript** | Strongly typed services |
| **Socket.IO** | WebSocket gateway |
| **Mongoose** | MongoDB ODM |
| **Nodemailer** | SMTP email transport |
| **amqplib** | RabbitMQ messaging client |
| **ioredis** | Redis client for OTP + sessions |
| **jsonwebtoken** | JWT auth tokens |
| **dotenv** | Environment config |

### Infrastructure
| Tech | Role |
|------|------|
| **MongoDB** | Primary data store |
| **Redis** | OTP cache + session data |
| **RabbitMQ** | Async message queue (mail delivery) |
| **Cloudinary** | Image hosting + CDN |
| **Docker Compose** | One-command infra spin-up |

---

## 🚀 Getting Started

### Prerequisites

```bash
node >= 20
npm >= 9
Docker Desktop (running)
```

### 1. Clone the Repo

```bash
git clone https://github.com/geettalati/PULSE.git
cd PULSE
```

### 2. Configure Environment Variables

Each service needs a `.env` file. Templates below:

#### `backend/user/.env`
```env
PORT=5000
MONGO_URL=mongodb://localhost:27017/pulse-users
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_jwt_secret_here
Rabbitmq_Host=localhost
Rabbitmq_Username=guest
Rabbitmq_Password=guest
```

#### `backend/chat/.env`
```env
PORT=5002
MONGO_URL=mongodb://localhost:27017/pulse-chat
JWT_SECRET=your_jwt_secret_here
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

#### `backend/mail/.env`
```env
PORT=5001
USER=your_gmail@gmail.com
PASSWORD=your_16_char_google_app_password
```

> **Note:** `PASSWORD` must be a [Google App Password](https://myaccount.google.com/apppasswords), not your regular Gmail password. Enable 2-Step Verification first.

#### `frontend/.env.local`
```env
NEXT_PUBLIC_USER_SERVICE=http://localhost:5000
NEXT_PUBLIC_CHAT_SERVICE=http://localhost:5002
```

### 3. Start Infrastructure

```bash
# Starts MongoDB, Redis, and RabbitMQ in Docker
docker compose up -d
```

Verify everything is running:
```bash
docker compose ps
```

### 4. Install Dependencies

```bash
# From root — installs all 4 services at once (npm workspaces)
npm install
```

### 5. Run the App

```bash
# Starts all 4 services concurrently with hot-reload
npm run dev
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| User API | http://localhost:5000 |
| Chat API | http://localhost:5002 |
| Mail Service | http://localhost:5001 |
| RabbitMQ Dashboard | http://localhost:15672 (guest/guest) |

---

## 📁 Project Structure

```
PULSE/
├── 📦 package.json              # Root monorepo workspace config
├── 🐳 docker-compose.yml        # MongoDB + Redis + RabbitMQ
├── 🚫 .gitignore
│
├── 🌐 frontend/                 # Next.js 15 App
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx       # Root layout + providers
│   │   │   ├── globals.css      # Design system + fonts
│   │   │   ├── chat/page.tsx    # Main chat view
│   │   │   ├── login/page.tsx   # Email entry
│   │   │   ├── verify/page.tsx  # OTP verification
│   │   │   └── profile/         # User profile management
│   │   ├── components/
│   │   │   ├── ChatSidebar.tsx  # Contact list + new chat
│   │   │   ├── ChatHeader.tsx   # User info + online status
│   │   │   ├── ChatMessages.tsx # Message thread + read receipts
│   │   │   ├── MessageInput.tsx # Compose bar + image upload
│   │   │   ├── VerifyOtp.tsx    # OTP digit inputs
│   │   │   └── Loading.tsx      # Full-screen loader
│   │   └── context/
│   │       ├── AppContext.tsx   # Global auth + data state
│   │       └── SocketContext.tsx # Socket.IO connection
│   └── tsconfig.json
│
├── 🔧 backend/
│   ├── user/                    # Auth microservice (:5000)
│   │   └── src/
│   │       ├── index.ts
│   │       ├── controllers/     # Login, verify, profile handlers
│   │       ├── models/          # User schema
│   │       ├── routes/          # Express routes
│   │       └── config/          # DB, Redis, RabbitMQ setup
│   │
│   ├── chat/                    # Messaging microservice (:5002)
│   │   └── src/
│   │       ├── index.ts
│   │       ├── controllers/     # Message + chat handlers
│   │       ├── models/          # Message, Chat schemas
│   │       ├── routes/
│   │       └── socket/          # Socket.IO event handlers
│   │
│   └── mail/                    # Email microservice (:5001)
│       └── src/
│           ├── index.ts
│           └── consumer.ts      # RabbitMQ consumer + SMTP sender
```

---

## 🔄 Daily Development Workflow

```bash
# 1. Start the databases (only once per day)
docker compose up -d

# 2. Run the full stack with hot-reload
npm run dev

# 3. Code freely — changes auto-reload the affected service

# 4. When done, stop the app (Ctrl+C)
#    Optionally stop Docker too to free resources:
docker compose down
```

---

## 🌟 Key Design Decisions

**Why microservices?**  
Each service has a single responsibility. The mail service never needs to know about message schemas. The chat service never touches auth logic. They only share a RabbitMQ bus. This keeps each codebase small, testable, and independently deployable.

**Why Redis for OTP?**  
OTPs are inherently ephemeral — they should expire and never be queried across services. Redis TTL is the perfect fit. No extra schema, no migration, no mess.

**Why RabbitMQ for email?**  
Sending SMTP email is slow (300–800ms). If the User Service called the Mail Service directly, every login would feel sluggish. By publishing to a queue, the login API returns instantly while the mail sends async in the background.

**Why Cloudinary?**  
No S3 config overhead. Free tier handles development. Images are optimized, CDN-cached and come back as URLs — no binary blobs polluting the database.

---

## 👤 Author

**Geet Talati**  
Crafted with 💜 and clean architecture

[![GitHub](https://img.shields.io/badge/GitHub-geettalati-181717?style=for-the-badge&logo=github)](https://github.com/geettalati)

---

<div align="center">

**If you found this useful, drop a ⭐ — it means the world.**

<br/>

*Built with microservices. Styled with intention. Shipped with love.*

</div>
