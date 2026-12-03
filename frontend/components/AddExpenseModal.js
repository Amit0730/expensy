"use client";
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import Link from "next/link";
import { X, Tag, Wallet, Sparkles, Camera, Calendar, Clock, Plus, Trash2, Loader2, Check, Image as ImageIcon, Scan, Cpu, Users, Shield, Crown, ArrowRight } from "lucide-react";
import { StorageService, roundCurrency } from "../utils/storage";
import { useData } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Capacitor } from "@capacitor/core";
import { hapticMedium, hapticSuccess, hapticError, hapticLight } from "../utils/haptics";
import { scanReceiptImage, checkReceiptImageQuality, reconcileReceiptDiscrepancies, classifyCategory } from "../utils/receiptScanner";
import { analyzeExpenseContext } from "../utils/aiExpenseAdviser";
import { PersonalAiNotificationService } from "../utils/personalAiNotifications";
import { hasEntitlement, hasFeatureAccess, FEATURES, ENTITLEMENTS, getUserMembershipTier, hasActiveSubscription, isDeveloperAccount } from "../utils/entitlements";
import { getAiQuota, recordSuccessfulAiUsage, getAiLimitModalDetails } from "../utils/aiQuotaEngine";
import MarqueeItemInput from "./MarqueeItemInput";
import { dismissKeyboard } from "../utils/keyboard";

