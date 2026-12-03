"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
    Users, Plus, ArrowLeft, Copy, Check, Trash2, LogOut, Crown, TrendingDown, 
    X, Receipt, Split, QrCode, Scan, Camera, Send, MessageSquare, Edit2, 
    CheckCheck, AlertCircle, RefreshCw, Sparkles, Smile, MoreVertical
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { db, auth } from "../../utils/firebase";
import {
    collection, doc, setDoc, getDoc, getDocs, addDoc,
    query, where, onSnapshot, serverTimestamp, deleteDoc,
    documentId, getDocsFromCache, orderBy, limitToLast
} from "firebase/firestore";
import { withTimeout, StorageService } from "../../utils/storage";
import QRScannerModal from "../../components/QRScannerModal";
import AppHeader from "../../components/AppHeader";
import { hapticLight, hapticMedium, hapticSuccess, hapticError } from "../../utils/haptics";

function getTimestampMs(timestamp, fallback) {
  try {
    if (timestamp?.toMillis) return timestamp.toMillis();
    if (timestamp?.toDate) return timestamp.toDate().getTime();
    if (timestamp instanceof Date) return timestamp.getTime();
    if (typeof timestamp === "number") return timestamp;
    if (typeof timestamp === "string") {
      const d = new Date(timestamp);
      if (!isNaN(d.getTime())) return d.getTime();
    }
    if (fallback) {
      if (typeof fallback === "number") return fallback;
      const d = new Date(fallback);
      if (!isNaN(d.getTime())) return d.getTime();
    }
  } catch (_) {}
  return Date.now();
}

function formatMessageTime(timestamp, fallback) {
  try {
    const ms = getTimestampMs(timestamp, fallback);
    const date = new Date(ms);
    return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  } catch (_) {
    return "";
  }
}

function formatDateDivider(timestamp, fallback) {
  try {
    const ms = getTimestampMs(timestamp, fallback);
    const date = new Date(ms);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return "Today";

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined
    });
  } catch (_) {
    return "Earlier";
  }
}

function generateCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function QRCodeSVG({ value, size = 200 }) {
  const gridCount = 21;
  const cellSize = size / gridCount;
  
  const str = String(value || "EXPENSY");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  
  const matrix = Array.from({ length: gridCount }, () => Array(gridCount).fill(false));
  
  const addFinderPattern = (r, c) => {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) {
        if (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4)) {
          matrix[r + i][c + j] = true;
        }
      }
    }
  };

  addFinderPattern(0, 0);                 // Top-Left
  addFinderPattern(0, gridCount - 7);     // Top-Right
  addFinderPattern(gridCount - 7, 0);     // Bottom-Left

  for (let i = 8; i < gridCount - 8; i++) {
    if (i % 2 === 0) {
      matrix[6][i] = true;
      matrix[i][6] = true;
    }
  }

  let charIdx = 0;
  let bitIdx = 0;
  for (let r = 0; r < gridCount; r++) {
    for (let c = 0; c < gridCount; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= gridCount - 8;
      const inBottomLeft = r >= gridCount - 8 && c < 8;
      const isTiming = r === 6 || c === 6;

      if (!inTopLeft && !inTopRight && !inBottomLeft && !isTiming) {
        const charCode = str.charCodeAt(charIdx % str.length);
        const bit = (charCode >> (bitIdx % 8)) & 1;
        const pseudoRand = Math.abs(Math.sin((r * gridCount + c + hash) * 999));
        matrix[r][c] = (bit === 1) ? (pseudoRand > 0.3) : (pseudoRand > 0.65);
        bitIdx++;
        if (bitIdx % 8 === 0) charIdx++;
      }
    }
  }

  const rects = [];
  for (let r = 0; r < gridCount; r++) {
    for (let c = 0; c < gridCount; c++) {
      if (matrix[r][c]) {
        rects.push(
          <rect
            key={`${r}-${c}`}
            x={c * cellSize}
            y={r * cellSize}
            width={cellSize + 0.3}
            height={cellSize + 0.3}
            fill="#0f172a"
          />
        );
      }
    }
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ borderRadius: "12px", background: "white", display: "block", margin: "0 auto" }}>
      {rects}
    </svg>
  );
}

