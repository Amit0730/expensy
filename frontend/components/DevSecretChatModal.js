"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, Send, MessageSquare, Shield, User, ArrowLeft, Check, CheckCheck, 
  Crown, Bell, RefreshCw, Image as ImageIcon, Camera, Loader2, Maximize2,
  Trash2, CheckSquare, Square
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { db } from "../utils/firebase";
import { hapticLight, hapticMedium, hapticSuccess, hapticHeavy } from "../utils/haptics";
import DeveloperFeedbacksView from "./DeveloperFeedbacksView";
import { subscribeToFeedbacksForDev } from "../utils/feedback";

function deduplicateMessages(msgList = []) {
  const result = [];
  
  for (const m of msgList) {
    if (!m) continue;
    const text = (m.text || "").trim();
    const sender = (m.sender || "").trim();
    const image = (m.image || "").trim();
    const timeMs = m.timestamp ? new Date(m.timestamp).getTime() : 0;
    
    // Check if an existing message in result already matches this message
    const isDuplicate = result.some((existing) => {
      // 1. Same Firestore document ID
      if (m.id && existing.id && m.id === existing.id) return true;
      
      // 2. Same sender and same content (text and image)
      if (existing.sender === sender && (existing.text || "").trim() === text && (existing.image || "").trim() === image) {
        const existingTimeMs = existing.timestamp ? new Date(existing.timestamp).getTime() : 0;
        // If timestamps are within 10 seconds of each other, or both 0
        if (Math.abs(existingTimeMs - timeMs) < 10000) {
          if (m.id && !existing.id) existing.id = m.id;
          return true;
        }
      }
      return false;
    });

    if (!isDuplicate) {
      result.push({ ...m });
    }
  }

  return result.sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
}

