import { queryOptions } from "@tanstack/react-query";
import { listLabels } from "home-api";

const createLabelsQueryOptions = () =>
	queryOptions({
		queryKey: ["labels"],
		queryFn: async () => {
			const response = await listLabels({ throwOnError: true });
			return response.data;
		},
	});

export { createLabelsQueryOptions };