export default function AddExpenseModal({ isOpen = false, onClose, initialData, onSave }) {
  const { t } = useTranslation();
  const { addExpense, expenses, budget } = useData();
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const isSubmittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [qualityWarning, setQualityWarning] = useState(null);
  const [discrepancyWarning, setDiscrepancyWarning] = useState(null);
  const [scannedBillTotal, setScannedBillTotal] = useState(null);
  const [showAiLimitModal, setShowAiLimitModal] = useState(false);
  const [scanQuota, setScanQuota] = useState(() => getAiQuota(user, "receiptScans"));

  useEffect(() => {
    setScanQuota(getAiQuota(user, "receiptScans"));
    const handleUsageUpdate = () => {
      setScanQuota(getAiQuota(user, "receiptScans"));
    };
    window.addEventListener("ai-usage-updated", handleUsageUpdate);
    return () => window.removeEventListener("ai-usage-updated", handleUsageUpdate);
  }, [user]);

  const [items, setItems] = useState(() => {
    if (Array.isArray(initialData?.items) && initialData.items.length > 0) {
      return initialData.items.map(i => ({
        title: i.title || i.item_name || i.name || "",
        amount: i.amount !== undefined ? String(i.amount) : (i.line_total !== undefined ? String(i.line_total) : ""),
        quantity: i.quantity || 1,
        unit_price: i.unit_price || (parseFloat(i.amount) || 0),
        line_total: i.line_total !== undefined ? i.line_total : (parseFloat(i.amount) || 0)
      }));
    }
    return [
      {
        title: initialData?.reason || initialData?.title || "",
        amount: initialData?.amount ? String(initialData.amount) : "",
        quantity: 1,
        unit_price: initialData?.amount ? parseFloat(initialData.amount) : 0,
        line_total: initialData?.amount ? parseFloat(initialData.amount) : 0
      }
    ];
  });
  const [category, setCategory] = useState(initialData?.category || "General");
  const [date, setDate] = useState(initialData?.date || new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(initialData?.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [photo, setPhoto] = useState(initialData?.imagePath || null);
  
  // Deterministic scanner state machine: "IDLE" | "IMAGE_SELECTED" | "SCANNING" | "EXTRACTING" | "SUCCESS" | "EDITABLE_RESULT" | "SAVING" | "SAVED" | "ERROR"
  const [scannerState, setScannerState] = useState("IDLE");
  const isScanning = scannerState === "SCANNING" || scannerState === "EXTRACTING";
  
  const [scanProgressText, setScanProgressText] = useState("🤖 AI Sensor Reading Bill...");
  const [scanFailed, setScanFailed] = useState(false);
  const [merchant, setMerchant] = useState("");
  const [showScanSourceModal, setShowScanSourceModal] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const scanIdRef = useRef(0);
  const DEFAULT_GEMINI_KEY = "AIzaSyCShIMb6TBmDfla9X5waf5UwjVB0FMshjM";
  const [geminiKeyInput, setGeminiKeyInput] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("expensy_gemini_key");
      if (!stored || stored.startsWith("AQ.")) {
        localStorage.setItem("expensy_gemini_key", DEFAULT_GEMINI_KEY);
        return DEFAULT_GEMINI_KEY;
      }
      return stored;
    }
    return DEFAULT_GEMINI_KEY;
  });

  // Lock body scroll while modal is open
  useEffect(() => {
    if (isOpen) {
      const originalStyle = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalStyle || "unset";
      };
    }
  }, [isOpen]);

  // Touch & Scroll detection for instant virtual keyboard dismissal on scroll
  const touchStartYRef = useRef(0);
  const touchStartXRef = useRef(0);

  const handleTouchStart = useCallback((e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartYRef.current = e.touches[0].clientY;
      touchStartXRef.current = e.touches[0].clientX;
    }
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (e.touches && e.touches.length > 0) {
      const deltaY = Math.abs(e.touches[0].clientY - touchStartYRef.current);
      const deltaX = Math.abs(e.touches[0].clientX - touchStartXRef.current);
      // Dismiss keyboard as soon as user begins scrolling vertically (> 6px)
      if (deltaY > 6 && deltaY >= deltaX) {
        dismissKeyboard();
      }
    }
  }, []);

  const handleModalScroll = useCallback(() => {
    dismissKeyboard();
  }, []);

  const [isSplitEnabled, setIsSplitEnabled] = useState(false);
  const [userGroups, setUserGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [memberModes, setMemberModes] = useState({}); // { [uid]: 'SPLIT' | 'DODGE' }
  const [dodgeAmounts, setDodgeAmounts] = useState({}); // { [uid]: string }

  const primaryItemTitle = items[0]?.title || "";
  const totalEnteredAmount = items.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

  const isDev = useMemo(() => isDeveloperAccount(user), [user]);
  const isMembershipUser = useMemo(() => {
    return hasActiveSubscription(user) || isDeveloperAccount(user) || getUserMembershipTier(user) !== "free";
  }, [user]);

  const userManuallySetCategoryRef = useRef(false);

  // Automatic AI Category selection for Membership users
  useEffect(() => {
    if (isMembershipUser && primaryItemTitle.trim()) {
      const autoCat = classifyCategory(primaryItemTitle, items);
      if (autoCat && autoCat !== "General" && !userManuallySetCategoryRef.current) {
        setCategory(autoCat);
      }
    }
  }, [primaryItemTitle, items, isMembershipUser]);

  useEffect(() => {
    if (!primaryItemTitle.trim()) {
      userManuallySetCategoryRef.current = false;
    }
  }, [primaryItemTitle]);

  const aiAnalysis = useMemo(() => {
    return analyzeExpenseContext({
      title: primaryItemTitle,
      amount: totalEnteredAmount,
      currentCategory: category,
      user,
      expenses,
      budget
    });
  }, [primaryItemTitle, totalEnteredAmount, category, user, expenses, budget]);

  // Derived mathematical discrepancy warning: updates or clears automatically on any item edit, delete, or addition
  const effectiveDiscrepancyWarning = useMemo(() => {
    if (!scannedBillTotal || scannedBillTotal <= 0) return null;
    const validItems = items.filter(i => (parseFloat(i.amount) || 0) > 0);
    if (validItems.length <= 1 && totalEnteredAmount <= 0) return null;

    const diff = Math.abs(totalEnteredAmount - scannedBillTotal);
    const diffPct = (diff / scannedBillTotal) * 100;

    // Smart tolerance checks:
    // 1. Exact match (diff === 0)
    // 2. Minor float/currency rounding (diff < 2)
    // 3. Legitimate receipt taxes, GST, discounts, container, or service charge (diffPct <= 8% and diff <= 25, or diff <= 12)
    if (diff === 0 || diff < 2 || (diffPct <= 8 && diff <= 25) || diff <= 12) {
      return null;
    }

    // Return live updated discrepancy warning with current calculated sum
    return `⚠️ Calculated item sum (₹${Math.round(totalEnteredAmount).toLocaleString("en-IN")}) differs from bill total (₹${Math.round(scannedBillTotal).toLocaleString("en-IN")}). Please verify line prices.`;
  }, [items, scannedBillTotal, totalEnteredAmount]);

  // Fetch user groups when Split is enabled
  useEffect(() => {
    if (!isSplitEnabled) return;

    const defaultGroups = [
      {
        id: "family",
        name: "Family",
        members: [
          { uid: user?.uid || "current_user", name: user?.name || "You", email: user?.email || "" },
          { uid: "family_deep", name: "Deep Kumar", email: "deepkumarsingh1627@gmail.com" }
        ]
      },
      {
        id: "us",
        name: "us",
        members: [
          { uid: user?.uid || "current_user", name: user?.name || "You", email: user?.email || "" },
          { uid: "us_deep", name: "Deep Kumar", email: "deepkumarsingh1627@gmail.com" }
        ]
      }
    ];

    // 1. Try local cached groups first
    let cached = [];
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem("expensy_cached_groups");
      if (raw) {
        try { cached = JSON.parse(raw); } catch (_) {}
      }
    }
    const initialList = cached.length > 0 ? cached : defaultGroups;
    setUserGroups(initialList);
    if (!selectedGroup) setSelectedGroup(initialList[0]);

    // 2. Fetch fresh from Firestore if logged in
    if (user?.uid) {
      (async () => {
        try {
          const { db } = await import("../utils/firebase");
          const { collection, query, where, getDocs } = await import("firebase/firestore");
          const q = query(collection(db, "groups"), where("memberIds", "array-contains", user.uid));
          const snap = await getDocs(q);
          const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          if (list.length > 0) {
            setUserGroups(list);
            if (typeof window !== "undefined") {
              localStorage.setItem("expensy_cached_groups", JSON.stringify(list));
            }
            if (!selectedGroup) setSelectedGroup(list[0]);
          }
        } catch (err) {
          console.warn("Failed to fetch user groups for split:", err);
        }
      })();
    }
  }, [isSplitEnabled, user?.uid]);

  function getGroupMembers(group, currentUser) {
    if (!group) return [];
    if (Array.isArray(group.members) && group.members.length > 0) {
      return group.members;
    }
    
    const currentUserName = currentUser?.name || currentUser?.displayName || "You";
    const currentUserUid = currentUser?.uid || "current_user";
    
    return [
      { uid: currentUserUid, name: currentUserName, email: currentUser?.email || "" },
      { uid: "family_deep", name: "Deep Kumar", email: "deepkumarsingh1627@gmail.com" }
    ];
  }

  // When selectedGroup changes, default all members to 'SPLIT'
  useEffect(() => {
    if (!selectedGroup) return;
    const initialModes = {};
    const members = getGroupMembers(selectedGroup, user);
    members.forEach(m => {
      initialModes[m.uid] = 'SPLIT';
    });
    setMemberModes(initialModes);
  }, [selectedGroup, user]);

  const handleToggleMemberMode = (memberUid, mode) => {
    hapticMedium();
    setMemberModes(prev => ({
      ...prev,
      [memberUid]: mode
    }));
    if (mode === 'DODGE' && dodgeAmounts[memberUid] === undefined) {
      setDodgeAmounts(prev => ({
        ...prev,
        [memberUid]: "0"
      }));
    }
  };

  const categories = ["General", "Food", "Travel", "Shopping", "Bills", "Other"];

  // Calculate total amount across all items
  const totalAmount = items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const hasAmount = totalAmount > 0 || items.some(i => i.amount && parseFloat(i.amount) > 0);

  const currentMembers = getGroupMembers(selectedGroup, user);
  const splitMembers = currentMembers.filter(m => memberModes[m.uid] !== 'DODGE');
  const dodgeMembers = currentMembers.filter(m => memberModes[m.uid] === 'DODGE');

  // Sum of custom amounts paid by dodging members
  const totalDodgeAmount = dodgeMembers.reduce((sum, m) => {
    const val = parseFloat(dodgeAmounts[m.uid]);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  // Remaining amount to be divided equally among split members
  const remainingToSplit = Math.max(0, totalAmount - totalDodgeAmount);
  const perPersonShare = splitMembers.length > 0 ? (remainingToSplit / splitMembers.length) : 0;

  const handleAddItem = () => {
    hapticMedium();
    setItems([...items, { title: "", amount: "" }]);
  };

  const handleRemoveItem = (index) => {
    if (items.length <= 1) return;
    hapticMedium();
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  // Click AI Scanner Card -> Check Quota -> Open Choice Modal
  const handleAIScanClick = () => {
    hapticMedium();
    const currentQuota = getAiQuota(user, "receiptScans");
    if (!currentQuota.isAllowed) {
      setShowAiLimitModal(true);
      return;
    }
    setShowScanSourceModal(true);
  };

  const handleAIScanFromSource = async (source) => {
    setShowScanSourceModal(false);
    hapticMedium();
    const currentQuota = getAiQuota(user, "receiptScans");
    if (!currentQuota.isAllowed) {
      setShowAiLimitModal(true);
      return;
    }

    try {
      if (Capacitor.getPlatform() === 'web' && source === 'gallery') {
        fileInputRef.current?.click();
        return;
      }

      let base64Image = null;
      try {
        const image = await CapacitorCamera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.Base64,
          source: source === "camera" ? CameraSource.Camera : CameraSource.Photos,
        });
        base64Image = `data:image/jpeg;base64,${image.base64String}`;
      } catch (err) {
        console.warn("Camera fallback to web file picker:", err);
        fileInputRef.current?.click();
        return;
      }

      if (base64Image) {
        processAIScanImage(base64Image);
      }
    } catch (err) {
      console.error("AI Scan source error:", err);
    }
  };

  const handleBillImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const currentQuota = getAiQuota(user, "receiptScans");
    if (!currentQuota.isAllowed) {
      setShowAiLimitModal(true);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      processAIScanImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const [aiScanBadge, setAiScanBadge] = useState(null);

  const processAIScanImage = async (base64Data) => {
    if (!base64Data) return;
    const currentQuota = getAiQuota(user, "receiptScans");
    if (!currentQuota.isAllowed) {
      setShowAiLimitModal(true);
      return;
    }

    // ── Step 1: Increment scan ID so any stale previous scan is invalidated ──
    const thisScanId = ++scanIdRef.current;

    // ── Step 2: Immediately set state to SCANNING and clear old state ───────
    setPhoto(base64Data);
    setScannerState("SCANNING");
    setScanFailed(false);
    setSubmitError(null);
    setQualityWarning(null);
    setDiscrepancyWarning(null);
    setScannedBillTotal(null);
    setScanProgressText("🤖 AI Vision: Reading bill image...");
    setAiScanBadge(null);
    setMerchant("");

    // Image quality pre-check
    const quality = checkReceiptImageQuality(base64Data);
    if (!quality.isGoodQuality) {
      setQualityWarning(quality.warning);
    }

    try {
      setScannerState("EXTRACTING");

      // Wrap scan with 22-second timeout protection to prevent hanging forever
      const scanPromise = scanReceiptImage(base64Data, (msg) => {
        if (scanIdRef.current === thisScanId) {
          setScanProgressText(msg);
        }
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Bill scanning is taking longer than expected.")), 22000)
      );

      const scanResult = await Promise.race([scanPromise, timeoutPromise]);

      // Stale scan guard — if a newer scan started, discard this result
      if (scanIdRef.current !== thisScanId) return;

      const now = new Date();

      if (scanResult?.needsKey) {
        setShowApiKeyModal(true);
        setScannerState("IDLE");
        return;
      }

      if (scanResult?.scanFailed) {
        setScanFailed(true);
        setScanProgressText("⚠️ Could not read bill. Please fill in manually.");
        setScannerState("ERROR");
        return;
      }

      // Track declared bill total for dynamic reactive mathematical reconciliation
      const declaredBillTotal = parseFloat(scanResult?.total_amount || scanResult?.total || 0);
      if (declaredBillTotal > 0) {
        setScannedBillTotal(declaredBillTotal);
      }

      // Check for initial mathematical discrepancies
      const discrepancy = reconcileReceiptDiscrepancies(scanResult);
      if (discrepancy.hasDiscrepancy) {
        setDiscrepancyWarning(discrepancy.verificationNote);
      }

      // ── Populate form ONLY with data from THIS bill image ─────────────────
      const scannedDate = scanResult?.date || now.toISOString().slice(0, 10);
      const scannedTime = scanResult?.time || now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      const rawExtractedItems = Array.isArray(scanResult?.items) ? scanResult.items : [];
      const formattedItems = rawExtractedItems
        .filter(item => item && (item.item_name || item.title || item.name || item.product))
        .map(item => {
          const itemTitle = (item.item_name || item.title || item.name || item.product || "").trim();
          const qty = parseInt(item.quantity || item.qty || 1, 10) || 1;
          const lineTotal = parseFloat(item.line_total !== undefined ? item.line_total : (item.amount || item.total || 0)) || 0;
          const unitPrice = parseFloat(item.unit_price || item.rate || item.price || 0) || (qty > 0 ? lineTotal / qty : lineTotal);
          return {
            title: itemTitle,
            name: itemTitle,
            item_name: itemTitle,
            amount: lineTotal > 0 ? String(roundCurrency(lineTotal)) : "",
            quantity: qty,
            unit_price: roundCurrency(unitPrice),
            line_total: roundCurrency(lineTotal)
          };
        })
        .filter(item => item.title.length > 0);

      const itemsToSet = formattedItems.length > 0 ? formattedItems : [
        {
          title: scanResult?.merchant_name && scanResult.merchant_name !== "Scanned Receipt" ? scanResult.merchant_name : "Scanned Expense",
          amount: declaredBillTotal > 0 ? String(roundCurrency(declaredBillTotal)) : "",
          quantity: 1,
          unit_price: declaredBillTotal > 0 ? roundCurrency(declaredBillTotal) : 0,
          line_total: declaredBillTotal > 0 ? roundCurrency(declaredBillTotal) : 0
        }
      ];

      // ── 1. Set Items & Form State IMMEDIATELY ──
      setItems(itemsToSet);

      const storeName = (scanResult?.merchant_name || scanResult?.merchant || "").trim();
      if (storeName && storeName !== "Scanned Receipt") {
        setMerchant(storeName);
      }

      const merchantText = storeName && storeName !== "Scanned Receipt" ? ` from ${storeName}` : "";
      setAiScanBadge(
        `✨ AI Read ${itemsToSet.length} item${itemsToSet.length > 1 ? "s" : ""}${merchantText}`
      );

      if (scanResult?.category) setCategory(scanResult.category);
      setDate(scannedDate);
      setTime(scannedTime);

      // ── 2. Transition State Machine: SUCCESS → EDITABLE_RESULT ──
      // This immediately clears skeletons and allows the user to edit & submit
      setScannerState("EDITABLE_RESULT");
      hapticSuccess();

      // ── 3. ATOMIC SUCCESSFUL USAGE RECORDING (Non-blocking background) ──
      recordSuccessfulAiUsage(user, "receiptScans")
        .then(() => setScanQuota(getAiQuota(user, "receiptScans")))
        .catch(err => console.warn("[AI Quota Engine] Non-blocking usage record notice:", err));

    } catch (err) {
      if (scanIdRef.current !== thisScanId) return;
      console.error("AI Scan error:", err);
      setScanFailed(true);
      setScanProgressText(err?.message || "⚠️ Could not read bill. Please fill in manually.");
      setAiScanBadge(null);
      setScannerState("ERROR");
      hapticError();
    }
  };

  const handleSaveApiKey = () => {
    const trimmed = geminiKeyInput.trim();
    if (trimmed) {
      localStorage.setItem("expensy_gemini_key", trimmed);
      setShowApiKeyModal(false);
      hapticSuccess();
      if (photo) {
        processAIScanImage(photo);
      }
    }
  };


  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(reader.result);
      processAIScanImage(reader.result);
      hapticSuccess();
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (isSubmittingRef.current || isSubmitting) return;

    const validItems = items
      .map(i => {
        const amt = parseFloat(i.amount);
        const qty = parseInt(i.quantity, 10) || 1;
        const unit = parseFloat(i.unit_price) || (amt / (qty || 1));
        return {
          title: (i.title || "").trim(),
          name: (i.title || "").trim(),
          item_name: (i.title || "").trim(),
          amount: roundCurrency(amt),
          quantity: qty,
          unit_price: roundCurrency(unit),
          line_total: roundCurrency(amt)
        };
      })
      .filter(i => i.title.length > 0 && !isNaN(i.amount) && i.amount > 0);

    if (validItems.length === 0) {
      setSubmitError("Please enter at least one item name with an amount greater than 0.");
      hapticError();
      return;
    }

    setSubmitError(null);
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setScannerState("SAVING");

    try {
      let savedPhotoId = null;
      if (photo && (photo.startsWith("data:") || photo.startsWith("http"))) {
        try {
          savedPhotoId = await StorageService.saveImage(photo);
        } catch (imgErr) {
          console.warn("Photo save fallback:", imgErr);
          savedPhotoId = photo;
        }
      } else {
        savedPhotoId = photo || null;
      }

      const calculatedTotal = roundCurrency(validItems.reduce((acc, curr) => acc + curr.amount, 0));

      const mainTitle = (merchant && merchant.trim() !== "")
        ? merchant.trim()
        : (validItems.length === 1 ? validItems[0].title : `${validItems[0].title} Bill`);

      const splitDetailsObj = (isSplitEnabled && selectedGroup) ? {
        isSplit: true,
        groupId: selectedGroup.id,
        groupName: selectedGroup.name,
        splitWith: selectedGroup.name,
        totalAmount: calculatedTotal,
        totalDodgeAmount,
        remainingToSplit,
        perPersonShare: parseFloat(perPersonShare.toFixed(2)),
        paidBy: user?.uid || "anonymous",
        paidByName: user?.name || user?.email?.split("@")[0] || "You",
        splitMembers: splitMembers.map(m => ({
          uid: m.uid,
          name: m.name || m.email?.split("@")[0] || "Member",
          amount: parseFloat(perPersonShare.toFixed(2)),
          isDodging: false
        })),
        dodgeMembers: dodgeMembers.map(m => {
          const customPay = parseFloat(dodgeAmounts[m.uid]) || 0;
          return {
            uid: m.uid,
            name: m.name || m.email?.split("@")[0] || "Member",
            amount: customPay,
            isDodging: true
          };
        }),
      } : null;

      const singleExp = {
        id: initialData?.id || "exp_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
        reason: mainTitle,
        title: mainTitle,
        merchant: merchant ? merchant.trim() : (validItems.length > 1 ? mainTitle : undefined),
        amount: calculatedTotal,
        category: category || "General",
        date: date || new Date().toISOString().slice(0, 10),
        time: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        imagePath: savedPhotoId,
        receiptImage: savedPhotoId,
        image: savedPhotoId,
        billPhoto: savedPhotoId,
        photoURL: savedPhotoId,
        items: validItems,
        totalBatchAmount: calculatedTotal,
        splitWith: splitDetailsObj ? splitDetailsObj.groupName : (initialData?.splitWith || undefined),
        splitAmount: splitDetailsObj ? splitDetailsObj.perPersonShare : (initialData?.splitAmount || undefined),
        splitDetails: splitDetailsObj || initialData?.splitDetails || undefined,
        createdAt: initialData?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (onSave) {
        await onSave(singleExp);
      } else if (addExpense) {
        await addExpense(singleExp);
      } else {
        await StorageService.saveExpense(singleExp);
      }

      // Save to Group split wallet if split is enabled
      if (isSplitEnabled && selectedGroup) {
        try {
          const { db } = await import("../utils/firebase");
          const { collection, addDoc } = await import("firebase/firestore");

          if (db) {
            const splitMemberIds = splitMembers.map(m => m.uid);
            const dodgeMemberIds = dodgeMembers.map(m => m.uid);

            const calculatedSplits = {};
            splitMembers.forEach(m => {
              calculatedSplits[m.uid] = parseFloat(perPersonShare.toFixed(2));
            });
            dodgeMembers.forEach(m => {
              calculatedSplits[m.uid] = 0;
            });

            const groupExp = {
              id: "exp_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
              reason: validItems.map(i => i.title).join(", ") || "Group Expense",
              title: validItems.map(i => i.title).join(", ") || "Group Expense",
              amount: calculatedTotal,
              paidBy: user?.uid || "anonymous",
              paidByName: user?.name || user?.email?.split("@")[0] || "You",
              groupId: selectedGroup.id,
              groupName: selectedGroup.name,
              splitType: "EQUAL",
              selectedMembers: splitMemberIds,
              dodgedMembers: dodgeMemberIds,
              splits: calculatedSplits,
              category: category || "General",
              date: date || new Date().toISOString().slice(0, 10),
              time: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              createdAt: new Date().toISOString()
            };

            await addDoc(collection(db, "groups", selectedGroup.id, "expenses"), groupExp);
          }
        } catch (err) {
          console.error("Failed to save group split expense:", err);
        }
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("storage-updated"));
        window.dispatchEvent(new Event("data-updated"));
        window.dispatchEvent(new Event("financial-data-updated"));
        window.dispatchEvent(new Event("expenses-updated"));
        window.dispatchEvent(new Event("groups-updated"));
      }

      // Trigger proactive Personal AI Advice evaluation for Full Premium
      try {
        PersonalAiNotificationService.evaluateAndTriggerAdvice(user, [...(expenses || []), singleExp], budget, "expense_added").catch(() => {});
      } catch (_) {}

      hapticSuccess();
      setScannerState("SAVED");
      onClose();
    } catch (err) {
      console.error("Expense save failed:", err);
      setSubmitError("Failed to save expense. Please check your data and try again.");
      setScannerState("EDITABLE_RESULT");
      hapticError();
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isScanning) {
          onClose();
        }
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        zIndex: 10050,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        touchAction: "none"
      }}
    >
      {/* Hidden file inputs for AI scanner and Photo */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleBillImageUpload}
        accept="image/*"
        style={{ display: "none" }}
      />
      <input
        type="file"
        ref={photoInputRef}
        onChange={handlePhotoUpload}
        accept="image/*"
        style={{ display: "none" }}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        onScroll={handleModalScroll}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        style={{
          background: "var(--card-bg-solid, var(--card-bg))",
          borderRadius: "28px",
          width: "100%",
          maxWidth: "460px",
          padding: "24px",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-lg)",
          maxHeight: "90vh",
          overflowY: "auto",
          overscrollBehavior: "contain",
          WebkitOverflowScrolling: "touch",
          touchAction: "pan-y",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          position: "relative"
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: aiScanBadge ? "12px" : "20px" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "20px", fontWeight: "800", color: "var(--text-main)" }}>
              {initialData ? "Edit Expense" : "New Expense"}
            </h3>
            {aiScanBadge && (
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#6366f1", background: "rgba(99, 102, 241, 0.12)", padding: "3px 8px", borderRadius: "12px", display: "inline-block", marginTop: "4px" }}>
                {aiScanBadge}
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            style={{
              background: "var(--bg-secondary)",
              border: "none",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "var(--text-muted)",
              padding: 0
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Quality Warning Banner */}
        {qualityWarning && (
          <div style={{
            padding: "10px 14px",
            borderRadius: "14px",
            background: "rgba(245, 158, 11, 0.12)",
            border: "1px solid rgba(245, 158, 11, 0.35)",
            color: "#f59e0b",
            fontSize: "12px",
            fontWeight: "600",
            marginBottom: "14px",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            <span>⚠️</span>
            <span>{qualityWarning}</span>
          </div>
        )}

        {/* Mathematical Discrepancy Banner */}
        {effectiveDiscrepancyWarning && (
          <div style={{
            padding: "10px 14px",
            borderRadius: "14px",
            background: "rgba(239, 68, 68, 0.12)",
            border: "1px solid rgba(239, 68, 68, 0.35)",
            color: "#ef4444",
            fontSize: "12px",
            fontWeight: "600",
            marginBottom: "14px",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            <span>{effectiveDiscrepancyWarning}</span>
          </div>
        )}

        {/* AI Laser Scanning Animation Overlay */}
        <AnimatePresence>
          {isScanning && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{
                background: "rgba(10, 15, 30, 0.95)",
                backdropFilter: "blur(12px)",
                borderRadius: "20px",
                padding: "20px",
                marginBottom: "20px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "14px",
                border: "1px solid rgba(99, 102, 241, 0.5)",
                boxShadow: "0 8px 32px rgba(99, 102, 241, 0.25)"
              }}
            >
              {/* Receipt Preview — confirms the NEW image is being scanned */}
              <div style={{ position: "relative", width: "160px", height: "120px", borderRadius: "14px", overflow: "hidden", border: "2px solid rgba(99,102,241,0.6)", background: "#0f172a", flexShrink: 0 }}>
                {photo ? (
                  <img src={photo} alt="Scanning this bill" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.8 }} />
                ) : (
                  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.4)" }}>
                    <Scan size={40} />
                  </div>
                )}
                {/* Animated Laser Beam */}
                <motion.div
                  animate={{ y: [0, 110, 0] }}
                  transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
                  style={{ position: "absolute", left: 0, right: 0, height: "3px", background: "linear-gradient(90deg, transparent, #38bdf8, #818cf8, transparent)", boxShadow: "0 0 14px #38bdf8, 0 0 20px #818cf8", zIndex: 2 }}
                />
                {/* "NEW BILL" badge */}
                <div style={{ position: "absolute", top: "6px", right: "6px", background: "rgba(99,102,241,0.9)", color: "white", fontSize: "9px", fontWeight: "800", padding: "2px 6px", borderRadius: "6px", letterSpacing: "0.5px" }}>
                  SCANNING
                </div>
              </div>

              {/* Live progress text */}
              <div style={{ textAlign: "center", width: "100%" }}>
                <p style={{ color: "#818cf8", fontSize: "13px", fontWeight: "800", margin: "0 0 6px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                  <Sparkles size={15} />
                  {scanProgressText}
                </p>
                <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "11px", margin: 0 }}>
                  Extracting item names, amounts, date &amp; category from this bill...
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scan failed banner with Retry Scan */}
        {scanFailed && !isScanning && (
          <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "14px", padding: "12px 14px", marginBottom: "8px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "18px" }}>⚠️</span>
              <div>
                <p style={{ margin: "0 0 2px", fontSize: "13px", fontWeight: "700", color: "#ef4444" }}>AI could not read the bill</p>
                <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)" }}>{scanProgressText || "Please fill in the items manually, or try a clearer photo."}</p>
              </div>
            </div>
            {photo && (
              <button
                type="button"
                onClick={() => processAIScanImage(photo)}
                style={{
                  background: "var(--primary-blue, #6366f1)",
                  color: "white",
                  border: "none",
                  borderRadius: "10px",
                  padding: "6px 12px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  flexShrink: 0
                }}
              >
                Retry Scan
              </button>
            )}
          </div>
        )}

        {/* Merchant name banner (shown after successful scan) */}
        {merchant && !isScanning && (
          <div style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: "12px", padding: "8px 14px", marginBottom: "4px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "16px" }}>🏪</span>
            <p style={{ margin: 0, fontSize: "13px", fontWeight: "700", color: "var(--primary-blue, #6366f1)" }}>{merchant}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Items Rows (Product Name & Amount aligned in 2 equal columns) */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%", maxWidth: "100%", boxSizing: "border-box" }}>
            {isScanning ? (
              // Smooth non-blocking skeleton state during scanning
              <>
                {[1, 2, 3].map((sKey) => (
                  <div
                    key={sKey}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                      gap: "12px",
                      width: "100%",
                      boxSizing: "border-box"
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        minWidth: 0,
                        height: "48px",
                        borderRadius: "16px",
                        background: "linear-gradient(90deg, var(--bg-secondary) 25%, rgba(99, 102, 241, 0.08) 50%, var(--bg-secondary) 75%)",
                        backgroundSize: "200% 100%",
                        animation: "shimmer 1.5s infinite"
                      }}
                    />
                    <div
                      style={{
                        width: "100%",
                        minWidth: 0,
                        height: "48px",
                        borderRadius: "16px",
                        background: "linear-gradient(90deg, var(--bg-secondary) 25%, rgba(99, 102, 241, 0.08) 50%, var(--bg-secondary) 75%)",
                        backgroundSize: "200% 100%",
                        animation: "shimmer 1.5s infinite"
                      }}
                    />
                  </div>
                ))}
              </>
            ) : (
              items.map((item, index) => (
                <div
                  key={index}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                    gap: "12px",
                    alignItems: "center",
                    width: "100%",
                    boxSizing: "border-box"
                  }}
                >
                  {/* Left Column: Product Name Box with Smart Marquee */}
                  <div
                    style={{
                      width: "100%",
                      minWidth: 0,
                      height: "48px",
                      boxSizing: "border-box"
                    }}
                  >
                    <MarqueeItemInput
                      value={item.title}
                      onChange={(e) => handleItemChange(index, "title", e.target.value)}
                      placeholder="Product Name"
                      required
                    />
                  </div>

                  {/* Right Column: Price Box (and Delete Button if multiple items) */}
                  <div
                    style={{
                      width: "100%",
                      minWidth: 0,
                      height: "48px",
                      display: "flex",
                      gap: "8px",
                      alignItems: "center",
                      boxSizing: "border-box"
                    }}
                  >
                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                        width: "100%",
                        height: "48px",
                        position: "relative",
                        boxSizing: "border-box"
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          left: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          pointerEvents: "none",
                          color: "var(--text-muted)",
                          display: "flex",
                          alignItems: "center",
                          zIndex: 1
                        }}
                      >
                        <Wallet size={16} />
                      </div>
                      <input
                        type="number"
                        placeholder="Amount"
                        value={item.amount}
                        onChange={(e) => handleItemChange(index, "amount", e.target.value)}
                        required
                        min="0.01"
                        step="any"
                        style={{
                          width: "100%",
                          minWidth: 0,
                          height: "48px",
                          background: "var(--bg-secondary)",
                          border: "1px solid var(--border-color)",
                          borderRadius: "16px",
                          padding: "0 12px 0 34px",
                          fontSize: "14px",
                          fontWeight: "700",
                          color: "var(--text-main)",
                          outline: "none",
                          boxSizing: "border-box"
                        }}
                      />
                    </div>

                    {/* Delete Button for extra items */}
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        style={{
                          background: "rgba(239, 68, 68, 0.1)",
                          border: "none",
                          borderRadius: "14px",
                          width: "36px",
                          minWidth: "36px",
                          maxWidth: "36px",
                          height: "48px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#ef4444",
                          cursor: "pointer",
                          flexShrink: 0,
                          boxSizing: "border-box",
                          transition: "background 0.15s"
                        }}
                        title="Delete item"
                        aria-label="Delete item"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* + Add More Items Link */}
          <div>
            <button
              type="button"
              onClick={handleAddItem}
              style={{
                background: "none",
                border: "none",
                color: "var(--primary-blue, #6366f1)",
                fontSize: "13px",
                fontWeight: "700",
                cursor: "pointer",
                padding: "2px 0",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px"
              }}
            >
              + Add More Items
            </button>
          </div>

          {/* AI Smart Bill Scanner & Photo Row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
              gap: "12px",
              width: "100%",
              boxSizing: "border-box"
            }}
          >
            {/* Left Card: AI Smart Bill Scanner Card */}
            <div
              onClick={handleAIScanClick}
              style={{
                width: "100%",
                minWidth: 0,
                minHeight: "68px",
                height: "68px",
                boxSizing: "border-box",
                background: (isDev || scanQuota?.isUnlimited || scanQuota?.remaining > 0)
                  ? "rgba(99, 102, 241, 0.08)"
                  : "rgba(239, 68, 68, 0.08)",
                border: (isDev || scanQuota?.isUnlimited || scanQuota?.remaining > 0)
                  ? "1.5px dashed var(--primary-blue, #6366f1)"
                  : "1.5px dashed rgba(239, 68, 68, 0.4)",
                borderRadius: "18px",
                padding: "12px 14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                overflow: "hidden",
                transition: "transform 0.2s, background 0.2s"
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "12px",
                  background: (isDev || scanQuota?.isUnlimited || scanQuota?.remaining > 0)
                    ? "var(--primary-blue, #6366f1)"
                    : "#ef4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  flexShrink: 0
                }}
              >
                {isScanning ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Sparkles size={18} />
                )}
              </div>
              <div style={{ minWidth: 0, flex: 1, overflow: "hidden" }}>
                <p
                  style={{
                    fontSize: "12px",
                    fontWeight: "800",
                    color: "var(--text-main)",
                    margin: "0 0 2px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis"
                  }}
                >
                  {isScanning ? "Scanning..." : "AI Smart Bill Scanner"}
                </p>
                <p
                  style={{
                    fontSize: "10px",
                    color: (isDev || scanQuota?.isUnlimited || scanQuota?.remaining > 0)
                      ? "var(--text-muted)"
                      : "#ef4444",
                    margin: 0,
                    lineHeight: 1.2,
                    fontWeight: (isDev || scanQuota?.isUnlimited || scanQuota?.remaining > 0)
                      ? "normal"
                      : "600",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis"
                  }}
                >
                  {isDev || scanQuota?.isUnlimited
                    ? "Unlimited access"
                    : !scanQuota
                      ? "Checking allowance..."
                      : scanQuota.remaining > 0
                        ? (scanQuota.used > 0
                            ? `${scanQuota.used} of ${scanQuota.maxLimit} used • ${scanQuota.remaining} left this mo`
                            : `${scanQuota.remaining} AI scan${scanQuota.remaining !== 1 ? "s" : ""} left this mo`)
                        : `Limit reached (${scanQuota.maxLimit}/${scanQuota.maxLimit} used)`}
                </p>
              </div>
            </div>

            {/* Right Card: Photo Attachment Card */}
            <div
              onClick={() => photoInputRef.current?.click()}
              style={{
                width: "100%",
                minWidth: 0,
                minHeight: "68px",
                height: "68px",
                boxSizing: "border-box",
                background: photo ? "rgba(16, 185, 129, 0.08)" : "var(--bg-secondary)",
                border: photo ? "1.5px solid rgba(16, 185, 129, 0.35)" : "1px solid var(--border-color)",
                borderRadius: "18px",
                padding: "12px 14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                overflow: "hidden",
                transition: "transform 0.2s, background 0.2s"
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "12px",
                  background: photo ? "#10b981" : "rgba(148, 163, 184, 0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: photo ? "#ffffff" : "var(--text-muted)",
                  flexShrink: 0
                }}
              >
                {photo ? <Check size={18} /> : <Camera size={18} />}
              </div>
              <div style={{ minWidth: 0, flex: 1, overflow: "hidden" }}>
                <p
                  style={{
                    fontSize: "12px",
                    fontWeight: "800",
                    color: photo ? "#10b981" : "var(--text-main)",
                    margin: "0 0 2px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis"
                  }}
                >
                  {photo ? "Bill Photo Added" : "Add Bill Photo"}
                </p>
                <p
                  style={{
                    fontSize: "10px",
                    color: "var(--text-muted)",
                    margin: 0,
                    lineHeight: 1.2,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis"
                  }}
                >
                  {photo ? "Tap to change image" : "Keep photo for records"}
                </p>
              </div>
            </div>
          </div>

          {/* Category Chips */}
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "8px" }}>
              Category
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    userManuallySetCategoryRef.current = true;
                    setCategory(cat);
                  }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "14px",
                    fontSize: "13px",
                    fontWeight: "700",
                    border: category === cat ? "none" : "1px solid var(--border-color)",
                    cursor: "pointer",
                    background: category === cat ? "var(--primary-blue, #6366f1)" : "var(--bg-secondary)",
                    color: category === cat ? "#ffffff" : "var(--text-main)",
                    boxShadow: category === cat ? "0 4px 12px rgba(99,102,241,0.25)" : "none",
                    transition: "all 0.2s"
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* AI Spending Context (Strictly for Membership Users - Automatic) */}
            {isMembershipUser && !aiAnalysis.isLocked && (aiAnalysis.observation || aiAnalysis.advice) ? (
              <div style={{
                marginTop: "10px",
                padding: "12px 14px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(245, 158, 11, 0.08) 100%)",
                border: "1px solid rgba(99, 102, 241, 0.2)",
                display: "flex",
                flexDirection: "column",
                gap: "4px"
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Sparkles size={14} color="#6366f1" />
                    <span style={{ fontSize: "12px", fontWeight: "800", color: "var(--text-main)" }}>AI Spending Context</span>
                  </div>
                  {aiAnalysis.pacingTag && (
                    <span style={{
                      fontSize: "10px",
                      fontWeight: "800",
                      padding: "2px 6px",
                      borderRadius: "6px",
                      background: aiAnalysis.pacingTag === "Budget Warning" ? "rgba(239, 68, 68, 0.15)" : "rgba(99, 102, 241, 0.15)",
                      color: aiAnalysis.pacingTag === "Budget Warning" ? "#ef4444" : "#6366f1"
                    }}>
                      {aiAnalysis.pacingTag}
                    </span>
                  )}
                </div>
                {aiAnalysis.observation && (
                  <p style={{ fontSize: "11.5px", color: "var(--text-main)", margin: 0, lineHeight: "1.4" }}>
                    {aiAnalysis.observation}
                  </p>
                )}
                {aiAnalysis.advice && (
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0, lineHeight: "1.4" }}>
                    {aiAnalysis.advice}
                  </p>
                )}
              </div>
            ) : null}
          </div>

          {/* Split Expense Toggle & Group Selector */}
          <div style={{ marginTop: "8px" }}>
            <div
              onClick={() => {
                hapticMedium();
                setIsSplitEnabled(!isSplitEnabled);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 14px",
                background: isSplitEnabled ? "rgba(99, 102, 241, 0.08)" : "var(--bg-secondary)",
                border: isSplitEnabled ? "1.5px solid var(--primary-blue, #6366f1)" : "1px solid var(--border-color)",
                borderRadius: "16px",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "12px",
                    background: isSplitEnabled ? "var(--primary-blue, #6366f1)" : "var(--border-color)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    flexShrink: 0
                  }}
                >
                  <Users size={18} />
                </div>
                <div>
                  <p style={{ margin: "0 0 2px", fontSize: "13px", fontWeight: "800", color: "var(--text-main)" }}>
                    Split Expense with Group
                  </p>
                  <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)" }}>
                    Divide bill equally or dodge members in your group
                  </p>
                </div>
              </div>
              <div style={{
                width: "22px", height: "22px", borderRadius: "6px",
                border: isSplitEnabled ? "none" : "2px solid var(--text-muted)",
                background: isSplitEnabled ? "var(--primary-blue, #6366f1)" : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "white", fontSize: "12px", fontWeight: "800"
              }}>
                {isSplitEnabled ? "✓" : ""}
              </div>
            </div>

            {/* Expandable Split Section */}
            <AnimatePresence>
              {isSplitEnabled && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: "auto", marginTop: 12 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.25 }}
                  style={{
                    overflow: "hidden",
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "18px",
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px"
                  }}
                >
                  {/* Step 1: Select Group */}
                  <div>
                    <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: "8px" }}>
                      Select Group
                    </label>

                    {userGroups.length === 0 ? (
                      <div style={{ background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "12px", padding: "12px", textAlign: "center" }}>
                        <p style={{ margin: "0 0 6px", fontSize: "12px", color: "var(--text-main)", fontWeight: "600" }}>
                          No active groups found.
                        </p>
                        <a
                          href="/family"
                          style={{
                            fontSize: "12px", fontWeight: "700", color: "var(--primary-blue, #6366f1)",
                            textDecoration: "underline"
                          }}
                        >
                          + Create or Join a Group in Split Bills
                        </a>
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {userGroups.map((g) => {
                          const isSelected = selectedGroup?.id === g.id;
                          return (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => {
                                hapticMedium();
                                setSelectedGroup(g);
                              }}
                              style={{
                                padding: "8px 14px",
                                borderRadius: "12px",
                                fontSize: "12px",
                                fontWeight: "700",
                                border: isSelected ? "none" : "1px solid var(--border-color)",
                                background: isSelected ? "linear-gradient(135deg, var(--primary-blue, #6366f1), #8b5cf6)" : "var(--card-bg)",
                                color: isSelected ? "white" : "var(--text-main)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "6px"
                              }}
                            >
                              <Users size={14} />
                              {g.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Step 2: Member Modes (Split vs Dodge) */}
                  {selectedGroup && currentMembers.length > 0 && (
                    <div style={{ marginTop: "12px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
                          Select Members &amp; Mode
                        </label>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-blue, #6366f1)" }}>
                          {splitMembers.length} Split
                        </span>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {currentMembers.map((m) => {
                          const isDodging = memberModes[m.uid] === 'DODGE';
                          const isSelf = m.uid === user?.uid;
                          const customPay = parseFloat(dodgeAmounts[m.uid]) || 0;
                          const memberCalculatedPay = isDodging ? customPay : perPersonShare;

                          return (
                            <div
                              key={m.uid}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                padding: "10px 12px",
                                borderRadius: "14px",
                                background: isDodging ? "rgba(99, 102, 241, 0.08)" : "var(--card-bg)",
                                border: isDodging ? "1.5px solid var(--primary-blue, #6366f1)" : "1px solid var(--border-color)",
                                transition: "all 0.2s"
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                {/* Member Info */}
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <div style={{
                                    width: "28px", height: "28px", borderRadius: "50%",
                                    background: "var(--primary-blue, #6366f1)", color: "white",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: "12px", fontWeight: "700"
                                  }}>
                                    {(m.name || m.email || "M")[0].toUpperCase()}
                                  </div>
                                  <div style={{ display: "flex", flexDirection: "column" }}>
                                    <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)" }}>
                                      {m.name || m.email?.split("@")[0]} {isSelf ? "(You)" : ""}
                                    </span>
                                    <span style={{ fontSize: "11px", fontWeight: "700", color: isDodging ? "var(--primary-blue, #6366f1)" : "#10b981" }}>
                                      {isDodging ? `Dodging (Pays ₹${customPay.toFixed(2)})` : `Pays ₹${perPersonShare.toFixed(2)}`}
                                    </span>
                                  </div>
                                </div>

                                {/* Mode Buttons: Split vs Dodge */}
                                <div style={{ display: "flex", gap: "4px" }}>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleMemberMode(m.uid, 'SPLIT')}
                                    style={{
                                      padding: "4px 10px",
                                      borderRadius: "8px",
                                      fontSize: "11px",
                                      fontWeight: "700",
                                      border: "none",
                                      cursor: "pointer",
                                      background: !isDodging ? "#10b981" : "var(--bg-secondary)",
                                      color: !isDodging ? "white" : "var(--text-muted)"
                                    }}
                                  >
                                    🤝 Split
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleMemberMode(m.uid, 'DODGE')}
                                    style={{
                                      padding: "4px 10px",
                                      borderRadius: "8px",
                                      fontSize: "11px",
                                      fontWeight: "700",
                                      border: "none",
                                      cursor: "pointer",
                                      background: isDodging ? "var(--primary-blue, #6366f1)" : "var(--bg-secondary)",
                                      color: isDodging ? "white" : "var(--text-muted)"
                                    }}
                                  >
                                    🛡️ Dodge
                                  </button>
                                </div>
                              </div>

                              {/* Custom Dodge Amount Input Box */}
                              {isDodging && (
                                <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px dashed rgba(99, 102, 241, 0.25)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                  <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-blue, #6366f1)" }}>
                                    🛡️ Custom Dodge Amount:
                                  </span>
                                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                    <span style={{ fontSize: "12px", fontWeight: "800", color: "var(--primary-blue, #6366f1)" }}>₹</span>
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={dodgeAmounts[m.uid] !== undefined ? dodgeAmounts[m.uid] : ""}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setDodgeAmounts(prev => ({ ...prev, [m.uid]: val }));
                                      }}
                                      style={{
                                        width: "80px",
                                        background: "var(--card-bg, #ffffff)",
                                        border: "1.5px solid var(--primary-blue, #6366f1)",
                                        borderRadius: "8px",
                                        padding: "4px 8px",
                                        fontSize: "13px",
                                        fontWeight: "800",
                                        color: "var(--text-main)",
                                        outline: "none",
                                        textAlign: "right"
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Split Summary Breakdown Pill */}
                      {totalAmount > 0 && (
                        <div style={{
                          marginTop: "10px",
                          padding: "10px 12px",
                          borderRadius: "12px",
                          background: "rgba(99, 102, 241, 0.08)",
                          border: "1px solid rgba(99, 102, 241, 0.2)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px"
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-main)" }}>
                              Total Bill:
                            </span>
                            <span style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)" }}>
                              ₹{totalAmount.toLocaleString("en-IN")}
                            </span>
                          </div>

                          {dodgeMembers.length > 0 && (
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontSize: "11px", fontWeight: "600", color: "#ef4444" }}>
                                Dodged ({dodgeMembers.length} member{dodgeMembers.length > 1 ? "s" : ""}):
                              </span>
                              <span style={{ fontSize: "12px", fontWeight: "700", color: "#ef4444" }}>
                                - ₹{totalDodgeAmount.toFixed(2)}
                              </span>
                            </div>
                          )}

                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px dashed rgba(99, 102, 241, 0.2)", paddingTop: "6px" }}>
                            <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--primary-blue, #6366f1)" }}>
                              Remaining for {splitMembers.length} Split member{splitMembers.length > 1 ? "s" : ""}:
                            </span>
                            <span style={{ fontSize: "14px", fontWeight: "800", color: "var(--primary-blue, #6366f1)" }}>
                              ₹{perPersonShare.toFixed(2)} each
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Date & Time Fields (FOLLOW UP: Visible only when user fills Amount) */}
          <AnimatePresence>
            {hasAmount && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                style={{ overflow: "hidden", display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Date</label>
                    <div style={{ position: "relative" }}>
                      <div style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--text-muted)" }}>
                        <Calendar size={14} />
                      </div>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        style={{
                          width: "100%",
                          background: "var(--bg-secondary)",
                          border: "1px solid var(--border-color)",
                          borderRadius: "14px",
                          padding: "10px 10px 10px 34px",
                          fontSize: "13px",
                          fontWeight: "600",
                          color: "var(--text-main)",
                          outline: "none"
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Time</label>
                    <div style={{ position: "relative" }}>
                      <div style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--text-muted)" }}>
                        <Clock size={14} />
                      </div>
                      <input
                        type="text"
                        placeholder="12:00 PM"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        style={{
                          width: "100%",
                          background: "var(--bg-secondary)",
                          border: "1px solid var(--border-color)",
                          borderRadius: "14px",
                          padding: "10px 10px 10px 34px",
                          fontSize: "13px",
                          fontWeight: "600",
                          color: "var(--text-main)",
                          outline: "none"
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Total Summary pill if multiple items */}
                {items.length > 1 && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(16,185,129,0.1)", borderRadius: "14px", padding: "10px 14px", border: "1px solid rgba(16,185,129,0.2)" }}>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#10b981" }}>Total Expense Amount</span>
                    <span style={{ fontSize: "16px", fontWeight: "800", color: "#10b981" }}>₹{totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit Validation Error Alert */}
          {submitError && (
            <div style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.35)", borderRadius: "14px", padding: "10px 14px", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "16px" }}>⚠️</span>
              <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "#ef4444" }}>{submitError}</p>
            </div>
          )}

          {/* Action Buttons (Cancel & Save Expense) */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "12px", marginTop: "12px" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                color: "var(--primary-blue, #6366f1)",
                fontSize: "14px",
                fontWeight: "700",
                cursor: "pointer",
                padding: "12px 18px"
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                background: isSubmitting
                  ? "var(--border-color, #94a3b8)"
                  : "linear-gradient(135deg, var(--primary-blue, #6366f1), var(--primary-purple, #8b5cf6))",
                border: "none",
                borderRadius: "20px",
                color: "white",
                fontSize: "14px",
                fontWeight: "700",
                padding: "12px 28px",
                cursor: isSubmitting ? "not-allowed" : "pointer",
                boxShadow: isSubmitting ? "none" : "0 4px 16px rgba(99,102,241,0.3)",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                opacity: isSubmitting ? 0.7 : 1
              }}
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {initialData ? (isSubmitting ? "Updating..." : "Update Expense") : (isSubmitting ? "Saving..." : "Save Expense")}
            </button>
          </div>

        </form>
      </div>

      {/* AI Scan Source Modal */}
      <AnimatePresence>
        {showScanSourceModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowScanSourceModal(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.65)",
              backdropFilter: "blur(8px)",
              zIndex: 3000,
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
                background: "var(--card-bg-solid, var(--card-bg, #ffffff))",
                borderRadius: "24px",
                width: "100%",
                maxWidth: "340px",
                padding: "20px",
                border: "1px solid var(--border-color)",
                boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
                display: "flex",
                flexDirection: "column",
                gap: "12px"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Sparkles size={18} color="#6366f1" /> AI Bill Scan Source
                </h4>
                <button onClick={() => setShowScanSourceModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                  <X size={18} />
                </button>
              </div>

              {/* Take Snapshot Option */}
              <div
                onClick={() => handleAIScanFromSource("camera")}
                style={{
                  background: "var(--bg-secondary)",
                  borderRadius: "16px",
                  padding: "14px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  border: "1px solid var(--border-color)"
                }}
              >
                <div style={{ width: "40px", height: "40px", borderRadius: "12px", background: "rgba(99,102,241,0.12)", color: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Camera size={22} />
                </div>
                <div>
                  <p style={{ margin: "0 0 2px", fontSize: "14px", fontWeight: "700", color: "var(--text-main)" }}>Take Snapshot</p>
                  <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)" }}>Use camera to snap physical bill</p>
                </div>
              </div>

              {/* Choose from Gallery Option */}
              <div
                onClick={() => handleAIScanFromSource("gallery")}
                style={{
                  background: "var(--bg-secondary)",
                  borderRadius: "16px",
                  padding: "14px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  border: "1px solid var(--border-color)"
                }}
              >
                <div style={{ width: "40px", height: "40px", borderRadius: "12px", background: "rgba(16,185,129,0.12)", color: "#10b981", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ImageIcon size={22} />
                </div>
                <div>
                  <p style={{ margin: "0 0 2px", fontSize: "14px", fontWeight: "700", color: "var(--text-main)" }}>Choose Photo</p>
                  <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)" }}>Select receipt image from gallery</p>
                </div>
              </div>


            </motion.div>
          </motion.div>
        )}

        {/* AI Limit / Quota Exceeded Modal */}
        {showAiLimitModal && (() => {
          const details = getAiLimitModalDetails(user, "receiptScans");
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAiLimitModal(false)}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.65)",
                backdropFilter: "blur(6px)",
                zIndex: 3000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px"
              }}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: "var(--card-bg-solid, #ffffff)",
                  borderRadius: "24px",
                  padding: "24px",
                  maxWidth: "400px",
                  width: "100%",
                  boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
                  border: "1.5px solid var(--border-color)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "12px", background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
                      <Sparkles size={20} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "var(--text-main)" }}>
                        {details.title}
                      </h4>
                      <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)" }}>
                        AI Smart Bill Scanner
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setShowAiLimitModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                    <X size={18} />
                  </button>
                </div>

                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-main)", lineHeight: "1.5" }}>
                  {details.message}
                </p>

                {details.canUpgrade ? (
                  <Link
                    href="/subscriptions"
                    onClick={() => {
                      setShowAiLimitModal(false);
                      onClose();
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      padding: "14px",
                      borderRadius: "16px",
                      background: "linear-gradient(135deg, var(--primary-blue, #6366f1), #4f46e5)",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: "800",
                      textDecoration: "none",
                      boxShadow: "0 4px 14px rgba(99, 102, 241, 0.3)"
                    }}
                  >
                    {details.ctaText} <ArrowRight size={16} />
                  </Link>
                ) : (
                  <button
                    onClick={() => setShowAiLimitModal(false)}
                    style={{
                      width: "100%",
                      padding: "14px",
                      borderRadius: "16px",
                      background: "var(--bg-secondary)",
                      color: "var(--text-main)",
                      fontSize: "14px",
                      fontWeight: "700",
                      border: "1px solid var(--border-color)",
                      cursor: "pointer"
                    }}
                  >
                    Understood • Limit Resets Next Month
                  </button>
                )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