export default function DevSecretChatModal({ isOpen, onClose, timeEmoji = "🦉" }) {
  const { user, isDeveloper } = useAuth();
  const [phase, setPhase] = useState("EMOJI"); // "EMOJI" -> "HUB" -> "CHAT"
  const [conversations, setConversations] = useState([]); // List of users for Dev
  const [activeChatTarget, setActiveChatTarget] = useState(null); // { uid, name, email } for Dev chat
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [userUnreadCount, setUserUnreadCount] = useState(0);
  const [devTab, setDevTab] = useState("CONVERSATIONS"); // "CONVERSATIONS" | "FEEDBACKS"
  const [unreadFeedbacksCount, setUnreadFeedbacksCount] = useState(0);
  const [totalFeedbacksCount, setTotalFeedbacksCount] = useState(0);

  // Background Feedback Listener for Developer Tab Badge
  useEffect(() => {
    if (!isOpen || !isDeveloper) return;
    const unsub = subscribeToFeedbacksForDev(({ totalCount, unreadCount }) => {
      setTotalFeedbacksCount(totalCount);
      setUnreadFeedbacksCount(unreadCount);
    });
    return () => unsub();
  }, [isOpen, isDeveloper]);

  // Image Attachment & Lightbox States
  const [selectedImage, setSelectedImage] = useState(null);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [previewModalImage, setPreviewModalImage] = useState(null);
  const fileInputRef = useRef(null);

  // Conversation Selection & Deletion for Dev
  const [selectedUids, setSelectedUids] = useState(new Set());
  const [isDeleting, setIsDeleting] = useState(false);

  const messagesEndRef = useRef(null);

  const handleToggleSelect = (uid, e) => {
    e?.stopPropagation?.();
    hapticLight();
    setSelectedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) {
        next.delete(uid);
      } else {
        next.add(uid);
      }
      return next;
    });
  };

  const handleSelectAll = (e) => {
    e?.stopPropagation?.();
    hapticLight();
    if (selectedUids.size === conversations.length) {
      setSelectedUids(new Set());
    } else {
      setSelectedUids(new Set(conversations.map((c) => c.userUid || c.uid)));
    }
  };

  const deleteConversationInternal = async (targetUid) => {
    if (!targetUid) return;

    // 1. Delete from Firestore
    if (db) {
      try {
        const { doc, deleteDoc, collection, getDocs } = await import("firebase/firestore");
        // Delete all messages in the subcollection
        const msgsSnap = await getDocs(collection(db, "dev_chats", targetUid, "messages"));
        const delMsgPromises = msgsSnap.docs.map((d) => deleteDoc(d.ref));
        await Promise.all(delMsgPromises);
        // Delete the parent dev_chat document
        await deleteDoc(doc(db, "dev_chats", targetUid));
      } catch (err) {
        console.warn("Firestore delete dev_chat warning:", err);
      }
    }

    // 2. Delete from LocalStorage
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(`expensy_dev_chat_${targetUid}`);
        localStorage.removeItem(`expensy_dev_chat_unread_${targetUid}`);
      } catch (_) {}
    }

    // 3. Update local state
    setConversations((prev) => prev.filter((c) => (c.userUid || c.uid) !== targetUid));
  };

  const handleDeleteSingle = async (targetUid, userName, e) => {
    e?.stopPropagation?.();
    hapticMedium();
    if (!confirm(`Delete conversation with ${userName || "this user"}? This will permanently remove all messages.`)) {
      return;
    }
    setIsDeleting(true);
    try {
      await deleteConversationInternal(targetUid);
      hapticHeavy();
      setSelectedUids((prev) => {
        const next = new Set(prev);
        next.delete(targetUid);
        return next;
      });
      if (activeChatTarget?.uid === targetUid) {
        setPhase("HUB");
        setActiveChatTarget(null);
      }
    } catch (err) {
      alert("Failed to delete chat: " + (err.message || err));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedUids.size === 0 || isDeleting) return;
    hapticMedium();
    if (!confirm(`Permanently delete ${selectedUids.size} selected conversation(s)?`)) {
      return;
    }
    setIsDeleting(true);
    try {
      const uidsArray = Array.from(selectedUids);
      await Promise.all(uidsArray.map((uid) => deleteConversationInternal(uid)));
      setSelectedUids(new Set());
      hapticHeavy();
    } catch (err) {
      alert("Failed to delete selected chats: " + (err.message || err));
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new CustomEvent("expensy-hide-bottom-nav", { detail: { hide: true } }));
      if (isDeveloper) {
        setPhase("HUB"); // Jump directly to Hub / Inbox for Developer!
      } else {
        setPhase("EMOJI");
      }
      setActiveChatTarget(null);
      setInputText("");
      return () => {
        window.dispatchEvent(new CustomEvent("expensy-hide-bottom-nav", { detail: { hide: false } }));
      };
    }
  }, [isOpen, isDeveloper]);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (phase === "CHAT") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, phase]);

  // ── 1. For Developer: Listen to all user conversations from Firestore + LocalStorage ─────
  useEffect(() => {
    if (!isOpen || !isDeveloper) return;

    let unsub = null;

    const loadConversations = async () => {
      let firestoreList = [];

      if (db) {
        try {
          const { collection, onSnapshot } = await import("firebase/firestore");
          const devChatsRef = collection(db, "dev_chats");

          unsub = onSnapshot(devChatsRef, (snapshot) => {
            firestoreList = snapshot.docs.map((doc) => ({
              uid: doc.id,
              ...doc.data(),
            }));
            mergeAndSetConversations(firestoreList);
          });
        } catch (err) {
          console.warn("Dev conversations listener error:", err);
        }
      }

      mergeAndSetConversations(firestoreList);
    };

    const mergeAndSetConversations = (fsList = []) => {
      const convMap = new Map();

      // 1. Add Firestore conversations
      fsList.forEach((c) => {
        const id = c.userUid || c.uid;
        if (id) {
          convMap.set(id, {
            uid: id,
            userUid: id,
            userName: c.userName || c.userEmail || "User",
            userEmail: c.userEmail || "",
            lastMessage: c.lastMessage || "",
            lastMessageTime: c.lastMessageTime || c.updatedAt || new Date().toISOString(),
            updatedAt: c.updatedAt || c.lastMessageTime || new Date().toISOString(),
          });
        }
      });

      // 2. Scan LocalStorage for any local dev chats backup
      if (typeof window !== "undefined") {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith("expensy_dev_chat_")) {
            const userUid = key.replace("expensy_dev_chat_", "");
            try {
              const msgs = JSON.parse(localStorage.getItem(key) || "[]");
              if (Array.isArray(msgs) && msgs.length > 0) {
                const lastMsg = msgs[msgs.length - 1];
                if (!convMap.has(userUid)) {
                  convMap.set(userUid, {
                    uid: userUid,
                    userUid: userUid,
                    userName: lastMsg.senderName || lastMsg.senderEmail || "User",
                    userEmail: lastMsg.senderEmail || "",
                    lastMessage: lastMsg.text || "",
                    lastMessageTime: lastMsg.timestamp || new Date().toISOString(),
                    updatedAt: lastMsg.timestamp || new Date().toISOString(),
                  });
                }
              }
            } catch (_) {}
          }
        }
      }

      // Convert Map to array and sort by newest message time descending
      const result = Array.from(convMap.values()).sort(
        (a, b) => new Date(b.lastMessageTime || b.updatedAt) - new Date(a.lastMessageTime || a.updatedAt)
      );

      setConversations(result);
    };

    loadConversations();

    return () => {
      if (unsub) unsub();
    };
  }, [isOpen, isDeveloper]);

  // ── 2. For Normal User: Listen to user's conversation with Dev ──────────
  useEffect(() => {
    if (!isOpen || isDeveloper || !user?.uid) return;

    let unsub = null;
    const userUid = user.uid;

    const combineUserMessages = (cloudMsgs = []) => {
      let localMsgs = [];
      if (typeof window !== "undefined") {
        try {
          localMsgs = JSON.parse(localStorage.getItem(`expensy_dev_chat_${userUid}`) || "[]");
        } catch (_) {}
      }

      const combined = deduplicateMessages([...cloudMsgs, ...localMsgs]);
      setMessages(combined);

      if (typeof window !== "undefined" && combined.length > 0) {
        try {
          localStorage.setItem(`expensy_dev_chat_${userUid}`, JSON.stringify(combined));
        } catch (_) {}
      }

      // Calculate unread count sent by dev
      const unread = combined.filter((m) => m.sender === "dev" && !m.read).length;
      setUserUnreadCount(unread);
    };

    const loadUserMessages = async () => {
      let fsMsgs = [];
      if (db) {
        try {
          const { collection, onSnapshot, query, orderBy } = await import("firebase/firestore");
          const messagesRef = collection(db, "dev_chats", userUid, "messages");
          const q = query(messagesRef, orderBy("timestamp", "asc"));

          unsub = onSnapshot(q, (snapshot) => {
            fsMsgs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            combineUserMessages(fsMsgs);
          });
        } catch (err) {
          console.warn("User dev chat listener error:", err);
        }
      }
      combineUserMessages(fsMsgs);
    };

    loadUserMessages();

    return () => {
      if (unsub) unsub();
    };
  }, [isOpen, isDeveloper, user?.uid]);

  // ── 3. Listen to messages of active chat target (for Developer viewing user) ─
  useEffect(() => {
    if (!isOpen || !isDeveloper || !activeChatTarget?.uid) return;

    let unsub = null;
    const targetUid = activeChatTarget.uid;

    const combineDevMessages = (cloudMsgs = []) => {
      let localMsgs = [];
      if (typeof window !== "undefined") {
        try {
          localMsgs = JSON.parse(localStorage.getItem(`expensy_dev_chat_${targetUid}`) || "[]");
        } catch (_) {}
      }

      const combined = deduplicateMessages([...cloudMsgs, ...localMsgs]);
      setMessages(combined);

      if (typeof window !== "undefined" && combined.length > 0) {
        try {
          localStorage.setItem(`expensy_dev_chat_${targetUid}`, JSON.stringify(combined));
        } catch (_) {}
      }
    };

    const loadMessages = async () => {
      let fsMsgs = [];

      if (db) {
        try {
          const { collection, onSnapshot, query, orderBy, updateDoc } = await import("firebase/firestore");
          const messagesRef = collection(db, "dev_chats", targetUid, "messages");
          const q = query(messagesRef, orderBy("timestamp", "asc"));

          unsub = onSnapshot(q, (snapshot) => {
            fsMsgs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            combineDevMessages(fsMsgs);

            // Mark user messages as read by developer
            snapshot.docs.forEach((d) => {
              if (d.data().sender === "user" && !d.data().read) {
                updateDoc(d.ref, { read: true }).catch(() => {});
              }
            });
          });
        } catch (err) {
          console.warn("Dev active chat listener error:", err);
        }
      }

      combineDevMessages(fsMsgs);
    };

    loadMessages();

    return () => {
      if (unsub) unsub();
    };
  }, [isOpen, isDeveloper, activeChatTarget?.uid]);

  // ── Image Attachment Picker & Compressor ──────────────────────────────────
  const handleImageSelect = (e) => {
    const file = e.target?.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }

    hapticLight();
    setIsCompressingImage(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const maxDim = 1000;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
          setSelectedImage(compressedDataUrl);
        } catch (err) {
          console.warn("Canvas compression fallback:", err);
          setSelectedImage(event.target.result);
        } finally {
          setIsCompressingImage(false);
        }
      };
      img.onerror = () => {
        setIsCompressingImage(false);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // ── Send Message Handler ───────────────────────────────────────────────────
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed && !selectedImage) return;

    const targetUid = isDeveloper ? activeChatTarget?.uid : user?.uid;
    if (!targetUid) return;

    setSending(true);
    const imageToSend = selectedImage;
    setSelectedImage(null);
    setInputText("");
    hapticMedium();

    const senderRole = isDeveloper ? "dev" : "user";
    const senderName = isDeveloper ? "Amit (Developer)" : (user?.name || user?.email?.split("@")[0] || "User");
    const nowIso = new Date().toISOString();

    const newMsg = {
      text: trimmed,
      image: imageToSend || null,
      sender: senderRole,
      senderName,
      senderEmail: user?.email || "",
      timestamp: nowIso,
      read: false,
    };

    // Save to Firestore
    try {
      if (db) {
        const { collection, addDoc, doc, setDoc } = await import("firebase/firestore");
        // Add message to subcollection
        const docRef = await addDoc(collection(db, "dev_chats", targetUid, "messages"), newMsg);
        if (docRef?.id) {
          newMsg.id = docRef.id;
        }

        // Update root doc for conversation list summary
        await setDoc(
          doc(db, "dev_chats", targetUid),
          {
            userUid: targetUid,
            userName: isDeveloper ? (activeChatTarget?.name || "User") : (user?.name || "User"),
            userEmail: isDeveloper ? (activeChatTarget?.email || "") : (user?.email || ""),
            lastMessage: trimmed || "📷 [Photo Attachment]",
            lastMessageTime: nowIso,
            lastSender: senderRole,
            updatedAt: nowIso,
          },
          { merge: true }
        );
      }
    } catch (err) {
      console.warn("Firestore send message fallback to local:", err);
    } finally {
      // Save to local backup as well (prevent duplicate push)
      if (typeof window !== "undefined") {
        const localKey = `expensy_dev_chat_${targetUid}`;
        try {
          const existing = JSON.parse(localStorage.getItem(localKey) || "[]");
          const exists = existing.some(
            (m) => m.timestamp === newMsg.timestamp && m.text === newMsg.text && m.sender === newMsg.sender
          );
          if (!exists) {
            existing.push(newMsg);
            localStorage.setItem(localKey, JSON.stringify(existing));
          }
        } catch (_) {}
      }

      setMessages((prev) => deduplicateMessages([...prev, newMsg]));
      setSending(false);
      hapticSuccess();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: "100vw",
          height: "100vh",
          height: "100dvh",
          zIndex: 9999999,
          background: "rgba(15, 23, 42, 0.8)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "max(16px, env(safe-area-inset-top, 16px)) 16px max(16px, env(safe-area-inset-bottom, 16px)) 16px",
          boxSizing: "border-box",
        }}
      >
        {/* ── PHASE 1: Center Floating Time Emoji Screen (For normal users) ── */}
        {phase === "EMOJI" && !isDeveloper && (
          <motion.div
            initial={{ scale: 0.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.2, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            onClick={() => {
              hapticSuccess();
              setPhase("HUB");
            }}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              width: "100%",
              maxWidth: "400px",
              cursor: "pointer",
              userSelect: "none",
              margin: "auto",
            }}
          >
            {/* Pulsing Aura Circle */}
            <div
              style={{
                position: "relative",
                width: "160px",
                height: "160px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, rgba(139, 92, 246, 0.25), rgba(99, 102, 241, 0.25))",
                boxShadow: "0 0 60px rgba(139, 92, 246, 0.5), 0 0 100px rgba(99, 102, 241, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "2px solid rgba(255, 255, 255, 0.3)",
                margin: "0 auto",
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontSize: "80px",
                  lineHeight: "1",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "100%",
                  height: "100%",
                  textAlign: "center",
                  filter: "drop-shadow(0 10px 20px rgba(0,0,0,0.3))",
                  animation: "bounce 2s infinite ease-in-out",
                }}
              >
                {timeEmoji}
              </span>
            </div>

            <p
              style={{
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: "700",
                marginTop: "20px",
                letterSpacing: "0.5px",
                textShadow: "0 2px 10px rgba(0,0,0,0.5)",
                textAlign: "center",
                width: "100%",
              }}
            >
              Tap emoji to unlock Developer Channel ✨
            </p>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              style={{
                marginTop: "16px",
                background: "rgba(255, 255, 255, 0.15)",
                border: "none",
                borderRadius: "999px",
                color: "white",
                padding: "8px 20px",
                fontSize: "12px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              Dismiss
            </button>

            <style>{`
              @keyframes bounce {
                0%, 100% { transform: translateY(0) scale(1); }
                50% { transform: translateY(-12px) scale(1.06); }
              }
            `}</style>
          </motion.div>
        )}

        {/* ── PHASE 2 & 3: Dev Hub & 1-on-1 Chat Window ───────────────────── */}
        {(phase === "HUB" || phase === "CHAT" || isDeveloper) && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            style={{
              width: "100%",
              maxWidth: "480px",
              height: "100%",
              maxHeight: "calc(100dvh - 40px)",
              background: "var(--card-bg-solid, #0f172a)",
              borderRadius: "28px",
              boxShadow: "0 25px 60px rgba(0, 0, 0, 0.5)",
              border: "1px solid var(--border-color, rgba(255, 255, 255, 0.15))",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Modal Top Bar */}
            <div
              style={{
                padding: "16px 20px",
                background: "var(--bg-secondary, rgba(255,255,255,0.04))",
                borderBottom: "1px solid var(--border-color, rgba(255,255,255,0.1))",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {phase === "CHAT" && isDeveloper && (
                  <button
                    onClick={() => {
                      hapticLight();
                      setPhase("HUB");
                      setActiveChatTarget(null);
                    }}
                    style={{ background: "none", border: "none", color: "var(--text-main, #fff)", cursor: "pointer" }}
                  >
                    <ArrowLeft size={20} />
                  </button>
                )}
                <div style={{ width: "36px", height: "36px", borderRadius: "12px", background: "linear-gradient(135deg, #8b5cf6, #6366f1)", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
                  <Shield size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main, #ffffff)", margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                    {phase === "CHAT"
                      ? (isDeveloper ? (activeChatTarget?.name || "User Chat") : "Chat with Developer (Amit)")
                      : "Expensy Developer Hub"}
                  </h3>
                  <p style={{ fontSize: "11px", color: "var(--text-muted, #94a3b8)", margin: 0 }}>
                    {phase === "CHAT" ? "Direct 1-on-1 Private Messaging" : "Direct Support & Developer Access"}
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {phase === "CHAT" && isDeveloper && activeChatTarget && (
                  <button
                    onClick={(e) => handleDeleteSingle(activeChatTarget.uid, activeChatTarget.name, e)}
                    disabled={isDeleting}
                    title="Delete Conversation"
                    style={{
                      background: "rgba(239, 68, 68, 0.12)",
                      border: "1px solid rgba(239, 68, 68, 0.25)",
                      borderRadius: "50%",
                      width: "32px",
                      height: "32px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#ef4444",
                      cursor: isDeleting ? "not-allowed" : "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}

                <button
                  onClick={() => {
                    hapticLight();
                    onClose();
                  }}
                  style={{
                    background: "rgba(255,255,255,0.1)",
                    border: "none",
                    borderRadius: "50%",
                    width: "32px",
                    height: "32px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--text-main, #fff)",
                    cursor: "pointer",
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* ── HUB VIEW (Option Screen) ─────────────────────────────────── */}
            {phase === "HUB" && (
              <div style={{ padding: "20px", flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
                {/* FOR NORMAL USER: Chat with Dev Button */}
                {!isDeveloper ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px", height: "100%", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
                    <div style={{ width: "72px", height: "72px", borderRadius: "24px", background: "rgba(99, 102, 241, 0.15)", color: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "8px" }}>
                      <MessageSquare size={36} />
                    </div>

                    <div>
                      <h4 style={{ fontSize: "18px", fontWeight: "800", color: "var(--text-main, #ffffff)", margin: "0 0 6px" }}>
                        Talk Directly with Developer
                      </h4>
                      <p style={{ fontSize: "13px", color: "var(--text-muted, #94a3b8)", margin: 0, maxWidth: "300px", lineHeight: "1.5" }}>
                        Have questions, feature ideas, or issues? Send a direct 1-on-1 message to Amit (Creator of Expensy).
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        hapticSuccess();
                        setPhase("CHAT");
                      }}
                      style={{
                        position: "relative",
                        width: "100%",
                        maxWidth: "320px",
                        padding: "14px 20px",
                        borderRadius: "20px",
                        background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                        color: "#ffffff",
                        fontWeight: "800",
                        fontSize: "15px",
                        border: "none",
                        cursor: "pointer",
                        boxShadow: "0 10px 25px rgba(99, 102, 241, 0.4)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "10px",
                        marginTop: "12px",
                      }}
                    >
                      <MessageSquare size={20} />
                      Chat with Dev
                      {/* Unread Message Badge */}
                      {userUnreadCount > 0 && (
                        <span
                          style={{
                            background: "#ef4444",
                            color: "white",
                            fontSize: "11px",
                            fontWeight: "800",
                            padding: "2px 8px",
                            borderRadius: "999px",
                            boxShadow: "0 2px 6px rgba(239,68,68,0.4)",
                          }}
                        >
                          {userUnreadCount} NEW
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  /* FOR DEVELOPER: User Conversations & Feedbacks Hub */
                  <div>
                    {/* Developer Hub Navigation Tabs */}
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        marginBottom: "16px",
                        background: "var(--bg-secondary, rgba(255, 255, 255, 0.06))",
                        padding: "4px",
                        borderRadius: "14px",
                        border: "1px solid var(--border-color, rgba(255, 255, 255, 0.1))"
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          hapticLight();
                          setDevTab("CONVERSATIONS");
                        }}
                        style={{
                          flex: 1,
                          padding: "8px 12px",
                          borderRadius: "10px",
                          border: "none",
                          background: devTab === "CONVERSATIONS" ? "linear-gradient(135deg, #8b5cf6, #6366f1)" : "transparent",
                          color: devTab === "CONVERSATIONS" ? "#ffffff" : "var(--text-muted, #94a3b8)",
                          fontSize: "12.5px",
                          fontWeight: "700",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          transition: "all 0.15s ease"
                        }}
                      >
                        <MessageSquare size={14} />
                        <span>Conversations ({conversations.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          hapticLight();
                          setDevTab("FEEDBACKS");
                        }}
                        style={{
                          flex: 1,
                          padding: "8px 12px",
                          borderRadius: "10px",
                          border: "none",
                          background: devTab === "FEEDBACKS" ? "linear-gradient(135deg, #8b5cf6, #6366f1)" : "transparent",
                          color: devTab === "FEEDBACKS" ? "#ffffff" : "var(--text-muted, #94a3b8)",
                          fontSize: "12.5px",
                          fontWeight: "700",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          transition: "all 0.15s ease"
                        }}
                      >
                        <span>💜 Feedbacks</span>
                        <span style={{ opacity: 0.85 }}>({totalFeedbacksCount})</span>
                        {unreadFeedbacksCount > 0 && (
                          <span
                            style={{
                              background: "#ef4444",
                              color: "#ffffff",
                              fontSize: "10px",
                              fontWeight: "900",
                              padding: "1px 6px",
                              borderRadius: "999px"
                            }}
                          >
                            {unreadFeedbacksCount} NEW
                          </span>
                        )}
                      </button>
                    </div>

                    {devTab === "FEEDBACKS" ? (
                      <DeveloperFeedbacksView onUnreadCountChange={setUnreadFeedbacksCount} />
                    ) : (
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
                          <h4 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-muted, #94a3b8)", margin: 0, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                            User Conversations ({conversations.length})
                          </h4>

                      {conversations.length > 0 && (
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          {selectedUids.size > 0 && (
                            <button
                              type="button"
                              onClick={handleDeleteSelected}
                              disabled={isDeleting}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                                background: "rgba(239, 68, 68, 0.12)",
                                border: "1px solid rgba(239, 68, 68, 0.3)",
                                borderRadius: "10px",
                                padding: "5px 10px",
                                color: "#ef4444",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: isDeleting ? "not-allowed" : "pointer",
                              }}
                            >
                              <Trash2 size={13} />
                              Delete ({selectedUids.size})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleSelectAll}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              background: selectedUids.size === conversations.length && conversations.length > 0
                                ? "rgba(99, 102, 241, 0.15)"
                                : "var(--bg-secondary, rgba(255,255,255,0.06))",
                              border: "1px solid var(--border-color, rgba(255,255,255,0.1))",
                              borderRadius: "10px",
                              padding: "5px 10px",
                              color: selectedUids.size === conversations.length && conversations.length > 0
                                ? "var(--primary-blue, #6366f1)"
                                : "var(--text-muted, #94a3b8)",
                              fontSize: "12px",
                              fontWeight: "700",
                              cursor: "pointer",
                            }}
                          >
                            {selectedUids.size === conversations.length && conversations.length > 0 ? (
                              <>
                                <CheckSquare size={13} color="#6366f1" />
                                Deselect All
                              </>
                            ) : (
                              <>
                                <Square size={13} />
                                Select All
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {conversations.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "40px 16px", color: "var(--text-muted, #94a3b8)" }}>
                        <p style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>No user messages yet.</p>
                        <p style={{ margin: "4px 0 0", fontSize: "12px" }}>When users message you via the secret channel, their names will appear here.</p>
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        {conversations.map((conv) => {
                          const convUid = conv.userUid || conv.uid;
                          const isSelected = selectedUids.has(convUid);

                          return (
                            <div
                              key={conv.uid}
                              onClick={() => {
                                hapticMedium();
                                setActiveChatTarget({ uid: convUid, name: conv.userName || conv.userEmail || "User", email: conv.userEmail || "" });
                                setPhase("CHAT");
                              }}
                              style={{
                                padding: "12px 14px",
                                borderRadius: "18px",
                                background: isSelected
                                  ? "rgba(99, 102, 241, 0.1)"
                                  : "var(--bg-secondary, rgba(255,255,255,0.05))",
                                border: isSelected
                                  ? "1px solid rgba(99, 102, 241, 0.4)"
                                  : "1px solid var(--border-color, rgba(255,255,255,0.1))",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                cursor: "pointer",
                                transition: "transform 0.15s, background 0.15s",
                                gap: "10px",
                              }}
                            >
                              {/* Selection Checkbox */}
                              <button
                                type="button"
                                onClick={(e) => handleToggleSelect(convUid, e)}
                                title={isSelected ? "Deselect" : "Select"}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  padding: "4px",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: isSelected ? "var(--primary-blue, #6366f1)" : "var(--text-muted, #94a3b8)",
                                }}
                              >
                                {isSelected ? <CheckSquare size={18} color="#6366f1" /> : <Square size={18} />}
                              </button>

                              {/* Avatar & User Info */}
                              <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
                                <div style={{ width: "42px", height: "42px", borderRadius: "50%", background: "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", fontSize: "16px", flexShrink: 0 }}>
                                  {(conv.userName || conv.userEmail || "U")[0].toUpperCase()}
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                                    <h5 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main, #ffffff)", margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                                      {conv.userName || conv.userEmail || "User"}
                                    </h5>
                                    <span style={{ fontSize: "10px", color: "var(--text-muted, #94a3b8)", flexShrink: 0, marginLeft: "6px" }}>
                                      {conv.lastMessageTime ? new Date(conv.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                                    </span>
                                  </div>
                                  <p style={{ fontSize: "12px", color: "var(--text-muted, #94a3b8)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {conv.lastMessage || "Click to start chat..."}
                                  </p>
                                </div>
                              </div>

                              {/* Single Delete Button */}
                              <button
                                type="button"
                                onClick={(e) => handleDeleteSingle(convUid, conv.userName || conv.userEmail, e)}
                                disabled={isDeleting}
                                title="Delete this chat"
                                style={{
                                  background: "rgba(239, 68, 68, 0.08)",
                                  border: "1px solid rgba(239, 68, 68, 0.2)",
                                  borderRadius: "10px",
                                  padding: "8px",
                                  color: "#ef4444",
                                  cursor: isDeleting ? "not-allowed" : "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── CHAT VIEW (1-on-1 Conversation Page) ───────────────────── */}
            {phase === "CHAT" && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                {/* Messages List Area */}
                <div style={{ flex: 1, padding: "16px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
                  {messages.length === 0 ? (
                    <div style={{ textAlign: "center", marginTop: "auto", marginBottom: "auto", color: "var(--text-muted, #94a3b8)" }}>
                      <span style={{ fontSize: "32px", display: "block", marginBottom: "8px" }}>👋</span>
                      <p style={{ margin: "0 0 4px", fontSize: "14px", fontWeight: "700", color: "var(--text-main, #ffffff)" }}>
                        Start of Direct Conversation
                      </p>
                      <p style={{ margin: 0, fontSize: "12px" }}>
                        Messages sent here go directly to the developer's desk.
                      </p>
                    </div>
                  ) : (
                    messages.map((m, index) => {
                      const isSelf = isDeveloper ? m.sender === "dev" : m.sender === "user";
                      const msgKey = m.id || `${m.timestamp || ""}_${m.sender || ""}_${m.text || ""}_${index}`;
                      return (
                        <div
                          key={msgKey}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: isSelf ? "flex-end" : "flex-start",
                          }}
                        >
                          <div
                            style={{
                              maxWidth: "80%",
                              padding: m.image && !m.text ? "4px" : "12px 16px",
                              borderRadius: isSelf ? "20px 20px 4px 20px" : "20px 20px 20px 4px",
                              background: isSelf
                                ? "linear-gradient(135deg, #6366f1, #8b5cf6)"
                                : "var(--bg-secondary, rgba(255,255,255,0.08))",
                              color: isSelf ? "#ffffff" : "var(--text-main, #ffffff)",
                              fontSize: "14px",
                              lineHeight: "1.4",
                              fontWeight: "500",
                              boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                              border: isSelf ? "none" : "1px solid var(--border-color, rgba(255,255,255,0.1))",
                              overflow: "hidden"
                            }}
                          >
                            {/* Sender badge if dev reply */}
                            {m.sender === "dev" && !isSelf && (
                              <div style={{ fontSize: "10px", fontWeight: "800", color: "#a78bfa", marginBottom: "6px", display: "flex", alignItems: "center", gap: "4px", padding: m.image && !m.text ? "8px 12px 0" : "0" }}>
                                <Crown size={12} /> Developer (Amit)
                              </div>
                            )}

                            {/* Attached Image */}
                            {m.image && (
                              <div 
                                onClick={() => setPreviewModalImage(m.image)}
                                style={{ position: "relative", cursor: "pointer", borderRadius: "14px", overflow: "hidden" }}
                              >
                                <img
                                  src={m.image}
                                  alt="Chat Attachment"
                                  style={{
                                    width: "100%",
                                    maxHeight: "260px",
                                    objectFit: "cover",
                                    borderRadius: "14px",
                                    display: "block",
                                    marginBottom: m.text ? "8px" : "0"
                                  }}
                                />
                                <div style={{
                                  position: "absolute",
                                  bottom: "6px",
                                  right: "6px",
                                  background: "rgba(0,0,0,0.6)",
                                  padding: "3px 6px",
                                  borderRadius: "6px",
                                  color: "white",
                                  fontSize: "9.5px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "3px"
                                }}>
                                  <Maximize2 size={10} /> View
                                </div>
                              </div>
                            )}

                            {m.text ? (
                              <div style={{ padding: m.image ? "4px 6px 4px 6px" : "0" }}>
                                {m.text}
                              </div>
                            ) : null}
                          </div>
                          <span style={{ fontSize: "10px", color: "var(--text-muted, #94a3b8)", marginTop: "4px", padding: "0 4px" }}>
                            {m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Selected Image Preview Bar */}
                {selectedImage && (
                  <div style={{
                    padding: "8px 16px",
                    background: "var(--bg-secondary, rgba(255,255,255,0.08))",
                    borderTop: "1px solid var(--border-color, rgba(255,255,255,0.1))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between"
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <img
                        src={selectedImage}
                        alt="Selected Preview"
                        style={{
                          width: "42px",
                          height: "42px",
                          borderRadius: "8px",
                          objectFit: "cover",
                          border: "1.5px solid #8b5cf6"
                        }}
                      />
                      <div>
                        <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "var(--text-main, #ffffff)" }}>
                          Photo Attached
                        </p>
                        <p style={{ margin: 0, fontSize: "10.5px", color: "var(--text-muted, #94a3b8)" }}>
                          Ready to send with message
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        hapticLight();
                        setSelectedImage(null);
                      }}
                      style={{
                        background: "rgba(239, 68, 68, 0.15)",
                        border: "1px solid rgba(239, 68, 68, 0.3)",
                        borderRadius: "50%",
                        width: "28px",
                        height: "28px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#ef4444",
                        cursor: "pointer"
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* Input Bar */}
                <form
                  onSubmit={handleSendMessage}
                  style={{
                    padding: "12px 16px",
                    background: "var(--bg-secondary, rgba(255,255,255,0.05))",
                    borderTop: "1px solid var(--border-color, rgba(255,255,255,0.1))",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {/* Image Attachment Button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach Photo / Screenshot"
                    disabled={isCompressingImage || sending}
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "50%",
                      background: "var(--card-bg-solid, #1e293b)",
                      border: "1px solid var(--border-color, rgba(255,255,255,0.15))",
                      color: selectedImage ? "#10b981" : "var(--primary-blue, #8b5cf6)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      flexShrink: 0,
                      transition: "transform 0.15s, color 0.15s"
                    }}
                  >
                    {isCompressingImage ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <ImageIcon size={19} />
                    )}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={handleImageSelect}
                  />

                  <input
                    type="text"
                    placeholder="Type your message..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    style={{
                      flex: 1,
                      padding: "12px 16px",
                      borderRadius: "999px",
                      border: "1px solid var(--border-color, rgba(255,255,255,0.15))",
                      background: "var(--card-bg-solid, #1e293b)",
                      color: "var(--text-main, #ffffff)",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={sending || (!inputText.trim() && !selectedImage)}
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                      border: "none",
                      color: "white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      opacity: sending || (!inputText.trim() && !selectedImage) ? 0.5 : 1,
                      flexShrink: 0,
                    }}
                  >
                    <Send size={18} />
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        )}

        {/* ── Image Lightbox Fullscreen Modal ──────────────────────── */}
        {previewModalImage && (
          <div
            onClick={() => setPreviewModalImage(null)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99999999,
              background: "rgba(0, 0, 0, 0.92)",
              backdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px"
            }}
          >
            <button
              onClick={() => setPreviewModalImage(null)}
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                background: "rgba(255,255,255,0.2)",
                border: "none",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer"
              }}
            >
              <X size={20} />
            </button>

            <img
              src={previewModalImage}
              alt="Fullscreen Preview"
              style={{
                maxWidth: "92vw",
                maxHeight: "88vh",
                borderRadius: "16px",
                objectFit: "contain",
                boxShadow: "0 20px 50px rgba(0,0,0,0.5)"
              }}
            />
          </div>
        )}
      </div>
    </AnimatePresence>
  );
}