export default function FamilyWalletPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { isOffline } = useData();
    const [isMounted, setIsMounted] = useState(false);
    const [groupsList, setGroupsList] = useState([]);
    const [group, setGroup] = useState(null);
    const [members, setMembers] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [messages, setMessages] = useState([]);
    const [joinCode, setJoinCode] = useState("");
    const [loading, setLoading] = useState(true);

    const [creating, setCreating] = useState(false);
    const [joining, setJoining] = useState(false);
    const [copied, setCopied] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [activeTab, setActiveTab] = useState("activity"); // activity | balances | members

    // Real-time Chat Composer States
    const [messageInput, setMessageInput] = useState("");
    const [sendingMessage, setSendingMessage] = useState(false);
    const [editingMessage, setEditingMessage] = useState(null);
    const timelineEndRef = useRef(null);
    const isInitialScrollDone = useRef(false);

    // QR Modals state
    const [showQrModal, setShowQrModal] = useState(false);
    const [showScanQrModal, setShowScanQrModal] = useState(false);

    const handleGoBack = () => {
        hapticLight();
        if (group) {
            setGroup(null);
            if (typeof window !== "undefined") {
                localStorage.removeItem("expensy_active_group_id");
            }
            return;
        }
        if (typeof window !== "undefined") {
            const urlParams = new URLSearchParams(window.location.search);
            const backTo = urlParams.get("backTo");
            if (backTo) {
                router.push(backTo);
                return;
            }
        }
        router.push("/profile");
    };

    // Hydration-safe initial state loading
    useEffect(() => {
        setIsMounted(true);
        if (typeof window !== "undefined") {
            const cached = localStorage.getItem("expensy_cached_groups");
            if (cached) {
                try {
                    const list = JSON.parse(cached);
                    if (Array.isArray(list) && list.length > 0) {
                        setGroupsList(list);
                        const activeId = localStorage.getItem("expensy_active_group_id");
                        if (activeId) {
                            const activeGroup = list.find(g => g.id === activeId);
                            if (activeGroup) setGroup(activeGroup);
                        }
                        setLoading(false);
                    }
                } catch (_) {}
            }
        }
    }, []);

    // Add Expense Modal State
    const [showAddModal, setShowAddModal] = useState(false);
    const [expenseReason, setExpenseReason] = useState("");
    const [expenseAmount, setExpenseAmount] = useState("");
    const [paidBy, setPaidBy] = useState("");
    const [splitType, setSplitType] = useState("EQUAL"); // EQUAL, EXACT, or DOUGE
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [customAmounts, setCustomAmounts] = useState({});
    const [addingExpense, setAddingExpense] = useState(false);
    const [editingExpenseId, setEditingExpenseId] = useState(null);
    const [markingPaidId, setMarkingPaidId] = useState(null);

    // Initialize paidBy and selectedMembers
    useEffect(() => {
        if (user?.uid && !paidBy) setPaidBy(user.uid);
    }, [user?.uid, paidBy]);

    useEffect(() => {
        if (members.length > 0 && selectedMembers.length === 0) {
            setSelectedMembers(members.map(m => m.uid));
        }
    }, [members, selectedMembers.length]);

    const calculateEqualSplit = () => {
        if (!expenseAmount || selectedMembers.length === 0) return {};
        const total = parseFloat(expenseAmount);
        const split = (total / selectedMembers.length).toFixed(2);
        const result = {};
        selectedMembers.forEach(uid => result[uid] = parseFloat(split));
        return result;
    };

    const handleSaveExpense = async () => {
        if (!expenseReason.trim() || !expenseAmount || !paidBy || selectedMembers.length === 0) return;
        setAddingExpense(true);
        try {
            let finalSplits = {};
            if (splitType === "EQUAL") {
                finalSplits = calculateEqualSplit();
            } else {
                finalSplits = customAmounts;
                const sum = Object.values(finalSplits).reduce((a, b) => a + (parseFloat(b) || 0), 0);
                if (Math.abs(sum - parseFloat(expenseAmount)) > 0.1) {
                    alert("Custom amounts must equal total amount!");
                    setAddingExpense(false);
                    return;
                }
            }

            if (editingExpenseId) {
                // Update existing expense
                const expenseRef = doc(db, "groups", group.id, "expenses", editingExpenseId);
                await setDoc(expenseRef, {
                    reason: expenseReason.trim(),
                    amount: parseFloat(expenseAmount),
                    paidBy,
                    splits: finalSplits,
                    splitType
                }, { merge: true });
            } else {
                // Create new expense in Firestore group
                const expenseRef = doc(collection(db, "groups", group.id, "expenses"));
                await setDoc(expenseRef, {
                    reason: expenseReason.trim(),
                    amount: parseFloat(expenseAmount),
                    paidBy,
                    addedBy: user.displayName || user.email || "Member",
                    date: new Date().toISOString().split("T")[0],
                    createdAt: serverTimestamp(),
                    splits: finalSplits,
                    splitType,
                    fromPersonalExpense: true,
                });

                // Save a personal expense for the payer (so it shows in their expenses list)
                // and store the cross-reference IDs for cascade deletion
                const personalExpenseId = String(Date.now());
                const personalExpense = {
                    id: personalExpenseId,
                    productName: expenseReason.trim(),
                    amount: parseFloat(expenseAmount),
                    date: new Date().toISOString().split("T")[0],
                    time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
                    category: "Split Expense",
                    groupId: group.id,
                    groupExpenseId: expenseRef.id,
                    groupName: group.name || "Group",
                };
                // Only save personal expense if the current user is the payer
                if (paidBy === user?.uid) {
                    await StorageService.saveExpense(personalExpense);
                    // Link personalExpenseId back to Firestore group expense for reverse-lookup
                    await setDoc(expenseRef, { personalExpenseId }, { merge: true });
                }

                // Send notifications to selected members (only for new split additions)
                try {
                    const notifPromises = selectedMembers
                        .filter(uid => uid !== user?.uid)
                        .map(uid => {
                            let amountOwed = finalSplits[uid] ? ` You owe ₹${finalSplits[uid].toLocaleString("en-IN")}.` : "";
                            return addDoc(collection(db, "users", uid, "notifications"), {
                                title: "New Split Expense 💸",
                                body: `${user.displayName || user.email || "Someone"} added '${expenseReason.trim()}' for ₹${expenseAmount}.${amountOwed}`,
                                type: "GROUP_EXPENSE",
                                groupId: group.id,
                                read: false,
                                createdAt: serverTimestamp(),
                            });
                        });
                    await Promise.all(notifPromises);
                } catch (err) { console.error("Failed to send expense notifications", err); }
            }

            setShowAddModal(false);
            setExpenseReason("");
            setExpenseAmount("");
            setCustomAmounts({});
            setEditingExpenseId(null);
        } catch (e) {
            alert("Failed to save expense: " + e.message);
        } finally {
            setAddingExpense(false);
        }
    };

    const calculateBalances = () => {
        const balances = {};
        if (!members || members.length === 0) return [];
        members.forEach(m => balances[m.uid] = 0);

        expenses.filter(e => !e.isPaid).forEach(exp => {
            const amount = parseFloat(exp.amount) || 0;
            if (amount <= 0) return;

            const payer = exp.paidBy || exp.paidByUid || exp.addedByUid || (user ? user.uid : null);
            let splits = exp.splits;

            if (!splits || typeof splits !== "object" || Object.keys(splits).length === 0) {
                splits = {};
                const splitVal = amount / (members.length || 1);
                members.forEach(m => splits[m.uid] = splitVal);
            }

            if (payer && balances[payer] !== undefined) {
                balances[payer] += amount;
            }

            Object.entries(splits).forEach(([uid, splitAmount]) => {
                const numVal = parseFloat(splitAmount) || 0;
                if (balances[uid] !== undefined) {
                    balances[uid] -= numVal;
                }
            });
        });

        const debtors = [];
        const creditors = [];
        Object.entries(balances).forEach(([uid, balance]) => {
            if (balance > 0.01) creditors.push({ uid, amount: balance });
            else if (balance < -0.01) debtors.push({ uid, amount: Math.abs(balance) });
        });

        const debts = [];
        let i = 0, j = 0;
        while (i < debtors.length && j < creditors.length) {
            const debtor = debtors[i];
            const creditor = creditors[j];
            const min = Math.min(debtor.amount, creditor.amount);
            debts.push({ from: debtor.uid, to: creditor.uid, amount: min });
            debtor.amount -= min;
            creditor.amount -= min;
            if (debtor.amount < 0.01) i++;
            if (creditor.amount < 0.01) j++;
        }
        return debts;
    };

    const debts = calculateBalances();

    const getMemberName = (uid) => {
        if (!uid) return "Unknown";
        const m = members.find(m => m.uid === uid);
        if (m) {
            let name = m.name || m.displayName || m.email;
            if (name && name.includes("@")) {
                name = name.split("@")[0];
            }
            return name || "Member";
        }
        if (uid.includes("@")) {
            return uid.split("@")[0];
        }
        return uid;
    };


    const handleNudge = (debt) => {
        const fromName = getMemberName(debt.from);
        const amount = debt.amount.toLocaleString("en-IN", {maximumFractionDigits: 0});
        const message = `Hey ${fromName}! Just a quick reminder to settle up our ₹${amount} debt in the '${group.name}' group on Expensy. 💸`;
        
        const receiver = members.find(m => m.uid === debt.from);
        const receiverPhone = receiver?.phone || receiver?.phoneNumber || "";
        let cleanPhone = receiverPhone.replace(/\D/g, "");
        if (cleanPhone.length === 10) {
            cleanPhone = "91" + cleanPhone; // Default to India country code if 10 digits
        }

        const whatsappUrl = cleanPhone 
            ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
            : `https://wa.me/?text=${encodeURIComponent(message)}`;

        window.open(whatsappUrl, '_blank');
    };

    // Load user's groups on mount
    useEffect(() => {
        if (!user?.uid || user.isGuest || !db) { setLoading(false); return; }
        
        // Instantly auto-select first group from cached list if not selected
        if (groupsList.length > 0 && !group) {
            setGroup(groupsList[0]);
        }

        // Prevent infinite "Loading..." hang when offline, unauthenticated in Firebase SDK, or slow/unreachable
        if ((typeof navigator !== "undefined" && !navigator.onLine) || !auth?.currentUser) {
            setLoading(false);
        }
        const fallbackTimer = setTimeout(() => {
            setLoading(false);
        }, 1500);

        const unsub = onSnapshot(
            query(collection(db, "groups"), where("memberIds", "array-contains", user.uid)),
            (snap) => {
                clearTimeout(fallbackTimer);
                const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                setGroupsList(list);
                if (typeof window !== "undefined") {
                    localStorage.setItem("expensy_cached_groups", JSON.stringify(list));
                }
                
                // Preserve active group selection
                setGroup(prev => {
                    const activeId = typeof window !== "undefined" ? localStorage.getItem("expensy_active_group_id") : null;
                    if (activeId) {
                        const match = list.find(g => g.id === activeId);
                        if (match) return match;
                    }
                    if (prev?.id) {
                        const updated = list.find(g => g.id === prev.id);
                        if (updated) return updated;
                    }
                    return list.length > 0 ? list[0] : null;
                });
                
                setLoading(false);
            },
            (err) => {
                clearTimeout(fallbackTimer);
                console.warn("Groups snapshot error:", err);
                setLoading(false);
            }
        );
        return () => {
            clearTimeout(fallbackTimer);
            unsub();
        };
    }, [user?.uid, user?.isGuest]);

    // Load members when selected group changes (Instant Cache-First + Guaranteed Fallback)
    const memberIdsString = group?.memberIds?.join(",");
    useEffect(() => {
        if (!group || !group.memberIds || group.memberIds.length === 0) {
            setMembers([]);
            return;
        }
        
        let isMounted = true;

        // 1. Instantly build guaranteed member list for ALL memberIds (0ms delay)
        let userCache = {};
        if (typeof window !== "undefined") {
            const cached = localStorage.getItem("expensy_cached_users");
            if (cached) {
                try { userCache = JSON.parse(cached); } catch (_) {}
            }
        }
        
        const initialMembers = group.memberIds.map(uid => {
            if (userCache[uid]) return { uid, ...userCache[uid] };
            if (uid === user?.uid) return { uid: user.uid, name: user.displayName || user.name || (user.email ? user.email.split('@')[0] : "You"), email: user.email || "" };
            return { uid, name: `Member (${uid.substring(0, 6)})`, email: "" };
        });
        
        setMembers(initialMembers);

        // 2. Fetch latest profile details from Firestore with short 2.5s timeout
        const loadMembers = async () => {
            try {
                const batches = [];
                for (let i = 0; i < group.memberIds.length; i += 30) {
                    batches.push(group.memberIds.slice(i, i + 30));
                }
                
                let results = [];
                try {
                    results = await withTimeout(Promise.all(
                        batches.map(batch => 
                            getDocs(query(collection(db, "users"), where(documentId(), "in", batch)))
                        )
                    ), 2500);
                } catch (err) {
                    console.warn("Network timeout fetching users, using cached fallback");
                    try {
                        results = await Promise.all(
                            batches.map(batch =>
                                getDocsFromCache(query(collection(db, "users"), where(documentId(), "in", batch)))
                            )
                        );
                    } catch (_) {}
                }
                
                if (!isMounted) return;
                
                const loadedUsersMap = {};
                (results || []).forEach(snap => {
                    if (snap && snap.docs) {
                        snap.docs.forEach(d => {
                            loadedUsersMap[d.id] = { uid: d.id, ...d.data() };
                        });
                    }
                });
                
                const updatedMembers = group.memberIds.map(uid => {
                    const found = loadedUsersMap[uid];
                    if (found) {
                        userCache[uid] = found;
                        return found;
                    }
                    if (userCache[uid]) return { uid, ...userCache[uid] };
                    if (uid === user?.uid) return { uid: user.uid, name: user.displayName || user.name || (user.email ? user.email.split('@')[0] : "You"), email: user.email || "" };
                    return { uid, name: `Member (${uid.substring(0, 6)})`, email: "" };
                });
                
                if (typeof window !== "undefined") {
                    localStorage.setItem("expensy_cached_users", JSON.stringify(userCache));
                    localStorage.setItem("expensy_family_members_" + group.id, JSON.stringify(updatedMembers));
                }
                
                setMembers(updatedMembers);
            } catch (err) {
                console.error("Failed to refresh members:", err);
            }
        };
        
        loadMembers();

        return () => { isMounted = false; };
    }, [group?.id, memberIdsString, user?.uid]);

    // Load group expenses (Cache-First + Snapshot)
    useEffect(() => {
        if (!group?.id || !db) return;
        
        // Instant local cache load
        if (typeof window !== "undefined") {
            const cachedExp = localStorage.getItem("expensy_cached_expenses_" + group.id);
            if (cachedExp) {
                try {
                    const parsed = JSON.parse(cachedExp);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        setExpenses(parsed);
                    }
                } catch (_) {}
            }
        }

        const unsub = onSnapshot(
            query(collection(db, "groups", group.id, "expenses")),
            (snap) => {
                const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                    .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
                setExpenses(list);
                if (typeof window !== "undefined") {
                    localStorage.setItem("expensy_cached_expenses_" + group.id, JSON.stringify(list));
                }
            },
            (err) => {
                console.warn("Expenses snapshot error:", err);
            }
        );
        return () => unsub();
    }, [group?.id]);

    // Load group messages in real-time
    useEffect(() => {
        if (!group?.id || !db) {
            setMessages([]);
            return;
        }

        isInitialScrollDone.current = false;
        const messagesCollection = collection(db, "groups", group.id, "messages");
        const q = query(messagesCollection, orderBy("createdAt", "asc"), limitToLast(80));

        const unsub = onSnapshot(
            q,
            (snap) => {
                const list = snap.docs.map(d => ({ id: d.id, ...d.data(), status: "sent" }));
                setMessages(list);

                setTimeout(() => {
                    timelineEndRef.current?.scrollIntoView({ behavior: isInitialScrollDone.current ? "smooth" : "auto" });
                    isInitialScrollDone.current = true;
                }, 80);
            },
            (err) => {
                console.warn("Messages snapshot warning:", err);
            }
        );
        return () => unsub();
    }, [group?.id]);

    // Unified Timeline Feed (Chat Messages + Split Expenses)
    const timelineItems = useMemo(() => {
        const msgs = messages.map(m => ({
            ...m,
            itemType: "message",
            sortTime: getTimestampMs(m.createdAt, m.clientTimestamp)
        }));

        const exps = expenses.map(e => ({
            ...e,
            itemType: "expense",
            sortTime: getTimestampMs(e.createdAt, e.date)
        }));

        return [...msgs, ...exps].sort((a, b) => a.sortTime - b.sortTime);
    }, [messages, expenses]);

    // Group items by date for timeline dividers
    const groupedTimeline = useMemo(() => {
        const groups = [];
        let currentGroup = null;

        timelineItems.forEach(item => {
            const dateLabel = formatDateDivider(item.createdAt || item.date, item.clientTimestamp);
            if (!currentGroup || currentGroup.dateLabel !== dateLabel) {
                currentGroup = { dateLabel, items: [item] };
                groups.push(currentGroup);
            } else {
                currentGroup.items.push(item);
            }
        });

        return groups;
    }, [timelineItems]);

    // Member display helper
    const getMemberInfo = useCallback((uid, fallbackName) => {
        if (!uid) return { name: fallbackName || "Member", photo: null };
        const m = members.find(mem => mem.uid === uid);
        if (m) {
            let name = m.name || m.displayName || m.email;
            if (name && name.includes("@")) name = name.split("@")[0];
            return { name: name || "Member", photo: m.photoURL || m.profileImage || null };
        }
        if (uid.includes("@")) return { name: uid.split("@")[0], photo: null };
        return { name: fallbackName || `Member (${uid.substring(0, 5)})`, photo: null };
    }, [members]);

    // Chat Message Handlers
    const handleSendMessage = async (e) => {
        if (e) e.preventDefault();
        const text = messageInput.trim();
        if (!text || !group?.id || !user?.uid || sendingMessage) return;

        const now = Date.now();
        const sanitizedText = text.slice(0, 1000);
        const senderName = user.displayName || user.name || (user.email ? user.email.split("@")[0] : "You");
        const senderPhoto = user.photoURL || user.profileImage || null;

        if (editingMessage) {
            try {
                await setDoc(doc(db, "groups", group.id, "messages", editingMessage.id), {
                    text: sanitizedText,
                    editedAt: serverTimestamp()
                }, { merge: true });
                setEditingMessage(null);
                setMessageInput("");
                hapticLight();
            } catch (err) {
                console.error("Failed to edit message:", err);
                hapticError();
            }
            return;
        }

        const tempId = `temp_${now}_${Math.random().toString(36).substring(2, 7)}`;
        const optimisticMsg = {
            id: tempId,
            senderUid: user.uid,
            senderName,
            senderPhoto,
            text: sanitizedText,
            clientTimestamp: now,
            createdAt: null,
            status: "sending"
        };

        setMessages(prev => [...prev, optimisticMsg]);
        setMessageInput("");
        setSendingMessage(true);
        hapticLight();

        setTimeout(() => {
            timelineEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 40);

        try {
            await addDoc(collection(db, "groups", group.id, "messages"), {
                senderUid: user.uid,
                senderName,
                senderPhoto,
                text: sanitizedText,
                clientTimestamp: now,
                createdAt: serverTimestamp()
            });
        } catch (err) {
            console.error("Failed to send message:", err);
            setMessages(prev => prev.map(m => m.id === tempId ? { ...m, status: "failed" } : m));
            hapticError();
        } finally {
            setSendingMessage(false);
        }
    };

    const handleDeleteMessage = async (msgId) => {
        if (!group?.id || !msgId) return;
        if (!confirm("Delete this message?")) return;
        try {
            await setDoc(doc(db, "groups", group.id, "messages", msgId), {
                deleted: true,
                text: "This message was deleted",
                deletedAt: serverTimestamp()
            }, { merge: true });
            hapticLight();
        } catch (err) {
            console.error("Failed to delete message:", err);
        }
    };

    const handleStartEditMessage = (msg) => {
        setEditingMessage(msg);
        setMessageInput(msg.text);
        hapticLight();
    };

    const handleCreate = async () => {
        const trimmedName = groupName.trim();
        if (!trimmedName) {
            alert("Please enter a group name!");
            return;
        }

        setCreating(true);
        try {
            const code = generateCode();
            const userId = user?.uid || "user_guest";
            const userName = user?.displayName || user?.name || user?.email?.split("@")[0] || "You";
            const userEmail = user?.email || "";

            let newGroupId = "group_" + Date.now();
            let groupRef = null;

            if (db) {
                try {
                    groupRef = doc(collection(db, "groups"));
                    newGroupId = groupRef.id;
                } catch (err) {
                    console.warn("Firestore ref error:", err);
                }
            }

            const newGroupData = {
                id: newGroupId,
                name: trimmedName,
                code,
                ownerId: userId,
                memberIds: [userId],
                members: [{ uid: userId, name: userName, email: userEmail }],
                createdAt: new Date().toISOString(),
            };

            if (db && groupRef) {
                await setDoc(groupRef, newGroupData);
            }

            if (typeof window !== "undefined") {
                localStorage.setItem("expensy_active_group_id", newGroupId);
                const currentCached = localStorage.getItem("expensy_cached_groups");
                let cachedArr = [];
                if (currentCached) {
                    try { cachedArr = JSON.parse(currentCached); } catch (_) {}
                }
                const updatedList = [...cachedArr.filter(g => g.id !== newGroupId), newGroupData];
                localStorage.setItem("expensy_cached_groups", JSON.stringify(updatedList));
                setGroupsList(updatedList);
            } else {
                setGroupsList(prev => [...prev.filter(g => g.id !== newGroupId), newGroupData]);
            }

            setGroup(newGroupData);
            setGroupName("");
        } catch (e) {
            console.error("Failed to create group:", e);
            alert("Failed to create group: " + (e?.message || e));
        } finally {
            setCreating(false);
        }
    };

    const handleJoin = async () => {
        const cleanCode = joinCode.trim().toUpperCase();
        if (!cleanCode || cleanCode.length < 6) {
            alert("Please enter a valid 6-character invite code!");
            return;
        }

        setJoining(true);
        try {
            const userId = user?.uid || "user_guest";
            let groupDoc = null;
            let data = null;

            if (db) {
                const snap = await getDocs(query(collection(db, "groups"), where("code", "==", cleanCode)));
                if (!snap.empty) {
                    groupDoc = snap.docs[0];
                    data = groupDoc.data();
                }
            }

            if (!data && typeof window !== "undefined") {
                const raw = localStorage.getItem("expensy_cached_groups");
                if (raw) {
                    try {
                        const parsed = JSON.parse(raw);
                        const match = parsed.find(g => g.code === cleanCode);
                        if (match) {
                            data = match;
                            groupDoc = { id: match.id };
                        }
                    } catch (_) {}
                }
            }

            if (!data) {
                alert("No group found with that invite code.");
                return;
            }

            const targetGroupId = groupDoc.id || data.id;
            const updatedMemberIds = (data.memberIds || []).includes(userId) 
                ? (data.memberIds || [userId])
                : [...(data.memberIds || []), userId];

            const updatedGroup = {
                ...data,
                id: targetGroupId,
                memberIds: updatedMemberIds,
            };

            if (db && groupDoc?.id) {
                await setDoc(doc(db, "groups", targetGroupId), updatedGroup, { merge: true });
            }

            if (typeof window !== "undefined") {
                localStorage.setItem("expensy_active_group_id", targetGroupId);
                const currentCached = localStorage.getItem("expensy_cached_groups");
                let cachedArr = [];
                if (currentCached) {
                    try { cachedArr = JSON.parse(currentCached); } catch (_) {}
                }
                const updatedList = [...cachedArr.filter(g => g.id !== targetGroupId), updatedGroup];
                localStorage.setItem("expensy_cached_groups", JSON.stringify(updatedList));
                setGroupsList(updatedList);
            }

            setGroup(updatedGroup);
            setJoinCode("");
            setShowScanQrModal(false);
        } catch (e) {
            console.error("Failed to join group:", e);
            alert("Failed to join group: " + (e?.message || e));
        } finally {
            setJoining(false);
        }
    };



    const handleLeave = async () => {
        if (!group || !user?.uid) return;
        if (!confirm("Leave this group?")) return;
        const newMembers = group.memberIds.filter(id => id !== user.uid);
        if (newMembers.length === 0) {
            await deleteDoc(doc(db, "groups", group.id));
        } else {
            await setDoc(doc(db, "groups", group.id), { ...group, memberIds: newMembers, ownerId: group.ownerId === user.uid ? newMembers[0] : group.ownerId });
        }
    };

    const handleDeleteGroup = async (targetGroup) => {
        const groupToDelete = targetGroup || group;
        if (!groupToDelete) return;
        if (!confirm(`Are you sure you want to delete group '${groupToDelete.name}'? This action cannot be undone.`)) return;

        const targetId = groupToDelete.id;

        try {
            if (db && targetId) {
                try {
                    await deleteDoc(doc(db, "groups", targetId));
                } catch (err) {
                    console.warn("Firestore delete group warning:", err);
                }
            }

            if (typeof window !== "undefined") {
                localStorage.removeItem("expensy_active_group_id");
                const currentCached = localStorage.getItem("expensy_cached_groups");
                if (currentCached) {
                    try {
                        const parsed = JSON.parse(currentCached);
                        const filtered = parsed.filter(g => g.id !== targetId);
                        localStorage.setItem("expensy_cached_groups", JSON.stringify(filtered));
                        setGroupsList(filtered);
                    } catch (_) {}
                } else {
                    setGroupsList(prev => prev.filter(g => g.id !== targetId));
                }
            } else {
                setGroupsList(prev => prev.filter(g => g.id !== targetId));
            }

            if (group?.id === targetId) {
                setGroup(null);
            }
        } catch (e) {
            console.error("Failed to delete group:", e);
            alert("Failed to delete group: " + (e?.message || e));
        }
    };

    const handleDeleteExpense = async (expenseId) => {
    if (!confirm("Are you sure you want to delete this group expense?")) return;
    try {
      const groupExpRef = doc(db, "groups", group.id, "expenses", expenseId);
      const docSnap = await getDoc(groupExpRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        // Delete the linked personal expense (by personalExpenseId or the expense id itself)
        const personalId = data?.personalExpenseId || (data?.fromPersonalExpense ? expenseId : null);
        if (personalId && data?.paidBy === user?.uid) {
          await StorageService.deleteExpense(personalId).catch(err => {
            console.error("Failed to delete corresponding personal expense:", err);
          });
        }
      }
      await deleteDoc(groupExpRef);
    } catch(e) {
      alert("Failed to delete expense: " + e.message);
    }
  };

    const handleMarkAsPaid = async (exp) => {
        if (!exp?.id) return;
        setMarkingPaidId(exp.id);
        try {
            const expenseRef = doc(db, "groups", group.id, "expenses", exp.id);
            await setDoc(expenseRef, {
                isPaid: true,
                paidAt: new Date().toISOString(),
                paidByUid: user.uid,
            }, { merge: true });

            // Send notification to the person who paid
            if (exp.paidBy && exp.paidBy !== user.uid) {
                try {
                    await addDoc(collection(db, "users", exp.paidBy, "notifications"), {
                        title: "Debt Settled ✅",
                        body: `${user.displayName || user.email || "A member"} has marked '${exp.reason || exp.productName || "an expense"}' as paid in '${group.name}'.`,
                        type: "DEBT_SETTLED",
                        groupId: group.id,
                        read: false,
                        createdAt: serverTimestamp(),
                    });
                } catch (err) { console.error("Failed to send paid notification", err); }
            }
        } catch (e) {
            alert("Failed to mark as paid: " + e.message);
        } finally {
            setMarkingPaidId(null);
        }
    };

    const handleStartEdit = (exp) => {
        setEditingExpenseId(exp.id);
        setExpenseReason(exp.reason || exp.productName || "");
        setExpenseAmount(exp.amount?.toString() || "");
        setPaidBy(exp.paidBy || user?.uid);
        setSplitType(exp.splitType || "EQUAL");
        setSelectedMembers(exp.splits ? Object.keys(exp.splits) : members.map(m => m.uid));
        setCustomAmounts(exp.splits || {});
        setShowAddModal(true);
    };

    const handleOpenAddModal = () => {
        setEditingExpenseId(null);
        setExpenseReason("");
        setExpenseAmount("");
        setPaidBy(user?.uid || "");
        setSplitType("EQUAL");
        setSelectedMembers(members.map(m => m.uid));
        setCustomAmounts({});
        setShowAddModal(true);
    };

    const copyCode = () => {
        navigator.clipboard.writeText(group?.code || "");
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const totalGroupSpend = expenses.reduce((s, e) => s + (e.amount || 0), 0);

    if (!isMounted || loading) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Loading...</div>;

    if (user?.isGuest) {
        return (
            <div style={{ minHeight: "100vh", background: "var(--bg-color)", paddingBottom: "100px" }}>
                <div style={{ padding: "20px 20px 0", display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
                    <div onClick={handleGoBack} style={{ cursor: "pointer", display: "flex", alignItems: "center" }}><ArrowLeft size={24} style={{ color: "var(--text-main)" }} /></div>
                    <div>
                        <h1 style={{ fontSize: "20px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>Split Groups</h1>
                    </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "400px", textAlign: "center", padding: "24px", color: "var(--text-muted)" }}>
                    <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px", color: "#ef4444" }}>
                        <Users size={32} />
                    </div>
                    <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", marginBottom: "8px" }}>Unavailable in Guest Mode</h3>
                    <p style={{ fontSize: "13px", lineHeight: "1.5", maxWidth: "290px", margin: "0 0 20px" }}>
                        Split Wallet Groups require a registered account to sync transactions in real-time with other members. Please register or sign in.
                    </p>
                    <Link href="/" style={{ background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", color: "white", padding: "12px 24px", borderRadius: "12px", fontSize: "14px", fontWeight: "700", textDecoration: "none", boxShadow: "0 4px 12px rgba(79, 70, 229, 0.3)" }}>
                        Sign In / Register
                    </Link>
                </div>
            </div>
        );
    }

    if (isOffline) {
        return (
            <div style={{ minHeight: "100vh", background: "var(--bg-color)", padding: "16px 16px 100px 16px" }}>
                <AppHeader
                    title="Split Groups"
                    subtitle="Offline mode"
                    onBack={handleGoBack}
                    maxWidth="640px"
                />
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "400px", textAlign: "center", padding: "24px", color: "var(--text-muted)" }}>
                    <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "rgba(245, 158, 11, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px", color: "#d97706" }}>
                        <Users size={32} />
                    </div>
                    <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", marginBottom: "8px" }}>Split Groups is Offline</h3>
                    <p style={{ fontSize: "13px", lineHeight: "1.5", maxWidth: "290px", margin: 0 }}>
                        Shared Wallet Groups require an internet connection to sync transactions with other members. Please connect to the internet.
                    </p>
                </div>
            </div>
        );
    }

    // ── No group selected: Show groups list and create/join ─────────────────────
    if (!group) return (
        <div style={{ minHeight: "100vh", background: "var(--bg-color)", padding: "16px 16px 100px 16px" }}>
            <AppHeader
                title="Split Groups"
                subtitle="Share expenses with family or friends"
                onBack={handleGoBack}
                maxWidth="640px"
            />

            <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "640px", margin: "0 auto" }}>
                
                {/* Your Groups List */}
                {groupsList.length > 0 && (
                    <div>
                        <h2 style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)", margin: "0 0 12px" }}>Your Groups</h2>
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            {groupsList.map(g => (
                                <div key={g.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <div onClick={() => setGroup(g)} style={{ flex: 1, background: "var(--card-bg)", borderRadius: "16px", padding: "16px", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", gap: "16px", cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}>
                                        <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
                                            <Users size={24} />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 2px" }}>{g.name}</h3>
                                            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>{g.memberIds?.length || 1} member{(g.memberIds?.length || 1) !== 1 ? "s" : ""}</p>
                                        </div>
                                        <ArrowLeft size={20} color="var(--text-muted)" style={{ transform: "rotate(180deg)" }} />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteGroup(g);
                                        }}
                                        title="Delete Group"
                                        style={{
                                            padding: "16px",
                                            borderRadius: "16px",
                                            background: "rgba(239, 68, 68, 0.08)",
                                            border: "1px solid rgba(239, 68, 68, 0.2)",
                                            color: "#ef4444",
                                            cursor: "pointer",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center"
                                        }}
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Create/Join Actions */}
                <div>
                    <h2 style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)", margin: "0 0 12px" }}>Add New Group</h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        {/* Create */}
                        <div style={{ background: "var(--card-bg)", borderRadius: "20px", padding: "20px", border: "1px solid var(--border-color)" }}>
                            <h3 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 14px" }}>🏠 Create a Group</h3>
                            <input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Group name (e.g. Goa Trip)" style={{ width: "100%", border: "1.5px solid var(--border-color)", borderRadius: "12px", padding: "12px 14px", fontSize: "14px", color: "var(--text-main)", background: "var(--bg-color)", outline: "none", marginBottom: "12px" }} />
                            <button onClick={handleCreate} disabled={creating || !groupName.trim()} style={{ width: "100%", background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", border: "none", borderRadius: "12px", padding: "14px", color: "white", fontSize: "14px", fontWeight: "700", cursor: "pointer", opacity: !groupName.trim() ? 0.5 : 1 }}>
                                {creating ? "Creating..." : "Create Group"}
                            </button>
                        </div>
                        {/* Join */}
                        <div style={{ background: "var(--card-bg)", borderRadius: "20px", padding: "20px", border: "1px solid var(--border-color)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>🔗 Join a Group</h3>
                                <button
                                    type="button"
                                    onClick={() => setShowScanQrModal(true)}
                                    style={{
                                        fontSize: "12px",
                                        fontWeight: "700",
                                        color: "#10b981",
                                        background: "rgba(16, 185, 129, 0.12)",
                                        border: "1px solid rgba(16, 185, 129, 0.3)",
                                        borderRadius: "12px",
                                        padding: "6px 12px",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "6px"
                                    }}
                                >
                                    <Scan size={14} />
                                    Scan QR
                                </button>
                            </div>
                            <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} placeholder="Enter 6-character invite code" style={{ width: "100%", border: "1.5px solid var(--border-color)", borderRadius: "12px", padding: "12px 14px", fontSize: "16px", fontWeight: "700", letterSpacing: "4px", color: "var(--text-main)", background: "var(--bg-color)", outline: "none", marginBottom: "12px" }} maxLength={6} />
                            <button onClick={handleJoin} disabled={joining || joinCode.length < 6} style={{ width: "100%", background: "linear-gradient(135deg,#10b981,#059669)", border: "none", borderRadius: "12px", padding: "14px", color: "white", fontSize: "14px", fontWeight: "700", cursor: "pointer", opacity: joinCode.length < 6 ? 0.5 : 1 }}>
                                {joining ? "Joining..." : "Join Group"}
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );

    // ── ACTIVE GROUP SCREEN: REAL-TIME CONVERSATION + SPLIT TIMELINE ───────────
    return (
        <div style={{
            display: "flex",
            flexDirection: "column",
            height: "100vh",
            maxHeight: "100vh",
            background: "var(--bg-color)",
            overflow: "hidden"
        }}>
            {/* ── TOP HEADER & TABS ── */}
            <div style={{ padding: "16px 16px 0 16px", flexShrink: 0 }}>
                <AppHeader
                    title={group.name}
                    subtitle={`${members.length} member${members.length !== 1 ? "s" : ""} • Code: ${group.code}`}
                    onBack={() => setGroup(null)}
                    maxWidth="768px"
                    rightAction={
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <button
                                onClick={copyCode}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "var(--bg-secondary)",
                                    border: "1px solid var(--border-color)",
                                    borderRadius: "20px",
                                    padding: "6px 10px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                    fontWeight: "700",
                                    color: "var(--text-main)"
                                }}
                                title="Copy Group Code"
                            >
                                {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                                {group.code}
                            </button>
                            <button
                                onClick={() => setShowQrModal(true)}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "rgba(99, 102, 241, 0.12)",
                                    border: "1px solid var(--primary-blue)",
                                    borderRadius: "20px",
                                    padding: "6px 10px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                    fontWeight: "700",
                                    color: "var(--primary-blue)"
                                }}
                                title="Show Group QR"
                            >
                                <QrCode size={14} />
                            </button>
                            <button
                                onClick={() => handleDeleteGroup(group)}
                                title="Delete Group"
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: "rgba(239, 68, 68, 0.12)",
                                    border: "1px solid rgba(239, 68, 68, 0.3)",
                                    borderRadius: "20px",
                                    padding: "6px 10px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                    fontWeight: "700",
                                    color: "#ef4444"
                                }}
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    }
                />

                {/* Tab Switcher */}
                <div style={{ maxWidth: "768px", margin: "0 auto 8px auto" }}>
                    <div style={{ display: "flex", gap: "8px" }}>
                        {["activity", "balances", "members"].map(tab => (
                            <button
                                key={tab}
                                onClick={() => { hapticLight(); setActiveTab(tab); }}
                                style={{
                                    flex: 1,
                                    padding: "8px 12px",
                                    borderRadius: "14px",
                                    border: activeTab === tab ? "1px solid var(--primary-blue)" : "1px solid var(--border-color)",
                                    fontWeight: "700",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                    background: activeTab === tab ? "var(--primary-blue)" : "var(--card-bg)",
                                    color: activeTab === tab ? "#ffffff" : "var(--text-muted)",
                                    transition: "all 0.15s ease",
                                    boxShadow: activeTab === tab ? "var(--shadow-sm)" : "none"
                                }}
                            >
                                {tab === "activity" ? `💬 Timeline (${expenses.length + messages.length})` : tab === "balances" ? `⚖️ Balances` : `👥 Members (${members.length})`}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── TAB 1: UNIFIED CONVERSATION + SPLIT TIMELINE ── */}
            {activeTab === "activity" && (
                <div style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0,
                    maxWidth: "768px",
                    width: "100%",
                    margin: "0 auto",
                    position: "relative"
                }}>
                    {/* Top Floating Action Pill: Add Split Expense */}
                    <div style={{ padding: "4px 16px 8px", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600" }}>
                            Group Spend: <strong style={{ color: "var(--text-main)" }}>₹{totalGroupSpend.toLocaleString("en-IN")}</strong>
                        </div>
                        <button
                            onClick={handleOpenAddModal}
                            style={{
                                background: "var(--card-bg)",
                                border: "1.5px dashed var(--primary-blue)",
                                borderRadius: "20px",
                                padding: "6px 14px",
                                color: "var(--primary-blue)",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                boxShadow: "var(--shadow-sm)"
                            }}
                        >
                            <Plus size={14} /> Add Split Expense
                        </button>
                    </div>

                    {/* Timeline Messages & Events Scroll Area */}
                    <div style={{
                        flex: 1,
                        overflowY: "auto",
                        padding: "10px 16px 20px 16px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "16px"
                    }}>
                        {timelineItems.length === 0 ? (
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "260px", textAlign: "center", padding: "24px", color: "var(--text-muted)" }}>
                                <div style={{ width: "54px", height: "54px", borderRadius: "50%", background: "rgba(99, 102, 241, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px", color: "var(--primary-blue)" }}>
                                    <MessageSquare size={26} />
                                </div>
                                <h3 style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)", marginBottom: "4px" }}>No activity yet</h3>
                                <p style={{ fontSize: "13px", lineHeight: "1.5", maxWidth: "280px", margin: "0 0 16px" }}>
                                    Start the conversation below or add your first split expense to this group.
                                </p>
                                <button
                                    onClick={handleOpenAddModal}
                                    style={{
                                        background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))",
                                        border: "none",
                                        borderRadius: "14px",
                                        padding: "10px 18px",
                                        color: "#ffffff",
                                        fontSize: "13px",
                                        fontWeight: "700",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "6px"
                                    }}
                                >
                                    <Plus size={16} /> Add Split Expense
                                </button>
                            </div>
                        ) : (
                            groupedTimeline.map((groupDate, gIdx) => (
                                <div key={groupDate.dateLabel || gIdx} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                    {/* Date Divider */}
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", margin: "8px 0" }}>
                                        <span style={{
                                            background: "var(--card-bg)",
                                            border: "1px solid var(--border-color)",
                                            padding: "4px 12px",
                                            borderRadius: "12px",
                                            fontSize: "11px",
                                            fontWeight: "700",
                                            color: "var(--text-muted)",
                                            boxShadow: "var(--shadow-sm)"
                                        }}>
                                            {groupDate.dateLabel}
                                        </span>
                                    </div>

                                    {/* Timeline Items in this date */}
                                    {groupDate.items.map(item => {
                                        if (item.itemType === "message") {
                                            const isMe = item.senderUid === user?.uid;
                                            const senderInfo = isMe ? { name: "You", photo: user?.photoURL || null } : getMemberInfo(item.senderUid, item.senderName);
                                            const isDeleted = item.deleted === true;

                                            return (
                                                <div
                                                    key={item.id}
                                                    style={{
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        alignItems: isMe ? "flex-end" : "flex-start",
                                                        width: "100%"
                                                    }}
                                                >
                                                    {/* Sender Name above message for other members */}
                                                    {!isMe && (
                                                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px", marginLeft: "4px" }}>
                                                            <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff", fontSize: "10px", fontWeight: "800" }}>
                                                                {(senderInfo.name || "M")[0].toUpperCase()}
                                                            </div>
                                                            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)" }}>
                                                                {senderInfo.name}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {/* Message Bubble */}
                                                    <div
                                                        style={{
                                                            maxWidth: "82%",
                                                            padding: "10px 14px",
                                                            borderRadius: "18px",
                                                            borderBottomRightRadius: isMe ? "4px" : "18px",
                                                            borderBottomLeftRadius: !isMe ? "4px" : "18px",
                                                            background: isDeleted 
                                                                ? "var(--bg-secondary)" 
                                                                : isMe 
                                                                    ? "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))" 
                                                                    : "var(--card-bg)",
                                                            color: isDeleted 
                                                                ? "var(--text-muted)" 
                                                                : isMe 
                                                                    ? "#ffffff" 
                                                                    : "var(--text-main)",
                                                            border: (isMe && !isDeleted) ? "none" : "1px solid var(--border-color)",
                                                            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                                                            fontStyle: isDeleted ? "italic" : "normal",
                                                            wordBreak: "break-word"
                                                        }}
                                                    >
                                                        <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.45" }}>
                                                            {item.text}
                                                        </p>

                                                        {/* Time + Status + Edit/Delete row */}
                                                        <div style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "flex-end",
                                                            gap: "4px",
                                                            marginTop: "4px",
                                                            fontSize: "10px",
                                                            color: isMe && !isDeleted ? "rgba(255,255,255,0.75)" : "var(--text-muted)"
                                                        }}>
                                                            {item.editedAt && <span>(edited)</span>}
                                                            <span>{formatMessageTime(item.createdAt, item.clientTimestamp)}</span>
                                                            {isMe && (
                                                                <span>{item.status === "sending" ? "•••" : item.status === "failed" ? "⚠️" : "✓✓"}</span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Edit/Delete actions for current user's message */}
                                                    {isMe && !isDeleted && (
                                                        <div style={{ display: "flex", gap: "8px", marginTop: "2px", marginRight: "4px" }}>
                                                            <button
                                                                onClick={() => handleStartEditMessage(item)}
                                                                style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: "10px", cursor: "pointer", padding: 0 }}
                                                            >
                                                                Edit
                                                            </button>
                                                            <span style={{ color: "var(--text-muted)", fontSize: "10px" }}>•</span>
                                                            <button
                                                                onClick={() => handleDeleteMessage(item.id)}
                                                                style={{ background: "none", border: "none", color: "#ef4444", fontSize: "10px", cursor: "pointer", padding: 0 }}
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        }

                                        // ── Split Expense Event Bubble ──
                                        const exp = item;
                                        const isMePayer = exp.paidBy === user?.uid || (!exp.paidBy && exp.addedBy === (user?.displayName || user?.name || user?.email));
                                        const payerInfo = getMemberInfo(exp.paidBy, exp.addedBy);
                                        const iOweAmount = exp.splits && exp.splits[user?.uid] > 0 && !isMePayer ? exp.splits[user?.uid] : 0;
                                        const isPaid = exp.isPaid === true;
                                        const isMarkingThis = markingPaidId === exp.id;
                                        const splitCount = exp.splits ? Object.keys(exp.splits).length : members.length || 1;

                                        return (
                                            <div
                                                key={exp.id}
                                                style={{
                                                    width: "100%",
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    alignItems: "center"
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: "100%",
                                                        maxWidth: "520px",
                                                        background: "var(--card-bg)",
                                                        borderRadius: "20px",
                                                        border: isPaid ? "1px solid var(--border-color)" : "1.5px solid var(--border-color)",
                                                        padding: "16px",
                                                        boxShadow: "var(--shadow-sm)",
                                                        transition: "all 0.2s ease"
                                                    }}
                                                >
                                                    {/* Header: Who added */}
                                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                            <div style={{ width: "28px", height: "28px", borderRadius: "10px", background: "rgba(16, 185, 129, 0.12)", color: "#10b981", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                                <Receipt size={16} />
                                                            </div>
                                                            <div>
                                                                <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-main)" }}>
                                                                    {isMePayer ? "You added a split expense" : `${payerInfo.name} added a split expense`}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                                            {formatMessageTime(exp.createdAt, exp.date)}
                                                        </span>
                                                    </div>

                                                    {/* Amount & Title */}
                                                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "10px 0 8px 0" }}>
                                                        <span style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)" }}>
                                                            {exp.reason || exp.productName || "Split Expense"}
                                                        </span>
                                                        <span style={{ fontSize: "20px", fontWeight: "800", color: "#10b981" }}>
                                                            ₹{Number(exp.amount || 0).toLocaleString("en-IN")}
                                                        </span>
                                                    </div>

                                                    {/* Split details badge */}
                                                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
                                                        <span style={{ fontSize: "11px", background: "var(--bg-secondary)", padding: "3px 8px", borderRadius: "8px", color: "var(--text-muted)", fontWeight: "600" }}>
                                                            👥 Split between {splitCount} {splitCount === 1 ? "member" : "members"}
                                                        </span>
                                                        {isPaid ? (
                                                            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", background: "rgba(16, 185, 129, 0.12)", border: "1px solid rgba(16, 185, 129, 0.3)", borderRadius: "8px", padding: "3px 8px", fontSize: "11px", color: "#10b981", fontWeight: "700" }}>
                                                                <Check size={12} /> Settled
                                                            </span>
                                                        ) : iOweAmount > 0 ? (
                                                            <span style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.25)", color: "#ef4444", borderRadius: "8px", padding: "3px 8px", fontSize: "11px", fontWeight: "700" }}>
                                                                You owe ₹{iOweAmount.toLocaleString("en-IN")}
                                                            </span>
                                                        ) : isMePayer ? (
                                                            <span style={{ background: "rgba(99, 102, 241, 0.1)", border: "1px solid rgba(99, 102, 241, 0.25)", color: "var(--primary-blue)", borderRadius: "8px", padding: "3px 8px", fontSize: "11px", fontWeight: "700" }}>
                                                                You paid full amount
                                                            </span>
                                                        ) : null}
                                                    </div>

                                                    {/* Actions Row */}
                                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "8px", borderTop: "1px solid var(--border-color)" }}>
                                                        <div style={{ display: "flex", gap: "10px" }}>
                                                            {!isPaid && (isMePayer || group.ownerId === user?.uid) && (
                                                                <>
                                                                    <button onClick={() => handleStartEdit(exp)} style={{ background: "none", border: "none", color: "var(--primary-blue)", fontSize: "12px", fontWeight: "700", cursor: "pointer", padding: 0 }}>
                                                                        Edit
                                                                    </button>
                                                                    <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>•</span>
                                                                    <button onClick={() => handleDeleteExpense(exp.id)} style={{ background: "none", border: "none", color: "#ef4444", fontSize: "12px", fontWeight: "700", cursor: "pointer", padding: 0 }}>
                                                                        Delete
                                                                    </button>
                                                                </>
                                                            )}
                                                            {isPaid && (
                                                                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                                                    Paid on {exp.paidAt ? new Date(exp.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "record"}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* If current user owes and not settled, show Settle Button */}
                                                        {iOweAmount > 0 && !isPaid && (
                                                            <button
                                                                onClick={() => handleMarkAsPaid(exp)}
                                                                disabled={isMarkingThis}
                                                                style={{
                                                                    background: "linear-gradient(135deg, #10b981, #059669)",
                                                                    border: "none",
                                                                    borderRadius: "10px",
                                                                    color: "#ffffff",
                                                                    fontSize: "12px",
                                                                    fontWeight: "700",
                                                                    padding: "6px 14px",
                                                                    cursor: isMarkingThis ? "not-allowed" : "pointer",
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    gap: "4px",
                                                                    boxShadow: "0 2px 6px rgba(16, 185, 129, 0.3)"
                                                                }}
                                                            >
                                                                <Check size={13} />
                                                                {isMarkingThis ? "Settling..." : "Mark Paid"}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ))
                        )}
                        <div ref={timelineEndRef} />
                    </div>

                    {/* ── PERSISTENT BOTTOM MESSAGE COMPOSER ── */}
                    <div style={{
                        background: "var(--card-bg)",
                        borderTop: "1px solid var(--border-color)",
                        padding: "10px 16px",
                        paddingBottom: "max(12px, env(safe-area-inset-bottom))",
                        boxShadow: "0 -2px 10px rgba(0,0,0,0.04)"
                    }}>
                        {/* Editing message notification banner */}
                        {editingMessage && (
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                background: "rgba(99, 102, 241, 0.1)",
                                padding: "6px 12px",
                                borderRadius: "10px",
                                marginBottom: "8px",
                                fontSize: "12px",
                                color: "var(--primary-blue)"
                            }}>
                                <span>Editing message...</span>
                                <button onClick={() => { setEditingMessage(null); setMessageInput(""); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                                    <X size={14} />
                                </button>
                            </div>
                        )}

                        <form onSubmit={handleSendMessage} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <button
                                type="button"
                                onClick={handleOpenAddModal}
                                title="Add Split Expense"
                                style={{
                                    width: "40px",
                                    height: "40px",
                                    borderRadius: "50%",
                                    background: "var(--bg-secondary)",
                                    border: "1px solid var(--border-color)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                    color: "var(--primary-blue)",
                                    flexShrink: 0
                                }}
                            >
                                <Plus size={20} />
                            </button>

                            <input
                                type="text"
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                                placeholder="Message group..."
                                style={{
                                    flex: 1,
                                    padding: "12px 16px",
                                    borderRadius: "24px",
                                    border: "1px solid var(--border-color)",
                                    background: "var(--bg-secondary)",
                                    color: "var(--text-main)",
                                    fontSize: "14px",
                                    outline: "none"
                                }}
                            />

                            <button
                                type="submit"
                                disabled={!messageInput.trim() || sendingMessage}
                                style={{
                                    width: "40px",
                                    height: "40px",
                                    borderRadius: "50%",
                                    background: messageInput.trim() ? "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))" : "var(--bg-secondary)",
                                    border: "none",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: messageInput.trim() ? "pointer" : "default",
                                    color: messageInput.trim() ? "#ffffff" : "var(--text-muted)",
                                    flexShrink: 0,
                                    boxShadow: messageInput.trim() ? "0 2px 8px rgba(99, 102, 241, 0.4)" : "none",
                                    transition: "all 0.2s ease"
                                }}
                            >
                                <Send size={17} style={{ marginLeft: "2px" }} />
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* ── TAB 2: BALANCES & DEBT SETTLEMENT ── */}
            {activeTab === "balances" && (
                <div style={{ flex: 1, overflowY: "auto", padding: "16px", maxWidth: "768px", width: "100%", margin: "0 auto" }}>
                    {debts.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "48px 0" }}>
                            <Check size={48} color="#10b981" style={{ opacity: 0.5, marginBottom: "12px" }} />
                            <p style={{ color: "var(--text-main)", fontWeight: "700", fontSize: "16px", margin: "0 0 4px" }}>All settled up!</p>
                            <p style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>No one owes anything in this group.</p>
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            {debts.map((debt, i) => {
                                const fromInfo = getMemberInfo(debt.from);
                                const toInfo = getMemberInfo(debt.to);
                                const isIDebt = debt.from === user?.uid;
                                const isOwedToMe = debt.to === user?.uid;

                                return (
                                    <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px", background: "var(--card-bg)", borderRadius: "18px", padding: "16px", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                                        <div style={{ flex: 1 }}>
                                            <p style={{ fontSize: "14px", color: "var(--text-main)", margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                                                <strong style={{ fontWeight: "800" }}>{isIDebt ? "You" : fromInfo.name}</strong> 
                                                <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>owes</span> 
                                                <strong style={{ fontWeight: "800" }}>{isOwedToMe ? "You" : toInfo.name}</strong>
                                            </p>
                                        </div>
                                        <div style={{ textAlign: "right" }}>
                                            <span style={{ fontSize: "18px", fontWeight: "800", color: isIDebt ? "#ef4444" : "#10b981", display: "block" }}>
                                                ₹{debt.amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                                            </span>
                                            {isOwedToMe && (
                                                <button onClick={() => handleNudge(debt)} style={{ background: "var(--primary-blue-light)", border: "none", borderRadius: "8px", color: "var(--primary-blue)", fontSize: "11px", fontWeight: "700", padding: "4px 10px", marginTop: "4px", cursor: "pointer" }}>
                                                    🔔 WhatsApp Nudge
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB 3: MEMBERS & SETTINGS ── */}
            {activeTab === "members" && (
                <div style={{ flex: 1, overflowY: "auto", padding: "16px", maxWidth: "768px", width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: "14px" }}>
                    <div style={{ background: "var(--card-bg)", borderRadius: "20px", padding: "18px", border: "1px solid var(--border-color)" }}>
                        <h3 style={{ fontSize: "15px", fontWeight: "700", margin: "0 0 12px 0", color: "var(--text-main)" }}>Group Members ({members.length})</h3>
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            {members.map(m => (
                                <div key={m.uid} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderBottom: "1px solid var(--border-color)" }}>
                                    <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff", fontWeight: "800", fontSize: "16px" }}>
                                        {(m.name || m.email || "?")[0].toUpperCase()}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                                            {m.name || "Member"} {m.uid === user?.uid && "(You)"}
                                        </p>
                                        <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>{m.email || m.uid.substring(0, 10)}</p>
                                    </div>
                                    {group.ownerId === m.uid && (
                                        <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#f59e0b", fontWeight: "700", background: "rgba(245, 158, 11, 0.12)", padding: "4px 8px", borderRadius: "8px" }}>
                                            <Crown size={12} /> Admin
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <button onClick={handleLeave} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "14px", padding: "14px", cursor: "pointer", color: "#ef4444", fontSize: "14px", fontWeight: "700" }}>
                        <LogOut size={16} /> Leave Group
                    </button>
                </div>
            )}

            <AnimatePresence>
                {showAddModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                        <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} style={{ width: "100%", maxWidth: "500px", background: "var(--bg-color)", borderTopLeftRadius: "24px", borderTopRightRadius: "24px", padding: "24px", maxHeight: "90vh", overflowY: "auto" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
                                <h2 style={{ fontSize: "18px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>{editingExpenseId ? "Edit Split Expense" : "Add Split Expense"}</h2>
                                <button onClick={() => setShowAddModal(false)} style={{ background: "var(--card-bg)", border: "none", width: "32px", height: "32px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-main)", cursor: "pointer" }}>
                                    <X size={16} />
                                </button>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                <div>
                                    <label style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>What was it for?</label>
                                    <input value={expenseReason} onChange={e => setExpenseReason(e.target.value)} placeholder="e.g., Dinner, Rent" style={{ width: "100%", border: "1.5px solid var(--border-color)", borderRadius: "12px", padding: "12px 14px", fontSize: "14px", color: "var(--text-main)", background: "var(--card-bg)", outline: "none" }} />
                                </div>
                                <div>
                                    <label style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Total Amount (₹)</label>
                                    <input type="number" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} placeholder="0" style={{ width: "100%", border: "1.5px solid var(--border-color)", borderRadius: "12px", padding: "12px 14px", fontSize: "14px", color: "var(--text-main)", background: "var(--card-bg)", outline: "none" }} />
                                </div>
                                <div>
                                    <label style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Paid By</label>
                                    <select value={paidBy} onChange={e => setPaidBy(e.target.value)} style={{ width: "100%", border: "1.5px solid var(--border-color)", borderRadius: "12px", padding: "12px 14px", fontSize: "14px", color: "var(--text-main)", background: "var(--card-bg)", outline: "none", appearance: "none" }}>
                                        {members.map(m => <option key={m.uid} value={m.uid}>{m.name || m.email}</option>)}
                                    </select>
                                </div>
                                
                                <div>
                                    <label style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Split Type</label>
                                    <div style={{ display: "flex", gap: "8px" }}>
                                        {["EQUAL", "EXACT", "DOUGE"].map(t => (
                                            <button key={t} onClick={() => setSplitType(t)} style={{ flex: 1, padding: "10px", borderRadius: "10px", border: "1.5px solid", borderColor: splitType === t ? "var(--primary-blue)" : "var(--border-color)", background: splitType === t ? "var(--primary-blue-light)" : "var(--card-bg)", color: splitType === t ? "var(--primary-blue)" : "var(--text-muted)", fontWeight: "700", fontSize: "11px", cursor: "pointer" }}>
                                                {t === "EQUAL" ? "Equally" : t === "EXACT" ? "Exact" : "Doge (Eaten)"}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div style={{ background: "var(--card-bg)", border: "1px solid var(--border-color)", borderRadius: "16px", padding: "16px" }}>
                                    <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 12px" }}>Split among {selectedMembers.length} members</p>
                                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                        {members.map(m => (
                                            <div key={m.uid} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                                <input type="checkbox" checked={selectedMembers.includes(m.uid)} onChange={(e) => {
                                                    if (e.target.checked) setSelectedMembers(prev => [...prev, m.uid]);
                                                    else setSelectedMembers(prev => prev.filter(id => id !== m.uid));
                                                }} style={{ width: "18px", height: "18px", accentColor: "var(--primary-blue)", cursor: "pointer" }} />
                                                <div style={{ flex: 1 }}>
                                                    <p style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-main)", margin: 0 }}>{m.name || m.email}</p>
                                                </div>
                                                {(splitType === "EXACT" || splitType === "DOUGE") && selectedMembers.includes(m.uid) && (
                                                    <input type="number" placeholder="0" value={customAmounts[m.uid] || ""} onChange={e => setCustomAmounts(prev => ({ ...prev, [m.uid]: e.target.value }))} style={{ width: "80px", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "6px 8px", fontSize: "14px", background: "var(--bg-color)", color: "var(--text-main)", outline: "none" }} />
                                                )}
                                                {splitType === "EQUAL" && selectedMembers.includes(m.uid) && expenseAmount && (
                                                    <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-muted)" }}>₹{(parseFloat(expenseAmount) / selectedMembers.length).toFixed(2)}</span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <button onClick={handleSaveExpense} disabled={addingExpense} style={{ width: "100%", background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", border: "none", borderRadius: "14px", padding: "16px", color: "white", fontSize: "15px", fontWeight: "700", cursor: "pointer", marginTop: "10px" }}>
                                    {addingExpense ? "Saving..." : editingExpenseId ? "Update Expense" : "Save Expense"}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Group QR Display Modal */}
            <AnimatePresence>
                {showQrModal && group && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowQrModal(false)}
                        style={{
                            position: "fixed",
                            inset: 0,
                            background: "rgba(0, 0, 0, 0.7)",
                            backdropFilter: "blur(8px)",
                            zIndex: 10000,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "20px"
                        }}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                background: "var(--card-bg, #ffffff)",
                                borderRadius: "24px",
                                padding: "28px 24px",
                                maxWidth: "360px",
                                width: "100%",
                                textAlign: "center",
                                border: "1px solid var(--border-color)",
                                boxShadow: "var(--shadow-lg)"
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--text-main)" }}>
                                    Group QR Code
                                </h3>
                                <button onClick={() => setShowQrModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: "4px" }}>
                                    <X size={20} />
                                </button>
                            </div>

                            <p style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 16px" }}>
                                {group.name}
                            </p>

                            <div style={{ background: "white", padding: "16px", borderRadius: "18px", display: "inline-block", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", marginBottom: "16px" }}>
                                <img
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(group.code)}`}
                                    alt="Group QR Code"
                                    style={{ width: "200px", height: "200px", display: "block" }}
                                />
                            </div>

                            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 16px" }}>
                                Scan this QR code with the Expensy camera scanner to join <strong>{group.name}</strong> instantly.
                            </p>

                            <button
                                onClick={copyCode}
                                style={{
                                    width: "100%",
                                    background: "linear-gradient(135deg, var(--primary-blue, #6366f1), #8b5cf6)",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "14px",
                                    padding: "12px",
                                    fontSize: "14px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px"
                                }}
                            >
                                {copied ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
                                {copied ? "Invite Code Copied!" : `Copy Code: ${group.code}`}
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Real Interactive QR Scanner Modal */}
            <QRScannerModal
                isOpen={showScanQrModal}
                onClose={() => setShowScanQrModal(false)}
                onGroupFound={(foundGroup) => {
                    setGroup(foundGroup);
                    if (typeof window !== "undefined") {
                        localStorage.setItem("expensy_active_group_id", foundGroup.id);
                    }
                }}
                onJoinDirectly={async (foundGroup) => {
                    const userId = user?.uid || "user_guest";
                    const targetGroupId = foundGroup.id;
                    const updatedMemberIds = (foundGroup.memberIds || []).includes(userId)
                        ? (foundGroup.memberIds || [userId])
                        : [...(foundGroup.memberIds || []), userId];

                    const updatedGroup = {
                        ...foundGroup,
                        id: targetGroupId,
                        memberIds: updatedMemberIds,
                    };

                    if (db && targetGroupId) {
                        await setDoc(doc(db, "groups", targetGroupId), updatedGroup, { merge: true });
                    }

                    if (typeof window !== "undefined") {
                        localStorage.setItem("expensy_active_group_id", targetGroupId);
                        const currentCached = localStorage.getItem("expensy_cached_groups");
                        let cachedArr = [];
                        if (currentCached) {
                            try { cachedArr = JSON.parse(currentCached); } catch (_) {}
                        }
                        const updatedList = [...cachedArr.filter(g => g.id !== targetGroupId), updatedGroup];
                        localStorage.setItem("expensy_cached_groups", JSON.stringify(updatedList));
                        setGroupsList(updatedList);
                    }

                    setGroup(updatedGroup);
                }}
                currentUserId={user?.uid}
                db={db}
            />
        </div>
    );
}
