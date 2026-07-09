import { eq, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, updates, Update, InsertUpdate } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// TODO: add feature queries here as your schema grows.

// Update queries
export async function getUserUpdates(userId: number): Promise<Update[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get updates: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(updates)
      .where(eq(updates.userId, userId))
      .orderBy(updates.createdAt);
    return result;
  } catch (error) {
    console.error("[Database] Failed to get updates:", error);
    return [];
  }
}

export async function createUpdate(
  userId: number,
  category: "common" | "intermediate" | "important",
  description: string
): Promise<Update | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create update: database not available");
    return null;
  }

  try {
    // Get the next number for this category
    const categoryUpdates = await db
      .select()
      .from(updates)
      .where(and(eq(updates.userId, userId), eq(updates.category, category)));
    
    const nextNumber = categoryUpdates.length + 1;

    await db.insert(updates).values({
      userId,
      category,
      number: nextNumber,
      description,
      completed: 0,
    });

    // Return the created update by fetching the latest one
    const created = await db
      .select()
      .from(updates)
      .where(and(eq(updates.userId, userId), eq(updates.category, category)))
      .orderBy(updates.createdAt)
      .limit(1);

    return created.length > 0 ? created[0] : null;
  } catch (error) {
    console.error("[Database] Failed to create update:", error);
    return null;
  }
}

export async function updateUpdate(
  id: number,
  userId: number,
  data: Partial<{ description: string; completed: boolean }>
): Promise<Update | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update update: database not available");
    return null;
  }

  try {
    const updateData: Record<string, unknown> = {};
    if (data.description !== undefined) updateData.description = data.description;
    if (data.completed !== undefined) updateData.completed = data.completed ? 1 : 0;
    updateData.updatedAt = new Date();

    await db
      .update(updates)
      .set(updateData)
      .where(and(eq(updates.id, id), eq(updates.userId, userId)));

    // Return the updated update
    const result = await db
      .select()
      .from(updates)
      .where(eq(updates.id, id))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to update update:", error);
    return null;
  }
}

export async function deleteUpdate(id: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot delete update: database not available");
    return false;
  }

  try {
    await db
      .delete(updates)
      .where(and(eq(updates.id, id), eq(updates.userId, userId)));
    return true;
  } catch (error) {
    console.error("[Database] Failed to delete update:", error);
    return false;
  }
}
