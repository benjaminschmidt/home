import { z } from "zod";

// Matches the constraints of the API.
const optionalUrlSchema = z
	.string()
	.trim()
	.max(2048, "Must be at most 2048 characters")
	.regex(
		/^(https?:\/\/\S+)?$/,
		"Must be a link starting with http:// or https://",
	)
	.transform((url) => (url === "" ? undefined : url));

export { optionalUrlSchema };
