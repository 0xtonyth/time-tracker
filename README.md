# Time Tracker Application

A comprehensive fullstack time tracking application built with Next.js, TypeScript, MongoDB, and modern web technologies.

## 🚀 Features

### ✅ **Authentication System**

- **User Registration & Login** with JWT tokens and secure httpOnly cookies
- **Role-Based Access Control** (Admin, Manager, Employee)
- **Password Reset Functionality** (mocked for demo)
- **Protected Routes** with middleware authentication
- **Session Management** with automatic token refresh
- **Secure Cookie Handling** with proper CORS configuration

### ✅ **Project Management**

- **CRUD Operations** for projects with role-based permissions
- **Team Management** with user assignment and population
- **Project Status Tracking** (active, completed, on-hold)
- **Deadline Management** with overdue detection
- **Advanced Filtering** by status and other criteria
- **User Role Restrictions**: Only admins can create/edit/delete projects

### ✅ **Task Management**

- **Complete CRUD Operations** with role-based permissions
- **Task Assignment System** with user population
- **Status Tracking** (not-started, in-progress, completed, cancelled)
- **Priority Management** (high, medium, low)
- **Project Association** with proper ObjectId handling
- **Advanced Filtering** by project, status, priority, and assignee
- **Estimated Hours Tracking**
- **Role-Based Permissions**:
  - **Admin/Manager**: Can create, edit, delete any task and assign to anyone
  - **Employee**: Can create tasks (auto-assigned to self), edit own tasks only

### ✅ **Time Tracking System**

- **Timer Functionality** with start/pause/stop capabilities
- **Manual Time Entry** with validation
- **Time Entry Management** with CRUD operations
- **Project & Task Association** for time entries
- **Duration Calculation** with multiple input methods
- **Real-time Timer Updates** with accurate time tracking
- **Time Entry History** with filtering capabilities

### ✅ **Dashboard & Reporting**

- **Personal Dashboard** with time summaries and analytics
- **Project Reports** with time breakdown and progress tracking
- **Time Analytics** (daily, weekly, monthly views)
- **CSV Export Functionality** for time tracking data
- **Visual Charts** and progress indicators
- **Role-Based Data Access** (admin sees all data, employees see own data)

### ✅ **User Interface**

- **Modern UI** with TailwindCSS styling
- **Responsive Design** for desktop and mobile
- **Role-Based Navigation** showing appropriate menu items
- **Real-time Updates** with TanStack Query
- **Form Validation** with React Hook Form and Zod
- **Loading States** and error handling
- **Intuitive User Experience** with clear feedback

## 🛠️ Tech Stack

- **Frontend**: Next.js 14+, TypeScript, React Hook Form, Zod Validation
- **Styling**: TailwindCSS with responsive design
- **State Management**: TanStack Query (React Query) with Axios
- **Backend**: Next.js API Routes with Node.js runtime
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with httpOnly cookies
- **Deployment Ready**: Vercel-optimized configuration

## 📋 Prerequisites

- Node.js 18+ installed
- MongoDB database (local or cloud)
- Git for version control

## 🚀 Getting Started

### 1. Clone and Install

```bash
git clone <repository-url>
cd time-tracker
npm install
```

### 2. Environment Setup

Create a `.env.local` file in the project root:

```env
# Database
MONGODB_URI="mongodb://localhost:27017/timetracker"
# OR for MongoDB Atlas:
# MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/timetracker"

# Authentication
JWT_SECRET="your-super-secret-jwt-key-at-least-32-characters-long"

# Optional: Development settings
NODE_ENV="development"
```

### 3. Database Setup

The application will automatically create the necessary collections and indexes when you first run it. No manual database setup required.

### 4. Run the Application

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000) to access the application.

### 5. Default User Setup

Register your first user through the registration page. The first registered user can be manually set as an admin in the database if needed.

## 📚 API Documentation

### Authentication Endpoints

```
POST /api/auth/register     # Register new user
POST /api/auth/login        # User login
POST /api/auth/logout       # User logout
GET  /api/auth/me          # Get current user
POST /api/auth/refresh      # Refresh JWT token
POST /api/auth/forgot-password  # Request password reset
POST /api/auth/reset-password   # Reset password with token
```

### Project Endpoints

```
GET    /api/projects        # List projects (filtered by role)
POST   /api/projects        # Create project (admin/manager only)
GET    /api/projects/:id    # Get project details
PUT    /api/projects/:id    # Update project (admin/manager only)
DELETE /api/projects/:id    # Delete project (admin/manager only)
```

