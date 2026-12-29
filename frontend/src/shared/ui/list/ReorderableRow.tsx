import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { IconActionButton } from "@/shared/ui/button/IconActionButton.tsx";

type ReorderableRowProps = {
	canMoveDown?: boolean;
	canMoveUp?: boolean;
	children: ReactNode;
	count: number;
	disabled?: boolean;
	index: number;
	label: string;
	// Shown after the label, if it differs from the position in the list.
	number?: number;
	onMove: (fromIndex: number, toIndex: number) => void;
	onRemove: (index: number) => void;
};

const ReorderableRow = ({
	children,
	count,
	disabled = false,
	index,
	canMoveDown = index < count - 1,
	canMoveUp = index > 0,
	label,
	number = index + 1,
	onMove,
	onRemove,
}: ReorderableRowProps) => {
	const title = `${label} ${number}`;
	const actionTarget = title.toLowerCase();

	return (
		<Stack role="group" aria-label={title} spacing={1.5}>
			<Stack
				direction="row"
				sx={{ alignItems: "center", justifyContent: "space-between" }}
			>
				<Typography variant="body2" sx={{ color: "text.secondary" }}>
					{title}
				</Typography>
				<Stack direction="row">
					<IconActionButton
						label={`Move ${actionTarget} up`}
						disabled={disabled || !canMoveUp}
						onClick={() => onMove(index, index - 1)}
					>
						<ArrowUpwardIcon fontSize="small" />
					</IconActionButton>
					<IconActionButton
						label={`Move ${actionTarget} down`}
						disabled={disabled || !canMoveDown}
						onClick={() => onMove(index, index + 1)}
					>
						<ArrowDownwardIcon fontSize="small" />
					</IconActionButton>
					<IconActionButton
						label={`Remove ${actionTarget}`}
						disabled={disabled}
						onClick={() => onRemove(index)}
					>
						<DeleteOutlinedIcon fontSize="small" />
					</IconActionButton>
				</Stack>
			</Stack>
			{children}
		</Stack>
	);
};

export { ReorderableRow };
