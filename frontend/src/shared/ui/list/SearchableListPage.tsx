import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import type { LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { RouterIconButton } from "@/shared/ui/router";
import { SearchField } from "@/shared/ui/SearchField.tsx";

type SearchableListPageProps = {
	search: string;
	onSearchChange: (search: string) => void;
	addTo: LinkProps["to"];
	addLabel: string;
	children: ReactNode;
};

const SearchableListPage = ({
	search,
	onSearchChange,
	addTo,
	addLabel,
	children,
}: SearchableListPageProps) => {
	return (
		<Stack spacing={2}>
			<Box
				sx={{
					bgcolor: "background.default",
					pb: 1,
					position: "sticky",
					pt: 1,
					top: { xs: 56, sm: 64 },
					zIndex: 1,
				}}
			>
				<Stack
					direction="row"
					spacing={1}
					sx={{ alignItems: "center", maxWidth: { sm: 480 }, mx: "auto" }}
				>
					<SearchField search={search} onSearchChange={onSearchChange} />
					<Tooltip title={addLabel}>
						<RouterIconButton to={addTo} aria-label={addLabel}>
							<AddIcon />
						</RouterIconButton>
					</Tooltip>
				</Stack>
			</Box>

			{children}
		</Stack>
	);
};

export { SearchableListPage };
