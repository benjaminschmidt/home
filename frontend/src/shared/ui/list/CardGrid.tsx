import List from "@mui/material/List";
import type { ReactNode, RefObject } from "react";

type CardGridProps = {
	children: ReactNode;
	sentinelRef?: RefObject<HTMLDivElement | null>;
};

const CardGrid = ({ children, sentinelRef }: CardGridProps) => {
	return (
		<>
			<List
				sx={{
					display: "grid",
					gridTemplateColumns:
						"repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
					gap: 2,
					minWidth: 0,
				}}
			>
				{children}
			</List>
			{sentinelRef && <div ref={sentinelRef} />}
		</>
	);
};

export { CardGrid };
