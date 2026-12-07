"use client";

import { Button } from "@wrk-live-fullstack/ui/components/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@wrk-live-fullstack/ui/components/dropdown-menu";
import { Skeleton } from "@wrk-live-fullstack/ui/components/skeleton";
import { ArrowLeftRight, Building2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback } from "react";

import { ModeToggle } from "./mode-toggle";
import { useSession } from "./session-context";

const NAV_LINKS = [
	{ label: "Overview", to: "/" },
	{ label: "Partner Portal", to: "/partner" },
	{ label: "Ops Review Queue", to: "/ops" },
] as const;

export default function Header() {
	const pathname = usePathname();
	const { user, users, isLoading, isSwitching, switchUser } = useSession();

	return (
		<header className="border-b bg-background/95 backdrop-blur">
			<div className="container mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
				<div className="flex items-center gap-6">
					<Link
						className="flex items-center gap-2 font-semibold text-base tracking-tight"
						href="/"
					>
						<span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary font-mono text-primary-foreground text-xs">
							LO
						</span>
						<span>LedgerOps</span>
					</Link>
					<nav className="flex items-center gap-1">
						{NAV_LINKS.map(({ to, label }) => {
							const active = pathname === to;
							return (
								<Link
									className={`rounded-md px-3 py-1.5 font-medium text-sm transition-colors ${
										active
											? "bg-muted text-foreground"
											: "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
									}`}
									href={to}
									key={to}
								>
									{label}
								</Link>
							);
						})}
					</nav>
				</div>

				<div className="flex items-center gap-2">
					{isLoading ? (
						<Skeleton className="h-9 w-44" />
					) : (
						<DropdownMenu>
							<DropdownMenuTrigger
								render={
									<Button
										className="gap-2"
										disabled={isSwitching}
										size="sm"
										variant="outline"
									/>
								}
							>
								{user?.role === "partner_agent" ? (
									<Building2 className="h-3.5 w-3.5 text-muted-foreground" />
								) : (
									<ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
								)}
								<span className="max-w-36 truncate">
									{user ? user.name : "Select Persona"}
								</span>
								{user ? (
									<span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
										{user.role}
									</span>
								) : null}
								<ArrowLeftRight className="h-3 w-3 text-muted-foreground" />
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-64 bg-card">
								<DropdownMenuGroup>
									<DropdownMenuLabel>Switch Active Session</DropdownMenuLabel>
									<DropdownMenuSeparator />
									{users.map((persona) => (
										<PersonaMenuItem
											key={persona.id}
											onSelect={switchUser}
											persona={persona}
										/>
									))}
								</DropdownMenuGroup>
							</DropdownMenuContent>
						</DropdownMenu>
					)}
					<ModeToggle />
				</div>
			</div>
		</header>
	);
}

function PersonaMenuItem({
	persona,
	onSelect,
}: {
	persona: {
		id: string;
		name: string;
		role: string;
		orgName: string | null;
	};
	onSelect: (userId: string) => void;
}) {
	const handleClick = useCallback(() => {
		onSelect(persona.id);
	}, [onSelect, persona.id]);

	return (
		<DropdownMenuItem
			className="flex flex-col items-start gap-0.5 py-2"
			onClick={handleClick}
		>
			<div className="flex w-full items-center justify-between gap-2">
				<span className="font-medium text-sm">{persona.name}</span>
				<span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
					{persona.role}
				</span>
			</div>
			<span className="text-muted-foreground text-xs">
				{persona.orgName ?? "LedgerOps Internal"}
			</span>
		</DropdownMenuItem>
	);
}
