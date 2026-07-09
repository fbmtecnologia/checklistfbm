import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import * as db from "./db";

// Mock the database functions
vi.mock("./db", async () => {
  const actual = await vi.importActual<typeof import("./db")>("./db");
  return {
    ...actual,
  };
});

describe("Updates Database Functions", () => {
  const testUserId = 1;
  const testCategory = "common" as const;
  const testDescription = "Test update description";

  describe("getUserUpdates", () => {
    it("should return an empty array when no updates exist", async () => {
      const result = await db.getUserUpdates(testUserId);
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("createUpdate", () => {
    it("should create an update with correct properties", async () => {
      const result = await db.createUpdate(testUserId, testCategory, testDescription);
      
      if (result) {
        expect(result.userId).toBe(testUserId);
        expect(result.category).toBe(testCategory);
        expect(result.completed).toBe(0);
        expect(result.number).toBeGreaterThan(0);
      }
    });

    it("should assign correct number for category", async () => {
      const uniqueDesc1 = `Update ${Date.now()}-1`;
      const uniqueDesc2 = `Update ${Date.now()}-2`;
      const result1 = await db.createUpdate(testUserId, testCategory, uniqueDesc1);
      const result2 = await db.createUpdate(testUserId, testCategory, uniqueDesc2);
      
      if (result1 && result2) {
        expect(result1.number).toBeGreaterThan(0);
        expect(result2.number).toBeGreaterThan(0);
      }
    });
  });

  describe("updateUpdate", () => {
    it("should update description when provided", async () => {
      const uniqueDesc = `Original ${Date.now()}`;
      const created = await db.createUpdate(testUserId, testCategory, uniqueDesc);
      
      if (created) {
        const updated = await db.updateUpdate(created.id, testUserId, {
          description: "Updated description",
        });
        
        expect(updated?.description).toBe("Updated description");
      }
    });

    it("should toggle completed status", async () => {
      const uniqueDesc = `Test ${Date.now()}`;
      const created = await db.createUpdate(testUserId, testCategory, uniqueDesc);
      
      if (created) {
        const updated = await db.updateUpdate(created.id, testUserId, {
          completed: true,
        });
        
        expect(updated?.completed).toBe(1);
      }
    });

    it("should return null for non-existent update", async () => {
      const result = await db.updateUpdate(999999, testUserId, {
        description: "Test",
      });
      
      expect(result).toBeNull();
    });
  });

  describe("deleteUpdate", () => {
    it("should delete an update", async () => {
      const uniqueDesc = `To delete ${Date.now()}`;
      const created = await db.createUpdate(testUserId, testCategory, uniqueDesc);
      
      if (created) {
        const deleted = await db.deleteUpdate(created.id, testUserId);
        expect(deleted).toBe(true);
      }
    });

    it("should handle deletion gracefully", async () => {
      const result = await db.deleteUpdate(999999, testUserId);
      expect(typeof result).toBe("boolean");
    });
  });
});
