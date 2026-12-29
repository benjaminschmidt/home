import { z } from "zod";

const portionsSchema = z.string().transform((draftPortions, context) => {
	const trimmedPortions = draftPortions.trim();
	if (trimmedPortions === "") return undefined;

	const portions = Number(trimmedPortions);
	if (!Number.isFinite(portions) || portions <= 0) {
		context.addIssue({
			code: "custom",
			message: "Portions must be a number greater than 0",
		});
		return z.NEVER;
	}

	return portions;
});

// Portions of a sub-recipe can have many decimals after scaling. Tiny values are kept, because 0 is not valid.
const formatPortions = (portions: number) =>
	(Math.round(portions * 100) / 100 || portions).toString();

export { formatPortions, portionsSchema };
