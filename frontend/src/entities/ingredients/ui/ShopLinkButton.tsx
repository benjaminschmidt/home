import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import IconButton from "@mui/material/IconButton";

type ShopLinkButtonProps = {
	shopUrl: string;
	ingredientName: string;
	variantDescription: string;
};

const ShopLinkButton = ({
	shopUrl,
	ingredientName,
	variantDescription,
}: ShopLinkButtonProps) => (
	<IconButton
		component="a"
		href={shopUrl}
		target="_blank"
		rel="noopener noreferrer"
		aria-label={`Buy ${ingredientName} (${variantDescription})`}
	>
		<ShoppingCartOutlinedIcon fontSize="small" />
	</IconButton>
);

export { ShopLinkButton };
