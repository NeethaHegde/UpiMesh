import React, { useState, useEffect, useCallback } from "react";
import Dashboard from "./components/Dashboard";
import "./App.css";

const API_BASE = "/api";

export default function App() {
  const [activeTab, setActiveTab] = useState("mesh"); // "mesh" | "ledger" | "security"
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [meshState, setMeshState] = useState({ devices: [], idempotencyCacheSize: 0 });
  const [serverKey, setServerKey] = useState(null);

  const [senderVpa, setSenderVpa] = useState("alice@upi");
  const [receiverVpa, setReceiverVpa] = useState("bob@upi");
  const [amount, setAmount] = useState("250");
  const [pin, setPin] = useState("1234");
  const [ttl, setTtl] = useState(5);
  const [startDevice, setStartDevice] = useState("phone-alice");

  const [loadingAction, setLoadingAction] = useState("");
  const [errorBanner, setErrorBanner] = useState("");
  const [lastSendResult, setLastSendResult] = useState(null);
  const [lastGossipResult, setLastGossipResult] = useState(null);
  const [lastFlushResult, setLastFlushResult] = useState(null);

  const apiCall = useCallback(async (path, options = {}) => {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      const msg =
        typeof data === "object" && data !== null
          ? data.message || data.error || JSON.stringify(data)
          : data || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [accRes, txRes, meshRes] = await Promise.all([
        apiCall("/accounts"),
        apiCall("/transactions"),
        apiCall("/mesh/state"),
      ]);
      setAccounts(Array.isArray(accRes) ? accRes : []);
      setTransactions(Array.isArray(txRes) ? txRes : []);
      setMeshState(meshRes || { devices: [], idempotencyCacheSize: 0 });
      setErrorBanner("");
    } catch (err) {
      setErrorBanner(
        `Cannot reach Spring Boot backend at /api (${err.message}). Make sure UpiMeshApplication is running on port 8080.`
      );
    }
  }, [apiCall]);

  const fetchServerKey = useCallback(async () => {
    try {
      const keyRes = await apiCall("/server-key");
      setServerKey(keyRes);
      setErrorBanner("");
    } catch (err) {
      setErrorBanner(`Failed to fetch /api/server-key: ${err.message}`);
    }
  }, [apiCall]);

  useEffect(() => {
    refreshAll();
    fetchServerKey();
  }, [refreshAll, fetchServerKey]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      refreshAll();
    }, 2500);
    return () => clearInterval(timer);
  }, [autoRefresh, refreshAll]);

  useEffect(() => {
    if (accounts.length > 0 && !accounts.some((a) => a.vpa === senderVpa)) {
      setSenderVpa(accounts[0].vpa);
    }
  }, [accounts, senderVpa]);

  const handleDemoSend = async (e) => {
    e.preventDefault();
    setLoadingAction("send");
    setErrorBanner("");
    try {
      const payload = {
        senderVpa: senderVpa.trim(),
        receiverVpa: receiverVpa.trim(),
        amount: Number(amount),
        pin: pin.trim(),
        ttl: Number(ttl) || 5,
        startDevice: startDevice.trim() || "phone-alice",
      };
      const res = await apiCall("/demo/send", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setLastSendResult(res);
      await refreshAll();
    } catch (err) {
      setErrorBanner(`Demo send failed: ${err.message}`);
    } finally {
      setLoadingAction("");
    }
  };

  const handleGossip = async () => {
    setLoadingAction("gossip");
    setErrorBanner("");
    try {
      const res = await apiCall("/mesh/gossip", { method: "POST" });
      setLastGossipResult(res);
      await refreshAll();
    } catch (err) {
      setErrorBanner(`Mesh gossip failed: ${err.message}`);
    } finally {
      setLoadingAction("");
    }
  };

  const handleFlush = async () => {
    setLoadingAction("flush");
    setErrorBanner("");
    try {
      const res = await apiCall("/mesh/flush", { method: "POST" });
      setLastFlushResult(res);
      await refreshAll();
    } catch (err) {
      setErrorBanner(`Bridge flush failed: ${err.message}`);
    } finally {
      setLoadingAction("");
    }
  };

  const handleReset = async () => {
    setLoadingAction("reset");
    setErrorBanner("");
    try {
      await apiCall("/mesh/reset", { method: "POST" });
      setLastSendResult(null);
      setLastGossipResult(null);
      setLastFlushResult(null);
      await refreshAll();
    } catch (err) {
      setErrorBanner(`Mesh reset failed: ${err.message}`);
    } finally {
      setLoadingAction("");
    }
  };

  return (
    <Dashboard
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      autoRefresh={autoRefresh}
      setAutoRefresh={setAutoRefresh}
      refreshAll={refreshAll}
      fetchServerKey={fetchServerKey}
      errorBanner={errorBanner}
      accounts={accounts}
      transactions={transactions}
      meshState={meshState}
      serverKey={serverKey}
      senderVpa={senderVpa}
      setSenderVpa={setSenderVpa}
      receiverVpa={receiverVpa}
      setReceiverVpa={setReceiverVpa}
      amount={amount}
      setAmount={setAmount}
      pin={pin}
      setPin={setPin}
      ttl={ttl}
      setTtl={setTtl}
      startDevice={startDevice}
      setStartDevice={setStartDevice}
      loadingAction={loadingAction}
      lastSendResult={lastSendResult}
      lastGossipResult={lastGossipResult}
      lastFlushResult={lastFlushResult}
      onDemoSend={handleDemoSend}
      onGossip={handleGossip}
      onFlush={handleFlush}
      onReset={handleReset}
    />
  );
}