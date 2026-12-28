import { z } from "zod";

const portionsSchema = z.string().transform((draftPortions, context) => {
	const trimmedPortions = draftPortions.trim();
	if (trimmedPortions === "") return undefined;

	const portions = Number(trimmedPortions);
	if (!Number.isSafeInteger(portions) || portions <= 0) {
		context.addIssue({
			code: "custom",
			message: "Portions must be a whole number greater than 0",
		});
		return z.NEVER;
	}

	return portions;
});

export { portionsSchema };
