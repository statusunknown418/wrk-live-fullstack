"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@wrk-live-fullstack/ui/components/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@wrk-live-fullstack/ui/components/card";
import { Input } from "@wrk-live-fullstack/ui/components/input";
import { Label } from "@wrk-live-fullstack/ui/components/label";
import { Skeleton } from "@wrk-live-fullstack/ui/components/skeleton";
import { Textarea } from "@wrk-live-fullstack/ui/components/textarea";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/session-context";
import { StatusBadge } from "@/components/status-badge";
import type { PartnerAdjustmentV1 } from "@/lib/adjustment-service";
import { formatCents, formatTimestamp } from "@/lib/format";

interface PartnerAccount {
	balanceCents: number;
	currency: string;
	id: string;
	label: string;
	orgId: string;
}

export default function PartnerPortalPage() {
	const queryClient = useQueryClient();
	const { user, isLoading: isSessionLoading } = useSession();

	const [accountId, setAccountId] = useState("");
	const [amountDollars, setAmountDollars] = useState("");
	const [note, setNote] = useState("");

	const accountsQuery = useQuery({
		enabled: Boolean(user?.orgId),
		queryFn: async () => {
			const response = await fetch(
				`/api/v1/accounts?orgId=${encodeURIComponent(user?.orgId ?? "")}`,
				{ credentials: "include" }
			);
			if (!response.ok) {
				throw new Error("Failed to load accounts");
			}
			const data = (await response.json()) as { accounts: PartnerAccount[] };
			return data.accounts;
		},
		queryKey: ["partner-accounts", user?.orgId],
	});

	const adjustmentsQuery = useQuery({
		enabled: Boolean(user?.orgId),
		queryFn: async () => {
			const response = await fetch(
				`/api/v1/adjustments?orgId=${encodeURIComponent(user?.orgId ?? "")}`,
				{ credentials: "include" }
			);
			if (!response.ok) {
				throw new Error("Failed to load adjustment requests");
			}
			const data = (await response.json()) as {
				adjustments: PartnerAdjustmentV1[];
			};
			return data.adjustments;
		},
		queryKey: ["partner-adjustments", user?.orgId],
	});

	useEffect(() => {
		const firstAccount = accountsQuery.data?.[0];
		if (firstAccount && !accountId) {
			setAccountId(firstAccount.id);
		}
	}, [accountsQuery.data, accountId]);

	const createMutation = useMutation({
		mutationFn: async (payload: {
			accountId: string;
			amountCents: number;
			note: string;
			orgId: string;
		}) => {
			const response = await fetch("/api/v1/adjustments", {
				body: JSON.stringify(payload),
				credentials: "include",
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});
			const data = (await response.json().catch(() => ({}))) as {
				error?: string;
			};
			if (!response.ok) {
				throw new Error(data.error ?? "Failed to submit adjustment request");
			}
			return data;
		},
		onError: (error) => {
			toast.error(error instanceof Error ? error.message : "Submission failed");
		},
		onSuccess: () => {
			setAmountDollars("");
			setNote("");
			queryClient.invalidateQueries({ queryKey: ["partner-adjustments"] });
			queryClient.invalidateQueries({ queryKey: ["ops-adjustments"] });
			toast.success("Adjustment request submitted");
		},
	});

	function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!user?.orgId) {
			toast.error("Select a partner account first");
			return;
		}
		const parsedAmount = Number.parseFloat(amountDollars);
		if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
			toast.error("Enter a valid positive dollar amount");
			return;
		}
		const targetAccountId = accountId || accountsQuery.data?.[0]?.id;
		if (!targetAccountId) {
			toast.error("No payout account available");
			return;
		}

		createMutation.mutate({
			accountId: targetAccountId,
			amountCents: Math.round(parsedAmount * 100),
			note,
			orgId: user.orgId,
		});
	}

	function handleAccountChange(event: React.ChangeEvent<HTMLSelectElement>) {
		setAccountId(event.target.value);
	}

	function handleAmountChange(event: React.ChangeEvent<HTMLInputElement>) {
		setAmountDollars(event.target.value);
	}

	function handleNoteChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
		setNote(event.target.value);
	}

	if (isSessionLoading) {
		return (
			<div className="container mx-auto max-w-5xl space-y-4 px-4 py-8">
				<Skeleton className="h-8 w-56" />
				<Skeleton className="h-40 w-full" />
			</div>
		);
	}

	if (user?.role !== "partner_agent" || !user.orgId) {
		return (
			<div className="container mx-auto max-w-5xl px-4 py-8">
				<Card>
					<CardHeader>
						<CardTitle>Partner Portal</CardTitle>
						<CardDescription>
							You are currently signed in as {user?.name ?? "an internal user"}{" "}
							({user?.role ?? "unknown"}). Use the session switcher in the
							header to switch to a partner persona (such as Acme Logistics or
							Globex Retail).
						</CardDescription>
					</CardHeader>
				</Card>
			</div>
		);
	}

	const accounts = accountsQuery.data ?? [];
	const adjustments = adjustmentsQuery.data ?? [];

	return (
		<div className="container mx-auto max-w-5xl space-y-6 px-4 py-8">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<p className="text-muted-foreground text-xs uppercase tracking-wider">
						Partner Portal
					</p>
					<h1 className="font-semibold text-2xl tracking-tight">
						{user.orgName ?? user.orgId}
					</h1>
				</div>
				<div className="flex flex-wrap gap-3">
					{accounts.map((acct) => (
						<div
							className="rounded-lg border bg-card px-4 py-2.5 text-right"
							key={acct.id}
						>
							<p className="text-muted-foreground text-xs">{acct.label}</p>
							<p className="font-mono font-semibold text-lg">
								{formatCents(acct.balanceCents, acct.currency)}
							</p>
						</div>
					))}
				</div>
			</div>

			<div className="grid gap-6 lg:grid-cols-[360px_1fr]">
				<Card className="h-fit">
					<CardHeader>
						<CardTitle className="text-base">New Adjustment Request</CardTitle>
						<CardDescription>
							Request a balance credit or fee reversal for ops review.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<form className="space-y-4" onSubmit={handleSubmit}>
							<div className="space-y-1.5">
								<Label htmlFor="partner-account">Payout Account</Label>
								<select
									className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
									id="partner-account"
									onChange={handleAccountChange}
									value={accountId || accounts[0]?.id || ""}
								>
									{accounts.map((acct) => (
										<option key={acct.id} value={acct.id}>
											{acct.label} ({acct.currency})
										</option>
									))}
								</select>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="partner-amount">Requested Amount (USD)</Label>
								<Input
									id="partner-amount"
									min="0.01"
									onChange={handleAmountChange}
									placeholder="250.00"
									required
									step="0.01"
									type="number"
									value={amountDollars}
								/>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="partner-note">Reference / Note</Label>
								<Textarea
									id="partner-note"
									onChange={handleNoteChange}
									placeholder="Shipment ID, invoice reference, or reason for adjustment"
									rows={3}
									value={note}
								/>
							</div>

							<Button
								className="w-full"
								disabled={createMutation.isPending}
								type="submit"
							>
								{createMutation.isPending ? "Submitting..." : "Submit Request"}
							</Button>
						</form>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle className="text-base">
							Organization Adjustment Requests
						</CardTitle>
						<CardDescription>
							Current status of submitted payout adjustments.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<PartnerAdjustmentsList
							adjustments={adjustments}
							isLoading={adjustmentsQuery.isLoading}
						/>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}

