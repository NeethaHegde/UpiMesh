import React, { useState } from "react";

function formatCurrency(val) {
    const num = Number(val ?? 0);
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number.isNaN(num) ? 0 : num);
}

export default function Dashboard({
    activeTab,
    setActiveTab,
    autoRefresh,
    setAutoRefresh,
    refreshAll,
    fetchServerKey,
    errorBanner,
    accounts,
    transactions,
    meshState,
    serverKey,
    senderVpa,
    setSenderVpa,
    receiverVpa,
    setReceiverVpa,
    amount,
    setAmount,
    pin,
    setPin,
    ttl,
    setTtl,
    startDevice,
    setStartDevice,
    loadingAction,
    lastSendResult,
    lastGossipResult,
    lastFlushResult,
    onDemoSend,
    onGossip,
    onFlush,
    onReset,
}) {
    const [copiedKey, setCopiedKey] = useState(false);

    const copyPublicKey = () => {
        if (!serverKey?.publicKey) return;
        navigator.clipboard.writeText(serverKey.publicKey);
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 1800);
    };

    const totalHeldPackets = (meshState.devices || []).reduce(
        (sum, d) => sum + (d.packetCount || 0),
        0
    );
    const onlineBridges = (meshState.devices || []).filter((d) => d.hasInternet).length;

    return (
        <div className="app-shell">
            <header className="topbar">
                <div className="topbar-inner">
                    <div className="brand">
                        <div className="brand-badge">UPI</div>
                        <div>
                            <h1>UPI Offine Mesh</h1>

                        </div>
                    </div>

                    <div className="header-actions">
                        <button
                            type="button"
                            onClick={() => setAutoRefresh((v) => !v)}
                            className={`btn-ghost ${autoRefresh ? "active" : ""}`}
                        >
                            {autoRefresh ? "Auto-Sync: ON" : "Auto-Sync: OFF"}
                        </button>
                        <button type="button" onClick={refreshAll} className="btn-ghost">
                            Refresh
                        </button>
                    </div>
                </div>

                <nav className="tabs">
                    <button
                        type="button"
                        onClick={() => setActiveTab("mesh")}
                        className={`tab-btn ${activeTab === "mesh" ? "active" : ""}`}
                    >
                        Mesh & Payment Simulator
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("ledger")}
                        className={`tab-btn ${activeTab === "ledger" ? "active" : ""}`}
                    >
                        Accounts & Ledger
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("security")}
                        className={`tab-btn ${activeTab === "security" ? "active" : ""}`}
                    >
                        Hybrid Key & Idempotency
                    </button>
                </nav>
            </header>

            <main className="main-container">
                {errorBanner && <div className="error-banner">{errorBanner}</div>}

                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-label">Mesh Devices</div>
                        <div className="stat-value">{meshState.devices?.length ?? 0}</div>
                        <div className="stat-sub">{onlineBridges} bridge node(s) online</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">Queued Mesh Packets</div>
                        <div className="stat-value">{totalHeldPackets}</div>
                        <div className="stat-sub">Awaiting gossip or bridge flush</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">Idempotency Cache</div>
                        <div className="stat-value">{meshState.idempotencyCacheSize ?? 0}</div>
                        <div className="stat-sub">Deduplicated packet hashes</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">Settled Transactions</div>
                        <div className="stat-value">{transactions.length}</div>
                        <div className="stat-sub">Persisted in MySQL</div>
                    </div>
                </div>

                {activeTab === "mesh" && (
                    <div className="two-col">
                        <section className="card">
                            <h2>1. Inject Offline Payment Packet</h2>


                            <form onSubmit={onDemoSend} className="form-col">
                                <div>
                                    <label className="field-label">Sender VPA</label>
                                    <select
                                        value={senderVpa}
                                        onChange={(e) => setSenderVpa(e.target.value)}
                                        className="select"
                                    >
                                        {accounts.length > 0 ? (
                                            <>
                                                {!accounts.some((acc) => acc.vpa === senderVpa) && (
                                                    <option value={senderVpa}>{senderVpa}</option>
                                                )}
                                                {accounts.map((acc) => (
                                                    <option key={acc.id || acc.vpa} value={acc.vpa}>
                                                        {acc.vpa}
                                                    </option>
                                                ))}
                                            </>
                                        ) : (
                                            <option value={senderVpa}>{senderVpa}</option>
                                        )}
                                    </select>
                                </div>

                                <div>
                                    <label className="field-label">Receiver VPA</label>
                                    <select
                                        value={receiverVpa}
                                        onChange={(e) => setReceiverVpa(e.target.value)}
                                        className="select"
                                    >
                                        {accounts.length > 0 ? (
                                            <>
                                                {!accounts.some((acc) => acc.vpa === receiverVpa) && (
                                                    <option value={receiverVpa}>{receiverVpa}</option>
                                                )}
                                                {accounts.map((acc) => (
                                                    <option key={acc.id || acc.vpa} value={acc.vpa}>
                                                        {acc.vpa}
                                                    </option>
                                                ))}
                                            </>
                                        ) : (
                                            <option value={receiverVpa}>{receiverVpa}</option>
                                        )}
                                    </select>
                                </div>


                                <div className="form-row-2">
                                    <div>
                                        <label className="field-label">Amount (₹)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            required
                                            className="input"
                                        />
                                    </div>
                                    <div>
                                        <label className="field-label">UPI PIN</label>
                                        <input
                                            type="password"
                                            maxLength={6}
                                            value={pin}
                                            onChange={(e) => setPin(e.target.value)}
                                            required
                                            className="input"
                                        />
                                    </div>
                                </div>

                                <div className="form-row-2">
                                    <div>
                                        <label className="field-label">Start Device</label>
                                        <select
                                            value={startDevice}
                                            onChange={(e) => setStartDevice(e.target.value)}
                                            className="select"
                                        >
                                            {(meshState.devices || []).length > 0 ? (
                                                meshState.devices.map((d) => (
                                                    <option key={d.deviceId} value={d.deviceId}>
                                                        {d.deviceId}
                                                    </option>
                                                ))
                                            ) : (
                                                <option value="phone-alice">phone-alice</option>
                                            )}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="field-label">Hop TTL</label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="20"
                                            value={ttl}
                                            onChange={(e) => setTtl(e.target.value)}
                                            className="input"
                                        />
                                    </div>
                                </div>

                                <button type="submit" disabled={loadingAction === "send"} className="btn-primary">
                                    {loadingAction === "send" ? "Injecting Packet..." : "Pay"}
                                </button>
                            </form>

                            {lastSendResult && (
                                <div className="result-box">
                                    <div className="result-title">Packet Injected at {lastSendResult.injectedAt}</div>
                                    <div>
                                        <strong>ID:</strong> <code>{lastSendResult.packetId}</code> • <strong>TTL:</strong>{" "}
                                        {lastSendResult.ttl}
                                    </div>
                                    <div className="muted" style={{ marginTop: "4px", wordBreak: "break-all" }}>
                                        <strong>Ciphertext:</strong> {lastSendResult.ciphertextPreview}
                                    </div>
                                </div>
                            )}
                        </section>

                        <div className="stack">
                            <section className="card">
                                <h2>2. Gossip & Bridge Flush Controls</h2>
                                <p className="card-subtitle">
                                    Propagate packets across offline nodes, then flush bridge nodes concurrently to test idempotency.
                                </p>

                                <div className="btn-row">
                                    <button
                                        type="button"
                                        onClick={onGossip}
                                        disabled={loadingAction === "gossip"}
                                        className="btn-secondary"
                                    >
                                        {loadingAction === "gossip" ? "Gossiping..." : "Run Mesh Gossip"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={onFlush}
                                        disabled={loadingAction === "flush"}
                                        className="btn-accent"
                                    >
                                        {loadingAction === "flush" ? "Flushing..." : "Flush Bridges (4G Sync)"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={onReset}
                                        disabled={loadingAction === "reset"}
                                        className="btn-danger"
                                    >
                                        Reset Mesh
                                    </button>
                                </div>

                                {lastGossipResult && (
                                    <div className="result-box">
                                        <strong>Gossip Transfers:</strong> {lastGossipResult.transfers ?? 0}
                                    </div>
                                )}

                                {lastFlushResult && (
                                    <div className="result-box">
                                        <div style={{ fontWeight: 700 }}>
                                            Bridge Flush Attempted: {lastFlushResult.uploadsAttempted ?? 0} upload(s)
                                        </div>
                                        {(lastFlushResult.results || []).length === 0 ? (
                                            <div className="muted">No bridge uploads were held.</div>
                                        ) : (
                                            <div className="flush-list">
                                                {lastFlushResult.results.map((r, idx) => {
                                                    const ok =
                                                        String(r.outcome).toUpperCase().includes("SETTL") ||
                                                        String(r.outcome).toUpperCase().includes("ACCEPT") ||
                                                        String(r.outcome).toUpperCase().includes("OK");
                                                    return (
                                                        <div key={`${r.bridgeNode}-${r.packetId}-${idx}`} className="flush-item">
                                                            <span>
                                                                <strong>{r.bridgeNode}</strong> • <code>{r.packetId}</code>
                                                            </span>
                                                            <span className={`badge ${ok ? "badge-ok" : "badge-warn"}`}>
                                                                {r.outcome}
                                                            </span>
                                                            {r.reason && (
                                                                <span className="muted" style={{ width: "100%" }}>
                                                                    {r.reason}
                                                                </span>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </section>

                            <section className="card">
                                <h3>Current Transaction Status</h3>
                                {(meshState.devices || []).length === 0 ? (
                                    <p className="muted">No virtual devices reported yet.</p>
                                ) : (
                                    <div className="devices-grid">
                                        {meshState.devices.map((dev) => (
                                            <div key={dev.deviceId} className="device-card">
                                                <div className="device-top">
                                                    <strong>{dev.deviceId}</strong>
                                                    <span className={`badge ${dev.hasInternet ? "badge-ok" : "badge-warn"}`}>
                                                        {dev.hasInternet ? "Bridge" : "Offline"}
                                                    </span>
                                                </div>
                                                <div className="muted">
                                                    Held packets: <strong>{dev.packetCount ?? 0}</strong>
                                                </div>
                                                {Array.isArray(dev.packetIds) && dev.packetIds.length > 0 && (
                                                    <div className="packet-chips">
                                                        {dev.packetIds.map((pid, i) => (
                                                            <code key={`${pid}-${i}`} className="packet-chip">
                                                                {pid}
                                                            </code>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                )}

                {activeTab === "ledger" && (
                    <div className="stack">
                        <section className="card">
                            <h2>Account Balance</h2>

                            {accounts.length === 0 ? (
                                <p className="muted">No accounts found.</p>
                            ) : (
                                <div className="accounts-grid">
                                    {accounts.map((acc) => (
                                        <div key={acc.id || acc.vpa} className="account-card">
                                            <div style={{ fontWeight: 700 }}>{acc.holderName || acc.name || acc.vpa}</div>
                                            <div className="muted">{acc.vpa}</div>
                                            <div className="account-balance">{formatCurrency(acc.balance)}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="card">
                            <h2>Recent Settled Transactions (Top 20)</h2>
                            <p className="card-subtitle">Live ledger loaded from GET /api/transactions.</p>

                            <div className="table-wrap">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Sender</th>
                                            <th>Receiver</th>
                                            <th>Amount</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transactions.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="muted">
                                                    No settled transactions yet. Inject a packet and flush a bridge node.
                                                </td>
                                            </tr>
                                        ) : (
                                            transactions.map((tx, idx) => (
                                                <tr key={tx.id ?? idx}>
                                                    <td>
                                                        <code>#{tx.id ?? idx + 1}</code>
                                                    </td>
                                                    <td>{tx.senderVpa || tx.sender || "-"}</td>
                                                    <td>{tx.receiverVpa || tx.receiver || "-"}</td>
                                                    <td style={{ fontWeight: 700 }}>{formatCurrency(tx.amount)}</td>
                                                    <td>
                                                        <span className="badge badge-ok">{tx.status || "SETTLED"}</span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === "security" && (
                    <section className="card">
                        <div className="key-header">
                            <h2>Server Public Key & Hybrid Scheme</h2>
                            <button type="button" onClick={fetchServerKey} className="btn-secondary">
                                Reload Key
                            </button>
                        </div>

                        {serverKey ? (
                            <div className="form-col" style={{ marginTop: "14px" }}>
                                <div>
                                    <strong>Algorithm:</strong> <code>{serverKey.algorithm}</code>
                                </div>
                                <div>
                                    <strong>Hybrid Scheme:</strong> {serverKey.hybridScheme}
                                </div>
                                <div>
                                    <div className="key-header" style={{ marginBottom: "6px" }}>
                                        <strong className="field-label" style={{ margin: 0 }}>
                                            Base64 Public Key
                                        </strong>
                                        <button type="button" onClick={copyPublicKey} className="btn-secondary">
                                            {copiedKey ? "Copied" : "Copy Key"}
                                        </button>
                                    </div>
                                    <textarea readOnly rows={5} value={serverKey.publicKey || ""} className="textarea" />
                                </div>
                            </div>
                        ) : (
                            <p className="muted" style={{ marginTop: "12px" }}>
                                Loading server key from <code>/api/server-key</code>...
                            </p>
                        )}
                    </section>
                )}
            </main>
        </div>
    );
}