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
import { Skeleton } from "@wrk-live-fullstack/ui/components/skeleton";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/session-context";
import { StatusBadge } from "@/components/status-badge";
import type { OpsAdjustmentView } from "@/lib/adjustment-service";
import { formatCents, formatTimestamp } from "@/lib/format";

const FILTER_OPTIONS = [
	{ label: "All", value: "all" },
	{ label: "Pending", value: "pending" },
	{ label: "Approved", value: "approved" },
	{ label: "Rejected", value: "rejected" },
	{ label: "Settled", value: "settled" },
] as const;

type FilterValue = (typeof FILTER_OPTIONS)[number]["value"];

export default function OpsReviewQueuePage() {
	const queryClient = useQueryClient();
	const { user, isLoading: isSessionLoading } = useSession();
	const [statusFilter, setStatusFilter] = useState<FilterValue>("pending");

	const canReview = user?.role === "ops_reviewer" || user?.role === "admin";

	const queueQuery = useQuery({
		enabled: Boolean(user && canReview),
		queryFn: async () => {
			const query =
				statusFilter === "all"
					? ""
					: `?status=${encodeURIComponent(statusFilter)}`;
			const response = await fetch(`/api/internal/adjustments${query}`, {
				credentials: "include",
			});
			if (!response.ok) {
				throw new Error("Failed to load review queue");
			}
			const data = (await response.json()) as {
				adjustments: OpsAdjustmentView[];
			};
			return data.adjustments;
		},
		queryKey: ["ops-adjustments", statusFilter],
	});

	const decisionMutation = useMutation({
		mutationFn: async (params: {
			adjustmentId: string;
			decision: "approve" | "reject";
		}) => {
			const response = await fetch(
				`/api/internal/adjustments/${encodeURIComponent(params.adjustmentId)}/decision`,
				{
					body: JSON.stringify({
						actorId: user?.id,
						actorRole: user?.role,
						decision: params.decision,
					}),
					credentials: "include",
					headers: { "Content-Type": "application/json" },
					method: "POST",
				}
			);
			const data = (await response.json().catch(() => ({}))) as {
				error?: string;
			};
			if (!response.ok) {
				throw new Error(data.error ?? "Decision request failed");
			}
			return data;
		},
		onError: (error) => {
			toast.error(error instanceof Error ? error.message : "Action failed");
		},
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({ queryKey: ["ops-adjustments"] });
			queryClient.invalidateQueries({ queryKey: ["partner-adjustments"] });
			queryClient.invalidateQueries({ queryKey: ["partner-accounts"] });
			toast.success(
				variables.decision === "approve"
					? "Adjustment approved and credited"
					: "Adjustment rejected"
			);
		},
	});

	if (isSessionLoading) {
		return (
			<div className="container mx-auto max-w-6xl space-y-4 px-4 py-8">
				<Skeleton className="h-8 w-56" />
				<Skeleton className="h-44 w-full" />
			</div>
		);
	}

	if (!(user && canReview)) {
		return (
			<div className="container mx-auto max-w-5xl px-4 py-8">
				<Card>
					<CardHeader>
						<CardTitle>Ops Review Queue</CardTitle>
						<CardDescription>
							You are currently signed in as {user?.name ?? "a partner user"} (
							{user?.role ?? "unknown"}). Switch to an Ops Reviewer or Admin
							account in the header switcher to access the review queue.
						</CardDescription>
					</CardHeader>
				</Card>
			</div>
		);
	}

	const adjustments = queueQuery.data ?? [];

	return (
		<div className="container mx-auto max-w-6xl space-y-6 px-4 py-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<p className="text-muted-foreground text-xs uppercase tracking-wider">
						Internal Operations
					</p>
					<h1 className="font-semibold text-2xl tracking-tight">
						Adjustment Review Queue
					</h1>
				</div>

				<div className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-1">
					{FILTER_OPTIONS.map((option) => (
						<FilterButton
							active={statusFilter === option.value}
							key={option.value}
							label={option.label}
							onSelect={setStatusFilter}
							value={option.value}
						/>
					))}
				</div>
			</div>

			<OpsQueueContent
				adjustments={adjustments}
				isLoading={queueQuery.isLoading}
				onDecision={decisionMutation.mutate}
			/>
		</div>
	);
}

