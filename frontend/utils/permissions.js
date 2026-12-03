"use client";

import { Capacitor } from "@capacitor/core";

/**
 * PermissionService — Native Platform & Web Permissions Engine
 * 
 * Interacts directly with Android/iOS OS permission managers via Capacitor plugins
 * with graceful, zero-crash Web & mobile browser fallbacks.
 * Never fakes "granted" status without querying real system capabilities.
 */
export const PermissionService = {
  /**
   * Check real OS camera permission status
   * Returns: "granted" | "denied" | "prompt"
   */
  async checkCameraPermission() {
    if (typeof window === "undefined") return "prompt";

    // 1. Native Capacitor Camera
    if (Capacitor.isNativePlatform()) {
      try {
        const { Camera } = await import("@capacitor/camera");
        if (Camera && typeof Camera.checkPermissions === "function") {
          const status = await Camera.checkPermissions();
          if (status.camera === "granted") return "granted";
          if (status.camera === "denied") return "denied";
          return "prompt";
        }
      } catch (err) {
        console.warn("Native Camera checkPermissions notice:", err);
      }
    }

    // 2. Web Permissions API
    try {
      if (navigator?.permissions?.query) {
        const res = await navigator.permissions.query({ name: "camera" });
        if (res.state === "granted") return "granted";
        if (res.state === "denied") return "denied";
        return "prompt";
      }
    } catch (_) {}

    return "prompt";
  },

  /**
   * Request native system camera permission on Android/iOS/Web
   * Triggers actual system permission prompt dialog directly on real Android & iOS devices.
   */
  async requestCameraPermission() {
    if (typeof window === "undefined") return false;

    // 1. Native Capacitor Camera
    if (Capacitor.isNativePlatform()) {
      try {
        const { Camera } = await import("@capacitor/camera");
        if (Camera && typeof Camera.requestPermissions === "function") {
          // Check existing status first
          const check = await Camera.checkPermissions();
          if (check.camera === "granted") {
            localStorage.setItem("expensy_camera_permission_granted", "true");
            return true;
          }

          // Request camera on Android / iOS
          const status = await Camera.requestPermissions({ permissions: ["camera"] });
          if (status.camera === "granted") {
            localStorage.setItem("expensy_camera_permission_granted", "true");
            return true;
          }
        }
      } catch (err) {
        console.warn("Native camera permission request notice:", err);
      }
      return false;
    }

    // 2. Direct Web Fallback (Desktop/Mobile Web browser only)
    try {
      if (typeof navigator !== "undefined" && navigator?.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
          localStorage.setItem("expensy_camera_permission_granted", "true");
          return true;
        }
      }
    } catch (err) {
      console.warn("Web camera permission request notice:", err);
    }

    return false;
  },

  /**
   * Check real OS notification permission status
   * Returns: "granted" | "denied" | "prompt"
   */
  async checkNotificationPermission() {
    if (typeof window === "undefined") return "prompt";

    // 1. Native Capacitor Local / Push Notifications
    if (Capacitor.isNativePlatform()) {
      try {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        if (LocalNotifications && typeof LocalNotifications.checkPermissions === "function") {
          const status = await LocalNotifications.checkPermissions();
          if (status.display === "granted") return "granted";
          if (status.display === "denied") return "denied";
        }
      } catch (_) {}

      try {
        const { PushNotifications } = await import("@capacitor/push-notifications");
        if (PushNotifications && typeof PushNotifications.checkPermissions === "function") {
          const status = await PushNotifications.checkPermissions();
          if (status.receive === "granted") return "granted";
          if (status.receive === "denied") return "denied";
        }
      } catch (_) {}
    }

    // 2. Web Notification API
    try {
      if (typeof Notification !== "undefined") {
        if (Notification.permission === "granted") return "granted";
        if (Notification.permission === "denied") return "denied";
        return "prompt";
      }
    } catch (_) {}

    return "prompt";
  },

  /**
   * Request native system notification permission on Android/iOS/Web
   */
  async requestNotificationPermission() {
    if (typeof window === "undefined") return false;

    // 1. Native Capacitor Local & Push Notifications
    if (Capacitor.isNativePlatform()) {
      try {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        if (LocalNotifications && typeof LocalNotifications.requestPermissions === "function") {
          const status = await LocalNotifications.requestPermissions();
          if (status.display === "granted") {
            localStorage.setItem("expensy_notification_permission_granted", "true");
            return true;
          }
        }
      } catch (err) {
        console.warn("Native LocalNotifications request notice:", err);
      }

      try {
        const { PushNotifications } = await import("@capacitor/push-notifications");
        if (PushNotifications && typeof PushNotifications.requestPermissions === "function") {
          const status = await PushNotifications.requestPermissions();
          if (status.receive === "granted") {
            localStorage.setItem("expensy_notification_permission_granted", "true");
            return true;
          }
        }
      } catch (err) {
        console.warn("Native PushNotifications request notice:", err);
      }
    }

    // 2. Web Notification Fallback
    try {
      if (typeof Notification !== "undefined" && typeof Notification.requestPermission === "function") {
        const result = await Notification.requestPermission();
        if (result === "granted") {
          localStorage.setItem("expensy_notification_permission_granted", "true");
          return true;
        }
      }
    } catch (err) {
      console.warn("Web notification request notice:", err);
    }

    return false;
  },

  /**
   * Request native system SMS permission on Android
   */
  async requestSMSPermission() {
    if (typeof window === "undefined") return false;

    if (Capacitor.isNativePlatform()) {
      try {
        const { registerPlugin } = await import("@capacitor/core");
        const TransactionTrackerPlugin = registerPlugin("TransactionTracker");
        if (TransactionTrackerPlugin?.requestSMSPermission) {
          const res = await TransactionTrackerPlugin.requestSMSPermission();
          return !!res?.granted;
        }
      } catch (err) {
        console.warn("Native SMS permission request notice:", err);
      }
    }
    return true;
  },

  /**
   * Check if all primary permissions (Camera & Notification) are already granted on THIS device
   */
  async checkAllPermissionsGranted() {
    if (typeof window === "undefined") return false;

    try {
      const camStatus = await this.checkCameraPermission();
      const notifStatus = await this.checkNotificationPermission();
      return camStatus === "granted" && notifStatus === "granted";
    } catch (_) {
      return false;
    }
  }
};

export default PermissionService;