function PartnerAdjustmentsList({
	adjustments,
	isLoading,
}: {
	adjustments: PartnerAdjustmentV1[];
	isLoading: boolean;
}) {
	if (isLoading) {
		return (
			<div className="space-y-3">
				<Skeleton className="h-14 w-full" />
				<Skeleton className="h-14 w-full" />
			</div>
		);
	}

	if (adjustments.length === 0) {
		return (
			<p className="py-8 text-center text-muted-foreground text-sm">
				No adjustment requests yet.
			</p>
		);
	}

	return (
		<div className="divide-y">
			{adjustments.map((item) => (
				<div
					className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
					key={item.id}
				>
					<div className="space-y-1">
						<div className="flex items-center gap-2">
							<span className="font-mono text-muted-foreground text-xs">
								{item.id}
							</span>
							<StatusBadge status={item.status} />
						</div>
						<p className="text-sm">
							{item.note || "No reference note provided"}
						</p>
						<p className="text-muted-foreground text-xs">
							Submitted {formatTimestamp(item.createdAt)}
							{item.resolvedAt
								? ` · Resolved ${formatTimestamp(item.resolvedAt)}`
								: ""}
						</p>
					</div>
					<div className="text-left sm:text-right">
						<p className="font-mono font-semibold text-base">
							{formatCents(item.amountCents)}
						</p>
						<p className="text-muted-foreground text-xs">Requested</p>
					</div>
				</div>
			))}
		</div>
	);
}
