"use client";

import { Button } from "@wrk-live-fullstack/ui/components/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@wrk-live-fullstack/ui/components/card";
import { ArrowRight, Building2, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { useSession } from "@/components/session-context";

export default function HomePage() {
	const { user } = useSession();

	return (
		<div className="container mx-auto max-w-5xl px-4 py-10">
			<div className="mb-8 space-y-2">
				<h1 className="font-semibold text-3xl tracking-tight">
					LedgerOps Workbench
				</h1>
				<p className="max-w-2xl text-muted-foreground text-sm">
					Multi-tenant adjustment request, operational approval, and settlement
					payout portal. Use the session switcher in the header to change
					between partner and ops reviewer personas.
				</p>
			</div>

			{user ? (
				<Card className="mb-6">
					<CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
						<div className="space-y-0.5">
							<p className="text-muted-foreground text-xs uppercase tracking-wider">
								Active Session
							</p>
							<p className="font-medium text-sm">
								{user.name} ({user.email})
							</p>
						</div>
						<div className="flex items-center gap-3 text-sm">
							<span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs">
								role: {user.role}
							</span>
							{user.orgName ? (
								<span className="rounded-md bg-muted px-2.5 py-1 text-xs">
									org: {user.orgName}
								</span>
							) : null}
						</div>
					</CardContent>
				</Card>
			) : null}

			<div className="grid gap-6 md:grid-cols-2">
				<Card>
					<CardHeader>
						<div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
							<Building2 className="h-5 w-5" />
						</div>
						<CardTitle>Partner Portal</CardTitle>
						<CardDescription>
							Submit payout adjustment requests, view current operating account
							balances, and track request statuses for your organization.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Link href="/partner">
							<Button className="gap-2">
								Open Partner Portal
								<ArrowRight className="h-4 w-4" />
							</Button>
						</Link>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
							<ShieldCheck className="h-5 w-5" />
						</div>
						<CardTitle>Ops Review Queue</CardTitle>
						<CardDescription>
							Filter pending and resolved adjustment requests across partner
							organizations, review account balances, and process decisions.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Link href="/ops">
							<Button className="gap-2" variant="outline">
								Open Ops Review Queue
								<ArrowRight className="h-4 w-4" />
							</Button>
						</Link>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