### Task Endpoints

```
GET    /api/tasks          # List tasks with filtering
POST   /api/tasks          # Create task (role-based assignment)
GET    /api/tasks/:id      # Get task details
PUT    /api/tasks/:id      # Update task (role-based permissions)
DELETE /api/tasks/:id      # Delete task (admin/manager only)
```

### Time Entry Endpoints

```
GET    /api/time-entries   # List time entries with filtering
POST   /api/time-entries   # Create time entry
GET    /api/time-entries/:id  # Get time entry details
PUT    /api/time-entries/:id  # Update time entry
DELETE /api/time-entries/:id  # Delete time entry
POST   /api/time-entries/start-timer  # Start timer for task
POST   /api/time-entries/stop-timer   # Stop active timer
```

### Report Endpoints

```
GET  /api/reports/dashboard    # Dashboard analytics
POST /api/reports/export       # Export time data as CSV
```

### User Management

```
GET  /api/users               # List users (admin/manager only)
```

## 🔐 Role-Based Permissions

### Admin Role

- Full access to all features
- Can create, edit, delete projects
- Can manage all tasks and assign to anyone
- Can view all time entries and reports
- Can access user management

### Manager Role

- Can create, edit, delete projects
- Can manage all tasks and assign to anyone
- Can view all time entries and reports
- Cannot access user management

### Employee Role

- Can view all projects (for task creation)
- Can create tasks (auto-assigned to self)
- Can edit only own tasks
- Can track time on assigned tasks
- Can view only own time entries and reports

## 🎯 Key Features Highlights

### Smart Task Assignment

- **Employees**: Tasks are automatically assigned to themselves
- **Admin/Managers**: Can assign tasks to any team member via dropdown

### Robust Data Handling

- **ObjectId Compatibility**: Handles both MongoDB ObjectIds and legacy string IDs
- **User Population**: Automatically populates user names instead of showing IDs
- **Backward Compatibility**: Supports existing data during schema migrations

### Advanced Filtering

- **Tasks**: Filter by project, status, priority, assignee
- **Time Entries**: Filter by date range, project, task
- **Projects**: Filter by status and team membership

### Time Tracking

- **Multiple Input Methods**: Timer, manual entry, duration calculation
- **Accurate Tracking**: Handles start/stop times with proper validation
- **Flexible Duration**: Supports both automatic and manual duration entry

## 🛡️ Security Features

- **JWT Authentication** with secure httpOnly cookies
- **Role-based route protection** in middleware
- **API endpoint authorization** with user role validation
- **Input validation** with Zod schemas
- **CORS configuration** for secure cross-origin requests
- **Password hashing** with bcrypt

## 📱 User Interface

### Navigation

- **Role-based menu items** showing only relevant features
- **Active page highlighting** for better UX
- **Responsive design** for all screen sizes

### Forms

- **Real-time validation** with error messages
- **Smart dropdowns** with user-friendly options
- **Auto-population** of related fields
- **Loading states** during submissions

### Data Display

- **Sortable tables** with filtering options
- **Status badges** with color coding
- **Progress indicators** for projects and tasks
- **Time formatting** in human-readable format

## 🔧 Development Notes

### Data Models

- **User**: Authentication and role management
- **Project**: Project details with team members
- **Task**: Task management with assignments
- **TimeEntry**: Time tracking with duration calculation

### Key Technical Decisions

- **MongoDB ObjectId Handling**: Robust ID resolution with fallbacks
- **Population Strategy**: Manual population for backward compatibility
- **Role-Based UI**: Conditional rendering based on user permissions
- **Timer Implementation**: Accurate time tracking with pause/resume

### Performance Optimizations

- **TanStack Query**: Efficient data fetching and caching
- **Parallel API Calls**: Multiple requests handled simultaneously
- **Optimized Queries**: Proper indexing and filtering
- **Lazy Loading**: Components loaded as needed

## 🚀 Deployment

### Environment Variables for Production

```env
MONGODB_URI="your-production-mongodb-uri"
JWT_SECRET="your-production-jwt-secret"
NODE_ENV="production"
```

### Vercel Deployment

1. Connect your repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment

```bash
npm run build
npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Built with Next.js and the React ecosystem
- UI components styled with TailwindCSS
- Database powered by MongoDB
- Authentication implemented with JWT
- Form validation using Zod and React Hook Form

---

**Time Tracker Application** - A complete solution for team time management and project tracking.
