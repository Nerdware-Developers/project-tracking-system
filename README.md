# Project Management System

A complete full-stack project management platform with authentication, role-based access control, task management, Kanban boards, calendar views, real-time updates, and team collaboration features.

## 🚀 Features

### Core Features
- ✅ User authentication with JWT
- ✅ Role-based access control (Admin, Manager, Team Member)
- ✅ Project creation and management
- ✅ Task management with priorities and deadlines
- ✅ Kanban board with drag-and-drop
- ✅ Calendar view for tasks
- ✅ Project timeline (Gantt-style)
- ✅ Team collaboration and comments
- ✅ File uploads for tasks/projects
- ✅ Real-time notifications
- ✅ Activity logging
- ✅ Dashboard with analytics and charts

### Technology Stack

**Backend:**
- Node.js with Express.js
- MySQL/PostgreSQL database
- JWT authentication
- Socket.IO for real-time features
- Multer for file uploads

**Frontend:**
- React 18 with Vite
- React Router for navigation
- TailwindCSS for styling
- Recharts for data visualization
- React DnD for drag-and-drop
- Socket.IO Client for real-time updates
- date-fns for date manipulation

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v18 or higher)
- npm or yarn
- MySQL (v8.0 or higher) or PostgreSQL (v12 or higher)
- Git

## 🛠️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd "Project Tracking"
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env
```

Edit the `.env` file with your database credentials:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=project_management
DB_PORT=3306
UPLOAD_DIR=./uploads
FRONTEND_URL=http://localhost:5173
```

### 3. Database Setup

Create the database:

```sql
CREATE DATABASE project_management;
```

Run migrations to create tables:

```bash
npm run migrate
```

Seed the database with sample data:

```bash
npm run seed
```

This will create:
- Admin user: `admin@example.com` / `password123`
- Manager user: `manager@example.com` / `password123`
- Team Member: `member@example.com` / `password123`

### 4. Start Backend Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The backend server will run on `http://localhost:5000`

### 5. Frontend Setup

Open a new terminal:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install
```

### 6. Start Frontend Development Server

```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## 📁 Project Structure

```
Project Tracking/
├── backend/
│   ├── config/
│   │   └── database.js          # Database configuration
│   ├── middleware/
│   │   ├── auth.js              # Authentication middleware
│   │   └── upload.js            # File upload middleware
│   ├── routes/
│   │   ├── auth.js              # Authentication routes
│   │   ├── users.js             # User management routes
│   │   ├── projects.js          # Project routes
│   │   ├── tasks.js             # Task routes
│   │   ├── comments.js          # Comment routes
│   │   ├── notifications.js     # Notification routes
│   │   └── activities.js         # Activity log routes
│   ├── socket/
│   │   └── socket.js            # WebSocket configuration
│   ├── scripts/
│   │   ├── migrate.js           # Database migration script
│   │   └── seed.js              # Database seeding script
│   ├── uploads/                 # File uploads directory
│   ├── server.js                # Express server entry point
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx       # Main layout component
│   │   │   ├── KanbanBoard.jsx  # Kanban board component
│   │   │   └── Timeline.jsx     # Timeline component
│   │   ├── contexts/
│   │   │   ├── AuthContext.jsx  # Authentication context
│   │   │   └── SocketContext.jsx # WebSocket context
│   │   ├── pages/
│   │   │   ├── Login.jsx        # Login page
│   │   │   ├── Register.jsx     # Registration page
│   │   │   ├── Dashboard.jsx    # Dashboard page
│   │   │   ├── Projects.jsx     # Projects list page
│   │   │   ├── ProjectDetail.jsx # Project detail page
│   │   │   ├── Tasks.jsx        # Tasks list page
│   │   │   ├── TaskDetail.jsx   # Task detail page
│   │   │   └── Calendar.jsx     # Calendar view page
│   │   ├── services/
│   │   │   └── api.js           # API service configuration
│   │   ├── App.jsx              # Main app component
│   │   ├── main.jsx             # React entry point
│   │   └── index.css            # Global styles
│   ├── index.html
│   └── package.json
│
└── README.md
```

