import { createFileRoute } from "@tanstack/react-router";

const Route = createFileRoute("/")({
	beforeLoad: () => {
		throw Route.redirect({ to: "/recipes", replace: true });
	},
});

export { Route };
