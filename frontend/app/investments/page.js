"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Plus, Search, TrendingUp, TrendingDown, RefreshCcw, Lock, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useData } from "../../context/DataContext";
import { StorageService } from "../../utils/storage";
import AddInvestmentModal from "../../components/AddInvestmentModal";
import { auth, db } from "../../utils/firebase";
import { collection, query, onSnapshot, doc, setDoc, deleteDoc, addDoc } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";
import { hapticMedium } from "../../utils/haptics";

export default function Investments() {
    const { t } = useTranslation();
    const { userData, investments, loading, showToast } = useData();
    const [hasMounted, setHasMounted] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [livePrices, setLivePrices] = useState({});
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [syncModal, setSyncModal] = useState({ isOpen: false, broker: null });
    const [syncing, setSyncing] = useState(false);
    const [syncProgress, setSyncProgress] = useState(0);
    const [syncStatus, setSyncStatus] = useState("");
    const [syncCompleted, setSyncCompleted] = useState(false);
    const [isLocked, setIsLocked] = useState(false); // Default to false for now, as requested

    const { user } = useAuth();
    const [assets, setAssets] = useState([]);
    const [isAddAssetModalOpen, setIsAddAssetModalOpen] = useState(false);
    const [assetName, setAssetName] = useState("");
    const [assetWorth, setAssetWorth] = useState("");
    const [isSavingAsset, setIsSavingAsset] = useState(false);

    // Subscribe to assets (100% LocalStorage)
    useEffect(() => {
        if (!user?.uid) return;
        const loadLocalAssets = () => {
            const local = localStorage.getItem(`expensy_assets_${user.uid}`);
            if (local) {
                try { setAssets(JSON.parse(local)); } catch (_) {}
            }
        };
        loadLocalAssets();
        window.addEventListener("data-updated", loadLocalAssets);
        return () => window.removeEventListener("data-updated", loadLocalAssets);
    }, [user?.uid]);

    const handleAddAsset = async (e) => {
        e.preventDefault();
        if (!assetName.trim() || !assetWorth || isSavingAsset) return;
        setIsSavingAsset(true);
        const payload = {
            id: Date.now().toString(),
            name: assetName.trim(),
            worth: parseFloat(assetWorth),
            createdAt: new Date().toISOString()
        };
        try {
            const newAssets = [...assets, payload];
            localStorage.setItem(`expensy_assets_${user?.uid || "guest"}`, JSON.stringify(newAssets));
            setAssets(newAssets);
            window.dispatchEvent(new Event("data-updated"));

            setAssetName("");
            setAssetWorth("");
            setIsAddAssetModalOpen(false);
            showToast("Success", "Asset added successfully", "success");
        } catch (err) {
            console.error("Failed to save asset", err);
            showToast("Error", "Failed to save asset", "error");
        } finally {
            setIsSavingAsset(false);
        }
    };

    const handleDeleteAsset = async (assetId) => {
        if (!confirm("Are you sure you want to delete this asset?")) return;
        try {
            const newAssets = assets.filter(a => a.id !== assetId);
            localStorage.setItem(`expensy_assets_${user?.uid || "guest"}`, JSON.stringify(newAssets));
            setAssets(newAssets);
            window.dispatchEvent(new Event("data-updated"));
            showToast("Success", "Asset deleted successfully", "success");
        } catch (err) {
            console.error("Failed to delete asset", err);
            showToast("Error", "Failed to delete asset", "error");
        }
    };

    useEffect(() => {
        setHasMounted(true);
    }, []);

    const fetchLivePrices = useCallback(async () => {
        if (!investments || investments.length === 0) return;
        setIsRefreshing(true);

        const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
        const tempPrices = {};

        // Process in parallel to speed up loading
        await Promise.all(investments.map(async (inv) => {
            try {
                let token = "local-dev-bypass";
                if (auth.currentUser) {
                    token = await auth.currentUser.getIdToken();
                }

                const res = await fetch(`${API_URL}/api/finance?symbol=${encodeURIComponent(inv.symbol)}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.price) {
                        tempPrices[inv.symbol] = data.price;
                    }
                }
            } catch (err) {
                console.error(`Failed to fetch price for ${inv.symbol}`, err);
            }
        }));

        setLivePrices(prev => ({ ...prev, ...tempPrices }));
        setIsRefreshing(false);
    }, [investments]);

    useEffect(() => {
        // Fetch prices when investments change or mount
        if (investments?.length > 0) {
            fetchLivePrices();
        }
    }, [investments?.length, fetchLivePrices]);

    if (!hasMounted) return null;

    // Calculate Portfolio Totals
    const totalInvested = investments?.reduce((sum, inv) => sum + (inv.quantity * inv.averagePrice), 0) || 0;

    const totalCurrentValue = investments?.reduce((sum, inv) => {
        const currentPrice = livePrices[inv.symbol] || inv.currentPrice || inv.averagePrice;
        return sum + (inv.quantity * currentPrice);
    }, 0) || 0;

    const totalAssetsWorth = assets?.reduce((sum, a) => sum + (a.worth || 0), 0) || 0;
    const totalPortfolioValue = totalCurrentValue + totalAssetsWorth;

    const totalGainLoss = totalCurrentValue - totalInvested;
    const totalGainLossPercent = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

    const isPositive = totalGainLoss >= 0;

    if (isLocked) {
        return (
            <div style={{
                padding: "24px",
                minHeight: "100vh",
                background: "var(--bg-color)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center"
            }}>
                <div style={{
                    width: "80px", height: "80px", borderRadius: "24px", 
                    background: "var(--primary-blue-light)", color: "var(--primary-blue)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    marginBottom: "24px", boxShadow: "0 10px 30px rgba(var(--primary-blue-rgb), 0.15)"
                }}>
                    <Lock size={40} />
                </div>
                <h1 style={{ fontSize: "24px", fontWeight: "700", color: "var(--text-main)", marginBottom: "12px" }}>
                    Portfolio Locked
                </h1>
                <p style={{ fontSize: "15px", color: "var(--text-muted)", marginBottom: "32px", maxWidth: "260px", lineHeight: "1.6" }}>
                    Enable App Lock in your profile to secure your investment data.
                </p>
                
                <button 
                    onClick={() => {
                        const pin = prompt("Enter PIN (Demo: 1234)");
                        if(pin === "1234") setIsLocked(false);
                        else if(pin) showToast("Wrong PIN", "Please enter the correct PIN to unlock.", "error");
                    }}
                    style={{
                        padding: "16px 32px", borderRadius: "16px", border: "none",
                        background: "var(--primary-blue)", color: "white", fontWeight: "700",
                        cursor: "pointer", fontSize: "16px", boxShadow: "0 8px 20px rgba(var(--primary-blue-rgb), 0.3)",
                        display: "flex", alignItems: "center", gap: "10px"
                    }}
                >
                    <ShieldCheck size={20} />
                    Unlock Portfolio
                </button>

                <Link href="/dashboard" style={{ marginTop: "24px", color: "var(--text-muted)", fontSize: "14px", textDecoration: "none", fontWeight: "500" }}>
                    Back to Dashboard
                </Link>
            </div>
        );
    }

    const handleAddInvestment = async (newInv) => {
        setIsSaving(true);
        try {
            await StorageService.saveInvestment(newInv);
            setIsAddModalOpen(false);
        } catch (error) {
            console.error("Failed to save investment", error);
            showToast("Error", "Failed to save investment. Please try again.", "error");
        } finally {
            setIsSaving(false);
        }
    };

    const startSync = (broker) => {
        setSyncing(true);
        setSyncProgress(0);
        setSyncStatus("Connecting to " + broker + "...");

        const steps = [
            { p: 20, s: "Authenticating secure session..." },
            { p: 45, s: "Fetching portfolio data..." },
            { p: 75, s: "Encrypting and syncing holdings..." },
            { p: 100, s: "Sync Complete!" }
        ];

        steps.forEach((step, i) => {
            setTimeout(() => {
                setSyncProgress(step.p);
                setSyncStatus(step.s);
                if (step.p === 100) {
                    setTimeout(() => {
                        setSyncing(false);
                        setSyncCompleted(true);
                        showToast("Sync Successful", `Your ${broker} holdings have been updated!`, "success");
                    }, 800);
                }
            }, (i + 1) * 1200);
        });
    };

    return (
        <div
            style={{
                padding: "24px",
                minHeight: "100vh",
                paddingBottom: "100px",
                background: "var(--bg-color)",
            }}
        >
            {/* Global Rounded Top Header */}
            <AppHeader
                title="Portfolio & Investments"
                backHref="/dashboard"
                maxWidth="640px"
                rightAction={
                    <button
                        type="button"
                        onClick={() => { hapticMedium(); setIsAddModalOpen(true); }}
                        style={{
                            background: "var(--primary-blue)",
                            color: "white",
                            border: "none",
                            borderRadius: "50%",
                            width: "36px",
                            height: "36px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            boxShadow: "var(--shadow-sm)"
                        }}
                        title="Add Holding"
                    >
                        <Plus size={18} />
                    </button>
                }
            />


            {/* Portfolio Overview Card */}
            <div style={{
                background: "var(--primary-color)",
                borderRadius: "20px",
                padding: "24px",
                color: "white",
                marginBottom: "24px",
                boxShadow: "0 10px 25px rgba(var(--primary-blue-rgb), 0.25)",
                position: "relative",
                overflow: "hidden"
            }}>
                <div style={{ position: "relative", zIndex: 1 }}>
                    <p style={{ fontSize: "14px", opacity: 0.9, marginBottom: "8px", margin: 0 }}>Total Value</p>
                    <h2 style={{ fontSize: "32px", fontWeight: "700", margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                        ₹{totalPortfolioValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </h2>

                    <div style={{ display: "flex", gap: "16px", background: "rgba(255,255,255,0.1)", padding: "12px", borderRadius: "12px", alignItems: "center" }}>
                        <div>
                            <p style={{ fontSize: "12px", opacity: 0.8, margin: "0 0 4px 0" }}>Total Return</p>
                            <p style={{
                                fontSize: "16px",
                                fontWeight: "600",
                                margin: 0,
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                                color: isPositive ? "#4ade80" : "#f87171" // Green-400 or Red-400
                            }}>
                                {isPositive ? "+" : ""}₹{totalGainLoss.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                <span style={{ fontSize: "12px", opacity: 0.9 }}>
                                    ({isPositive ? "+" : ""}{totalGainLossPercent.toFixed(2)}%)
                                </span>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Decorative Background */}
                <div style={{
                    position: "absolute",
                    top: "-20px",
                    right: "-20px",
                    width: "140px",
                    height: "140px",
                    borderRadius: "50%",
                    background: "rgba(255,255,255,0.1)",
                    zIndex: 0
                }} />
            </div>


            {/* Holdings List */}
            <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                    <h3 style={{ fontSize: "18px", fontWeight: "600", color: "var(--text-main)", margin: 0 }}>Your Holdings</h3>
                    <button
                        onClick={fetchLivePrices}
                        disabled={isRefreshing}
                        style={{
                            background: "none",
                            border: "none",
                            color: "var(--primary-color)",
                            cursor: isRefreshing ? "not-allowed" : "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "13px",
                            opacity: isRefreshing ? 0.5 : 1
                        }}
                    >
                        <RefreshCcw size={14} className={isRefreshing ? "spin" : ""} /> {isRefreshing ? "Updating..." : "Refresh"}
                    </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {investments?.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--text-muted)", background: "var(--card-bg)", borderRadius: "16px" }}>
                            <p>No manual holdings added yet. Tap the + icon to add your first stock or mutual fund!</p>
                        </div>
                    ) : investments?.map(inv => {
                        const invested = inv.averagePrice * inv.quantity;
                        const activeCurrentPrice = livePrices[inv.symbol] || inv.currentPrice || inv.averagePrice;
                        const current = activeCurrentPrice * inv.quantity;
                        const gainLoss = current - invested;
                        const percent = invested > 0 ? (gainLoss / invested) * 100 : 0;
                        const isGain = gainLoss >= 0;

                        return (
                            <div key={inv.id} style={{
                                background: "var(--card-bg)",
                                borderRadius: "16px",
                                padding: "16px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                boxShadow: "var(--shadow-sm)"
                            }}>
                                <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                                    <div style={{
                                        width: "40px",
                                        height: "40px",
                                        borderRadius: "10px",
                                        background: "var(--bg-color)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontWeight: "bold",
                                        fontSize: "14px",
                                        color: "var(--text-main)"
                                    }}>
                                        {inv.symbol.substring(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                        <p style={{ margin: "0 0 2px 0", fontWeight: "600", fontSize: "15px", color: "var(--text-main)" }}>{inv.symbol}</p>
                                        <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)" }}>{inv.quantity} shares</p>
                                    </div>
                                </div>

                                <div style={{ textAlign: "right" }}>
                                    <p style={{ margin: "0 0 2px 0", fontWeight: "600", fontSize: "15px", color: "var(--text-main)" }}>₹{current.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                                    <p style={{
                                        margin: 0,
                                        fontSize: "12px",
                                        fontWeight: "500",
                                        color: isGain ? "var(--success-color)" : "var(--danger-color)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "flex-end",
                                        gap: "2px"
                                    }}>
                                        {isGain ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                        {isGain ? "+" : ""}{percent.toFixed(2)}%
                                    </p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Assets Section */}
            <div style={{ marginTop: "32px", marginBottom: "32px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                    <div>
                        <h3 style={{ fontSize: "18px", fontWeight: "600", color: "var(--text-main)", margin: "0 0 4px 0" }}>Your Assets</h3>
                        <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>Track physical assets like Gold, Real Estate, Cash, etc.</p>
                    </div>
                    <button
                        onClick={() => setIsAddAssetModalOpen(true)}
                        style={{
                            background: "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))",
                            color: "white",
                            border: "none",
                            padding: "8px 16px",
                            borderRadius: "12px",
                            fontSize: "13px",
                            fontWeight: "700",
                            cursor: "pointer",
                            boxShadow: "var(--shadow-sm)"
                        }}
                    >
                        + Add Asset
                    </button>
                </div>

                {assets.length === 0 ? (
                    <div style={{
                        background: "var(--card-bg)",
                        borderRadius: "16px",
                        padding: "32px 16px",
                        textAlign: "center",
                        border: "1.5px dashed var(--border-color)"
                    }}>
                        <p style={{ margin: 0, fontSize: "14px", color: "var(--text-muted)" }}>No assets added yet. Tap the button above to add your first asset!</p>
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {assets.map(asset => (
                            <div key={asset.id} style={{
                                background: "var(--card-bg)",
                                borderRadius: "16px",
                                padding: "16px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                boxShadow: "var(--shadow-sm)"
                            }}>
                                <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                                    <div style={{
                                        width: "40px",
                                        height: "40px",
                                        borderRadius: "10px",
                                        background: "var(--bg-color)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontWeight: "bold",
                                        fontSize: "14px",
                                        color: "var(--text-main)"
                                    }}>
                                        💼
                                    </div>
                                    <div>
                                        <p style={{ margin: "0 0 2px 0", fontWeight: "600", fontSize: "15px", color: "var(--text-main)" }}>{asset.name}</p>
                                        <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)" }}>Asset Value</p>
                                    </div>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                                    <p style={{ margin: 0, fontWeight: "700", fontSize: "16px", color: "#10b981" }}>₹{asset.worth.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                                    <button
                                        onClick={() => handleDeleteAsset(asset.id)}
                                        style={{
                                            background: "transparent",
                                            border: "none",
                                            color: "red",
                                            cursor: "pointer",
                                            padding: "4px"
                                        }}
                                        title="Delete Asset"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Container */}
            {isAddModalOpen && (
                <AddInvestmentModal
                    isOpen={isAddModalOpen}
                    onClose={() => !isSaving && setIsAddModalOpen(false)}
                    onAdd={handleAddInvestment}
                    isSaving={isSaving}
                />
            )}

            {/* Add Asset Modal */}
            {isAddAssetModalOpen && (
                <div style={{
                    position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
                    background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center",
                    zIndex: 2000, backdropFilter: "blur(4px)"
                }}>
                    <div style={{
                        background: "var(--bg-color)", width: "100%", maxWidth: "600px",
                        borderTopLeftRadius: "24px", borderTopRightRadius: "24px", padding: "24px",
                        boxShadow: "0 -4px 24px rgba(0,0,0,0.1)",
                        animation: "slideUp 0.3s ease-out"
                    }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                            <h2 style={{ fontSize: "20px", fontWeight: "700", margin: 0, color: "var(--text-main)" }}>Add New Asset</h2>
                            <button onClick={() => setIsAddAssetModalOpen(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleAddAsset} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                            <div>
                                <label style={{ display: "block", fontSize: "14px", color: "var(--text-muted)", marginBottom: "6px" }}>Asset Name</label>
                                <input
                                    type="text"
                                    value={assetName}
                                    onChange={(e) => setAssetName(e.target.value)}
                                    placeholder="e.g. Gold, Cash, Property"
                                    required
                                    disabled={isSavingAsset}
                                    style={{
                                        width: "100%", padding: "14px", borderRadius: "12px",
                                        border: "1px solid var(--border-color)", background: "var(--card-bg)",
                                        color: "var(--text-main)", fontSize: "16px"
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: "block", fontSize: "14px", color: "var(--text-muted)", marginBottom: "6px" }}>Worth / Value (₹)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={assetWorth}
                                    onChange={(e) => setAssetWorth(e.target.value)}
                                    placeholder="0.00"
                                    required
                                    disabled={isSavingAsset}
                                    style={{
                                        width: "100%", padding: "14px", borderRadius: "12px",
                                        border: "1px solid var(--border-color)", background: "var(--card-bg)",
                                        color: "var(--text-main)", fontSize: "16px"
                                    }}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isSavingAsset}
                                style={{
                                    marginTop: "8px", width: "100%", padding: "16px", borderRadius: "16px", border: "none",
                                    background: "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))",
                                    color: "white", fontWeight: "700", cursor: "pointer", fontSize: "16px",
                                    boxShadow: "0 8px 20px rgba(var(--primary-blue-rgb), 0.3)"
                                }}
                            >
                                {isSavingAsset ? "Saving..." : "Save Asset"}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .spin {
                    animation: spin 1s linear infinite;
                }
            `}} />
        </div>
    );
}