## 🔐 Authentication & Roles

### User Roles

1. **Admin**
   - Full system access
   - Can manage all users, projects, and tasks
   - Can delete any resource

2. **Manager**
   - Can create and manage projects
   - Can assign tasks to team members
   - Can view all projects and tasks

3. **Team Member**
   - Can view assigned projects and tasks
   - Can update task status
   - Can add comments and attachments

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (admin only)

### Projects
- `GET /api/projects` - Get all projects
- `GET /api/projects/:id` - Get project by ID
- `POST /api/projects` - Create project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Tasks
- `GET /api/tasks` - Get all tasks (with filters)
- `GET /api/tasks/:id` - Get task by ID
- `POST /api/tasks` - Create task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Comments
- `GET /api/comments/task/:taskId` - Get comments for task
- `POST /api/comments` - Create comment
- `PUT /api/comments/:id` - Update comment
- `DELETE /api/comments/:id` - Delete comment

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification

### Activities
- `GET /api/activities` - Get activity logs

## 🔄 Real-time Features

The application uses WebSocket (Socket.IO) for real-time updates:

- **Task Status Updates**: When a task status changes, all users viewing the project see the update instantly
- **New Comments**: Comments appear in real-time for all project members
- **Notifications**: Real-time notifications for task assignments, comments, and deadlines

## 📦 Building for Production

### Backend

```bash
cd backend
npm install --production
```

Set `NODE_ENV=production` in your `.env` file.

### Frontend

```bash
cd frontend
npm run build
```

The built files will be in the `dist/` directory.

## 🚀 Deployment

### Backend Deployment (Recommended: Heroku, Railway, or DigitalOcean)

1. **Set Environment Variables:**
   - `NODE_ENV=production`
   - `JWT_SECRET` (use a strong random string)
   - Database connection variables
   - `FRONTEND_URL` (your frontend URL)

2. **Database:**
   - Use a managed database service (AWS RDS, PlanetScale, or similar)
   - Update connection string in `.env`

3. **File Storage:**
   - For production, consider using cloud storage (AWS S3, Cloudinary)
   - Update upload middleware to use cloud storage

### Frontend Deployment (Recommended: Vercel, Netlify, or AWS Amplify)

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Configure Environment:**
   - Update API base URL to point to your backend
   - Set up CORS on backend to allow frontend domain

3. **Deploy:**
   - Upload `dist/` folder to your hosting service
   - Or use Vercel/Netlify CLI for automatic deployments

### Docker Deployment (Optional)

Create a `docker-compose.yml`:

```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DB_HOST=db
    depends_on:
      - db
  
  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
  
  db:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=password
      - MYSQL_DATABASE=project_management
    volumes:
      - db_data:/var/lib/mysql

volumes:
  db_data:
```

## 🔧 Configuration

### Database Options

The system supports both MySQL and PostgreSQL. Update the database configuration in `backend/config/database.js` if needed.

### File Upload Limits

Default file size limit is 10MB. To change:
- Edit `backend/middleware/upload.js`
- Modify the `limits.fileSize` value

### JWT Configuration

- Token expiration: Set in `.env` as `JWT_EXPIRES_IN`
- Secret key: Must be strong and unique in production

## 🐛 Troubleshooting

### Database Connection Issues
- Verify database credentials in `.env`
- Ensure database server is running
- Check firewall settings

### CORS Errors
- Update `FRONTEND_URL` in backend `.env`
- Verify CORS settings in `server.js`

### File Upload Issues
- Ensure `uploads/` directory exists and is writable
- Check file size limits
- Verify file types are allowed

## 📝 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on the repository.

---

**Built with ❤️ using React, Node.js, and Express**

