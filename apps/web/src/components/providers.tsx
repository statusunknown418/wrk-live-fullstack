"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@wrk-live-fullstack/ui/components/sonner";

import { getQueryClient } from "@/utils/orpc";

import { SessionProvider } from "./session-context";
import { ThemeProvider } from "./theme-provider";

export default function Providers({ children }: { children: React.ReactNode }) {
	const queryClient = getQueryClient();

	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="system"
			disableTransitionOnChange
			enableSystem
		>
			<QueryClientProvider client={queryClient}>
				<SessionProvider>{children}</SessionProvider>
			</QueryClientProvider>
			<Toaster richColors />
		</ThemeProvider>
	);
}
