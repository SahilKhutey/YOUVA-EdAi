"use client";

import { useEffect, useState } from "react";
import MainLayout from "@/app/components/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import api from "@/lib/axios";
import { ShieldCheck, Network, Hexagon, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface Credential {
    id: string;
    blockchainHash: string;
    validationScore: number;
    issuedAt: string;
    skillNode: {
        name: string;
        type: string;
    };
}

export default function CredentialWallet() {
    const [credentials, setCredentials] = useState<Credential[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        api.get<Credential[]>("/credential-mesh/my-credentials")
            .then((res) => {
                if (!cancelled) setCredentials(res.data || []);
            })
            .catch(() => {
                if (!cancelled) setCredentials([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <MainLayout>
            <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-6">
                <PageHeader
                    title="Credentials"
                    description="Experimental competency records. Not enabled for the current MVP pilot."
                    icon={ShieldCheck}
                    breadcrumbs={[
                        { label: "Dashboard", href: "/dashboard" },
                        { label: "Credentials" },
                    ]}
                />

                {loading ? (
                    <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
                        <p className="text-sm font-medium">Loading credentials...</p>
                    </div>
                ) : credentials.length === 0 ? (
                    <EmptyState
                        icon={ShieldCheck}
                        title="No credentials issued yet"
                        description="Credential issuance is parked outside the current pilot scope."
                    />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {credentials.map((cred) => (
                            <div key={cred.id} className="clay-card p-6 space-y-5 hover:border-primary/40 transition-colors">
                                <div className="flex justify-between items-start">
                                    <div className="w-11 h-11 bg-primary/10 rounded-xl flex items-center justify-center">
                                        <Hexagon className="w-5 h-5 text-primary" />
                                    </div>
                                    <StatusBadge tone="success">
                                        <ShieldCheck className="w-3 h-3" /> Recorded
                                    </StatusBadge>
                                </div>

                                <div>
                                    <h3 className="font-bold text-lg text-foreground leading-tight">
                                        {cred.skillNode.name.replace("Mastery: ", "")}
                                    </h3>
                                    <p className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1 mt-1">
                                        <Network className="w-3 h-3" />
                                        {cred.skillNode.type} node
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-border grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Mastery Index</p>
                                        <p className="text-lg font-bold text-foreground">{(cred.validationScore * 100).toFixed(1)}%</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Issued On</p>
                                        <p className="text-sm font-semibold text-foreground mt-1">{format(new Date(cred.issuedAt), "MMM dd, yyyy")}</p>
                                    </div>
                                    <div className="col-span-2 bg-muted/50 rounded-lg p-3 border border-border">
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Reference Hash</p>
                                        <p className="text-xs font-mono text-foreground truncate">{cred.blockchainHash}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </MainLayout>
    );
}
