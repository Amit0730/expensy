// frontend/components/GroupChat.js
"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Send, MessageSquare, AlertCircle, RefreshCw, Check, CheckCheck } from "lucide-react";
import { db } from "../utils/firebase";
import {
  collection,
  query,
  orderBy,
  limitToLast,
  onSnapshot,
  addDoc,
  serverTimestamp
} from "firebase/firestore";
import { hapticLight } from "../utils/haptics";

/**
 * Format message timestamp into a clean 12-hour string (e.g., "2:41 PM")
 */
function formatMessageTime(timestamp, fallbackTime) {
  try {
    let date = null;
    if (timestamp?.toDate) {
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else if (typeof timestamp === "number") {
      date = new Date(timestamp);
    } else if (fallbackTime) {
      date = new Date(fallbackTime);
    }
    if (!date || isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  } catch (_) {
    return "";
  }
}

/**
 * Format date divider (e.g., "Today", "Yesterday", "25 Aug")
 */
function formatDateDivider(timestamp, fallbackTime) {
  try {
    let date = null;
    if (timestamp?.toDate) {
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else if (typeof timestamp === "number") {
      date = new Date(timestamp);
    } else if (fallbackTime) {
      date = new Date(fallbackTime);
    }
    if (!date || isNaN(date.getTime())) return "";

    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    if (isToday) return "Today";

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();
    if (isYesterday) return "Yesterday";

    return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined });
  } catch (_) {
    return "";
  }
}

export default function GroupChat({ groupId, group, members = [], currentUser }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);

  const messagesEndRef = useRef(null);
  const isInitialScrollDone = useRef(false);
  const lastSendTimeRef = useRef(0);

  const currentUid = currentUser?.rawUid || currentUser?.canonicalId || currentUser?.uid || "";
  const isCurrentMember = Boolean(
    group?.memberIds && currentUid && group.memberIds.includes(currentUid)
  );

  // Map of members for fast avatar & display name lookup
  const membersMap = useMemo(() => {
    const map = new Map();
    members.forEach((m) => {
      if (m.uid) map.set(m.uid, m);
    });
    return map;
  }, [members]);

  const getMemberInfo = useCallback((uid, fallbackName, fallbackPhoto) => {
    const member = membersMap.get(uid);
    let name = member?.name || member?.displayName || fallbackName || "Member";
    if (name.includes("@")) {
      name = name.split("@")[0];
    }
    const photo = member?.photoURL || member?.profileImage || fallbackPhoto || null;
    return { name, photo };
  }, [membersMap]);

  // ── 1. Real-Time Firestore Message Listener ─────────────────────────────────
  useEffect(() => {
    if (!groupId || !db || !isCurrentMember) {
      setMessages([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSendError(null);
    isInitialScrollDone.current = false;

    const messagesCollection = collection(db, "groups", groupId, "messages");
    const q = query(messagesCollection, orderBy("createdAt", "asc"), limitToLast(60));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = [];
        snapshot.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...docSnap.data(),
            status: "sent"
          });
        });

        setMessages(list);
        setLoading(false);

        // Smooth scroll down to newest message
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: isInitialScrollDone.current ? "smooth" : "auto" });
          isInitialScrollDone.current = true;
        }, 60);
      },
      (err) => {
        console.warn("Group chat snapshot warning:", err);
        setLoading(false);
        setSendError("Unable to load live messages. Please check your network connection.");
      }
    );

    return () => {
      unsubscribe();
    };
  }, [groupId, isCurrentMember]);

  // ── 2. Send Message Handler with Optimistic UI ─────────────────────────────
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
    if (!text || sending || !groupId || !isCurrentMember || !currentUid) return;

    // Rate-limiting / duplicate tap protection (minimum 400ms between sends)
    const now = Date.now();
    if (now - lastSendTimeRef.current < 400) return;
    lastSendTimeRef.current = now;

    // Sanitize & length limit (max 1000 characters)
    const sanitizedText = text.slice(0, 1000);
    const tempId = `temp_${now}_${Math.random().toString(36).substring(2, 7)}`;

    const senderName = currentUser?.displayName || currentUser?.name || (currentUser?.email ? currentUser.email.split("@")[0] : "You");
    const senderPhoto = currentUser?.photoURL || currentUser?.profileImage || null;

    const optimisticMessage = {
      id: tempId,
      senderUid: currentUid,
      senderName,
      senderPhoto,
      text: sanitizedText,
      clientTimestamp: now,
      createdAt: null,
      status: "sending"
    };

    // Optimistic UI update
    setMessages((prev) => [...prev, optimisticMessage]);
    setInputText("");
    setSending(true);
    setSendError(null);
    hapticLight();

    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 40);

    try {
      if (!db) throw new Error("Firestore not initialized");

      const messagesCollection = collection(db, "groups", groupId, "messages");
      await addDoc(messagesCollection, {
        senderUid: currentUid,
        senderName,
        senderPhoto,
        text: sanitizedText,
        clientTimestamp: now,
        createdAt: serverTimestamp()
      });

      setSending(false);
    } catch (err) {
      console.error("Failed to send group message:", err);
      setSending(false);
      setSendError("Failed to send. Tap retry.");

      // Mark optimistic message as failed
      setMessages((prev) =>
        prev.map((msg) => (msg.id === tempId ? { ...msg, status: "failed" } : msg))
      );
    }
  };

  const handleRetry = async (failedMsg) => {
    if (!failedMsg || sending) return;
    setInputText(failedMsg.text);
    setMessages((prev) => prev.filter((m) => m.id !== failedMsg.id));
    setSendError(null);
  };

  return (
    <div
      style={{
        marginTop: "24px",
        background: "var(--card-bg)",
        borderRadius: "var(--radius-lg, 20px)",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-sm)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        transition: "all 0.2s ease"
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          padding: "14px 18px",
          borderBottom: "1px solid var(--border-color)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "var(--bg-secondary)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <MessageSquare size={17} color="var(--primary-blue)" />
          <p
            style={{
              fontSize: "14px",
              fontWeight: "700",
              color: "var(--heading-color, var(--text-main))",
              margin: 0
            }}
          >
            Group Discussion
          </p>
        </div>
        <span
          style={{
            fontSize: "11px",
            fontWeight: "600",
            color: "var(--text-muted)",
            background: "rgba(99, 102, 241, 0.08)",
            padding: "3px 8px",
            borderRadius: "10px"
          }}
        >
          {members.length} members
        </span>
      </div>

      {/* Messages Feed Area */}
      <div
        style={{
          padding: "16px",
          maxHeight: "360px",
          minHeight: "140px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "12px"
        }}
      >
        {loading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "32px 0",
              color: "var(--text-muted)",
              fontSize: "13px"
            }}
          >
            <RefreshCw size={16} className="animate-spin" />
            <span>Loading discussion...</span>
          </div>
        ) : messages.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "28px 12px",
              color: "var(--text-muted)"
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "rgba(99, 102, 241, 0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 10px",
                color: "var(--primary-blue)"
              }}
            >
              💬
            </div>
            <p style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 4px" }}>
              No messages yet
            </p>
            <p style={{ fontSize: "12px", margin: 0 }}>
              Start the conversation with your group members.
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.senderUid === currentUid;
            const prevMsg = messages[index - 1];
            const currentDateStr = formatDateDivider(msg.createdAt, msg.clientTimestamp);
            const prevDateStr = prevMsg ? formatDateDivider(prevMsg.createdAt, prevMsg.clientTimestamp) : null;
            const showDateDivider = currentDateStr && currentDateStr !== prevDateStr;

            const { name: senderName, photo: senderPhoto } = getMemberInfo(
              msg.senderUid,
              msg.senderName,
              msg.senderPhoto
            );
            const timeStr = formatMessageTime(msg.createdAt, msg.clientTimestamp);

            return (
              <React.Fragment key={msg.id || index}>
                {/* Date Divider */}
                {showDateDivider && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "8px 0"
                    }}
                  >
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: "700",
                        color: "var(--text-muted)",
                        background: "var(--bg-secondary)",
                        border: "1px solid var(--border-color)",
                        padding: "2px 10px",
                        borderRadius: "10px"
                      }}
                    >
                      {currentDateStr}
                    </span>
                  </div>
                )}

                {/* Message Item */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: isMe ? "flex-end" : "flex-start",
                    width: "100%"
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      gap: "8px",
                      maxWidth: "85%",
                      flexDirection: isMe ? "row-reverse" : "row"
                    }}
                  >
                    {/* Avatar for other members */}
                    {!isMe && (
                      <div
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius: "50%",
                          background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "12px",
                          fontWeight: "700",
                          flexShrink: 0,
                          overflow: "hidden"
                        }}
                      >
                        {senderPhoto ? (
                          <img
                            src={senderPhoto}
                            alt=""
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <span>{(senderName[0] || "M").toUpperCase()}</span>
                        )}
                      </div>
                    )}

                    {/* Speech Bubble */}
                    <div
                      style={{
                        background: isMe
                          ? "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))"
                          : "var(--bg-secondary)",
                        color: isMe ? "#ffffff" : "var(--text-main)",
                        borderRadius: "16px",
                        borderBottomRightRadius: isMe ? "3px" : "16px",
                        borderBottomLeftRadius: !isMe ? "3px" : "16px",
                        padding: "10px 14px",
                        border: isMe ? "none" : "1px solid var(--border-color)",
                        boxShadow: isMe ? "0 2px 8px rgba(99, 102, 241, 0.2)" : "var(--shadow-sm)",
                        wordBreak: "break-word",
                        fontSize: "13.5px",
                        lineHeight: "1.45"
                      }}
                    >
                      {!isMe && (
                        <p
                          style={{
                            fontSize: "11px",
                            fontWeight: "700",
                            color: "var(--primary-blue)",
                            margin: "0 0 4px"
                          }}
                        >
                          {senderName}
                        </p>
                      )}
                      <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{msg.text}</p>
                    </div>
                  </div>

                  {/* Metadata Row: Time & Status */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      marginTop: "3px",
                      paddingLeft: isMe ? 0 : "36px",
                      paddingRight: isMe ? "4px" : 0
                    }}
                  >
                    <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>{timeStr}</span>
                    {isMe && (
                      <span>
                        {msg.status === "sending" ? (
                          <RefreshCw size={10} color="var(--text-muted)" className="animate-spin" />
                        ) : msg.status === "failed" ? (
                          <button
                            onClick={() => handleRetry(msg)}
                            style={{
                              background: "none",
                              border: "none",
                              color: "var(--primary-red, #ef4444)",
                              fontSize: "10px",
                              fontWeight: "700",
                              cursor: "pointer",
                              padding: 0,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px"
                            }}
                          >
                            <AlertCircle size={10} /> Retry
                          </button>
                        ) : (
                          <CheckCheck size={11} color="var(--primary-blue)" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error Notice */}
      {sendError && (
        <div
          style={{
            padding: "8px 14px",
            background: "rgba(239, 68, 68, 0.1)",
            borderTop: "1px solid rgba(239, 68, 68, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "12px",
            color: "var(--primary-red, #ef4444)"
          }}
        >
          <span>{sendError}</span>
        </div>
      )}

      {/* Composer Input Bar */}
      <form
        onSubmit={handleSendMessage}
        style={{
          padding: "10px 14px",
          borderTop: "1px solid var(--border-color)",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          background: "var(--card-bg)"
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "var(--bg-secondary)",
            borderRadius: "var(--radius-md, 20px)",
            padding: "4px 14px",
            border: "1px solid var(--border-color)"
          }}
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Message group..."
            disabled={!isCurrentMember || sending}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: "14px",
              color: "var(--text-main)",
              padding: "8px 0"
            }}
          />
        </div>

        <button
          type="submit"
          disabled={!inputText.trim() || sending || !isCurrentMember}
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "50%",
            background: inputText.trim() && isCurrentMember
              ? "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))"
              : "var(--bg-secondary)",
            border: "none",
            color: inputText.trim() && isCurrentMember ? "#ffffff" : "var(--text-muted)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: inputText.trim() && isCurrentMember ? "pointer" : "default",
            boxShadow: inputText.trim() && isCurrentMember ? "0 3px 10px rgba(99, 102, 241, 0.3)" : "none",
            transition: "all 0.2s ease",
            flexShrink: 0
          }}
          title="Send message"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
