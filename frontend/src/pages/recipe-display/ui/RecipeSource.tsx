import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import Link from "@mui/material/Link";
import { getSiteName } from "@/pages/recipe-display/model/siteName.ts";

type RecipeSourceProps = {
	sourceUrl: string;
};

const RecipeSource = ({ sourceUrl }: RecipeSourceProps) => {
	const siteName = getSiteName(sourceUrl);

	return (
		<Link
			href={sourceUrl}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={`Source: ${siteName}`}
			variant="body2"
			color="text.secondary"
			underline="hover"
			sx={{
				display: "inline-flex",
				alignItems: "center",
				gap: 0.5,
				overflowWrap: "anywhere",
				"&:hover": { color: "text.primary" },
			}}
		>
			{siteName}
			<OpenInNewIcon sx={{ fontSize: "1rem" }} />
		</Link>
	);
};

export { RecipeSource };
