"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import { toast } from "sonner";

import type { SessionUser } from "@/lib/auth";

interface SessionResponse {
	user: SessionUser | null;
	users: SessionUser[];
}

interface SessionContextValue {
	isLoading: boolean;
	isSwitching: boolean;
	switchUser: (userId: string) => void;
	user: SessionUser | null;
	users: SessionUser[];
}

const SessionContext = createContext<SessionContextValue | null>(null);

async function fetchSession(): Promise<SessionResponse> {
	const response = await fetch("/api/session", { credentials: "include" });
	if (!response.ok) {
		throw new Error("Failed to load session");
	}
	return (await response.json()) as SessionResponse;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
	const queryClient = useQueryClient();

	const sessionQuery = useQuery({
		queryFn: fetchSession,
		queryKey: ["session"],
	});

	const switchMutation = useMutation({
		mutationFn: async (userId: string) => {
			const response = await fetch("/api/session", {
				body: JSON.stringify({ userId }),
				credentials: "include",
				headers: { "Content-Type": "application/json" },
				method: "POST",
			});
			if (!response.ok) {
				throw new Error("Failed to switch user");
			}
			return (await response.json()) as { user: SessionUser };
		},
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : "Unable to switch session"
			);
		},
		onSuccess: (data) => {
			queryClient.setQueryData<SessionResponse>(["session"], (prev) => ({
				user: data.user,
				users: prev?.users ?? [],
			}));
			queryClient.invalidateQueries({
				predicate: (query) => query.queryKey[0] !== "session",
			});
			toast.success(`Switched to ${data.user.name} (${data.user.role})`);
		},
	});

	return (
		<SessionContext.Provider
			value={{
				isLoading: sessionQuery.isLoading,
				isSwitching: switchMutation.isPending,
				switchUser: (userId) => switchMutation.mutate(userId),
				user: sessionQuery.data?.user ?? null,
				users: sessionQuery.data?.users ?? [],
			}}
		>
			{children}
		</SessionContext.Provider>
	);
}

export function useSession(): SessionContextValue {
	const value = useContext(SessionContext);
	if (!value) {
		throw new Error("useSession must be used within SessionProvider");
	}
	return value;
}
