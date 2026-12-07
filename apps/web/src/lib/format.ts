export function formatCents(cents: number, currency = "USD"): string {
	return new Intl.NumberFormat("en-US", {
		currency,
		style: "currency",
	}).format(cents / 100);
}

export function formatTimestamp(value: string | Date | null): string {
	if (!value) {
		return "—";
	}
	const date = typeof value === "string" ? new Date(value) : value;
	return new Intl.DateTimeFormat("en-US", {
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		month: "short",
	}).format(date);
}
