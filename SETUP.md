# Quick Setup Guide

## Step-by-Step Setup

### 1. Database Setup

First, create your MySQL database:

```sql
CREATE DATABASE project_management;
```

### 2. Backend Configuration

```bash
cd backend
npm install
```

Create `.env` file in the `backend` directory:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=change-this-to-a-random-secret-key-in-production
JWT_EXPIRES_IN=7d
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=project_management
DB_PORT=3306
UPLOAD_DIR=./uploads
FRONTEND_URL=http://localhost:5173
```

### 3. Initialize Database

```bash
# Create tables
npm run migrate

# Add sample data
npm run seed
```

### 4. Start Backend

```bash
npm run dev
```

Backend will run on `http://localhost:5000`

### 5. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend will run on `http://localhost:5173`

### 6. Login

Use these credentials (created by seed script):
- **Admin**: admin@example.com / password123
- **Manager**: manager@example.com / password123
- **Member**: member@example.com / password123

## Troubleshooting

### Port Already in Use
- Change `PORT` in backend `.env`
- Update `FRONTEND_URL` accordingly

### Database Connection Error
- Verify MySQL is running
- Check credentials in `.env`
- Ensure database exists

### CORS Errors
- Verify `FRONTEND_URL` in backend `.env` matches frontend URL
- Check browser console for specific errors

## Next Steps

1. Create your first project
2. Add team members
3. Create tasks
4. Use Kanban board to manage tasks
5. View calendar for deadlines
6. Collaborate with comments

Enjoy your Project Management System! 🚀

