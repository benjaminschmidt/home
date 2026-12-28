import Alert from "@mui/material/Alert";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
	CancelButton,
	DeleteButton,
	ResetButton,
	SaveButton,
} from "@/shared/ui/button";

type FormActionsProps = {
	canSave: boolean;
	errorMessage?: string;
	isSubmitting?: boolean;
	onCancel: () => void;
	onDelete?: () => void;
	onDiscard: () => void;
	onSave: () => void;
	hasUnsavedChanges: boolean;
	saveLabel?: string;
	unsavedLabel?: string;
};

const FormActions = ({
	canSave,
	errorMessage,
	isSubmitting = false,
	onCancel,
	onDelete,
	onDiscard,
	onSave,
	hasUnsavedChanges,
	saveLabel = "Save",
	unsavedLabel = "Unsaved changes",
}: FormActionsProps) => (
	<Card
		component="section"
		aria-label="Form actions"
		variant="outlined"
		sx={{
			position: "sticky",
			top: { xs: 56, sm: 64 },
			// Above the floating input labels, which have a z-index of 1.
			zIndex: 2,
			bgcolor: "grey.900",
			boxShadow: 6,
			overflow: "hidden",
			width: "100%",
		}}
	>
		<CardContent
			sx={{
				p: { xs: 1, sm: 1.5 },
				"&:last-child": { pb: { xs: 1, sm: 1.5 } },
			}}
		>
			<Stack spacing={1}>
				{errorMessage !== undefined && (
					<Alert severity="error" variant="outlined">
						{errorMessage}
					</Alert>
				)}

				<Stack
					direction="row"
					sx={{
						alignItems: "center",
						justifyContent: "space-between",
						width: "100%",
					}}
				>
					<Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
						<ResetButton
							onClick={onDiscard}
							disabled={!hasUnsavedChanges || isSubmitting}
						/>
						{hasUnsavedChanges && (
							<Typography variant="body2" color="text.secondary">
								{unsavedLabel}
							</Typography>
						)}
					</Stack>

					<Stack direction="row" spacing={0.5}>
						{onDelete === undefined ? null : (
							<>
								<DeleteButton onClick={onDelete} disabled={isSubmitting} />
								<Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
							</>
						)}
						<SaveButton
							type="button"
							label={saveLabel}
							onClick={onSave}
							disabled={!canSave || isSubmitting}
						/>
						<CancelButton onClick={onCancel} disabled={isSubmitting} />
					</Stack>
				</Stack>
			</Stack>
		</CardContent>
	</Card>
);

export type { FormActionsProps };
export { FormActions };
