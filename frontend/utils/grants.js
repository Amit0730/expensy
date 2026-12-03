"use client";

import { db } from "./firebase";
import { collection, doc, setDoc, getDocs, deleteDoc, query, where } from "firebase/firestore";

const LOCAL_STORAGE_KEY = "expensy_developer_grants";

const calculateExpiry = (value, unit) => {
  const num = parseFloat(value) || 1;
  const now = new Date();
  if (unit === "days") {
    now.setDate(now.getDate() + num);
  } else if (unit === "weeks") {
    now.setDate(now.getDate() + (num * 7));
  } else if (unit === "months") {
    now.setMonth(now.getMonth() + num);
  } else if (unit === "years") {
    now.setFullYear(now.getFullYear() + num);
  } else if (unit === "lifetime") {
    now.setFullYear(now.getFullYear() + 100);
  } else {
    now.setDate(now.getDate() + (num * 7)); // default weeks
  }
  return now.toISOString();
};

export const GrantService = {
  // Get all active developer grants
  async getGrants() {
    if (typeof window === "undefined") return [];
    let localGrants = [];
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) localGrants = JSON.parse(raw);
    } catch (e) {
      console.error("Error reading local grants:", e);
    }

    // Attempt Firebase sync if db available
    if (db) {
      try {
        const snapshot = await getDocs(collection(db, "developer_grants"));
        const remoteGrants = [];
        snapshot.forEach(docSnap => {
          remoteGrants.push({ id: docSnap.id, ...docSnap.data() });
        });
        if (remoteGrants.length > 0) {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(remoteGrants));
          return remoteGrants;
        }
      } catch (err) {
        console.warn("Firestore grants fetch failed, using local grants:", err);
      }
    }
    return localGrants;
  },

  // Issue a new free premium grant to a specific email
  async grantFreePremium(targetEmail, durationValue, durationUnit, issuedBy = "Developer") {
    if (!targetEmail) return null;
    const cleanEmail = targetEmail.toLowerCase().trim();
    const expiresAt = calculateExpiry(durationValue, durationUnit);
    const createdAt = new Date().toISOString();

    const grantData = {
      id: cleanEmail,
      email: cleanEmail,
      durationValue: parseFloat(durationValue) || 1,
      durationUnit: durationUnit || "weeks",
      createdAt,
      expiresAt,
      issuedBy,
      status: "active"
    };

    // Save locally
    const existing = await this.getGrants();
    const filtered = existing.filter(g => g.email !== cleanEmail);
    const updated = [grantData, ...filtered];
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }

    // Sync to Firestore
    if (db) {
      try {
        await setDoc(doc(db, "developer_grants", cleanEmail), grantData);
      } catch (e) {
        console.warn("Firestore setDoc failed for grant:", e);
      }
    }

    return grantData;
  },

  // Revoke/remove a grant
  async removeGrant(targetEmail) {
    if (!targetEmail) return;
    const cleanEmail = targetEmail.toLowerCase().trim();
    const existing = await this.getGrants();
    const updated = existing.filter(g => g.email !== cleanEmail);
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }

    if (db) {
      try {
        await deleteDoc(doc(db, "developer_grants", cleanEmail));
      } catch (e) {
        console.warn("Firestore deleteDoc failed for grant:", e);
      }
    }
  },

  // Adjust grant duration (extend or reduce)
  async adjustGrant(targetEmail, deltaValue, deltaUnit, action = "add") {
    if (!targetEmail) return;
    const cleanEmail = targetEmail.toLowerCase().trim();
    const grants = await this.getGrants();
    const current = grants.find(g => g.email === cleanEmail);
    
    let baseDate = current?.expiresAt ? new Date(current.expiresAt) : new Date();
    if (baseDate < new Date()) baseDate = new Date();

    const num = parseFloat(deltaValue) || 1;
    const multiplier = action === "subtract" ? -1 : 1;

    if (deltaUnit === "days") {
      baseDate.setDate(baseDate.getDate() + (num * multiplier));
    } else if (deltaUnit === "weeks") {
      baseDate.setDate(baseDate.getDate() + (num * 7 * multiplier));
    } else if (deltaUnit === "months") {
      baseDate.setMonth(baseDate.getMonth() + (num * multiplier));
    }

    const updatedExpiry = baseDate.toISOString();
    return await this.grantFreePremium(cleanEmail, deltaValue, deltaUnit, current?.issuedBy || "Developer");
  },

  // Check grant status for a given email
  async checkGrantStatus(userEmail) {
    if (!userEmail) return { isGranted: false };
    const cleanEmail = userEmail.toLowerCase().trim();

    // Master developer always active
    if (cleanEmail === "amitkumarsingh24688@gmail.com") {
      return { isGranted: true, isMaster: true, expiresAt: new Date(Date.now() + 100*365*86400*1000).toISOString() };
    }

    const grants = await this.getGrants();
    const match = grants.find(g => g.email === cleanEmail);
    if (!match) return { isGranted: false };

    const expTime = new Date(match.expiresAt).getTime();
    const nowTime = Date.now();
    if (expTime > nowTime) {
      const diffMs = expTime - nowTime;
      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return {
        isGranted: true,
        expiresAt: match.expiresAt,
        days,
        hours,
        mins,
        grant: match
      };
    }

    return { isGranted: false, isExpired: true };
  }
};
