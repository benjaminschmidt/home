import MenuIcon from "@mui/icons-material/Menu";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { type ReactNode, useRef, useState } from "react";
import { drawerWidth } from "@/widgets/layout/config/drawerConfig.ts";
import { MenuDrawer } from "@/widgets/layout/ui/MenuDrawer.tsx";

type LayoutProps = {
	children: ReactNode;
};

const Layout = ({ children }: LayoutProps) => {
	const [mobileOpen, setMobileOpen] = useState(false);
	const [isClosing, setIsClosing] = useState(false);
	const menuButtonRef = useRef<HTMLButtonElement>(null);

	const handleDrawerToggle = () => {
		if (!isClosing) {
			setMobileOpen(!mobileOpen);
		}
	};

	return (
		<Box sx={{ display: "flex" }}>
			<AppBar
				position="fixed"
				sx={{
					zIndex: (theme) => theme.zIndex.drawer + 1,
				}}
			>
				<Toolbar>
					<IconButton
						ref={menuButtonRef}
						color="inherit"
						aria-label={
							mobileOpen ? "Close navigation menu" : "Open navigation menu"
						}
						aria-controls="mobile-navigation-drawer"
						aria-expanded={mobileOpen}
						edge="start"
						onClick={handleDrawerToggle}
						sx={{ mr: 2, display: { sm: "none" } }}
					>
						<MenuIcon />
					</IconButton>
					<Typography variant="h6" noWrap component="div">
						Home app
					</Typography>
				</Toolbar>
			</AppBar>
			<Box
				component="nav"
				sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
				aria-label="navigation drawer"
			>
				<MenuDrawer
					mobileOpen={mobileOpen}
					setMobileOpen={setMobileOpen}
					setIsClosing={setIsClosing}
					onMobileCloseComplete={() => menuButtonRef.current?.focus()}
				/>
			</Box>
			<Box
				component="main"
				sx={{
					flexGrow: 1,
					minWidth: 0,
					p: { xs: 2, sm: 3 },
					width: { sm: `calc(100% - ${drawerWidth}px)` },
				}}
			>
				<Toolbar />
				{children}
			</Box>
		</Box>
	);
};

export { Layout };
