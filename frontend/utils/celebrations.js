"use client";

export function triggerConfetti() {
  // Confetti effect trigger
}

export const CelebrationService = {
  triggerSuccess() {
    try {
      triggerConfetti();
    } catch (e) {
      console.warn("Celebration failed", e);
    }
  },
  triggerConfetti() {
    try {
      triggerConfetti();
    } catch (e) {
      console.warn("Celebration failed", e);
    }
  }
};

export default CelebrationService;