function FilterButton({
	value,
	label,
	active,
	onSelect,
}: {
	value: FilterValue;
	label: string;
	active: boolean;
	onSelect: (next: FilterValue) => void;
}) {
	const handleClick = useCallback(() => {
		onSelect(value);
	}, [onSelect, value]);

	return (
		<button
			className={`rounded-md px-3 py-1.5 font-medium text-xs transition-colors ${
				active
					? "bg-primary text-primary-foreground"
					: "text-muted-foreground hover:text-foreground"
			}`}
			onClick={handleClick}
			type="button"
		>
			{label}
		</button>
	);
}

function OpsQueueContent({
	adjustments,
	isLoading,
	onDecision,
}: {
	adjustments: OpsAdjustmentView[];
	isLoading: boolean;
	onDecision: (params: {
		adjustmentId: string;
		decision: "approve" | "reject";
	}) => void;
}) {
	if (isLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-32 w-full" />
				<Skeleton className="h-32 w-full" />
			</div>
		);
	}

	if (adjustments.length === 0) {
		return (
			<Card>
				<CardContent className="py-12 text-center text-muted-foreground text-sm">
					No adjustment requests match the selected filter.
				</CardContent>
			</Card>
		);
	}

	return (
		<div className="space-y-4">
			{adjustments.map((item) => (
				<OpsQueueCard item={item} key={item.id} onDecision={onDecision} />
			))}
		</div>
	);
}

function OpsQueueCard({
	item,
	onDecision,
}: {
	item: OpsAdjustmentView;
	onDecision: (params: {
		adjustmentId: string;
		decision: "approve" | "reject";
	}) => void;
}) {
	const handleApprove = useCallback(() => {
		onDecision({ adjustmentId: item.id, decision: "approve" });
	}, [item.id, onDecision]);

	const handleReject = useCallback(() => {
		onDecision({ adjustmentId: item.id, decision: "reject" });
	}, [item.id, onDecision]);

	return (
		<Card>
			<CardContent className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
				<div className="space-y-2">
					<div className="flex flex-wrap items-center gap-2">
						<span className="font-mono text-muted-foreground text-xs">
							{item.id}
						</span>
						<StatusBadge status={item.status} />
						<span className="font-medium text-sm">{item.orgName}</span>
						<span className="text-muted-foreground text-xs">
							· {item.accountLabel} (Balance:{" "}
							{formatCents(item.accountBalanceCents)})
						</span>
					</div>

					<p className="text-sm">{item.note || "No reference note provided"}</p>

					<div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs">
						<span>
							Requested by {item.createdByName} on{" "}
							{formatTimestamp(item.createdAt)}
						</span>
						{item.resolvedByName ? (
							<span>
								Resolved by {item.resolvedByName} on{" "}
								{formatTimestamp(item.resolvedAt)}
							</span>
						) : null}
						<span>{item.auditEvents.length} audit event(s)</span>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-4 lg:shrink-0">
					<div className="text-left lg:text-right">
						<p className="font-mono font-semibold text-lg">
							{formatCents(item.amountCents)}
						</p>
						<p className="text-muted-foreground text-xs">Requested amount</p>
					</div>

					{item.status === "pending" ? (
						<div className="flex items-center gap-2">
							<Button onClick={handleApprove} size="sm" type="button">
								Approve
							</Button>
							<Button
								onClick={handleReject}
								size="sm"
								type="button"
								variant="destructive"
							>
								Reject
							</Button>
						</div>
					) : null}
				</div>
			</CardContent>
		</Card>
	);
}
