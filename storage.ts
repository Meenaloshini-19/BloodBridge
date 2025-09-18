import {
  type User,
  type InsertUser,
  type Donor,
  type InsertDonor,
  type Hospital,
  type InsertHospital,
  type BloodRequest,
  type InsertBloodRequest,
  type DonorResponse,
  type InsertDonorResponse,
  type BloodInventory,
  type InsertBloodInventory,
  type Donation,
  type InsertDonation,
  type InterHospitalRequest,
  type InsertInterHospitalRequest,
  type UserWithProfile,
  type BloodRequestWithHospital,
  type DonationWithDetails,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserWithProfile(id: string): Promise<UserWithProfile | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  getAllUsers(): Promise<User[]>;

  // Donor management
  getDonor(id: string): Promise<Donor | undefined>;
  getDonorByUserId(userId: string): Promise<Donor | undefined>;
  createDonor(donor: InsertDonor, userId: string): Promise<Donor>;
  updateDonor(id: string, updates: Partial<Donor>): Promise<Donor>;
  getDonorsByBloodType(bloodType: string): Promise<Donor[]>;
  getEligibleDonorsByLocation(bloodType: string, location: { lat: number; lng: number }, radiusKm?: number): Promise<Donor[]>;
  getAllDonors(): Promise<Donor[]>;

  // Hospital management
  getHospital(id: string): Promise<Hospital | undefined>;
  getHospitalByUserId(userId: string): Promise<Hospital | undefined>;
  createHospital(hospital: InsertHospital, userId: string): Promise<Hospital>;
  updateHospital(id: string, updates: Partial<Hospital>): Promise<Hospital>;
  getAllHospitals(): Promise<Hospital[]>;

  // Blood request management
  getBloodRequest(id: string): Promise<BloodRequest | undefined>;
  getBloodRequestWithHospital(id: string): Promise<BloodRequestWithHospital | undefined>;
  createBloodRequest(request: InsertBloodRequest): Promise<BloodRequest>;
  updateBloodRequest(id: string, updates: Partial<BloodRequest>): Promise<BloodRequest>;
  getActiveBloodRequests(): Promise<BloodRequest[]>;
  getHospitalBloodRequests(hospitalId: string): Promise<BloodRequest[]>;
  getBloodRequestsForDonor(donorId: string): Promise<BloodRequestWithHospital[]>;

  // Donor response management
  getDonorResponse(requestId: string, donorId: string): Promise<DonorResponse | undefined>;
  createDonorResponse(response: InsertDonorResponse): Promise<DonorResponse>;
  getRequestResponses(requestId: string): Promise<DonorResponse[]>;

  // Blood inventory management
  getHospitalInventory(hospitalId: string): Promise<BloodInventory[]>;
  getInventoryByType(hospitalId: string, bloodType: string): Promise<BloodInventory | undefined>;
  updateInventory(hospitalId: string, bloodType: string, updates: Partial<BloodInventory>): Promise<BloodInventory>;
  createOrUpdateInventory(inventory: InsertBloodInventory): Promise<BloodInventory>;

  // Donation history
  getDonation(id: string): Promise<Donation | undefined>;
  createDonation(donation: InsertDonation): Promise<Donation>;
  getDonorDonations(donorId: string): Promise<DonationWithDetails[]>;
  getHospitalDonations(hospitalId: string): Promise<DonationWithDetails[]>;

  // Inter-hospital requests
  getInterHospitalRequest(id: string): Promise<InterHospitalRequest | undefined>;
  createInterHospitalRequest(request: InsertInterHospitalRequest): Promise<InterHospitalRequest>;
  updateInterHospitalRequest(id: string, updates: Partial<InterHospitalRequest>): Promise<InterHospitalRequest>;
  getHospitalIncomingRequests(hospitalId: string): Promise<InterHospitalRequest[]>;
  getHospitalOutgoingRequests(hospitalId: string): Promise<InterHospitalRequest[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private donors: Map<string, Donor> = new Map();
  private hospitals: Map<string, Hospital> = new Map();
  private bloodRequests: Map<string, BloodRequest> = new Map();
  private donorResponses: Map<string, DonorResponse> = new Map();
  private bloodInventory: Map<string, BloodInventory> = new Map();
  private donations: Map<string, Donation> = new Map();
  private interHospitalRequests: Map<string, InterHospitalRequest> = new Map();

  constructor() {
    this.seedData();
  }

  private seedData() {
    // Create admin user
    const adminId = randomUUID();
    const adminUser: User = {
      id: adminId,
      email: "admin@bloodconnect.com",
      password: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
      role: "admin",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(adminId, adminUser);

    // Create test donor
    const donorUserId = randomUUID();
    const donorUser: User = {
      id: donorUserId,
      email: "john.smith@example.com",
      password: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
      role: "donor",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(donorUserId, donorUser);

    const donorId = randomUUID();
    const donor: Donor = {
      id: donorId,
      userId: donorUserId,
      firstName: "John",
      lastName: "Smith",
      phone: "(555) 123-4567",
      bloodType: "O+",
      age: 32,
      location: { lat: 40.7128, lng: -74.0060, address: "Downtown Manhattan, NY" },
      lastDonationDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // 90 days ago
      totalDonations: 12,
      isEligible: true,
      notificationPreferences: { email: true, sms: true, push: true },
    };
    this.donors.set(donorId, donor);

    // Create test hospital
    const hospitalUserId = randomUUID();
    const hospitalUser: User = {
      id: hospitalUserId,
      email: "contact@stmarys.hospital",
      password: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
      role: "hospital",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(hospitalUserId, hospitalUser);

    const hospitalId = randomUUID();
    const hospital: Hospital = {
      id: hospitalId,
      userId: hospitalUserId,
      name: "St. Mary's General Hospital",
      licenseNumber: "MED-2024-001",
      contactPerson: "Dr. Sarah Johnson",
      address: "123 Medical Center Drive, New York, NY 10001",
      location: { lat: 40.7580, lng: -73.9855 },
      isVerified: true,
    };
    this.hospitals.set(hospitalId, hospital);

    // Create blood inventory
    const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    const inventoryData = [8, 5, 12, 3, 6, 2, 2, 0]; // Some are low/critical
    
    bloodTypes.forEach((bloodType, index) => {
      const inventoryId = randomUUID();
      const inventory: BloodInventory = {
        id: inventoryId,
        hospitalId,
        bloodType: bloodType as any,
        unitsAvailable: inventoryData[index],
        minimumThreshold: 5,
        lastUpdated: new Date(),
      };
      this.bloodInventory.set(inventoryId, inventory);
    });

    // Create sample blood request
    const requestId = randomUUID();
    const request: BloodRequest = {
      id: requestId,
      hospitalId,
      bloodType: "O+",
      unitsRequired: 4,
      unitsReceived: 0,
      priority: "CRITICAL",
      details: "Emergency surgery requires urgent O+ blood - 4 units needed for trauma patient",
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
      createdAt: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
      updatedAt: new Date(Date.now() - 15 * 60 * 1000),
    };
    this.bloodRequests.set(requestId, request);
  }

  // User management methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async getUserWithProfile(id: string): Promise<UserWithProfile | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const result: UserWithProfile = { ...user };
    
    if (user.role === "donor") {
      result.donor = Array.from(this.donors.values()).find(d => d.userId === id);
    } else if (user.role === "hospital") {
      result.hospital = Array.from(this.hospitals.values()).find(h => h.userId === id);
    }
    
    return result;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    
    const updatedUser = { ...user, ...updates, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async deleteUser(id: string): Promise<void> {
    this.users.delete(id);
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Donor management methods
  async getDonor(id: string): Promise<Donor | undefined> {
    return this.donors.get(id);
  }

  async getDonorByUserId(userId: string): Promise<Donor | undefined> {
    return Array.from(this.donors.values()).find(d => d.userId === userId);
  }

  async createDonor(insertDonor: InsertDonor, userId: string): Promise<Donor> {
    const id = randomUUID();
    const donor: Donor = { ...insertDonor, id, userId };
    this.donors.set(id, donor);
    return donor;
  }

  async updateDonor(id: string, updates: Partial<Donor>): Promise<Donor> {
    const donor = this.donors.get(id);
    if (!donor) throw new Error("Donor not found");
    
    const updatedDonor = { ...donor, ...updates };
    this.donors.set(id, updatedDonor);
    return updatedDonor;
  }

  async getDonorsByBloodType(bloodType: string): Promise<Donor[]> {
    return Array.from(this.donors.values()).filter(d => d.bloodType === bloodType);
  }

  async getEligibleDonorsByLocation(
    bloodType: string,
    location: { lat: number; lng: number },
    radiusKm: number = 50
  ): Promise<Donor[]> {
    const donors = Array.from(this.donors.values()).filter(d => 
      d.bloodType === bloodType && d.isEligible
    );

    // Simple distance calculation (in real app, use proper geospatial queries)
    return donors.filter(donor => {
      const distance = this.calculateDistance(
        location.lat, location.lng,
        donor.location.lat, donor.location.lng
      );
      return distance <= radiusKm;
    });
  }

  async getAllDonors(): Promise<Donor[]> {
    return Array.from(this.donors.values());
  }

  // Hospital management methods
  async getHospital(id: string): Promise<Hospital | undefined> {
    return this.hospitals.get(id);
  }

  async getHospitalByUserId(userId: string): Promise<Hospital | undefined> {
    return Array.from(this.hospitals.values()).find(h => h.userId === userId);
  }

  async createHospital(insertHospital: InsertHospital, userId: string): Promise<Hospital> {
    const id = randomUUID();
    const hospital: Hospital = { ...insertHospital, id, userId };
    this.hospitals.set(id, hospital);
    return hospital;
  }

  async updateHospital(id: string, updates: Partial<Hospital>): Promise<Hospital> {
    const hospital = this.hospitals.get(id);
    if (!hospital) throw new Error("Hospital not found");
    
    const updatedHospital = { ...hospital, ...updates };
    this.hospitals.set(id, updatedHospital);
    return updatedHospital;
  }

  async getAllHospitals(): Promise<Hospital[]> {
    return Array.from(this.hospitals.values());
  }

  // Blood request management methods
  async getBloodRequest(id: string): Promise<BloodRequest | undefined> {
    return this.bloodRequests.get(id);
  }

  async getBloodRequestWithHospital(id: string): Promise<BloodRequestWithHospital | undefined> {
    const request = this.bloodRequests.get(id);
    if (!request) return undefined;
    
    const hospital = this.hospitals.get(request.hospitalId!);
    if (!hospital) return undefined;

    const responses = Array.from(this.donorResponses.values())
      .filter(r => r.requestId === id);

    return { ...request, hospital, donorResponses: responses };
  }

  async createBloodRequest(insertRequest: InsertBloodRequest): Promise<BloodRequest> {
    const id = randomUUID();
    const request: BloodRequest = {
      ...insertRequest,
      id,
      unitsReceived: 0,
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.bloodRequests.set(id, request);
    return request;
  }

  async updateBloodRequest(id: string, updates: Partial<BloodRequest>): Promise<BloodRequest> {
    const request = this.bloodRequests.get(id);
    if (!request) throw new Error("Blood request not found");
    
    const updatedRequest = { ...request, ...updates, updatedAt: new Date() };
    this.bloodRequests.set(id, updatedRequest);
    return updatedRequest;
  }

  async getActiveBloodRequests(): Promise<BloodRequest[]> {
    return Array.from(this.bloodRequests.values())
      .filter(r => r.status === "ACTIVE" && r.expiresAt > new Date());
  }

  async getHospitalBloodRequests(hospitalId: string): Promise<BloodRequest[]> {
    return Array.from(this.bloodRequests.values())
      .filter(r => r.hospitalId === hospitalId);
  }

  async getBloodRequestsForDonor(donorId: string): Promise<BloodRequestWithHospital[]> {
    const donor = this.donors.get(donorId);
    if (!donor) return [];

    const requests = Array.from(this.bloodRequests.values())
      .filter(r => r.status === "ACTIVE" && r.bloodType === donor.bloodType);

    const results: BloodRequestWithHospital[] = [];
    for (const request of requests) {
      const hospital = this.hospitals.get(request.hospitalId!);
      if (hospital) {
        const responses = Array.from(this.donorResponses.values())
          .filter(r => r.requestId === request.id);
        results.push({ ...request, hospital, donorResponses: responses });
      }
    }

    return results;
  }

  // Donor response management methods
  async getDonorResponse(requestId: string, donorId: string): Promise<DonorResponse | undefined> {
    return Array.from(this.donorResponses.values())
      .find(r => r.requestId === requestId && r.donorId === donorId);
  }

  async createDonorResponse(insertResponse: InsertDonorResponse): Promise<DonorResponse> {
    const id = randomUUID();
    const response: DonorResponse = {
      ...insertResponse,
      id,
      createdAt: new Date(),
    };
    this.donorResponses.set(id, response);
    return response;
  }

  async getRequestResponses(requestId: string): Promise<DonorResponse[]> {
    return Array.from(this.donorResponses.values())
      .filter(r => r.requestId === requestId);
  }

  // Blood inventory management methods
  async getHospitalInventory(hospitalId: string): Promise<BloodInventory[]> {
    return Array.from(this.bloodInventory.values())
      .filter(i => i.hospitalId === hospitalId);
  }

  async getInventoryByType(hospitalId: string, bloodType: string): Promise<BloodInventory | undefined> {
    return Array.from(this.bloodInventory.values())
      .find(i => i.hospitalId === hospitalId && i.bloodType === bloodType);
  }

  async updateInventory(hospitalId: string, bloodType: string, updates: Partial<BloodInventory>): Promise<BloodInventory> {
    const inventory = Array.from(this.bloodInventory.values())
      .find(i => i.hospitalId === hospitalId && i.bloodType === bloodType);
    
    if (!inventory) throw new Error("Inventory record not found");
    
    const updatedInventory = { ...inventory, ...updates, lastUpdated: new Date() };
    this.bloodInventory.set(inventory.id, updatedInventory);
    return updatedInventory;
  }

  async createOrUpdateInventory(insertInventory: InsertBloodInventory): Promise<BloodInventory> {
    const existing = Array.from(this.bloodInventory.values())
      .find(i => i.hospitalId === insertInventory.hospitalId && i.bloodType === insertInventory.bloodType);
    
    if (existing) {
      return this.updateInventory(existing.hospitalId!, existing.bloodType, insertInventory);
    } else {
      const id = randomUUID();
      const inventory: BloodInventory = {
        ...insertInventory,
        id,
        lastUpdated: new Date(),
      };
      this.bloodInventory.set(id, inventory);
      return inventory;
    }
  }

  // Donation history methods
  async getDonation(id: string): Promise<Donation | undefined> {
    return this.donations.get(id);
  }

  async createDonation(insertDonation: InsertDonation): Promise<Donation> {
    const id = randomUUID();
    const donation: Donation = {
      ...insertDonation,
      id,
      donationDate: new Date(),
    };
    this.donations.set(id, donation);
    return donation;
  }

  async getDonorDonations(donorId: string): Promise<DonationWithDetails[]> {
    const donations = Array.from(this.donations.values())
      .filter(d => d.donorId === donorId);

    const results: DonationWithDetails[] = [];
    for (const donation of donations) {
      const hospital = this.hospitals.get(donation.hospitalId!);
      const request = donation.requestId ? this.bloodRequests.get(donation.requestId) : undefined;
      if (hospital) {
        results.push({ ...donation, hospital, request });
      }
    }

    return results;
  }

  async getHospitalDonations(hospitalId: string): Promise<DonationWithDetails[]> {
    const donations = Array.from(this.donations.values())
      .filter(d => d.hospitalId === hospitalId);

    const results: DonationWithDetails[] = [];
    for (const donation of donations) {
      const hospital = this.hospitals.get(donation.hospitalId!);
      const request = donation.requestId ? this.bloodRequests.get(donation.requestId) : undefined;
      if (hospital) {
        results.push({ ...donation, hospital, request });
      }
    }

    return results;
  }

  // Inter-hospital request methods
  async getInterHospitalRequest(id: string): Promise<InterHospitalRequest | undefined> {
    return this.interHospitalRequests.get(id);
  }

  async createInterHospitalRequest(insertRequest: InsertInterHospitalRequest): Promise<InterHospitalRequest> {
    const id = randomUUID();
    const request: InterHospitalRequest = {
      ...insertRequest,
      id,
      createdAt: new Date(),
    };
    this.interHospitalRequests.set(id, request);
    return request;
  }

  async updateInterHospitalRequest(id: string, updates: Partial<InterHospitalRequest>): Promise<InterHospitalRequest> {
    const request = this.interHospitalRequests.get(id);
    if (!request) throw new Error("Inter-hospital request not found");
    
    const updatedRequest = { ...request, ...updates };
    if (updates.status && updates.status !== "PENDING") {
      updatedRequest.respondedAt = new Date();
    }
    this.interHospitalRequests.set(id, updatedRequest);
    return updatedRequest;
  }

  async getHospitalIncomingRequests(hospitalId: string): Promise<InterHospitalRequest[]> {
    return Array.from(this.interHospitalRequests.values())
      .filter(r => r.providingHospitalId === hospitalId);
  }

  async getHospitalOutgoingRequests(hospitalId: string): Promise<InterHospitalRequest[]> {
    return Array.from(this.interHospitalRequests.values())
      .filter(r => r.requestingHospitalId === hospitalId);
  }

  // Utility method for distance calculation (simplified)
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}

export const storage = new MemStorage();
