/**
 * Labels are the same if they only differ in case. The spelling of existing labels takes precedence, because the
 * server keeps it as well.
 */
const normalizeLabels = (labels: string[], existingLabels: string[]) => {
	const existingByKey = new Map(
		existingLabels.map((label) => [label.toLowerCase(), label]),
	);
	const result = new Map<string, string>();

	for (const label of labels) {
		const trimmedLabel = label.trim();
		const key = trimmedLabel.toLowerCase();
		if (key !== "" && !result.has(key))
			result.set(key, existingByKey.get(key) ?? trimmedLabel);
	}

	return [...result.values()];
};

export { normalizeLabels };
