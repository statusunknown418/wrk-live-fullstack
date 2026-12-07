import type { AdjustmentStatus } from "@wrk-live-fullstack/db";

const STATUS_STYLES: Record<AdjustmentStatus, string> = {
	approved:
		"bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
	pending:
		"bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
	rejected: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
	settled: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
};

export function StatusBadge({ status }: { status: AdjustmentStatus }) {
	return (
		<span
			className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-medium text-xs capitalize ${STATUS_STYLES[status]}`}
		>
			{status}
		</span>
	);
}
