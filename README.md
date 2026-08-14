## BloodBridge

## Overview

BloodConnect is a full-stack web application prototype for a Real-Time Blood Shortage Alert and Donor Mobilization System. The platform connects blood donors with hospitals and blood banks through role-based access control, enabling efficient blood donation coordination during emergencies. The system features three user roles (Donor, Hospital/Blood Bank, Admin) with dedicated dashboards, real-time blood request alerts, geolocation-based donor matching, and comprehensive inventory management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Framework**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **Form Handling**: React Hook Form with Zod schema validation
- **Authentication**: Context-based authentication with JWT token storage in localStorage

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Authentication**: JWT-based authentication with bcrypt for password hashing
- **API Design**: RESTful API with role-based access control middleware
- **File Structure**: Modular separation with dedicated routes, storage, and utility modules

### Database Architecture
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Design**: Relational database with dedicated tables for users, donors, hospitals, blood requests, donations, and inventory
- **Geospatial Support**: JSON fields for location data to support proximity-based donor matching
- **Role-Based Data**: User table with role enum (donor/hospital/admin) linked to role-specific profile tables

### Authentication & Authorization
- **JWT Implementation**: Stateless authentication with configurable secret key
- **Role-Based Access Control**: Middleware-enforced permissions for route protection
- **Protected Routes**: Frontend route guards based on user roles and authentication status
- **Session Management**: Token-based sessions with automatic logout on token expiration

### Key Features Architecture
- **Real-Time Alerts**: Blood shortage alerts with priority levels (CRITICAL, HIGH, MEDIUM, LOW)
- **Donor Matching**: Location-based matching using coordinate data and distance calculations
- **Inventory Management**: Blood type tracking with minimum threshold alerts
- **Response System**: Donor response tracking for blood requests with acceptance/decline options
- **Profile Management**: Comprehensive donor and hospital profile systems with eligibility tracking

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL serverless database driver
- **drizzle-orm**: TypeScript ORM for database operations
- **express**: Node.js web application framework
- **bcrypt**: Password hashing library
- **jsonwebtoken**: JWT token generation and validation

### Frontend UI Dependencies
- **@radix-ui/react-***: Comprehensive set of accessible UI primitives
- **@tanstack/react-query**: Server state management and data fetching
- **react-hook-form**: Forms library with validation support
- **@hookform/resolvers**: Form validation resolvers
- **zod**: TypeScript-first schema validation
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Utility for creating type-safe component variants
- **clsx**: Conditional className utility

### Development & Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Static type checking
- **drizzle-kit**: Database schema management and migrations
- **tsx**: TypeScript execution engine for Node.js
- **esbuild**: Fast JavaScript bundler for production builds

### Utility Libraries
- **date-fns**: Date manipulation and formatting
- **nanoid**: URL-safe unique ID generator
- **wouter**: Minimalist routing library
- **cmdk**: Command palette component
