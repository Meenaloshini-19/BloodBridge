import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { storage } from "./storage";
import { insertUserSchema, insertDonorSchema, insertHospitalSchema, insertBloodRequestSchema, insertDonorResponseSchema, insertBloodInventorySchema } from "@shared/schema";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

// Extend Request interface to include user property
interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
}

// Middleware to verify JWT token
const authenticateToken = (req: AuthenticatedRequest, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Middleware to check user role
const requireRole = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: any, next: any) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      const userWithProfile = await storage.getUserWithProfile(user.id);
      
      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          ...userWithProfile?.donor && { donor: userWithProfile.donor },
          ...userWithProfile?.hospital && { hospital: userWithProfile.hospital }
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/register/donor", async (req, res) => {
    try {
      const userData = insertUserSchema.parse({
        email: req.body.email,
        password: req.body.password,
        role: "donor",
        isActive: true
      });

      const donorData = insertDonorSchema.parse({
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        phone: req.body.phone,
        bloodType: req.body.bloodType,
        age: req.body.age,
        location: req.body.location,
        isEligible: true,
        totalDonations: 0,
        notificationPreferences: {
          email: true,
          sms: true,
          push: true
        }
      });

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists with this email" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      userData.password = hashedPassword;

      // Create user
      const user = await storage.createUser(userData);

      // Create donor profile
      const donor = await storage.createDonor(donorData, user.id);

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          donor
        }
      });
    } catch (error) {
      console.error("Donor registration error:", error);
      res.status(400).json({ message: "Registration failed", error: (error as Error).message });
    }
  });

  app.post("/api/auth/register/hospital", async (req, res) => {
    try {
      const userData = insertUserSchema.parse({
        email: req.body.email,
        password: req.body.password,
        role: "hospital",
        isActive: true
      });

      const hospitalData = insertHospitalSchema.parse({
        name: req.body.name,
        licenseNumber: req.body.licenseNumber,
        contactPerson: req.body.contactPerson,
        address: req.body.address,
        location: req.body.location,
        isVerified: false
      });

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists with this email" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      userData.password = hashedPassword;

      // Create user
      const user = await storage.createUser(userData);

      // Create hospital profile
      const hospital = await storage.createHospital(hospitalData, user.id);

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          hospital
        }
      });
    } catch (error) {
      console.error("Hospital registration error:", error);
      res.status(400).json({ message: "Registration failed", error: (error as Error).message });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const userWithProfile = await storage.getUserWithProfile(req.user.userId);
      if (!userWithProfile) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({
        user: {
          id: userWithProfile.id,
          email: userWithProfile.email,
          role: userWithProfile.role,
          ...userWithProfile.donor && { donor: userWithProfile.donor },
          ...userWithProfile.hospital && { hospital: userWithProfile.hospital }
        }
      });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Donor routes
  app.get("/api/donor/alerts", authenticateToken, requireRole(["donor"]), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const donor = await storage.getDonorByUserId(req.user.userId);
      if (!donor) {
        return res.status(404).json({ message: "Donor profile not found" });
      }

      const alerts = await storage.getBloodRequestsForDonor(donor.id);
      
      // Filter out expired requests and those already responded to
      const activeAlerts = [];
      for (const alert of alerts) {
        if (alert.expiresAt > new Date() && alert.status === 'ACTIVE') {
          const existingResponse = await storage.getDonorResponse(alert.id, donor.id);
          if (!existingResponse) {
            activeAlerts.push(alert);
          }
        }
      }

      res.json(activeAlerts);
    } catch (error) {
      console.error("Get donor alerts error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/donor/respond", authenticateToken, requireRole(["donor"]), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const donor = await storage.getDonorByUserId(req.user.userId);
      if (!donor) {
        return res.status(404).json({ message: "Donor profile not found" });
      }

      const responseData = insertDonorResponseSchema.parse({
        requestId: req.body.requestId,
        donorId: donor.id,
        response: req.body.response,
        message: req.body.message
      });

      const response = await storage.createDonorResponse(responseData);
      
      // Log notification (simulated)
      console.log(`📱 NOTIFICATION: Donor ${donor.firstName} ${donor.lastName} ${response.response} blood request ${responseData.requestId}`);
      
      res.json(response);
    } catch (error) {
      console.error("Donor response error:", error);
      res.status(400).json({ message: "Failed to submit response", error: (error as Error).message });
    }
  });

  app.get("/api/donor/history", authenticateToken, requireRole(["donor"]), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const donor = await storage.getDonorByUserId(req.user.userId);
      if (!donor) {
        return res.status(404).json({ message: "Donor profile not found" });
      }

      const history = await storage.getDonorDonations(donor.id);
      res.json(history);
    } catch (error) {
      console.error("Get donor history error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Hospital routes
  app.post("/api/hospital/blood-request", authenticateToken, requireRole(["hospital"]), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const hospital = await storage.getHospitalByUserId(req.user.userId);
      if (!hospital) {
        return res.status(404).json({ message: "Hospital profile not found" });
      }

      const requestData = insertBloodRequestSchema.parse({
        hospitalId: hospital.id,
        bloodType: req.body.bloodType,
        unitsRequired: req.body.unitsRequired,
        priority: req.body.priority,
        details: req.body.details,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      });

      const request = await storage.createBloodRequest(requestData);
      
      // Find eligible donors and log notifications (simulated)
      const eligibleDonors = await storage.getEligibleDonorsByLocation(
        request.bloodType,
        hospital.location
      );
      
      console.log(`🚨 ALERT SENT: ${request.priority} blood request for ${request.bloodType} sent to ${eligibleDonors.length} eligible donors`);
      
      res.json(request);
    } catch (error) {
      console.error("Create blood request error:", error);
      res.status(400).json({ message: "Failed to create blood request", error: (error as Error).message });
    }
  });

  app.get("/api/hospital/requests", authenticateToken, requireRole(["hospital"]), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const hospital = await storage.getHospitalByUserId(req.user.userId);
      if (!hospital) {
        return res.status(404).json({ message: "Hospital profile not found" });
      }

      const requests = await storage.getHospitalBloodRequests(hospital.id);
      
      // Add response counts
      const requestsWithResponses = await Promise.all(
        requests.map(async (request) => {
          const responses = await storage.getRequestResponses(request.id);
          return {
            ...request,
            responseCount: responses.length,
            acceptedCount: responses.filter(r => r.response === 'ACCEPTED').length
          };
        })
      );

      res.json(requestsWithResponses);
    } catch (error) {
      console.error("Get hospital requests error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/hospital/inventory", authenticateToken, requireRole(["hospital"]), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const hospital = await storage.getHospitalByUserId(req.user.userId);
      if (!hospital) {
        return res.status(404).json({ message: "Hospital profile not found" });
      }

      const inventory = await storage.getHospitalInventory(hospital.id);
      res.json(inventory);
    } catch (error) {
      console.error("Get hospital inventory error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/hospital/inventory", authenticateToken, requireRole(["hospital"]), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const hospital = await storage.getHospitalByUserId(req.user.userId);
      if (!hospital) {
        return res.status(404).json({ message: "Hospital profile not found" });
      }

      const inventoryData = insertBloodInventorySchema.parse({
        hospitalId: hospital.id,
        bloodType: req.body.bloodType,
        unitsAvailable: req.body.unitsAvailable,
        minimumThreshold: req.body.minimumThreshold || 5
      });

      const inventory = await storage.createOrUpdateInventory(inventoryData);
      res.json(inventory);
    } catch (error) {
      console.error("Update inventory error:", error);
      res.status(400).json({ message: "Failed to update inventory", error: (error as Error).message });
    }
  });

  // Admin routes
  app.get("/api/admin/users", authenticateToken, requireRole(["admin"]), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const usersWithProfiles = await Promise.all(
        users.map(async (user) => {
          const profile = await storage.getUserWithProfile(user.id);
          return profile;
        })
      );
      
      res.json(usersWithProfiles);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/admin/stats", authenticateToken, requireRole(["admin"]), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const donors = await storage.getAllDonors();
      const hospitals = await storage.getAllHospitals();
      const activeRequests = await storage.getActiveBloodRequests();

      const stats = {
        totalUsers: users.length,
        activeDonors: donors.filter(d => d.isEligible).length,
        totalHospitals: hospitals.filter(h => h.isVerified).length,
        activeAlerts: activeRequests.length,
        criticalAlerts: activeRequests.filter(r => r.priority === 'CRITICAL').length
      };

      res.json(stats);
    } catch (error) {
      console.error("Get admin stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/admin/alerts", authenticateToken, requireRole(["admin"]), async (req, res) => {
    try {
      const activeRequests = await storage.getActiveBloodRequests();
      const requestsWithDetails = await Promise.all(
        activeRequests.map(async (request) => {
          const hospital = await storage.getHospital(request.hospitalId!);
          const responses = await storage.getRequestResponses(request.id);
          return {
            ...request,
            hospital: hospital?.name || 'Unknown',
            responseCount: responses.length
          };
        })
      );

      res.json(requestsWithDetails);
    } catch (error) {
      console.error("Get admin alerts error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
