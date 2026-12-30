const getSiteName = (url: string): string =>
	// The API accepts some links that cannot be parsed.
	URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : url;

export { getSiteName };
